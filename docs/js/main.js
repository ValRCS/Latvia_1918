// Entry point: loads the content, keeps the current campaign, and redraws the screen.
import { loadContent } from './engine/content.js';
import * as G from './engine/turn.js';
import { label, parseMonth } from './engine/calendar.js';
import { monthlyBalance } from './engine/economy.js';
import { h, $ } from './ui/dom.js';
import { mountMap, drawMap, cropMap } from './ui/map.js';
import { renderPanel } from './ui/panels.js';
import { belt } from './ui/belt.js';
import { continuation, resultOf } from './engine/chapters.js';
import { eventSheet, outcomeSheet, paperSheet, endingSheet, helpSheet, sourcesSheet, menuSheet, restartSheet } from './ui/sheets.js';
import { men, signed } from './ui/format.js';
import * as Save from './ui/save.js';

let c = null;
let s = null;
const view = { panel: { type: 'tab', id: 'situation' }, note: null, outcome: null, modal: null, confirmEnd: false, party: 'lzs', leader: '' };
const dialog = () => $('#sheet');

const selected = () => (view.panel.type === 'tab' ? null : view.panel.id);
function openPlace(type, id) {
  if (!s) return;
  view.panel = { type, id };
  view.note = null;
  if (type === 'country' && !s.flags.metAbroad) { s.flags.metAbroad = true; Save.store(s); } // the hint on the map has done its work
  render();
  if (matchMedia('(max-width: 900px)').matches) $('#panel').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

const on = {
  tab: (id) => { view.panel = { type: 'tab', id }; view.note = null; render(); },
  region: (id) => openPlace('region', id),
  country: (id) => openPlace('country', id),
  act(id, region) {
    const out = G.act(s, c, id, region);
    view.note = { title: out.action.label, text: out.text, deltas: out.deltas, won: out.won };
    view.confirmEnd = false;
    commit();
    $('#panel .panel-body')?.scrollTo({ top: 0 });
  },
  focus: (id) => { G.setFocus(s, id); commit(); },
  cancelOffensive: () => { G.cancelOffensive(s, c); view.note = null; commit(); },
  decide(id) { view.outcome = G.decide(s, c, id); commit(); },
  respond(stance, id) { view.outcome = G.respond(s, c, stance, id); commit(); },
  closeOutcome() { view.outcome = null; view.note = null; if (s.phase === 'act') view.panel = { type: 'tab', id: 'situation' }; render(); },
  endTurn() {
    if (s.phase !== 'act') return;
    if (s.ap > 0 && !view.confirmEnd) { view.confirmEnd = true; render(); $('#end-turn').focus(); return; }
    view.confirmEnd = false;
    view.note = null;
    G.endTurn(s, c);
    commit();
  },
  closePaper() { G.closePaper(s, c); view.panel = { type: 'tab', id: 'situation' }; commit(); },
  modal: (id) => { view.modal = id; render(); },
  closeModal: () => { view.modal = null; render(); },
  newGame() { Save.clear(); s = null; Object.assign(view, { modal: null, outcome: null, note: null, confirmEnd: false, panel: { type: 'tab', id: 'situation' } }); render(); },
  exportSave: () => Save.exportFile(s),
  async importSave(ev) {
    const file = ev.target.files?.[0];
    if (!file) return;
    const loaded = await Save.importFile(file);
    if (!loaded) { ev.target.value = ''; alert('That file is not a campaign this version can open.'); return; }
    s = loaded; Object.assign(view, { modal: null, outcome: null, note: null }); commit();
  },
  begin(ev) {
    ev.preventDefault();
    const data = new FormData(ev.target);
    s = G.newGame(c, { party: data.get('party'), leader: String(data.get('leader') ?? '').slice(0, 40), seed: `${Date.now()}-${Math.random()}` });
    Object.assign(view, { panel: { type: 'tab', id: 'situation' }, note: null, outcome: null, modal: null });
    commit();
  },
};

function commit() {
  Save.store(s);
  if (s.over && continuation(s, c).ok) Save.keepResult(resultOf(s, c));
  render();
}

// ------------------------------------------------------------ frame

function gauge(name, value, fraction, title, tone, trend) {
  return h('div', { class: `gauge ${tone ?? ''}`, title }, h('span', { class: 'g-name' }, name), h('span', { class: 'g-value' }, value, trend && h('small', { class: trend.startsWith('−') ? 'down' : 'up' }, trend)), h('span', { class: 'g-bar' }, h('i', { style: { width: `${Math.max(2, Math.min(100, fraction * 100))}%` } })));
}

function header() {
  const st = s.stats; const b = monthlyBalance(s, c);
  const low = (x, bad = 25) => (x < bad ? 'low' : '');
  const pm = s.office === 'pm';
  return [
    h('div', { class: 'top' },
      h('div', { class: 'date' }, h('strong', {}, label(s.t, s.span)), h('span', { class: G.inCrisis(s) ? 'crisis' : 'calm' }, G.inCrisis(s) ? 'Crisis: monthly turns' : 'Calm: quarterly turns')),
      h('div', { class: 'office' }, h('strong', {}, `${s.leader}, ${c.scenario.parties[s.party].abbr}`), h('span', {}, pm ? `Minister President, ${s.seat === 'saratov' ? 'aboard the Saratov' : `in ${c.seats[s.seat].name}`}` : 'Leader of the opposition')),
      h('div', { class: 'tokens', role: 'img', 'aria-label': `${s.ap} decisions left`, title: 'Shared by everything you do: the army, other countries, home affairs and politics' }, Array.from({ length: Math.max(G.maxActions(s), s.ap) }, (_, i) => h('i', { class: i < s.ap ? 'full' : '' })), h('span', {}, `${s.ap} ${s.ap === 1 ? 'decision' : 'decisions'} left`)),
      h('button', { type: 'button', class: 'menu-btn', onclick: () => on.modal('menu') }, 'Menu')),
    h('div', { class: 'gauges' },
      gauge('Army', men(st.men), st.men / 40, 'Men under arms'),
      gauge('Rifles', men(st.arms), st.arms / Math.max(st.men, 1), 'Men who can be armed', st.arms < st.men * 0.75 ? 'low' : ''),
      gauge('Morale', Math.round(st.morale), st.morale / 100, 'Fighting spirit', low(st.morale, 30)),
      gauge('Treasury', `${st.treasury.toFixed(0)} m`, st.treasury / 50, 'Million roubles', st.treasury + b.net < 0 ? 'low' : '', signed(b.net, 1)),
      gauge('Food', Math.round(st.food), st.food / 100, 'Stores of grain and flour', low(st.food, 22), signed(b.food, 1)),
      gauge('Public mood', Math.round(st.people), st.people / 100, 'How the country feels about its government', low(st.people, 28)),
      gauge(pm ? 'Council' : 'Cabinet’s majority', Math.round(st.conf), st.conf / 100, pm ? 'The People’s Council’s confidence in you' : 'The People’s Council’s confidence in the cabinet', pm ? low(st.conf, 32) : ''),
      gauge('Your party', Math.round(st.party), st.party / 60, 'Support for your party', low(st.party, 10)),
      gauge('Standing', Math.round(st.recog), st.recog / 100, 'How seriously other countries take Latvia')),
  ];
}

function footer() {
  const total = parseMonth('1920-03') - parseMonth(c.scenario.start) + 2;
  const ready = s.phase === 'act';
  return [belt(s, c, total), h('button', { type: 'button', id: 'end-turn', class: `primary end ${view.confirmEnd ? 'confirm' : ''}`, disabled: !ready, onclick: on.endTurn },
    view.confirmEnd ? `End with ${s.ap} unused?` : s.span > 1 ? 'End quarter' : 'End month')];
}

function neighbours() {
  return Object.entries(c.countries).map(([id, k]) => h('button', { type: 'button', 'aria-pressed': String(selected() === id), onclick: () => on.country(id) }, k.name));
}

// ------------------------------------------------------------ start screen

function startScreen() {
  const P = c.scenario.parties;
  const saved = Save.load();
  const kept = Save.results().length;
  return h('div', { class: 'start' },
    h('div', { class: 'start-title' }, h('h1', {}, 'Latvia 1918'), h('p', {}, 'You have a flag, a borrowed theatre and a few hundred men. Every army in the region is passing through. Last until the peace treaty.')),
    h('ol', { class: 'chapters', 'aria-label': 'Chapters' }, c.chapters.map((x) => h('li', { class: x.id === c.chapter.id ? 'now' : '' }, h('span', { class: 'years' }, x.years), h('strong', {}, x.title), h('span', {}, x.status === 'playable' ? 'Playable now' : x.status === 'building' ? 'In preparation' : 'Planned')))),
    saved && h('button', { type: 'button', class: 'primary continue', onclick: () => { s = saved; commit(); } }, saved.over ? 'See your last campaign' : `Continue: ${saved.leader}, ${label(saved.t, saved.span)}`),
    h('form', { onsubmit: on.begin },
      h('fieldset', {}, h('legend', {}, 'Choose your party'),
        Object.entries(P).map(([id, p]) => h('label', { class: 'party' }, h('input', { type: 'radio', name: 'party', value: id, checked: id === view.party, onchange: () => { view.party = id; $('#leader').placeholder = p.defaultLeader; } }),
          h('span', { class: 'party-card' }, h('strong', {}, p.name), h('em', { lang: 'lv' }, p.native), h('span', {}, p.blurb), h('b', {}, p.difficulty))))),
      h('div', { class: 'start-row' }, h('label', { class: 'leader' }, 'Your name in politics', h('input', { id: 'leader', name: 'leader', maxlength: 40, placeholder: P[view.party].defaultLeader, autocomplete: 'off' })),
        h('button', { type: 'submit', class: 'primary' }, saved ? 'Start a new campaign' : 'Begin'),
        h('button', { type: 'button', onclick: () => on.modal('help') }, 'How to play'), h('button', { type: 'button', onclick: () => on.modal('sources') }, 'Sources'))),
    h('p', { class: 'start-foot' }, 'November 1918 to August 1920, about 18 turns, 30 to 45 minutes. Starting a new campaign replaces the one in progress.',
      kept > 0 && ` ${kept === 1 ? 'One finished campaign is' : `${kept} finished campaigns are`} kept in this browser for the next chapter.`));
}

// ------------------------------------------------------------ render

function sheet() {
  if (view.modal === 'menu') return ['menu', menuSheet(s, on)];
  if (view.modal === 'help') return ['help', helpSheet(c, on)];
  if (view.modal === 'sources') return ['sources', sourcesSheet(c, on)];
  if (view.modal === 'restart') return ['restart', restartSheet(on)];
  if (!s) return null;
  if (view.outcome) return [`outcome-${view.outcome.event.id}-${s.turn}`, outcomeSheet(s, c, view.outcome, on)];
  if (s.phase === 'event' && s.queue.length) return [`event-${s.queue[0]}-${s.turn}`, eventSheet(s, c, on)];
  if (s.phase === 'paper') return [`paper-${s.turn}`, paperSheet(s, c, on)];
  if (s.phase === 'over') return ['ending', endingSheet(s, c, on)];
  return null;
}

let shown = null;
function render() {
  document.body.classList.toggle('playing', !!s);
  $('#start').hidden = !!s;
  $('#game').hidden = !s;
  $('#start').replaceChildren(...(s ? [] : [startScreen()]));
  if (s) {
    $('#header').replaceChildren(...header());
    $('#neighbours').replaceChildren(...neighbours());
    const body = $('#panel .panel-body');
    const keep = body && view.panel.id === $('#panel').dataset.id ? body.scrollTop : 0;
    $('#panel').replaceChildren(renderPanel(s, c, view, on));
    $('#panel').dataset.id = view.panel.id;
    $('#panel .panel-body').scrollTop = keep;
    $('#footer').replaceChildren(...footer());
    const wrap = $('.belt-wrap');
    if (wrap) wrap.scrollLeft = Math.max(0, s.history.length * 39 - wrap.clientWidth / 2);
    drawMap(s, c, selected());
    $('#cue').hidden = !!s.flags.metAbroad || s.flags.lastAbroad !== undefined || s.phase !== 'act';
  }
  const d = dialog();
  const next = sheet();
  if (!next) { if (d.open) d.close(); d.replaceChildren(); shown = null; return; }
  const [key, node] = next;
  d.className = node.classList[0];
  d.replaceChildren(node);
  if (!d.open) d.showModal();
  if (shown !== key) { d.scrollTop = 0; shown = key; d.focus(); }
}

async function start() {
  try {
    c = await loadContent();
  } catch (err) {
    $('#start').replaceChildren(h('div', { class: 'start' }, h('h1', {}, 'The game could not load'), h('p', {}, location.protocol === 'file:' ? 'Open it through a web server, not directly from disk. In the project folder run “npm start”.' : 'Check your connection and reload the page.'), h('p', { class: 'small' }, String(err.message ?? err))));
    return;
  }
  mountMap($('#map'), c, on);
  const mq = matchMedia('(max-width: 900px)');
  const crop = () => { cropMap(mq.matches); if (s) drawMap(s, c, selected()); };
  mq.addEventListener('change', crop);
  crop();
  // Dispatches and the newspaper must be dealt with; only optional sheets close on Escape.
  dialog().addEventListener('cancel', (e) => { e.preventDefault(); if (view.modal) on.closeModal(); else if (view.outcome) on.closeOutcome(); });
  render();
}
start();
