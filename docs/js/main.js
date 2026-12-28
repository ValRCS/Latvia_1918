// Entry point: the first screen, the menu, and whichever chapter is being played.
// Each chapter brings its own rules, header, desk and sheets (ui/play-1918.js, ui/republic/play.js, ui/thirties/play.js).
import { label } from './engine/calendar.js';
import { openingFrom, resultOf } from './engine/chapters.js';
import { h, $ } from './ui/dom.js';
import { mountMap, cropMap } from './ui/map.js';
import { showBackdrop } from './ui/backdrop.js';
import { againSheet, menuSheet, numbers, oldPaperSheet, restartSheet, rulesSheet } from './ui/sheets.js';
import { moment } from './ui/format.js';
import { makeSaving } from './ui/saving.js';
import { content, contentOf, inThisLanguage } from './ui/library.js';
import { languageSwitch, otherLanguage, preferred, remember, settle, use } from './ui/tongue.js';
import { BUILD, COMMITTED } from './engine/version.js';
import { play as play1918 } from './ui/play-1918.js';
import { play as play1920 } from './ui/republic/play.js';
import { play as play1934 } from './ui/thirties/play.js';
import { reportSheet } from './ui/report.js';
import { broughtSheet } from './ui/brought.js';
import { broughtOver } from './engine/handover.js';
import { keys } from './ui/keys.js';
import { watchForNewer } from './ui/newer.js';
import * as Save from './ui/save.js';
import { language, listing, table, tr } from './engine/language.js';

const BOOKS = { 1918: play1918, 1920: play1920, 1934: play1934 };
const fresh = () => ({ panel: { type: 'tab', id: 'situation' }, note: null, outcome: null, modal: null, confirmEnd: false });
const view = { ...fresh(), party: 'lzs', from: null }; // from: which Latvia was chosen on the first screen, null as long as nobody has chosen
const app = { s: null, c: null, view, on: {}, commit, render, contentOf };
const saving = app.saving = makeSaving(app, resume);
let book = null;
const dialog = () => $('#sheet');
const small = matchMedia('(max-width: 900px)');
const phone = matchMedia('(max-width: 600px)');
const size = () => (phone.matches ? 'phone' : small.matches ? 'small' : 'wide');
const selected = () => (view.panel.type === 'tab' ? null : view.panel.id);
let asked = null; // a new campaign that waits for an answer, because there is an old one
const reset = () => Object.assign(view, fresh(), { picks: null, lines: null });

/** Loads a chapter and puts its map, rules and screens in place. c: its content, if a campaign has rules of its own. */
async function open(id, c = null) {
  c ??= await content(id);
  if (app.c === c) return;
  reset();
  view.from = null;
  put(id, c);
  Save.lastChapter(id);
}
function put(id, c) {
  app.c = c;
  book = BOOKS[id](app);
  app.on = { ...common, ...book.on };
  mountMap($('#map'), c, app.on);
  book.mounted?.();
  cropMap(size());
  document.title = book.title;
}

/** Changes the language without moving anything else: the same page, the same tab, the same half-made budget. */
let changing = false;
async function switchTo(code) {
  if (changing || code === language() || !app.c) return;
  changing = true;
  const before = language();
  try {
    const id = app.c.chapter.id; const { s } = app;
    await use(code);
    remember(code);
    const c = s ? await contentOf(s) : await content(id);
    const told = s && await inThisLanguage(s);
    if (told) { app.s = told.s; app.s.tongue = code; Save.store(app.s); }
    const { picks, lines, open: unfolded } = view;
    put(id, c);
    Object.assign(view, { picks, lines }, unfolded && { open: unfolded });
    // What is on the screen from the last decision is told again as well.
    if (view.outcome && told?.answered) view.outcome = told.answered.out;
    if (view.note && told?.acted) view.note = book.noteOf(told.acted.out, told.acted.x);
    if (s && !told) { view.outcome = null; view.note = null; notice(tr('page.half')); }
    render();
    $(`${dialog().open ? '#sheet ' : ''}[data-language="${phone.matches ? otherLanguage() : code}"]`)?.focus({ preventScroll: true });
  } catch (err) { if (language() !== before) await use(before); console.error(err); } finally { changing = false; }
}
let hush = 0;
function notice(text) {
  const p = $('#notice'); p.textContent = text; p.hidden = false;
  clearTimeout(hush); hush = setTimeout(() => { p.hidden = true; }, 9000);
}

function openPlace(type, id) {
  if (!app.s) return;
  view.panel = { type, id };
  view.note = null;
  if (type === 'country' && !app.s.flags.metAbroad) { app.s.flags.metAbroad = true; Save.store(app.s); } // the hint on the map has done its work
  render();
  if (small.matches) $('#panel').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

const common = {
  tab: (id) => { view.panel = { type: 'tab', id }; view.note = null; render(); },
  region: (id) => openPlace('region', id),
  country: (id) => openPlace('country', id),
  modal: (id) => { view.modal = id; render(); },
  /** Opens an old number of the newspaper. */
  oldPaper: (no) => { view.modal = 'papers'; view.number = no; render(); },
  closeModal: () => { view.modal = null; render(); },
  leave: async () => { app.s = null; await open(app.c.chapter.id); reset(); render(); scrollTo(0, 0); }, // a new campaign has the rules of the day
  newGame() { const { id } = app.c.chapter; Save.setAside(id, app.s ?? undefined); Save.clear(id); common.leave(); },
  /** The campaign that a newer one took the place of, and the newer one in its stead. */
  async bringBack() { const s = Save.bringBack(app.c.chapter.id); if (s) await resume(s); else render(); },
  /** A campaign with older rules: it keeps them, or changes to those of the day. */
  async keepRules() { app.s.begun.offered = (await content(app.c.chapter.id)).print; view.modal = null; commit(); },
  async newRules() { const { s } = app; await open(app.c.chapter.id); app.s = book.resume(s); view.modal = null; commit(); },
  saves: saving.both,
  openDrive: saving.open,
  async importSave(ev) {
    const file = ev.target.files?.[0];
    if (!file) return;
    const s = await Save.importFile(file);
    ev.target.value = '';
    if (!s) { alert(tr('start.thatFileIsNot')); return; }
    await saving.take(s);
  },
  begin(ev) {
    ev.preventDefault();
    const data = new FormData(ev.target);
    const own = Save.load(app.c.chapter.id);
    if (Save.begun(own) && !own.over) { asked = { own, data }; common.modal('again'); } else common.beginNew(data);
  },
  /** The new campaign that was asked for on the first screen. */
  beginAsked() { const { data } = asked; asked = null; common.beginNew(data); },
  beginNew(data) {
    Save.setAside(app.c.chapter.id);
    const seed = `${Date.now()}-${Math.random()}`;
    const party = data.get('party');
    const leader = String(data.get('leader') ?? '').trim().slice(0, 40);
    if (book.choices) app.s = book.begin({ seed, choice: { from: data.get('from'), party: party ?? 'lzs', leader } });
    else if (app.c.start) {
      const P = app.c.scenario.parties[party];
      const own = data.get('from') && data.get('from') !== 'history' ? Save.results().find((r) => r.campaign === data.get('from')) : null;
      app.s = book.begin({ seed, from: own ?? openingFrom(app.c.start, { party, leader: leader || P.defaultLeader, office: P.office }) });
    } else app.s = book.begin({ seed, party, leader });
    reset();
    if (broughtOver(app.s, app.c)) view.modal = 'brought'; // whoever comes with a campaign of their own is told what became of it
    commit();
  },
  /** From the end of one chapter to the first screen of the next, with this campaign chosen. */
  async goOn(s) {
    const r = book.result?.(s) ?? resultOf(s, app.c);
    Save.keepResult(r);
    const next = app.c.chapter.next;
    app.s = null;
    if (!await chapter(next)) return;
    view.from = r.campaign;
    render();
    scrollTo(0, 0);
  },
};

/** Goes on with a campaign, from this browser, a file or Google Drive. */
async function resume(s) {
  const id = Save.chapterOf(s);
  let c;
  try { c = await contentOf(s); } catch (err) { failed(err); return; }
  if (!await chapter(id, c)) return;
  reset();
  // It may have been played in the other language, here or on another computer.
  if ((s.tongue ?? 'en') !== language()) { const again = await inThisLanguage(s); if (again) s = again.s; else notice(tr('page.half')); s.tongue = language(); }
  app.s = book.resume(s);
  const { print } = await content(id);
  if (c.print !== print && !s.over && s.begun?.offered !== print) view.modal = 'rules';
  commit();
  scrollTo(0, 0);
}

/** Opens a chapter, or explains why it cannot. */
async function chapter(id, c) {
  try { await open(id, c); return true; } catch (err) { failed(err); return false; }
}

function commit() {
  app.s.tongue ??= language();
  Save.store(app.s);
  book.keep();
  render();
}

function neighbours() {
  return Object.entries(app.c.countries).map(([id, k]) => h('button', { type: 'button', 'aria-pressed': String(selected() === id), onclick: () => app.on.country(id) }, k.name));
}

// ------------------------------------------------------------ first screen

const STATUS = table('start.status');
function chapterStrip() {
  const now = app.c.chapter.id;
  return h('ol', { class: 'chapters', 'aria-label': tr('start.chapters') }, app.c.chapters.map((x) => {
    const body = [h('span', { class: 'years' }, x.years), h('strong', {}, x.title), h('span', {}, x.blurb), h('span', { class: 'status' }, x.id === now ? tr('start.selected') : STATUS[x.status])];
    return h('li', { class: x.id === now ? 'now' : '' }, x.status === 'playable'
      ? h('button', { type: 'button', 'data-chapter': x.id, 'aria-pressed': String(x.id === now), onclick: async () => { if (await chapter(x.id)) { render(); $(`[data-chapter="${x.id}"]`).focus({ preventScroll: true }); } } }, body)
      : h('div', {}, body));
  }));
}

const card = (name, value, checked, onchange, ...body) => h('label', { class: 'party' }, h('input', { type: 'radio', name, value, checked, onchange }), h('span', { class: 'party-card' }, body));

/** Chapter 2 and later: begin from history, or from a campaign of your own. */
function beginFrom(results) {
  // Whoever has a campaign of their own came to go on with it: the latest one is chosen, until somebody chooses otherwise.
  if (view.from !== 'history' && !results.some((r) => r.campaign === view.from)) view.from = results[0]?.campaign ?? 'history';
  if (!results.length) return h('p', { class: 'start-hint' }, tr('start.youBeginFromThe'));
  const pickFrom = (id) => () => { view.from = id; $('#own-party').hidden = id !== 'history'; $('#leader-field').hidden = id !== 'history'; };
  const name = (id) => app.c.regions[id].name;
  return h('fieldset', { class: 'from' }, h('legend', {}, tr('start.whichLatvia')),
    card('from', 'history', view.from === 'history', pickFrom('history'), h('strong', {}, tr('start.theRealOne')), h('span', {}, tr('start.thePositionOfSeptember'))),
    results.slice(0, 5).map((r) => {
      const gone = Object.entries(r.regions).filter(([, o]) => o === 'RED').map(([k]) => name(k));
      return card('from', r.campaign, view.from === r.campaign, pickFrom(r.campaign), h('strong', {}, tr('start.yours', { leader: r.leader })),
        h('span', {}, `${tr(r.office === 'pm' ? 'start.inOffice' : 'start.inOpposition', { party: app.c.scenario.parties[r.party].name })} ${gone.length ? tr('start.lostTo', { list: listing(gone) }) : tr('start.whole')} ${r.treaty ? '' : tr('start.noTreaty')}`),
        r.score !== null && h('b', {}, tr('start.finished19181920With', { score: r.score })));
    }));
}

/** Chapter 3: the chapter says what there is to choose from, and what else has to be asked. */
function beginWith({ legend, hint, cards }) {
  if (!cards.some((x) => x.id === view.from)) view.from = cards.find((x) => x.own)?.id ?? 'history';
  const ask = (x) => { $('#own-party').hidden = !x.asksParty; $('#leader-field').hidden = !x.asksName; $('#leader').placeholder = x.name ?? app.c.scenario.parties[view.party].defaultLeader; };
  return { asks: cards.find((x) => x.id === view.from), node: h('fieldset', { class: 'from' }, h('legend', {}, legend),
    cards.map((x) => card('from', x.id, view.from === x.id, () => { view.from = x.id; ask(x); }, h('strong', {}, x.title), h('span', {}, x.text), h('b', {}, x.note))), hint && h('p', { class: 'start-hint' }, hint)) };
}

function startScreen() {
  const { c } = app;
  const P = c.scenario.parties;
  const saved = Save.load(c.chapter.id);
  const old = Save.before(c.chapter.id);
  const choose = book.choices && beginWith(book.choices());
  const from = choose ? choose.node : c.start && beginFrom(Save.results());
  const noParty = choose ? !choose.asks.asksParty : c.start && view.from !== 'history';
  const noName = choose ? !choose.asks.asksName : noParty;
  return h('div', { class: 'start' },
    h('div', { class: 'start-title' }, languageSwitch(switchTo), h('h1', {}, book.title), h('p', {}, book.blurb)),
    chapterStrip(),
    saved && h('div', { class: 'resume' },
      h('button', { type: 'button', class: 'primary continue', onclick: () => resume(saved) }, saved.over ? tr('start.seeYourLastCampaign') : tr('start.continue', { leader: saved.leader, when: label(saved.t, saved.span) })),
      saving.both(tr('start.saveIt'), { class: 'quiet' })),
    old && h('p', { class: 'before' }, saved ? tr('start.theOneBeforeIt') : tr('start.yourLastCampaignIs'), h('button', { type: 'button', class: 'link', 'data-action': 'bring-back', onclick: common.bringBack }, `${old.leader}, ${Save.reached(old)}`)),
    h('form', { onsubmit: common.begin }, from,
      h('fieldset', { id: 'own-party', hidden: noParty }, h('legend', {}, tr('start.chooseYourParty')),
        Object.entries(P).map(([id, p]) => card('party', id, id === view.party, () => { view.party = id; $('#leader').placeholder = p.defaultLeader; }, h('strong', {}, p.name), language() !== 'lv' && p.native !== p.name && h('em', { lang: 'lv' }, p.native), h('span', {}, p.blurb), h('b', {}, p.difficulty)))),
      h('div', { class: 'start-row' }, h('label', { class: 'leader', id: 'leader-field', hidden: noName }, tr('start.yourNameInPolitics'), h('input', { id: 'leader', name: 'leader', maxlength: 40, placeholder: choose?.asks.name ?? P[view.party].defaultLeader, autocomplete: 'off' })),
        h('button', { type: 'submit', class: 'primary' }, saved ? tr('start.startANewCampaign') : tr('start.begin')),
        h('button', { type: 'button', onclick: () => common.modal('help') }, tr('start.howToPlay')), h('button', { type: 'button', onclick: () => common.modal('sources') }, tr('start.sources')), h('button', { type: 'button', onclick: () => common.modal('menu') }, tr('start.loadAFile')),
        saving.open() && h('button', { type: 'button', onclick: saving.open() }, tr('start.openFromGoogleDrive')))),
    h('p', { class: 'start-foot' }, book.foot),
    h('footer', { class: 'version' }, tr('start.version', { BUILD }), h('time', { datetime: COMMITTED }, moment(COMMITTED))));
}

// ------------------------------------------------------------ render

function sheet() {
  if (view.modal === 'menu') return ['menu', menuSheet(app.s, app.on)];
  if (view.modal === 'help') return ['help', book.help()];
  if (view.modal === 'sources') return ['sources', book.sources()];
  if (view.modal === 'papers' && numbers(app.s).length) return [`papers-${view.number}`, oldPaperSheet(app.s, app.c, app.on, view.number)];
  if (view.modal === 'report' && app.s) return ['report', reportSheet(app.s, app.c, app.on)];
  if (view.modal === 'brought' && broughtOver(app.s, app.c)) return ['brought', broughtSheet(app.s, app.c, app.on)];
  if (view.modal === 'rules' && app.s) return ['rules', rulesSheet(app.s, app.on)];
  if (view.modal === 'restart') return ['restart', restartSheet(app.on)];
  if (view.modal === 'again' && asked) return ['again', againSheet(asked.own, app.on, saving.keep)];
  const keeping = saving.sheet();
  if (keeping) return [view.modal, keeping];
  return app.s ? book.sheet() : null;
}

/** What to look for after a redraw, so that keyboard and screen-reader users keep their place. */
const MARKS = ['data-language', 'data-offer', 'data-action', 'data-open', 'data-go', 'aria-label'];
function place(root) {
  const el = document.activeElement;
  if (!root.contains(el)) return () => {};
  const m = MARKS.find((k) => el.hasAttribute(k));
  const sel = m && `${el.localName}[${m}="${CSS.escape(el.getAttribute(m))}"]`;
  return () => { const to = sel && root.querySelector(sel); if (to && !to.disabled) to.focus({ preventScroll: true }); else if (root.id === 'sheet') root.focus({ preventScroll: true }); };
}

let shown = null;
function render() {
  const { s, c } = app;
  document.body.classList.toggle('playing', !!s);
  $('#start').hidden = !!s;
  $('#game').hidden = !s;
  $('#backdrop').hidden = !!s;
  if (!s) showBackdrop($('#backdrop'), c);
  $('#start').replaceChildren(...(s ? [] : [startScreen()]));
  if (s) {
    const row = $('.gauges')?.scrollLeft ?? 0; // on a telephone the figures are one row that can be pushed aside
    $('#header').replaceChildren(h('h1', { class: 'unseen' }, book.title), ...book.header());
    $('#header .top').append(languageSwitch(switchTo));
    const figures = $('.gauges');
    if (figures.scrollWidth > figures.clientWidth + 1) { figures.tabIndex = 0; figures.setAttribute('role', 'group'); figures.setAttribute('aria-label', tr('start.figures')); figures.scrollLeft = row; }
    $('#neighbours').replaceChildren(...neighbours());
    const back = place($('#panel'));
    const body = $('#panel .panel-body');
    const keep = body && view.panel.id === $('#panel').dataset.id ? body.scrollTop : 0;
    $('#panel').replaceChildren(book.panel());
    $('#panel').dataset.id = view.panel.id;
    const desk = $('#panel .panel-body');
    if (!desk.querySelector('button, a, summary')) desk.tabIndex = 0; // so that it can be scrolled from the keyboard
    desk.scrollTop = keep;
    $('#footer').replaceChildren(...book.footer());
    const wrap = $('.belt-wrap');
    if (wrap) wrap.scrollLeft = Math.max(0, s.history.length * 39 - wrap.clientWidth / 2);
    book.draw(selected());
    $('#cue').hidden = !!s.flags.metAbroad || s.flags.lastAbroad !== undefined || s.phase !== 'act';
    back();
  }
  const d = dialog();
  const next = sheet();
  if (!next) { if (d.open) d.close(); d.replaceChildren(); shown = null; return; }
  const [key, node] = next;
  const back = place(d);
  const top = d.scrollTop;
  d.className = node.classList[0] + (node.classList.contains('talks') ? ' wide' : '');
  // The menu cannot be reached behind a dispatch, so saving is offered below it.
  const tools = s && !view.modal && s.phase !== 'over' && h('div', { class: 'sheet-tools' }, saving.main({}, true), h('button', { type: 'button', onclick: () => app.on.modal('menu') }, tr('start.menu')));
  d.replaceChildren(...[node, tools, languageSwitch(switchTo, true)].filter(Boolean));
  if (!d.open) d.showModal();
  if (shown !== key) { d.scrollTop = 0; shown = key; d.focus(); } else { d.scrollTop = top; back(); }
}

function failed(err) {
  document.body.classList.remove('playing');
  $('#game').hidden = true;
  $('#start').hidden = false;
  $('#start').replaceChildren(h('div', { class: 'start' }, h('h1', {}, tr('start.theGameCouldNot')), h('p', {}, location.protocol === 'file:' ? tr('start.openItThroughA') : tr('start.checkYourConnectionAnd')), h('p', { class: 'small' }, String(err.message ?? err))));
}

async function start() {
  await use(preferred()); settle();
  await saving.ready();
  const wanted = new URLSearchParams(location.search).get('chapter') ?? Save.lastChapter();
  if (!await chapter(wanted in BOOKS ? wanted : '1918')) return;
  for (const q of [small, phone]) q.addEventListener('change', () => { cropMap(size()); if (app.s) book.draw(selected()); });
  // Dispatches and the newspaper must be dealt with; only optional sheets close on Escape.
  dialog().addEventListener('cancel', (e) => { e.preventDefault(); if (view.modal) app.on.closeModal(); else if (view.outcome) app.on.closeOutcome(); });
  document.addEventListener('keydown', keys({ swap: () => switchTo(otherLanguage()), sheet: dialog, goOn: () => !view.modal && (!!view.outcome || app.s?.phase === 'paper') }));
  watchForNewer($('#newer'));
  render();
}
start();
