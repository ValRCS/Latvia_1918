// Chapter 1 on screen: the header, the footer and what opens on top of the map.
import * as G from '../engine/turn.js';
import { label, parseMonth } from '../engine/calendar.js';
import { monthlyBalance } from '../engine/economy.js';
import { continuation, resultOf } from '../engine/chapters.js';
import { h, $ } from './dom.js';
import { drawMap } from './map.js';
import { renderPanel } from './panels.js';
import { belt } from './belt.js';
import { eventSheet, outcomeSheet, paperSheet, endingSheet, helpSheet, sourcesSheet } from './sheets.js';
import { men, signed } from './format.js';
import * as Save from './save.js';

export function gauge(name, value, fraction, title, tone, trend) {
  return h('div', { class: `gauge ${tone ?? ''}`, title }, h('span', { class: 'g-name' }, name), h('span', { class: 'g-value' }, value, trend && h('small', { class: trend.startsWith('−') ? 'down' : 'up' }, trend)), h('span', { class: 'g-bar' }, h('i', { style: { width: `${Math.max(2, Math.min(100, fraction * 100))}%` } })));
}
/** Your position, under the date on a telephone. There is room for one half of a long one. */
export const position = (role) => h('span', { class: 'role', title: role }, role.length > 34 ? role.split(',')[0] : role);
export function tokens(s, most) {
  return h('div', { class: 'tokens', role: 'img', 'aria-label': `${s.ap} decisions left`, title: 'Shared by everything you do, at home and abroad' }, Array.from({ length: Math.max(most, s.ap) }, (_, i) => h('i', { class: i < s.ap ? 'full' : '' })), h('span', {}, `${s.ap} ${s.ap === 1 ? 'decision' : 'decisions'} left`));
}

export const menuButtons = (app) => h('div', { class: 'menu-btns' }, app.saving.main({ class: 'menu-btn' }), h('button', { type: 'button', class: 'menu-btn', onclick: () => app.on.modal('menu') }, 'Menu'));

/** app: { s, c, view, commit(), render() }, shared with the shell in main.js. */
export function play(app) {
  const { view } = app;
  const situation = { type: 'tab', id: 'situation' };
  const on = {
    act(id, region) {
      const out = G.act(app.s, app.c, id, region);
      view.note = { title: out.action.label, text: out.text, deltas: out.deltas, won: out.won };
      view.confirmEnd = false;
      app.commit();
      $('#panel .panel-body')?.scrollTo({ top: 0 });
    },
    focus: (id) => { G.setFocus(app.s, id); app.commit(); },
    cancelOffensive: () => { G.cancelOffensive(app.s, app.c); view.note = null; app.commit(); },
    decide(id) { view.outcome = G.decide(app.s, app.c, id); app.commit(); },
    respond(stance, id) { view.outcome = G.respond(app.s, app.c, stance, id); app.commit(); },
    closeOutcome() { view.outcome = null; view.note = null; if (app.s.phase === 'act') view.panel = situation; app.render(); },
    endTurn() {
      if (app.s.phase !== 'act') return;
      if (app.s.ap > 0 && !view.confirmEnd) { view.confirmEnd = true; app.render(); $('#end-turn').focus(); return; }
      view.confirmEnd = false;
      view.note = null;
      G.endTurn(app.s, app.c);
      app.commit();
    },
    closePaper() { G.closePaper(app.s, app.c); view.panel = situation; app.commit(); },
  };

  function header() {
    const { s, c } = app;
    const st = s.stats; const b = monthlyBalance(s, c);
    const low = (x, bad = 25) => (x < bad ? 'low' : '');
    const pm = s.office === 'pm';
    const role = pm ? `Minister President, ${s.seat === 'saratov' ? 'aboard the Saratov' : `in ${c.seats[s.seat].name}`}` : 'Leader of the opposition';
    return [
      h('div', { class: 'top' },
        h('div', { class: 'date' }, h('strong', {}, label(s.t, s.span)), h('span', { class: G.inCrisis(s) ? 'crisis' : 'calm' }, G.inCrisis(s) ? 'Crisis: monthly turns' : 'Calm: quarterly turns'), position(role)),
        h('div', { class: 'office' }, h('strong', {}, `${s.leader}, ${c.scenario.parties[s.party].abbr}`), h('span', {}, role)),
        tokens(s, G.maxActions(s)),
        menuButtons(app)),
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
    const { s, c } = app;
    const total = parseMonth('1920-03') - parseMonth(c.scenario.start) + 2;
    return [belt(s, total, undefined, app.on), h('button', { type: 'button', id: 'end-turn', class: `primary end ${view.confirmEnd ? 'confirm' : ''}`, disabled: s.phase !== 'act', onclick: on.endTurn },
      view.confirmEnd ? `End with ${s.ap} unused?` : s.span > 1 ? 'End quarter' : 'End month')];
  }

  function sheet() {
    const { s, c } = app;
    if (view.outcome) return [`outcome-${view.outcome.event.id}-${s.turn}`, outcomeSheet(s, c, view.outcome, app.on)];
    if (s.phase === 'event' && s.queue.length) return [`event-${s.queue[0]}-${s.turn}`, eventSheet(s, c, app.on, G)];
    if (s.phase === 'paper') return [`paper-${s.turn}`, paperSheet(s, c, app.on)];
    if (s.phase === 'over') return ['ending', endingSheet(s, c, app.on)];
    return null;
  }

  return {
    on, header, footer, sheet,
    panel: () => renderPanel(app.s, app.c, view, app.on),
    draw: (selected) => drawMap(app.s, app.c, selected),
    help: () => helpSheet(app.on), sources: () => sourcesSheet(app.on),
    begin: (data) => G.newGame(app.c, data),
    resume: (s) => G.resume(s, app.c),
    keep() { if (app.s.over && continuation(app.s, app.c).ok) Save.keepResult(resultOf(app.s, app.c)); },
    title: 'Latvia 1918',
    blurb: 'You have a flag, a borrowed theatre and a few hundred men. Every army in the region is passing through. Last until the peace treaty.',
    foot: 'November 1918 to August 1920, about 18 turns, 30 to 45 minutes.',
  };
}
