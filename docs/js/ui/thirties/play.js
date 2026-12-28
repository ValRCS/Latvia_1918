// Chapter 3 on screen: the header, the footer and what opens on top of the map.
import * as G from '../../engine/thirties/turn.js';
import * as P from '../../engine/republic/parliament.js';
import { LINES, ceiling, defaultBudget } from '../../engine/republic/economy.js';
import { cabinetSeats, majority } from '../../engine/thirties/lang.js';
import { report } from '../../engine/thirties/reports.js';
import { palaceRisk } from '../../engine/thirties/regime.js';
import { label, parseMonth as T } from '../../engine/calendar.js';
import { h, $ } from '../dom.js';
import { belt } from '../belt.js';
import { eventSheet, outcomeSheet, paperSheet } from '../sheets.js';
import { gauge, ofHundred, menuButtons, tokens, position } from '../play-1918.js';
import { percent, signed } from '../format.js';
import { results } from '../republic/chamber.js';
import { talksSheet, joinSheet, budgetSheet } from '../republic/sheets.js';
import * as Save from '../save.js';
import { drawThirties, mountBorders } from './borders.js';
import { effect, renderPanel, tabsOf } from './panels.js';
import { bothSides, moscowSpread, sumIsOpen } from './sum.js';
import { beginChoices, endingSheet, helpSheet, oddsLines, openingOf, rollCall, sourcesSheet } from './sheets.js';
import { armyInFact, chanceText, chips, figure, list, span, speaker } from './words.js';
import { roleOf } from '../republic/play.js';
import { beforeElection, changeSheet, unseen } from '../republic/change.js';
import { partyTrend } from '../republic/support.js';
import { tr } from '../../engine/language.js';

export function play(app) {
  const { view } = app;
  const situation = { type: 'tab', id: 'situation' };
  /** What came of a decision, as it stands at the top of the desk. */
  const noteOf = (out, { id, target }) => (out.silent ? null : { title: out.title ?? out.action.label, text: out.text, deltas: out.deltas, won: out.won, record: id === 'project' && out.finish ? app.c.scenario.projects[target].record : null });
  Object.assign(view, { picks: null, lines: null, open: new Set() });
  const t = speaker(app.c);

  const picks = () => (view.picks ??= Object.fromEntries(app.s.office === 'pm' && app.s.cabinet ? app.s.cabinet.in.filter((id) => id !== app.s.bloc && app.s.blocs[id].seats > 0).map((id) => [id, []]) : []));
  const lines = () => {
    if (view.lines) return view.lines;
    const { s, c } = app; const wants = {};
    for (const p of Object.values(s.cabinet.promises).flat()) if (p.type === 'line') wants[p.line] = p.min;
    return (view.lines = G.fit(defaultBudget(s, c, wants), ceiling(s, c)));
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
    focus(id) { G.setFocus(app.s, id); app.commit(); },
    open: (id) => view.open.has(id),
    toggled(id, is) { if (is) view.open.add(id); else view.open.delete(id); },
    decide(id) { view.outcome = G.decide(app.s, app.c, id); app.commit(); },
    respond(stance, id) { view.outcome = G.respond(app.s, app.c, stance, id); app.commit(); },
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
    const { s, c } = app; const st = s.stats; const S = c.scenario; const N = list(c, 'names'); const leader = s.way === 'leader';
    const end = s.phase === 'over' ? s.history.at(-1) : s;
    const when = s.war ? 'war' : s.flags.peace && s.t < T('1940-07') ? 'peace' : s.t < T('1938-01') ? 'quiet' : s.t < T('1939-07') ? 'map' : s.t >= T('1940-07') && !s.flags.fallen ? 'after' : 'demand';
    const line = (k) => { const d = effect(s, c, k, s.budget.lines[k]); return gauge(N[k], Math.round(st[k]), st[k] / 100, ofHundred(S.lines[k].name), st[k] < 30 ? 'low' : '', Math.abs(d) >= 0.5 ? signed(d, 1) : null, '/100'); };
    const seen = (k, title) => { const r = report(s, c, k); return ranged(N[k], figure(s, c, k), r.lo, r.hi, r.exact ? ofHundred(title) : `${title} ${t('gauges.range')}`, r.hi < 32 ? 'low' : ''); };
    const role = leader ? t(s.flags.saeima ? 'role.restored' : s.done.castle === 'both' ? 'role.both' : 'role.leader') : !s.cabinet ? tr('last.betweenCabinets') : s.office === 'pm' ? roleOf(s) : s.office === 'minister' ? S.ministries[s.cabinet.ministry].title : tr('last.leaderOfTheOpposition');
    const seat = leader ? 0 : cabinetSeats(s); const p = leader ? palaceRisk(s, c) : s.office === 'pm' && s.cabinet ? P.risk(s, c) : null;
    const first = leader ? gauge(t('gauges.chair'), p < 0.005 ? t('gauges.safe') : t('gauges.risk', { p: chanceText(p) }), 1 - p * 4, t('gauges.chairTitle'), p > 0.1 ? 'low' : '')
      : gauge(t(s.office === 'pm' ? 'gauges.majority' : 'gauges.cabinet'), s.cabinet ? `${seat}/${s.chamber.size}` : '–', s.cabinet ? seat / s.chamber.size : 0, t('gauges.cabinet'), s.cabinet && (seat < majority(s) || p > 0.3) ? 'low' : '', !p ? null : tr('last.risk', { p: percent(p) }));
    // What draws them, and what it would cost: two figures that move every turn, long before the chance does.
    const moscow = () => { const [d, k] = bothSides(s, c); const [lo, hi] = moscowSpread(s, c); const [x, y] = [k[0], k[1]].map((v) => (v / Math.max(d[1], 1)) * 100); return ranged(t('gauges.moscow'), `${span(...d)} : ${span(...k)}`, y - x < 1 ? 0 : x, y, t('gauges.moscowTitle', { p: chanceText(lo, hi) }), lo > 0.65 ? 'low' : ''); };
    return [
      h('div', { class: 'top' },
        h('div', { class: 'date' }, h('strong', {}, label(end.t, end.span, 'head')), h('span', { class: ['war', 'demand'].includes(when) ? 'crisis' : 'calm' }, leader || when !== 'quiet' ? t(`when.${when}`) : list(c, 'saeima.short')[s.chamber.no - 1]), position(role)),
        h('div', { class: 'office' }, h('strong', {}, leader ? s.leader : `${s.leader}, ${S.parties[s.party].abbr}`), h('span', {}, role)),
        tokens({ ap: s.apTurn === s.turn || s.over ? s.ap : G.maxActions(s) }, G.maxActions(s)), menuButtons(app)),
      h('div', { class: 'gauges' }, first,
        gauge(N.money, Math.floor(st.money), st.money / 10, tr('last.coinsPutAsideThey'), st.money < 1 ? 'low' : ''),
        line('farms'), sumIsOpen(s) ? moscow() : line('schools'), line('towns'), line('trade'), seen('army', `${t('gauges.army')} ${t('gauges.worth', { x: armyInFact(s, c).text })}`), seen('people', tr('last.howPeopleFeel')),
        leader ? gauge(t('gauges.told'), Math.round(st.candour), st.candour / 100, ofHundred(t('gauges.toldTitle')), st.candour < 30 ? 'low' : '', null, '/100') : gauge(N.party, Math.round(st.party), st.party / 46, t('gauges.partyTitle'), '', s.cabinet && s.phase !== 'over' && Math.abs(partyTrend(s, c)) >= 0.5 ? signed(partyTrend(s, c), 1) : null, '/100')),
    ];
  }

  function footer() {
    const { s, c } = app;
    return [belt(s, G.TURNS, list(c, 'belt'), app.on), h('button', { type: 'button', id: 'end-turn', class: `primary end ${view.confirmEnd ? 'confirm' : ''}`, disabled: s.phase !== 'act', onclick: on.endTurn },
      view.confirmEnd ? t('end.unused', { n: s.ap }) : t(`end.${{ 6: 'half', 3: 'quarter', 2: 'two' }[s.span] ?? 'month'}`))];
  }

  const n = (x) => x.toFixed(0);
  function paper(s, c) {
    const N = list(c, 'names'); const leader = s.way === 'leader'; const told = s.paper.told;
    // What a leader is told about mood and army stands at the end of the table, as it was reported.
    return { rows: ['money', 'farms', 'schools', 'towns', 'trade', ...(leader ? ['law', 'candour'] : ['army', 'people', 'trust', 'law'])].map((k) => [k, k === 'money' ? (x) => String(Math.floor(x)) : n]), names: N, long: !!s.paper.after && s.history.at(-1).span > 1, plain: true,
      more: told && [h('tr', { class: 'told-head' }, h('th', { colspan: 3 }, t('paper.told'))), ...['army', 'people'].map((k) => h('tr', {}, h('th', { scope: 'row' }, N[k]), h('td', { colspan: 2 }, span(...told[k]))))] };
  }
  function sheet() {
    const { s, c } = app;
    if (view.outcome) {
      const o = view.outcome; const vote = o.option.effects?.some((e) => e[1] === 'rollcall');
      return [`outcome-${o.event.id}-${s.turn}-${s.log.length}`, outcomeSheet(s, c, o, app.on, { chips: chips(o.deltas, s, c), extra: o.event.election && !['postpone', 'cancel'].includes(o.option.id) ? results(s, c) : vote ? rollCall(s, c) : null })];
    }
    if (s.way === 'saeima' && unseen(s)) return [`change-${s.change.log}`, changeSheet(s, c, app.on)];
    if (s.phase === 'talks') { view.whys = list(c, 'why'); if (s.talks.kind === 'lead') { picks(); return [`talks-${s.turn}-${s.talks.why}`, talksSheet(s, c, view, app.on)]; } return [`join-${s.turn}`, joinSheet(s, c, app.on)]; }
    if (s.phase === 'budget') { lines(); view.budget = { effect: (k, x) => effect(s, c, k, x), now: (k) => (k === 'army' ? figure(s, c, 'army') : String(Math.round(s.stats[k]))), ...(s.way === 'leader' ? { verb: t('budget.sign'), note: t('budget.signed') } : {}) }; return [`budget-${s.turn}`, budgetSheet(s, c, view, app.on)]; }
    if (s.phase === 'event' && s.queue.length) return [`event-${s.queue[0]}-${s.turn}-${s.log.length}`, eventSheet(s, c, app.on, G, { odds: oddsLines(c), more: (e) => s.way === 'saeima' && e.election && beforeElection(s, c) })];
    if (s.phase === 'paper') return [`paper-${s.turn}`, paperSheet(s, c, app.on, paper(s, c))];
    if (s.phase === 'over') return ['ending', endingSheet(s, c, app.on)];
    return null;
  }

  return {
    on, header, footer, sheet, noteOf,
    panel: () => { if (view.panel.type === 'tab' && !tabsOf(app.s).includes(view.panel.id)) view.panel = situation; return renderPanel(app.s, app.c, view, app.on); },
    mounted: () => mountBorders(app.c),
    draw: (selected) => drawThirties(app.s, app.c, selected),
    help: () => helpSheet(app.c, app.on), sources: () => sourcesSheet(app.c, app.on),
    choices: () => beginChoices(app.c, Save.results('1920')),
    begin: ({ seed, choice }) => { const o = openingOf(app.c, Save.results('1920'), choice); return G.newGame(app.c, { seed, ...o }); },
    resume: (s) => G.resume(s, app.c),
    keep() { /* the last chapter: there is nobody to hand on to */ },
    title: t('title'), blurb: t('blurb'), foot: t('foot'),
  };
}
/** A gauge whose value lies somewhere between two figures. */
function ranged(name, value, lo, hi, title, tone) {
  if (hi - lo < 1) lo = 0; // known: an ordinary bar
  return h('div', { class: `gauge ${tone ?? ''}`, title }, h('span', { class: 'g-name' }, name), h('span', { class: `g-value ${value.length > 9 ? 'long' : ''}` }, value), h('span', { class: 'g-bar' }, h('i', { style: { 'margin-left': `${Math.max(0, lo)}%`, width: `${Math.max(2, Math.min(100, hi) - Math.max(0, lo))}%` } })));
}
