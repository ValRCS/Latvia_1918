// Saving and opening campaigns, as the player sees it: one Save button that remembers where it saves,
// the list of campaigns in Google Drive, and a question before a campaign is replaced.
// The files themselves are made in save.js; Google Drive is spoken to in drive.js.
import { h } from './dom.js';
import { moment } from './format.js';
import { DriveError, makeDrive, validClient } from './drive.js';
import * as Save from './save.js';

const TARGET = 'latvia.save'; // where the Save button saves in this browser: 'drive' or 'file'
const target = (to) => { try { if (to) localStorage.setItem(TARGET, to); return localStorage.getItem(TARGET); } catch { return null; } };

const TROUBLE = {
  popup: 'The browser blocked Google’s window. Allow pop-ups for this page, then try again.',
  closed: 'Google’s window was closed before it had finished.',
  denied: 'Google did not give the game permission to keep files there.',
  script: 'Google’s sign-in could not be loaded. Check your connection. A content blocker can also cause this.',
  offline: 'Google Drive did not answer. Check your connection.',
  again: 'Google wants you to sign in again.',
  busy: 'Google Drive is busy. Try again in a minute.',
  full: 'This Google Drive is full.',
  policy: 'The organisation behind this account does not let the game use Google Drive. Try another account.',
  gone: 'That file is no longer in Google Drive.',
  disabled: 'The game’s owner still has to switch on the Google Drive API for it.',
  unreadable: 'That file is not a campaign this version can open.',
};
const explain = (e) => (e instanceof DriveError ? TROUBLE[e.code] ?? `Google Drive refused: ${e.message}` : `Something went wrong: ${e.message}`);
const SHOWN = 40;

/** app: { s, c, view, render }. put(s) makes a loaded campaign the present one. */
export function makeSaving(app, put) {
  const { view } = app;
  let drive = null;
  let status = {}; // of the last save: { where, words }
  let sheet = {}; // the open Drive sheet: { stage, files, folder, error, retry }
  let run = 0; // only the newest request to Google may change the screen
  let clock = 0;

  const current = () => app.s ?? Save.load(app.c.chapter.id);
  const show = (next) => { sheet = next; view.modal = 'drive'; app.render(); };

  // ---------------------------------------------------------- the Save buttons

  /** A button that saves to one place and says how it went. */
  const button = (where, words, props = {}) => h('button', { type: 'button', ...props, 'data-save': where, 'data-words': words, onclick: () => (where === 'drive' ? toDrive() : toFile()) }, (status.where === where && status.words) || words);
  function say(where, words, forMs = 0) {
    status = { where, words };
    clearTimeout(clock);
    for (const b of document.querySelectorAll('[data-save]')) {
      const text = (b.dataset.save === where && words) || b.dataset.words;
      if (!b.style.minWidth) b.style.minWidth = `${b.offsetWidth}px`; // the row keeps still while the word changes
      if (b.textContent !== text) b.textContent = text;
    }
    if (forMs) clock = setTimeout(() => say(where, null), forMs);
  }

  async function toFile() {
    const s = current();
    Save.exportFile(s, app.s ? app.c : await app.contentOf(s));
    if (view.modal === 'where') { target('file'); view.modal = null; app.render(); }
    say('file', 'Saved', 2000);
  }

  /** Signs in, then works; once more if Google has forgotten the sign-in in the meantime. False if something newer took over. */
  async function withDrive(mine, work, choose = false) {
    for (let last = false; ; last = true) {
      await drive.signIn({ choose: choose && !last });
      if (mine !== run) return false;
      try { await work(); return true; } catch (e) { if (e.code !== 'again' || last) throw e; }
    }
  }

  let sending = false;
  async function toDrive() {
    if (sending) return;
    const s = current();
    // The campaign as it is at this click, whatever the player does while Google thinks.
    const c = app.s ? app.c : await app.contentOf(s);
    const file = { ...Save.card(s, c), text: Save.fileText(s, c) };
    const snapshot = JSON.parse(JSON.stringify(s));
    const mine = ++run;
    say('drive', 'Asking Google…');
    try {
      const done = await withDrive(mine, async () => {
        sending = true;
        say('drive', 'Saving…');
        // The same turn of the same line of play is written over; anything else gets a file of its own.
        try { await drive.put({ ...file, over: (a) => a.turn === String(snapshot.turn) && a.over === String(file.about.over) && Save.goesOnFrom(snapshot, a.campaign, a.trail) }); } finally { sending = false; }
      });
      if (!done) return;
      target('drive');
      say('drive', 'Saved', 2500);
      if (view.modal === 'where' || (view.modal === 'drive' && sheet.saving)) view.modal = null;
      app.render();
    } catch (e) {
      if (e.code === 'superseded') return;
      say('drive', null);
      show({ stage: 'failed', saving: true, error: explain(e) });
    }
  }

  // ---------------------------------------------------------- opening from Drive

  async function ask(stage, work, retry, choose = false) {
    const mine = ++run;
    if (!sending) say('drive', null);
    show({ stage, retry });
    try { await withDrive(mine, () => work(mine), choose); } catch (e) {
      if (e.code === 'superseded' || mine !== run || view.modal !== 'drive') return;
      show({ stage: 'failed', error: explain(e), retry });
    }
  }
  const open = ({ choose = false } = {}) => ask('asking', async (mine) => {
    show({ ...sheet, stage: 'reading' });
    const { files, folder } = await drive.list();
    if (mine === run && view.modal === 'drive') show({ stage: 'list', files, folder });
  }, () => open({ choose }), choose);
  const read = (file, files) => ask('opening', async (mine) => {
    const s = Save.readText(await drive.read(file));
    if (mine !== run || view.modal !== 'drive') return;
    if (!s) throw new DriveError('unreadable');
    target('drive');
    await take(s, (own) => files.some((f) => f.about.campaign === Save.campaignId(own) && f.about.trail === Save.trail(own)));
  }, () => read(file, files));

  /** Makes a loaded campaign the present one, but asks first if that would lose decisions kept nowhere else. */
  let next = null;
  async function take(s, kept = () => false) {
    const chapter = Save.chapterOf(s);
    const own = app.s && Save.chapterOf(app.s) === chapter ? app.s : Save.load(chapter);
    if (!Save.begun(own) || kept(own) || (own.turn <= s.turn && Save.goesOnFrom(s, Save.campaignId(own), Save.trail(own)))) { await put(s); return; }
    next = { s, own };
    view.modal = 'replace';
    app.render();
  }

  // ---------------------------------------------------------- sheets

  const paper = (title, ...body) => h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, title), body);
  const back = (words = 'Back') => h('button', { type: 'button', onclick: app.on.closeModal }, words);
  const primary = (words, onclick) => h('button', { type: 'button', class: 'primary', onclick }, words);

  /** The first time Save is pressed in a browser. */
  const whereSheet = () => paper('Where to save?',
    h('p', {}, 'The Save button will use the same place from now on. The other one stays in the menu.'),
    h('div', { class: 'menu-list' },
      button('drive', 'Google Drive'),
      h('p', { class: 'under' }, 'You can go on from any computer where you are signed in to Google. Google asks for your permission the first time. The game sees only the files it makes itself.'),
      button('file', 'A file on this computer'),
      h('p', { class: 'under' }, 'It goes to your downloads. You carry it to the other computer yourself.')),
    h('div', { class: 'sheet-actions' }, back()));

  const entry = (f) => h('li', {}, h('button', { type: 'button', 'data-file': f.id, onclick: () => read(f, sheet.files) },
    h('strong', {}, f.about.who ?? f.name), h('span', {}, [f.about.when, f.about.over === '1' ? null : f.about.turn && `turn ${f.about.turn}`].filter(Boolean).join(', ')),
    h('small', {}, `${f.about.years ? `Chapter ${f.about.years}. ` : ''}Saved ${moment(f.saved)}`)));

  function driveSheet() {
    const { stage, files, folder, error, retry, saving } = sheet;
    if (stage === 'asking') return paper('Google Drive', h('p', {}, 'Google opens a small window to ask which account to use and whether the game may keep files there. If you do not see one, the browser may have blocked it.'), h('div', { class: 'sheet-actions' }, back(), h('button', { type: 'button', onclick: retry }, 'Open the window again')));
    if (stage === 'reading' || stage === 'opening') return paper('Google Drive', h('p', { role: 'status' }, stage === 'reading' ? 'Looking for your campaigns…' : 'Opening the campaign…'), h('div', { class: 'sheet-actions' }, back()));
    if (stage === 'failed') return paper(saving ? 'Not saved to Google Drive' : 'Google Drive', h('p', { role: 'alert' }, error), saving && h('p', {}, Save.storageWorks ? 'Your campaign is still kept in this browser.' : 'This browser is not keeping campaigns either, so save yours to a file.'),
      h('div', { class: 'sheet-actions' }, back(), saving && button('file', 'Save to a file instead'), saving ? button('drive', 'Try again', { class: 'primary' }) : primary('Try again', retry)));
    const account = drive.account();
    return paper('Open from Google Drive',
      files.length ? h('ul', { class: 'campaigns' }, files.slice(0, SHOWN).map(entry)) : h('p', {}, 'There are no campaigns here yet. Save one to Google Drive, and it will be here on every computer where you sign in to the same account.'),
      files.length > SHOWN && h('p', {}, `These are the newest ${SHOWN} of ${files.length}. The rest are in the folder.`),
      h('p', { class: 'small-print' }, account ? `The Google Drive of ${account}. ` : '', folder && h('a', { href: folder, target: '_blank', rel: 'noopener' }, 'Open the folder'), folder && '. You may rename it or move it inside your other folders, and the game will still find it. ', 'The game sees only the files it made itself. ', h('a', { href: 'privacy.html', target: '_blank', rel: 'noopener' }, 'What the game keeps, and where'), '.'),
      h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: () => open({ choose: true }) }, 'Another account'), h('button', { type: 'button', onclick: stop }, 'Stop using Drive here'), back()));
  }
  function stop() { drive.forget(); target('file'); view.modal = 'menu'; app.render(); }

  function replaceSheet() {
    const { own, s } = next;
    const what = (x) => `${x.leader}, ${Save.reached(x)}`;
    return paper('Replace the campaign in this browser?',
      h('p', {}, h('strong', {}, 'Here now: '), what(own)), h('p', {}, h('strong', {}, 'To be opened: '), what(s)),
      h('p', {}, 'The campaign here has decisions that the other one does not. It will be set aside, and the first screen can bring it back until another one is replaced.'),
      h('div', { class: 'sheet-actions' }, back('Keep it'), keep(own), primary('Replace it', () => { Save.setAside(Save.chapterOf(own), own); return put(s); })));
  }
  async function keepOwn(own) { Save.exportFile(own, await app.contentOf(own)); say('file', 'Saved'); }

  /** For other sheets that are about to replace a campaign. */
  const keep = (own) => h('button', { type: 'button', 'data-save': 'file', 'data-words': 'Save it to a file first', onclick: () => keepOwn(own) }, 'Save it to a file first');

  return {
    keep,
    /** Reads the settings. Without a client ID the game offers files only. */
    async ready(url = './data/drive.json') {
      try {
        const set = await (await fetch(url)).json();
        const clientId = String(set.clientId ?? '').trim();
        if (validClient(clientId)) drive = makeDrive({ clientId, folder: set.folder });
      } catch { /* files only */ }
      if (drive && target() === 'drive') drive.prepare();
    },
    /** The Save button at the top and below dispatches. */
    main(props, long = false) {
      const to = drive ? target() : 'file';
      if (to === 'drive') return button('drive', 'Save to Drive', { ...props, title: 'Save the whole campaign to Google Drive' });
      if (to) return button('file', long ? 'Save to a file' : 'Save', { ...props, title: 'Write the whole campaign to a file, for another browser or computer' });
      return h('button', { type: 'button', ...props, onclick: () => { view.modal = 'where'; app.render(); } }, 'Save');
    },
    /** Both places, spelled out. */
    both: (words, props) => [drive && button('drive', `${words} to Google Drive`, props), button('file', `${words} to a file`, props)],
    /** Null when Drive is not set up. */
    open: () => (drive ? () => open() : null),
    take,
    sheet: () => ({ where: whereSheet, drive: driveSheet, replace: replaceSheet }[view.modal]?.() ?? null),
  };
}
