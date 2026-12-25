// Google Drive: signing in, and keeping text files in one folder there. Knows nothing about the game.
//
// The permission asked for (drive.file) covers only files that this page made itself, and nothing else
// in the player's Drive. Nothing is loaded from Google until the player asks for Drive. The access
// token lives in memory only and lasts about an hour. The one thing remembered in the browser is the
// address of the account, so that Google does not have to ask which one is meant.
// How to set it up: design/google-drive.md

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const SCRIPT = 'https://accounts.google.com/gsi/client';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER = 'application/vnd.google-apps.folder';
const MARK = { game: 'latvia' };
const MEMORY = 'latvia.drive';
const MOST = 5_000_000;

/** What went wrong, as a code the screen can explain: see TROUBLE in saving.js. */
export class DriveError extends Error {
  constructor(code, detail = '') { super(detail || code); this.code = code; }
}

export const validClient = (id) => /^[\w-]+\.apps\.googleusercontent\.com$/.test(id ?? '');

let loading = null;
/** Google's own sign-in script, fetched once. */
function loadGoogle() {
  const ready = () => globalThis.google?.accounts?.oauth2;
  if (ready()) return Promise.resolve(ready());
  return loading ??= new Promise((resolve, reject) => {
    const el = document.createElement('script');
    const fail = () => { el.remove(); loading = null; reject(new DriveError('script')); };
    el.src = SCRIPT;
    el.async = true;
    el.onerror = fail;
    el.onload = () => (ready() ? resolve(ready()) : fail());
    document.head.append(el);
  });
}

/** Drive allows 124 bytes for a property, name and value together. */
export function clip(value, bytes) {
  let out = '';
  for (const ch of String(value)) { if (new TextEncoder().encode(out + ch).length > bytes) break; out += ch; }
  return out;
}

const remembered = {
  get() { try { return JSON.parse(localStorage.getItem(MEMORY))?.email ?? null; } catch { return null; } },
  set(email) { try { if (email) localStorage.setItem(MEMORY, JSON.stringify({ email })); else localStorage.removeItem(MEMORY); } catch { /* asked again next time */ } },
};

/** The tests put their own google, fetch, memory and now in place of the real ones. */
export function makeDrive({ clientId, folder }, { google = loadGoogle, fetch = (...a) => globalThis.fetch(...a), memory = remembered, now = Date.now } = {}) {
  let access = null; // { token, until }
  let client = null;
  let waiting = null; // the sign-in that is open now

  const settle = (how, x) => { const w = waiting; waiting = null; w?.[how](x); };
  function answered(oauth2, r) {
    if (r.error || !oauth2.hasGrantedAllScopes(r, SCOPE)) { settle('reject', new DriveError('denied', r.error_description ?? r.error)); return; }
    access = { token: r.access_token, until: now() + (Number(r.expires_in) - 60) * 1000 };
    settle('resolve');
  }

  /** Makes sure there is a valid token. Call it from a click: Google may have to open a small window. */
  async function signIn({ choose = false } = {}) {
    if (!choose && access && now() < access.until) return;
    const oauth2 = await google();
    settle('reject', new DriveError('superseded'));
    client ??= oauth2.initTokenClient({
      client_id: clientId, scope: SCOPE, callback: (r) => answered(oauth2, r),
      error_callback: (e) => settle('reject', new DriveError({ popup_failed_to_open: 'popup', popup_closed: 'closed' }[e?.type] ?? 'other', e?.message)),
    });
    const email = memory.get();
    await new Promise((resolve, reject) => {
      waiting = { resolve, reject };
      // An empty prompt means: ask only what has not been answered before.
      client.requestAccessToken(choose ? { prompt: 'select_account' } : { prompt: '', ...(email ? { login_hint: email } : {}) });
    });
    if (choose || !email) await whose();
  }

  async function whose() {
    try { memory.set((await call(`${API}/about?fields=user(emailAddress)`)).user?.emailAddress ?? null); } catch { memory.set(null); }
  }

  async function call(url, { as = 'json', ...options } = {}) {
    let r;
    try {
      r = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${access?.token}` }, signal: AbortSignal.timeout?.(30_000) });
      if (r.ok) return await (as === 'text' ? r.text() : r.json());
    } catch { throw new DriveError('offline'); }
    const { message = '', errors = [], details = [] } = (await r.json().catch(() => null))?.error ?? {};
    const why = [...errors, ...details].map((e) => e.reason).join(' ');
    if (r.status === 401) { access = null; throw new DriveError('again'); }
    if (/accessNotConfigured|SERVICE_DISABLED/.test(why)) throw new DriveError('disabled', message);
    if (/storageQuota/.test(why)) throw new DriveError('full', message);
    if (/domainPolicy/.test(why)) throw new DriveError('policy', message);
    if (/insufficientPermissions|insufficientScopes|ACCESS_TOKEN_SCOPE/.test(why)) { access = null; throw new DriveError('denied', message); }
    if (r.status === 429 || r.status >= 500 || /rateLimit/i.test(why)) throw new DriveError('busy', message);
    if (r.status === 404) throw new DriveError('gone', message);
    throw new DriveError('other', message || `error ${r.status}`);
  }

  /** Everything this game has in the Drive: its folder, and its files with the newest first. */
  async function all() {
    const found = [];
    let page = null;
    do {
      const q = new URLSearchParams({
        q: `appProperties has { key='game' and value='${MARK.game}' } and trashed = false`, spaces: 'drive', orderBy: 'modifiedTime desc', pageSize: '200',
        fields: 'nextPageToken, files(id, name, mimeType, modifiedTime, size, appProperties)', ...(page ? { pageToken: page } : {}),
      });
      const r = await call(`${API}/files?${q}`);
      found.push(...(r.files ?? []));
      page = r.nextPageToken;
    } while (page);
    return {
      folder: found.findLast((f) => f.mimeType === FOLDER)?.id ?? null,
      files: found.filter((f) => f.mimeType !== FOLDER).map((f) => ({ id: f.id, name: f.name, saved: f.modifiedTime, size: Number(f.size ?? 0), about: f.appProperties ?? {} })),
    };
  }

  const makeFolder = async () => (await call(`${API}/files?fields=id`, {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify({ name: folder, mimeType: FOLDER, appProperties: MARK }),
  })).id;

  return {
    signIn,
    /** Fetches Google's script early, so that a later click can open its window at once. */
    prepare: () => google().catch(() => {}),
    account: () => memory.get(),
    forget() { access = null; memory.set(null); },
    async list() {
      const { folder: id, files } = await all();
      return { folder: id && `https://drive.google.com/drive/folders/${id}`, files };
    },
    /** Writes a text file. An older one is written over only if over(about) says so; otherwise a new one is made. */
    async put({ name, description, text, about, over }) {
      const { folder: home, files } = await all();
      const old = files.find((f) => over(f.about));
      const props = Object.fromEntries(Object.entries({ ...about, ...MARK }).map(([k, v]) => [k, clip(v, 124 - k.length)]));
      // Plain text rather than JSON as the type, so that Drive can show it to people.
      const meta = { name, description, mimeType: 'text/plain', appProperties: props, ...(old ? {} : { parents: [home ?? await makeFolder()] }) };
      const edge = `part-${Math.random().toString(36).slice(2)}`;
      const part = (type, body) => `--${edge}\r\nContent-Type: ${type}; charset=UTF-8\r\n\r\n${body}\r\n`;
      const r = await call(`${UPLOAD}${old ? `/${old.id}` : ''}?uploadType=multipart&fields=id`, {
        method: old ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${edge}` },
        body: `${part('application/json', JSON.stringify(meta))}${part('text/plain', text)}--${edge}--`,
      });
      return { id: r.id, replaced: !!old };
    },
    async read(file) {
      if (file.size > MOST) return '';
      return call(`${API}/files/${encodeURIComponent(file.id)}?alt=media`, { as: 'text' });
    },
  };
}
