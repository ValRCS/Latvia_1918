// Saving and opening campaigns, as the player sees it: one Save button that remembers where it saves,
// the list of campaigns in Google Drive, and a question before a campaign is replaced.
// The files themselves are made in save.js; Google Drive is spoken to in drive.js.
import { h } from './dom.js';
import { moment } from './format.js';
import { DriveError, makeDrive, validClient } from './drive.js';
import * as Save from './save.js';
import { table, tr } from '../engine/language.js';

const TARGET = 'latvia.save'; // where the Save button saves in this browser: 'drive' or 'file'
const target = (to) => { try { if (to) localStorage.setItem(TARGET, to); return localStorage.getItem(TARGET); } catch { return null; } };

const TROUBLE = table('saving.trouble');
const explain = (e) => (e instanceof DriveError ? TROUBLE[e.code] ?? tr('saving.googleDriveRefused', { message: e.message }) : tr('saving.somethingWentWrong', { message: e.message }));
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
    say('file', tr('saving.saved'), 2000);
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
    say('drive', tr('saving.askingGoogle'));
    try {
      const done = await withDrive(mine, async () => {
        sending = true;
        say('drive', 'Saving…');
        // The same turn of the same line of play is written over; anything else gets a file of its own.
        try { await drive.put({ ...file, over: (a) => a.turn === String(snapshot.turn) && a.over === String(file.about.over) && Save.goesOnFrom(snapshot, a.campaign, a.trail) }); } finally { sending = false; }
      });
      if (!done) return;
      target('drive');
      say('drive', tr('saving.saved'), 2500);
      if (view.modal === 'where' || (view.modal === 'drive' && sheet.saving)) view.modal = null;
      app.render();
    } catch (e) {
      if (e.code === 'superseded') return;
      say('drive', null);
      show({ stage: 'failed', saving: true, error: e });
    }
  }

  // ---------------------------------------------------------- opening from Drive

  async function ask(stage, work, retry, choose = false) {
    const mine = ++run;
    if (!sending) say('drive', null);
    show({ stage, retry });
    try { await withDrive(mine, () => work(mine), choose); } catch (e) {
      if (e.code === 'superseded' || mine !== run || view.modal !== 'drive') return;
      show({ stage: 'failed', error: e, retry });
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
  const back = (words = tr('saving.back')) => h('button', { type: 'button', onclick: app.on.closeModal }, words);
  const primary = (words, onclick) => h('button', { type: 'button', class: 'primary', onclick }, words);

  /** The first time Save is pressed in a browser. */
  const whereSheet = () => paper(tr('saving.whereToSave'),
    h('p', {}, tr('saving.theSaveButtonWill')),
    h('div', { class: 'menu-list' },
      button('drive', tr('saving.googleDrive')),
      h('p', { class: 'under' }, tr('saving.youCanGoOn')),
      button('file', tr('saving.aFileOnThis')),
      h('p', { class: 'under' }, tr('saving.itGoesToYour'))),
    h('div', { class: 'sheet-actions' }, back()));

  const entry = (f) => h('li', {}, h('button', { type: 'button', 'data-file': f.id, onclick: () => read(f, sheet.files) },
    h('strong', {}, f.about.who ?? f.name), h('span', {}, [Save.reachedBy(f.about), f.about.over === '1' ? null : f.about.turn && tr('saving.turn', { turn: f.about.turn })].filter(Boolean).join(', ')),
    h('small', {}, tr('saving.saved2', { x: f.about.years ? tr('saving.chapter', { years: f.about.years }) : '', when: moment(f.saved) }))));

  function driveSheet() {
    const { stage, files, folder, error, retry, saving } = sheet;
    if (stage === 'asking') return paper(tr('saving.googleDrive'), h('p', {}, tr('saving.googleOpensASmall')), h('div', { class: 'sheet-actions' }, back(), h('button', { type: 'button', onclick: retry }, tr('saving.openTheWindowAgain'))));
    if (stage === 'reading' || stage === 'opening') return paper(tr('saving.googleDrive'), h('p', { role: 'status' }, stage === 'reading' ? tr('saving.lookingForYourCampaigns') : tr('saving.openingTheCampaign')), h('div', { class: 'sheet-actions' }, back()));
    if (stage === 'failed') return paper(saving ? tr('saving.notSavedToGoogle') : tr('saving.googleDrive'), h('p', { role: 'alert' }, explain(error)), saving && h('p', {}, Save.storageWorks ? tr('saving.yourCampaignIsStill') : tr('saving.thisBrowserIsNot')),
      h('div', { class: 'sheet-actions' }, back(), saving && button('file', tr('saving.saveToAFile')), saving ? button('drive', tr('saving.tryAgain'), { class: 'primary' }) : primary(tr('saving.tryAgain'), retry)));
    const account = drive.account();
    return paper(tr('saving.openFromGoogleDrive'),
      files.length ? h('ul', { class: 'campaigns' }, files.slice(0, SHOWN).map(entry)) : h('p', {}, tr('saving.thereAreNoCampaigns')),
      files.length > SHOWN && h('p', {}, tr('saving.theseAreTheNewest', { SHOWN, length: files.length })),
      h('p', { class: 'small-print' }, account ? tr('saving.theGoogleDriveOf', { account }) : '', folder && h('a', { href: folder, target: '_blank', rel: 'noopener' }, tr('saving.openTheFolder')), folder && tr('saving.youMayRenameIt'), tr('saving.theGameSeesOnly'), h('a', { href: tr('saving.privacyPage'), target: '_blank', rel: 'noopener' }, tr('saving.whatTheGameKeeps')), '.'),
      h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: () => open({ choose: true }) }, tr('saving.anotherAccount')), h('button', { type: 'button', onclick: stop }, tr('saving.stopUsingDriveHere')), back()));
  }
  function stop() { drive.forget(); target('file'); view.modal = 'menu'; app.render(); }

  function replaceSheet() {
    const { own, s } = next;
    const what = (x) => `${x.leader}, ${Save.reached(x)}`;
    return paper(tr('saving.replaceTheCampaignIn'),
      h('p', {}, h('strong', {}, tr('saving.hereNow')), what(own)), h('p', {}, h('strong', {}, tr('saving.toBeOpened')), what(s)),
      h('p', {}, tr('saving.theCampaignHereHas')),
      h('div', { class: 'sheet-actions' }, back(tr('saving.keepIt')), keep(own), primary(tr('saving.replaceIt'), () => { Save.setAside(Save.chapterOf(own), own); return put(s); })));
  }
  async function keepOwn(own) { Save.exportFile(own, await app.contentOf(own)); say('file', tr('saving.saved')); }

  /** For other sheets that are about to replace a campaign. */
  const keep = (own) => h('button', { type: 'button', 'data-save': 'file', 'data-words': 'Save it to a file first', onclick: () => keepOwn(own) }, tr('saving.saveItToA'));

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
      if (to === 'drive') return button('drive', tr('saving.saveToDrive'), { ...props, title: tr('saving.saveTheWholeCampaign') });
      if (to) return button('file', long ? tr('saving.saveToAFile2') : tr('saving.save'), { ...props, title: tr('saving.writeTheWholeCampaign') });
      return h('button', { type: 'button', ...props, onclick: () => { view.modal = 'where'; app.render(); } }, tr('saving.save'));
    },
    /** Both places, spelled out. */
    both: (words, props) => [drive && button('drive', tr('saving.toGoogleDrive', { words }), props), button('file', tr('saving.toAFile', { words }), props)],
    /** Null when Drive is not set up. */
    open: () => (drive ? () => open() : null),
    take,
    sheet: () => ({ where: whereSheet, drive: driveSheet, replace: replaceSheet }[view.modal]?.() ?? null),
  };
}
