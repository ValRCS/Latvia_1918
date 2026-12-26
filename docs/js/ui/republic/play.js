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
import { gauge, menuButtons, tokens, position } from '../play-1918.js';
import { percent, signed } from '../format.js';
import { renderPanel, chips } from './panels.js';
import { results } from './chamber.js';
import { talksSheet, joinSheet, budgetSheet, endingSheet, helpSheet, sourcesSheet } from './sheets.js';
import { NAMES } from './words.js';
import { resultOf1920 } from '../../engine/republic/endings.js';
import { wayOf } from '../../engine/thirties/start.js';
import * as Save from '../save.js';

export function play(app) {
  const { view } = app;
  const situation = { type: 'tab', id: 'situation' };
  Object.assign(view, { picks: null, lines: null });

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
      const project = id === 'project' && out.finish ? app.c.scenario.projects[target].record ?? 'This reform is invented for the game.' : null;
      view.note = out.silent ? null : { title: out.title ?? out.action.label, text: out.text, deltas: out.deltas, won: out.won, record: project };
      view.confirmEnd = false;
      view.picks = null;
      app.commit();
      $('#panel .panel-body')?.scrollTo({ top: 0 });
    },
    decide(id) { view.outcome = G.decide(app.s, app.c, id); app.commit(); },
    respond(stance, id) { view.outcome = G.respond(app.s, app.c, stance, id); app.commit(); },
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
    const line = (k, title) => { const d = lineEffect(st[k], s.budget.lines[k]); return gauge(S.lines[k].gauge, Math.round(st[k]), st[k] / 100, `${title}. The arrow shows what the budget does to it in half a year.`, st[k] < 30 ? 'low' : '', Math.abs(d) >= 0.5 ? signed(d, 1) : null); };
    const seat = s.cabinet ? cabinetSeats(s) : 0;
    const role = !s.cabinet ? 'Between cabinets' : s.office === 'pm' ? `Head of government, ${s.cabinet.in.length === 1 ? 'alone' : `${s.cabinet.in.length} parties`}` : s.office === 'minister' ? S.ministries[s.cabinet.ministry].title : 'Leader of the opposition';
    const p = s.office === 'pm' && s.cabinet ? P.risk(s, c) : null;
    return [
      h('div', { class: 'top' },
        h('div', { class: 'date' }, h('strong', {}, label(end.t, end.span)), h('span', { class: s.t >= 1930 * 12 + 6 && s.t < 1933 * 12 + 6 ? 'crisis' : 'calm' }, s.t >= 1934 * 12 + 2 ? 'The last spring: monthly turns' : s.t >= 1930 * 12 + 6 && s.t < 1933 * 12 + 6 ? 'World crisis' : s.chamber.no ? `${['First', 'Second', 'Third', 'Fourth'][s.chamber.no - 1]} Saeima` : 'Constitutional Assembly'), position(role)),
        h('div', { class: 'office' }, h('strong', {}, `${s.leader}, ${S.parties[s.party].abbr}`), h('span', {}, role)),
        tokens({ ap: s.apTurn === s.turn || s.over ? s.ap : G.maxActions(s) }, G.maxActions(s)), // counted out once your position is settled
        menuButtons(app)),
      h('div', { class: 'gauges' },
        gauge(s.office === 'pm' ? 'Your majority' : 'Cabinet seats', s.cabinet ? `${seat}/${s.chamber.size}` : '–', s.cabinet ? seat / s.chamber.size : 0, !p ? 'Seats behind the cabinet' : `Seats behind you. Chance of losing office this turn: ${percent(p)}`, s.cabinet && seat < majority(s) ? 'low' : p > 0.3 ? 'low' : '', !p ? null : `${percent(p)} risk`),
        gauge('Reserve', Math.floor(st.money), st.money / 10, 'Coins put aside. They pay for projects, building and bad years.', st.money < 1 ? 'low' : ''),
        line('farms', 'How the countryside is doing'), line('schools', 'Schools, university, books'), line('towns', 'Work, housing and health in the towns'), line('trade', 'Harbours, railways, factories, exports'), line('army', 'The army and the Home Guard'),
        gauge('Public mood', Math.round(st.people), st.people / 100, 'How people feel about the way things are going', st.people < 32 ? 'low' : ''),
        gauge('Your party', Math.round(st.party), st.party / 46, 'Seats out of a hundred, if there were an election today', '')),
    ];
  }

  function footer() {
    const { s } = app;
    return [belt(s, 31, MEANING_1920, app.on), h('button', { type: 'button', id: 'end-turn', class: `primary end ${view.confirmEnd ? 'confirm' : ''}`, disabled: s.phase !== 'act', onclick: on.endTurn },
      view.confirmEnd ? `End with ${s.ap} unused?` : s.span >= 4 ? 'End half-year' : s.span === 2 ? 'End winter' : 'End month')];
  }

  const n = (x) => x.toFixed(0);
  const paper = { rows: ['money', 'farms', 'schools', 'towns', 'trade', 'army', 'people', 'trust'].map((k) => [k, k === 'money' ? (x) => String(Math.floor(x)) : n]), names: NAMES, during: 'in these months', plain: true };
  function sheet() {
    const { s, c } = app;
    if (view.outcome) return [`outcome-${view.outcome.event.id}-${s.turn}`, outcomeSheet(s, c, view.outcome, app.on, { chips: chips(view.outcome.deltas, c), extra: view.outcome.event.election ? results(s, c) : null })];
    if (s.phase === 'talks') { if (s.talks.kind === 'lead') { picks(); return [`talks-${s.turn}-${s.talks.why}`, talksSheet(s, c, view, app.on)]; } return [`join-${s.turn}`, joinSheet(s, c, app.on)]; }
    if (s.phase === 'budget') { lines(); return [`budget-${s.turn}`, budgetSheet(s, c, view, app.on)]; }
    if (s.phase === 'event' && s.queue.length) return [`event-${s.queue[0]}-${s.turn}`, eventSheet(s, c, app.on, G)];
    if (s.phase === 'paper') return [`paper-${s.turn}`, paperSheet(s, c, app.on, paper)];
    if (s.phase === 'over') return ['ending', endingSheet(s, c, app.on)];
    return null;
  }

  return {
    on, header, footer, sheet,
    panel: () => renderPanel(app.s, app.c, view, app.on),
    draw: (selected) => drawPeace(app.s, app.c, selected),
    help: () => helpSheet(app.on), sources: () => sourcesSheet(app.on),
    begin: (data) => G.newGame(app.c, data),
    resume: (s) => G.resume(s, app.c),
    keep() { if (app.s.over && wayOf(resultOf1920(app.s))) Save.keepResult(resultOf1920(app.s)); },
    result: (s) => resultOf1920(s),
    title: 'Latvia 1920',
    blurb: 'You have won a country. Now a hundred deputies, two dozen parties and one budget would like a word. Govern until May 1934, if they let you.',
    foot: 'September 1920 to May 1934 in 31 turns, about an hour. Your chapter 1 campaign is saved separately and is not touched.',
  };
}
