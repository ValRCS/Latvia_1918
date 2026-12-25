// A stand-in for Google’s sign-in and Google Drive, for tests. It keeps files in memory and follows
// Google’s documentation closely where the game depends on it: tokens belong to one account and expire,
// a page sees only files made with its own client ID, properties are limited to 124 bytes, and an update
// may not name a parent folder. It is not proof that the real thing works; see design/google-drive.md.

const problem = (code, reason, message = reason) => ({ status: code, body: JSON.stringify({ error: { code, message, errors: [{ domain: 'global', reason, message }] } }) });
const answer = (x) => ({ status: 200, body: typeof x === 'string' ? x : JSON.stringify(x) });
const bytes = (t) => new TextEncoder().encode(t).length;
const QUERY = /^appProperties has \{ key='(\w+)' and value='(\w+)' \} and trashed = false$/;

export class FakeGoogle {
  constructor() { this.now = 1_800_000_000_000; this.files = []; this.tokens = new Map(); this.granted = new Set(); this.log = []; this.pageSize = 3; this.fault = null; this.n = 0; }

  /** A token as Google’s window would hand it out. */
  issue(email, client = 'game') { const token = `token-${++this.n}`; this.tokens.set(token, { email, client, until: this.now + 3599_000 }); return token; }

  /** The part of google.accounts.oauth2 the game uses. person.next() decides what the player does in the window. */
  oauth2(person) {
    return {
      initTokenClient: (config) => ({
        requestAccessToken: (more = {}) => {
          if (!config.scope || !config.client_id) throw new Error('missing configuration');
          this.log.push({ window: { ...more } });
          const act = person.next(more);
          if (act === 'wait') return;
          queueMicrotask(() => {
            if (act === 'popup_closed' || act === 'popup_failed_to_open') config.error_callback({ type: act });
            else if (act === 'access_denied') config.callback({ error: 'access_denied' });
            else config.callback({ access_token: this.issue(act), expires_in: 3599, scope: config.scope, token_type: 'Bearer' });
          });
        },
      }),
      hasGrantedAllScopes: (r, scope) => (r.scope ?? '').split(' ').includes(scope),
    };
  }

  /** Answers one request: { method, url, headers, body } -> { status, body }. */
  handle({ method = 'GET', url, headers = {}, body = '' }) {
    this.now += 1000;
    const u = new URL(url);
    const head = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
    this.log.push({ method, path: u.pathname, q: u.searchParams.get('q') });
    if (this.fault) { const f = this.fault; this.fault = null; return problem(...f); }
    const who = this.tokens.get((head.authorization ?? '').replace(/^Bearer /, ''));
    if (!who || who.until < this.now) return problem(401, 'authError', 'Invalid Credentials');
    const mine = this.files.filter((f) => f.owner === who.email && f.client === who.client);
    if (u.pathname === '/drive/v3/about') return u.searchParams.get('fields') ? answer({ user: { emailAddress: who.email } }) : problem(400, 'required');
    const [, upload, id] = /^(\/upload)?\/drive\/v3\/files(?:\/([^/]+))?$/.exec(u.pathname) ?? [];
    const file = id && mine.find((f) => f.id === id);
    if (id && !file) return problem(404, 'notFound', `File not found: ${id}.`);
    if (method === 'GET' && id) return u.searchParams.get('alt') === 'media' ? answer(file.content) : answer(this.show(file));
    if (method === 'GET') return this.list(u.searchParams, mine);
    let meta; let content = null;
    if (upload) {
      if (u.searchParams.get('uploadType') !== 'multipart') return problem(400, 'badRequest');
      const edge = /^multipart\/related; boundary=(\S+)$/.exec(head['content-type'] ?? '')?.[1];
      const parts = edge && body.split(`--${edge}`);
      if (!parts || parts.length !== 4 || parts[0] !== '' || parts[3] !== '--') return problem(400, 'badContent', 'Malformed multipart body.');
      const [first, second] = parts.slice(1, 3).map((p) => { const i = p.indexOf('\r\n\r\n'); return { type: /Content-Type: ([^;\r]+)/.exec(p.slice(0, i))[1], text: p.slice(i + 4, -2) }; });
      if (first.type !== 'application/json') return problem(400, 'badContent');
      meta = JSON.parse(first.text); content = second.text;
    } else meta = JSON.parse(body);
    const props = Object.entries(meta.appProperties ?? {});
    if (props.length > 30 || props.some(([k, v]) => typeof v !== 'string' || bytes(k + v) > 124)) return problem(403, 'propertyLimit', 'The property is too long.');
    if (method === 'PATCH') {
      if (meta.parents) return problem(403, 'fieldNotWritable', 'The parents field is not directly writable in update requests.');
      Object.assign(file, meta, { appProperties: { ...file.appProperties, ...meta.appProperties }, modifiedTime: this.stamp() }, content === null ? {} : { content });
      return answer({ id: file.id });
    }
    if (meta.parents && !mine.some((f) => f.id === meta.parents[0] && !f.trashed)) return problem(404, 'notFound', 'Parent not found.');
    const made = { ...meta, id: `file${++this.n}`, owner: who.email, client: who.client, content: content ?? '', createdTime: this.stamp(), modifiedTime: this.stamp(), trashed: false };
    this.files.push(made);
    return answer({ id: made.id });
  }

  list(p, mine) {
    const m = QUERY.exec(p.get('q') ?? '');
    if (!m || p.get('orderBy') !== 'modifiedTime desc') return problem(400, 'invalid', 'Invalid Value');
    const all = mine.filter((f) => !f.trashed && f.appProperties?.[m[1]] === m[2]).sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
    const from = Number(p.get('pageToken') ?? 0); const to = from + this.pageSize;
    return answer({ files: all.slice(from, to).map((f) => this.show(f)), ...(to < all.length ? { nextPageToken: String(to) } : {}) });
  }
  show = ({ id, name, mimeType, modifiedTime, appProperties, content }) => ({ id, name, mimeType, modifiedTime, appProperties, ...(mimeType.includes('folder') ? {} : { size: String(bytes(content)) }) });
  stamp() { return new Date(this.now).toISOString(); }

  /** In place of the browser’s fetch. */
  fetch = async (url, o = {}) => { const r = this.handle({ ...o, url }); return new Response(r.body, { status: r.status }); };
}
