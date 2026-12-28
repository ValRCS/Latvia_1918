// Chapter 2 on screen: the header, the footer and what opens on top of the map.
import * as G from '../../engine/republic/turn.js';
import * as P from '../../engine/republic/parliament.js';
import { LINES, ceiling, defaultBudget, lineEffect } from '../../engine/republic/economy.js';
import { cabinetSeats, majority } from '../../engine/republic/lang.js';
import { label } from '../../engine/calendar.js';
import { h, $ } from '../dom.js';
import { drawPeace } from '../map.js';
import { belt, MEANING_1920 } from '../belt.js';
import { eventSheet, outcomeSheet, paperSheet } from '../sheets.js';
import { gauge, ofHundred, menuButtons, tokens, position } from '../play-1918.js';
import { percent, signed } from '../format.js';
import { renderPanel, chips } from './panels.js';
import { results } from './chamber.js';
import { talksSheet, joinSheet, budgetSheet, endingSheet, helpSheet, sourcesSheet } from './sheets.js';
import { NAMES } from './words.js';
import { beforeElection, changeSheet, unseen } from './change.js';
import { partyTrend } from './support.js';
import { resultOf1920 } from '../../engine/republic/endings.js';
import { wayOf } from '../../engine/thirties/start.js';
import * as Save from '../save.js';
import { tr } from '../../engine/language.js';

/** The head of a government, and of how many parties. */
export const roleOf = (s) => (s.cabinet.in.length === 1 ? tr('peace.headAlone') : tr('peace.headOf', { n: s.cabinet.in.length }));

export function play(app) {
  const { view } = app;
  const situation = { type: 'tab', id: 'situation' };
  /** What came of a decision, as it stands at the top of the desk. */
  const noteOf = (out, { id, target }) => (out.silent ? null : { title: out.title ?? out.action.label, text: out.text, deltas: out.deltas, won: out.won, record: id === 'project' && out.finish ? app.c.scenario.projects[target].record ?? tr('peace.thisReformIsInvented') : null });
  Object.assign(view, { picks: null, lines: null, open: new Set() }); // open: the explanations that are unfolded

  /** Fresh talks start from the partners you have, or from nobody. */
  const picks = () => (view.picks ??= Object.fromEntries(app.s.office === 'pm' && app.s.cabinet ? app.s.cabinet.in.filter((id) => id !== app.s.bloc && app.s.blocs[id].seats > 0).map((id) => [id, []]) : []));
  const lines = () => {
    if (view.lines) return view.lines;
    const { s, c } = app; const wants = {};
    for (const p of Object.values(s.cabinet.promises).flat()) if (p.type === 'line') wants[p.line] = p.min;
    const out = defaultBudget(s, c, wants);
    while (LINES.reduce((a, k) => a + out[k], 0) > ceiling(s, c)) out[[...LINES].sort((a, b) => out[b] - out[a])[0]] -= 1;
    return (view.lines = out);
  };
  const settled = () => { view.picks = null; view.lines = null; if (app.s.phase === 'act') view.panel = situation; app.commit(); };
  const on = {
    act(id, target) {
      const out = G.act(app.s, app.c, id, target);
      view.note = noteOf(out, { id, target });
      view.confirmEnd = false;
      view.picks = null;
      app.commit();
      $('#panel .panel-body')?.scrollTo({ top: 0 });
    },
    decide(id) { view.outcome = G.decide(app.s, app.c, id); app.commit(); },
    respond(stance, id) { view.outcome = G.respond(app.s, app.c, stance, id); app.commit(); },
    open: (id) => view.open.has(id),
    toggled(id, is) { if (is) view.open.add(id); else view.open.delete(id); },
    seen() { app.s.change.seen = true; app.commit(); },
    closeOutcome() { view.outcome = null; view.note = null; if (app.s.phase === 'act') view.panel = situation; app.render(); },
    pick(bloc, prices) { const p = picks(); if (prices === null) delete p[bloc]; else p[bloc] = prices; app.render(); },
    form() { G.form(app.s, app.c, picks()); settled(); },
    declineLead() { G.declineLead(app.s, app.c); settled(); },
    acceptPost(m) { G.acceptPost(app.s, app.c, m); settled(); },
    declinePost() { G.declinePost(app.s, app.c); settled(); },
    coin(line, d) { const l = lines(); l[line] += d; app.render(); },
    budget() { G.budget(app.s, app.c, lines()); settled(); },
    endTurn() {
      if (app.s.phase !== 'act') return;
      if (app.s.ap > 0 && !view.confirmEnd) { view.confirmEnd = true; app.render(); $('#end-turn').focus(); return; }
      view.confirmEnd = false; view.note = null;
      G.endTurn(app.s, app.c);
      app.commit();
    },
    closePaper() { G.closePaper(app.s, app.c); view.panel = situation; view.picks = null; view.lines = null; app.commit(); },
  };

  function header() {
    const { s, c } = app; const st = s.stats; const S = c.scenario;
    const end = s.phase === 'over' ? s.history.at(-1) : s; // the calendar stops with the campaign
    const line = (k, title) => { const d = lineEffect(st[k], s.budget.lines[k]); return gauge(S.lines[k].gauge, Math.round(st[k]), st[k] / 100, ofHundred(tr('peace.theArrowShowsWhat', { title })), st[k] < 30 ? 'low' : '', Math.abs(d) >= 0.5 ? signed(d, 1) : null, '/100'); };
    const seat = s.cabinet ? cabinetSeats(s) : 0;
    const role = !s.cabinet ? tr('peace.betweenCabinets') : s.office === 'pm' ? roleOf(s) : s.office === 'minister' ? S.ministries[s.cabinet.ministry].title : tr('peace.leaderOfTheOpposition');
    const p = s.office === 'pm' && s.cabinet ? P.risk(s, c) : null;
    return [
      h('div', { class: 'top' },
        h('div', { class: 'date' }, h('strong', {}, label(end.t, end.span, 'head')), h('span', { class: s.t >= 1930 * 12 + 6 && s.t < 1933 * 12 + 6 ? 'crisis' : 'calm' }, s.t >= 1934 * 12 + 2 ? tr('peace.theLastSpringMonthly') : s.t >= 1930 * 12 + 6 && s.t < 1933 * 12 + 6 ? tr('peace.worldCrisis') : s.chamber.no ? tr(`peace.saeimas.${s.chamber.no}`) : tr('peace.saeimas.0')), position(role)),
        h('div', { class: 'office' }, h('strong', {}, `${s.leader}, ${S.parties[s.party].abbr}`), h('span', {}, role)),
        tokens({ ap: s.apTurn === s.turn || s.over ? s.ap : G.maxActions(s) }, G.maxActions(s)), // counted out once your position is settled
        menuButtons(app)),
      h('div', { class: 'gauges' },
        gauge(s.office === 'pm' ? tr('peace.yourMajority') : tr('peace.cabinetSeats'), s.cabinet ? `${seat}/${s.chamber.size}` : '–', s.cabinet ? seat / s.chamber.size : 0, !p ? tr('peace.seatsBehindTheCabinet') : tr('peace.seatsBehindYouChance', { p: percent(p) }), s.cabinet && seat < majority(s) ? 'low' : p > 0.3 ? 'low' : '', !p ? null : tr('peace.risk', { p: percent(p) })),
        gauge(tr('peace.reserve'), Math.floor(st.money), st.money / 10, tr('peace.coinsPutAsideThey'), st.money < 1 ? 'low' : ''),
        line('farms', tr('peace.howTheCountrysideIs')), line('schools', tr('peace.schoolsUniversityBooks')), line('towns', tr('peace.workHousingAndHealth')), line('trade', tr('peace.harboursRailwaysFactoriesExports')), line('army', tr('peace.theArmyAndThe')),
        gauge(tr('peace.publicMood'), Math.round(st.people), st.people / 100, ofHundred(tr('peace.howPeopleFeelAbout')), st.people < 32 ? 'low' : '', null, '/100'),
        gauge(tr('peace.yourParty'), Math.round(st.party), st.party / 46, tr('peace.seatsOutOfA'), '', s.cabinet && s.phase !== 'over' && Math.abs(partyTrend(s, c)) >= 0.5 ? signed(partyTrend(s, c), 1) : null, '/100')),
    ];
  }

  function footer() {
    const { s } = app;
    return [belt(s, 31, MEANING_1920, app.on), h('button', { type: 'button', id: 'end-turn', class: `primary end ${view.confirmEnd ? 'confirm' : ''}`, disabled: s.phase !== 'act', onclick: on.endTurn },
      view.confirmEnd ? tr('peace.endWithUnused', { ap: s.ap }) : s.span >= 4 ? tr('peace.endHalfYear') : s.span === 2 ? tr('peace.endWinter') : tr('peace.endMonth'))];
  }

  const n = (x) => x.toFixed(0);
  const paper = { rows: ['money', 'farms', 'schools', 'towns', 'trade', 'army', 'people', 'trust'].map((k) => [k, k === 'money' ? (x) => String(Math.floor(x)) : n]), names: NAMES, long: true, plain: true };
  function sheet() {
    const { s, c } = app;
    if (view.outcome) return [`outcome-${view.outcome.event.id}-${s.turn}`, outcomeSheet(s, c, view.outcome, app.on, { chips: chips(view.outcome.deltas, c), extra: view.outcome.event.election ? results(s, c) : null })];
    if (unseen(s)) return [`change-${s.change.log}`, changeSheet(s, c, app.on)];
    if (s.phase === 'talks') { if (s.talks.kind === 'lead') { picks(); return [`talks-${s.turn}-${s.talks.why}`, talksSheet(s, c, view, app.on)]; } return [`join-${s.turn}`, joinSheet(s, c, app.on)]; }
    if (s.phase === 'budget') { lines(); return [`budget-${s.turn}`, budgetSheet(s, c, view, app.on)]; }
    if (s.phase === 'event' && s.queue.length) return [`event-${s.queue[0]}-${s.turn}`, eventSheet(s, c, app.on, G, { more: (e) => e.election && beforeElection(s, c) })];
    if (s.phase === 'paper') return [`paper-${s.turn}`, paperSheet(s, c, app.on, paper)];
    if (s.phase === 'over') return ['ending', endingSheet(s, c, app.on)];
    return null;
  }

  return {
    on, header, footer, sheet, noteOf,
    panel: () => renderPanel(app.s, app.c, view, app.on),
    draw: (selected) => drawPeace(app.s, app.c, selected),
    help: () => helpSheet(app.on), sources: () => sourcesSheet(app.on),
    begin: (data) => G.newGame(app.c, data),
    resume: (s) => G.resume(s, app.c),
    keep() { if (app.s.over && wayOf(resultOf1920(app.s))) Save.keepResult(resultOf1920(app.s)); },
    result: (s) => resultOf1920(s),
    title: tr('peace.title'),
    blurb: tr('peace.youHaveWonA'),
    foot: tr('peace.september1920ToMay'),
  };
}
