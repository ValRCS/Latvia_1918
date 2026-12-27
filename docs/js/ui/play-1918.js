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
import { count, tr } from '../engine/language.js';
import * as Save from './save.js';

/** The title of a figure that runs from 0 to 100. */
export const ofHundred = (title) => tr('brought.ofHundred', { title: /[.?!…”]$/.test(title) ? title : `${title}.` });
/** unit: what the figure is out of, where there is room for it. The title says it in any case. */
export function gauge(name, value, fraction, title, tone, trend, unit) {
  return h('div', { class: `gauge ${tone ?? ''}`, title }, h('span', { class: 'g-name' }, name), h('span', { class: 'g-value' }, value, unit && h('span', { class: 'unit' }, unit), trend && h('small', { class: trend.startsWith('−') ? 'down' : 'up' }, trend)), h('span', { class: 'g-bar' }, h('i', { style: { width: `${Math.max(2, Math.min(100, fraction * 100))}%` } })));
}
/** Your position, under the date on a telephone. There is room for one half of a long one. */
export const position = (role) => h('span', { class: 'role', title: role }, role.length > 34 ? role.split(',')[0] : role);
export function tokens(s, most) {
  return h('div', { class: 'tokens', role: 'img', 'aria-label': count('left', s.ap), title: tr('war.sharedByEverythingYou') }, Array.from({ length: Math.max(most, s.ap) }, (_, i) => h('i', { class: i < s.ap ? 'full' : '' })), h('span', {}, count('left', s.ap)));
}

export const menuButtons = (app) => h('div', { class: 'menu-btns' }, app.saving.main({ class: 'menu-btn' }), h('button', { type: 'button', class: 'menu-btn', onclick: () => app.on.modal('menu') }, tr('war.menu')));

/** app: { s, c, view, commit(), render() }, shared with the shell in main.js. */
export function play(app) {
  const { view } = app;
  const situation = { type: 'tab', id: 'situation' };
  Object.assign(view, { open: new Set() }); // the explanations that are unfolded
  /** What came of a decision, as it stands at the top of the desk. */
  const noteOf = (out) => ({ title: out.action.label, text: out.text, deltas: out.deltas, won: out.won });
  const on = {
    act(id, region) {
      const out = G.act(app.s, app.c, id, region);
      view.note = noteOf(out);
      view.confirmEnd = false;
      app.commit();
      $('#panel .panel-body')?.scrollTo({ top: 0 });
    },
    focus: (id) => { G.setFocus(app.s, id); app.commit(); },
    open: (id) => view.open.has(id),
    toggled(id, is) { if (is) view.open.add(id); else view.open.delete(id); },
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
    const role = pm ? (s.seat === 'saratov' ? tr('war.ministerPresidentAboardThe') : tr('war.ministerPresidentIn', { town: c.seats[s.seat].name })) : tr('war.leaderOfTheOpposition');
    return [
      h('div', { class: 'top' },
        h('div', { class: 'date' }, h('strong', {}, label(s.t, s.span, 'head')), h('span', { class: G.inCrisis(s) ? 'crisis' : 'calm' }, G.inCrisis(s) ? tr('war.crisisMonthlyTurns') : tr('war.calmQuarterlyTurns')), position(role)),
        h('div', { class: 'office' }, h('strong', {}, `${s.leader}, ${c.scenario.parties[s.party].abbr}`), h('span', {}, role)),
        tokens(s, G.maxActions(s)),
        menuButtons(app)),
      h('div', { class: 'gauges' },
        gauge(tr('war.army'), men(st.men), st.men / 40, tr('war.menUnderArms')),
        gauge(tr('war.rifles'), men(st.arms), st.arms / Math.max(st.men, 1), tr('war.menWhoCanBe'), st.arms < st.men * 0.75 ? 'low' : ''),
        gauge(tr('war.morale'), Math.round(st.morale), st.morale / 100, tr('war.fightingSpirit'), low(st.morale, 30)),
        gauge(tr('war.treasury'), tr('war.millions', { n: st.treasury.toFixed(0) }), st.treasury / 50, tr('war.millionRoubles'), st.treasury + b.net < 0 ? 'low' : '', signed(b.net, 1)),
        gauge(tr('war.food'), Math.round(st.food), st.food / 100, tr('war.storesOfGrainAnd'), low(st.food, 22), signed(b.food, 1)),
        gauge(tr('war.publicMood'), Math.round(st.people), st.people / 100, tr('war.howTheCountryFeels'), low(st.people, 28)),
        gauge(pm ? tr('war.council') : tr('war.cabinetsMajority'), Math.round(st.conf), st.conf / 100, pm ? tr('war.thePeoplesCouncilsConfidence') : tr('war.thePeoplesCouncilsConfidence2'), pm ? low(st.conf, 32) : ''),
        gauge(tr('war.yourParty'), Math.round(st.party), st.party / 60, tr('war.supportForYourParty'), low(st.party, 10)),
        gauge(tr('war.standing'), Math.round(st.recog), st.recog / 100, tr('war.howSeriouslyOtherCountries'))),
    ];
  }

  function footer() {
    const { s, c } = app;
    const total = parseMonth('1920-03') - parseMonth(c.scenario.start) + 2;
    return [belt(s, total, undefined, app.on), h('button', { type: 'button', id: 'end-turn', class: `primary end ${view.confirmEnd ? 'confirm' : ''}`, disabled: s.phase !== 'act', onclick: on.endTurn },
      view.confirmEnd ? tr('war.endWithUnused', { ap: s.ap }) : s.span > 1 ? tr('war.endQuarter') : tr('war.endMonth'))];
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
    on, header, footer, sheet, noteOf,
    panel: () => renderPanel(app.s, app.c, view, app.on),
    draw: (selected) => drawMap(app.s, app.c, selected),
    help: () => helpSheet(app.on), sources: () => sourcesSheet(app.on),
    begin: (data) => G.newGame(app.c, data),
    resume: (s) => G.resume(s, app.c),
    keep() { if (app.s.over && continuation(app.s, app.c).ok) Save.keepResult(resultOf(app.s, app.c)); },
    title: tr('war.title'),
    blurb: tr('war.youHaveAFlag'),
    foot: tr('war.november1918ToAugust'),
  };
}
