// The turn cycle of the parliamentary years:
// cabinet talks -> budget (January) -> dispatches -> decisions -> resolution -> newspaper -> next turn.
// Pure game logic, like chapter 1: no DOM, no network, no clock. Everything random uses s.rng.

import { apply as applyEffects, cabinetSeats, chance, clamp, majority, resolve, test } from './lang.js';
import { hashSeed, rand, pick } from '../rng.js';
import { label, monthOf, overlaps, parseMonth, yearOf } from '../calendar.js';
import { LINES, ceiling, clampAll, defaultBudget, driftParty, income, runSeason, setBudget } from './economy.js';
import * as P from './parliament.js';
import { cabinetLeaning, chooseProject } from './ai.js';
import { settleOpening } from './start.js';
import './special.js';
import { buildPaper } from './news.js';
import { finalReport, tally } from './endings.js';
import { outcome, record } from '../log.js';
import { BUILD } from '../version.js';

export const SAVE_VERSION = 1;
/** How many national projects can move forward in one turn. */
export const BILLS = 2;
export const DEFAULT_LINES = { farms: 2, schools: 2, army: 2, towns: 2, trade: 2 };
const T = parseMonth;
const apply = (s, c, effects, more = {}) => applyEffects(s, effects, { c, ...more });

/** Begins from a result: the player's own chapter 1, or the historical one with a party chosen. */
export function newGame(c, { from, seed = String(Date.now()) }) {
  const S = c.scenario;
  const s = {
    v: SAVE_VERSION, chapter: '1920', build: BUILD, seed: String(seed), rng: hashSeed(seed),
    t: T(S.start), span: spanAt(T(S.start)), turn: 1, phase: 'event',
    party: from.party, bloc: S.parties[from.party].bloc, leader: from.leader, office: 'opposition', out: 0,
    ap: 0, stats: {}, rel: {}, regions: {}, blocs: {}, chamber: null, cabinet: null, talks: null, fell: null,
    projects: {}, budget: { year: 1920, lines: { ...DEFAULT_LINES }, income: 10, left: 0 }, budgetDue: false,
    flags: {}, done: {}, cool: {}, queue: [], leanings: {}, extra: {}, lost: null,
    notes: [], paper: null, history: [], log: [], marks: [], over: null, from: { source: from.source, campaign: from.campaign, date: from.date },
  };
  settleOpening(s, c, from);
  clampAll(s);
  beginTurn(s, c);
  return s;
}

/** Half-years, except the first autumn and the last spring. */
export function spanAt(t) {
  if (t === T('1920-09')) return 4;
  if (t === T('1934-01')) return 2;
  if (t >= T('1934-03')) return 1;
  return 6;
}

export function maxActions(s) { return s.office === 'pm' ? 3 : 2; }

export function beginTurn(s, c) {
  s.ap = maxActions(s);
  s.opening = { ...s.stats };
  s.openingMoods = Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, b.mood]));
  s.notes = [];
  s.extra = {};
  s.leanings = {};
  s.phase = 'event';
  s.flags.workedThisTurn = {};

  if (s.fell) {
    const why = s.fell; s.fell = null;
    // In March 1934 the next cabinet is history's, and has a dispatch of its own.
    if (s.t === T('1934-03')) { s.cabinet = null; s.office = 'opposition'; P.rivalForms(s, c, { asked: false }); } else P.lookForCabinet(s, c, why);
  }
  s.budgetDue = monthOf(s.t) === 1 && s.budget.year !== yearOf(s.t);

  const here = (e) => overlaps(s.t, s.span, e.window[0], e.window[1]);
  const due = c.events.filter((e) => !s.done[e.id] && !e.filler && !e.dynamic && here(e));
  const queue = due.filter((e) => e.chance === undefined || rand(s) < e.chance)
    .sort((a, b) => (b.priority ?? 50) - (a.priority ?? 50)).map((e) => e.id);
  const angry = unhappyPartner(s);
  if (angry && s.t < T('1934-03') && rand(s) < 0.75) { s.extra.ultimatum = { bloc: angry, pretext: pickFresh(s, c.news.pretexts.length, 'pretexts') }; queue.push('ultimatum'); }
  const live = queue.filter((id) => test(s, c.eventById[id].if)).length;
  if (live < 2 && s.t < T('1934-03')) {
    const fillers = c.events.filter((e) => e.filler && !s.done[e.id] && here(e) && test(s, e.if));
    const n = live === 0 ? 1 : rand(s) < 0.55 ? 1 : 0;
    for (let i = 0; i < n && fillers.length; i++) queue.push(fillers.splice(Math.floor(rand(s) * fillers.length), 1)[0].id);
  }
  s.queue = queue;
  settle(s, c);
}

const unhappyPartner = (s) => (s.office !== 'pm' || !s.cabinet ? null : s.cabinet.in.filter((id) => id !== s.bloc && s.blocs[id].mood < 40).sort((a, b) => s.blocs[a].mood - s.blocs[b].mood)[0] ?? null);

/** A number below n that has not come up lately. */
export function pickFresh(s, n, key) {
  const used = new Set((s.flags.used ??= {})[key] ?? []);
  let free = Array.from({ length: n }, (_, i) => i).filter((i) => !used.has(i));
  if (!free.length) { used.clear(); free = Array.from({ length: n }, (_, i) => i); }
  const i = pick(s, free);
  used.add(i);
  s.flags.used[key] = [...used];
  return i;
}

/** What the player must deal with next. Sets s.phase. */
function settle(s, c) {
  if (s.talks) { s.phase = 'talks'; return; }
  if (s.budgetDue) {
    if (s.office === 'pm') { s.phase = 'budget'; return; }
    s.budgetDue = false;
    const wants = {};
    for (const id of s.cabinet.in) for (const p of c.scenario.blocs[id].prices) if (p.type === 'line' && rand(s) < 0.75) wants[p.line] = p.min;
    setBudget(s, c, fit(defaultBudget(s, c, wants), ceiling(s, c)));
  }
  while (s.queue.length) {
    const e = eventNow(s, c, s.queue[0]);
    if (e && test(s, e.if)) {
      s.phase = 'event';
      if (!mine(s, e) && !s.leanings[e.id]) s.leanings[e.id] = cabinetLeaning(s, e.options.filter((o) => open(s, o) && test(s, o.show)));
      return;
    }
    s.queue.shift();
  }
  if (s.apTurn !== s.turn) { s.ap = maxActions(s); s.apTurn = s.turn; } // counted once your position is settled
  s.phase = 'act';
}
/** Picks up a saved campaign. A dispatch that no longer exists in the content is passed over. */
export function resume(s, c) {
  if (s.phase === 'event' && !c.eventById[s.queue[0]]) settle(s, c);
  return s;
}
/** What a dispatch was about, when that depends on the campaign. */
const subject = (s, e) => (e.dynamic ? { ...s.extra[e.id] } : e.regional ? { region: s.lost } : {});

function fit(lines, most) {
  const out = { ...lines };
  while (LINES.reduce((a, k) => a + out[k], 0) > most) { const k = [...LINES].sort((a, b) => out[b] - out[a])[0]; out[k] -= 1; }
  return out;
}

/** Decisions that are the player's own: as head of government, in their ministry, or in their party. */
export const mine = (s, e) => s.office === 'pm' || !!e.personal || (s.office === 'minister' && !!e.ministry && e.ministry === s.cabinet.ministry);

/** Fills the places in an event that depend on this campaign. */
function eventNow(s, c, id) {
  const e = c.eventById[id];
  if (!e) return null;
  if (!e.dynamic && !e.regional) return e;
  let text = JSON.stringify(e);
  if (e.regional) {
    const r = c.regions[s.lost]?.name ?? 'Latgale';
    text = text.replaceAll('{REGION}', r.toUpperCase()).replaceAll('{region}', r);
  }
  if (e.dynamic) {
    const x = s.extra[id];
    if (!x) return null;
    const p = c.news.pretexts[x.pretext];
    text = text.replaceAll('@bloc', x.bloc).replaceAll('{bloc}', c.scenario.blocs[x.bloc].name).replaceAll('{pretext}', p[0]).replaceAll('{gift}', p[1]);
  }
  return JSON.parse(text);
}
export const currentEvent = (s, c) => (s.phase === 'event' && s.queue.length ? eventNow(s, c, s.queue[0]) : null);

const affordable = (s, o) => !(o.cost && s.stats.money < o.cost);
const open = (s, o) => test(s, o.if) && affordable(s, o);
export function eventOptions(s, e) {
  return e.options.filter((o) => !o.show || test(s, o.show)).map((o) => ({ option: o, enabled: open(s, o), odds: o.odds ? chance(s, o.odds) : null, why: !affordable(s, o) ? `Needs ${o.cost} in the reserve.` : null }));
}

function takeOption(s, c, e, optionId, ctx) {
  const o = e.options.find((x) => x.id === optionId);
  if (!o || !open(s, o) || (o.show && !test(s, o.show))) throw new Error(`Option ${optionId} is not available for ${e.id}`);
  if (o.cost) s.stats.money -= o.cost;
  const out = resolve(s, o, { ...ctx, c });
  if (o.cost) out.deltas.unshift({ path: 'money', from: s.stats.money + o.cost, to: s.stats.money });
  if (!e.dynamic) s.done[e.id] = o.id;
  if (out.headline) s.notes.push({ w: out.weight ?? e.weight ?? 60, kind: 'event', head: out.headline, body: out.body ?? out.text });
  else s.notes.push({ w: e.filler ? 47 : e.dynamic ? 30 : 54, kind: 'event', head: e.title.toUpperCase(), body: out.text });
  clampAll(s);
  return { ...out, option: o };
}
function next(s, c, e) {
  s.queue.shift();
  if (e.then && !s.done[e.then] && !s.queue.includes(e.then)) s.queue.unshift(e.then);
  settle(s, c);
}

export function decide(s, c, optionId) {
  const e = currentEvent(s, c);
  if (!e) throw new Error('No event to decide');
  if (!mine(s, e)) throw new Error('The cabinet decides this one');
  const about = subject(s, e);
  const out = takeOption(s, c, e, optionId, s.office === 'pm' || e.personal ? {} : { skip: [] });
  record(s, 'decide', { event: e.id, option: optionId, ...about, ...outcome(out) });
  next(s, c, e);
  return { ...out, event: e };
}

export const lobbyChance = (s, c) => clamp((s.office === 'minister' ? 0.5 : 0.25) + (s.stats.party - P.baseline(s, c)) * 0.015 + (50 - (s.cabinet?.strength ?? 50)) * 0.005, 0.1, 0.85);

/** The player reacts to a decision that belongs to somebody else's cabinet. */
export function respond(s, c, stance, optionId) {
  const e = currentEvent(s, c);
  if (!e) throw new Error('No event to answer');
  let choice = s.leanings[e.id];
  let swayed = null;
  if (stance === 'lobby') { swayed = rand(s) < lobbyChance(s, c); if (swayed) choice = optionId; }
  const about = subject(s, e);
  const out = takeOption(s, c, e, choice, { skip: ['party', 'mood.'] });
  const bad = out.risky && !out.won;
  const inside = s.office === 'minister';
  const extra = {
    back: [['strength', 6], ['party', bad ? -1 : inside ? 0.7 : 0.4], ['trust', 0.6]],
    denounce: [['strength', inside ? -14 : -8], ['party', bad ? 2 : inside ? 0.2 : 0.6]],
    lobby: swayed ? [['party', bad ? -1 : 1.3]] : [['party', -0.2]],
  }[stance];
  for (const d of apply(s, c, extra)) { const prev = out.deltas.find((x) => x.path === d.path); if (prev) prev.to = d.to; else out.deltas.push(d); }
  record(s, 'respond', { event: e.id, stance, ...(stance === 'lobby' ? { wanted: optionId, swayed } : {}), option: choice, ...about, ...outcome(out) });
  next(s, c, e);
  return { ...out, event: e, stance, swayed };
}

// ---------------------------------------------------------------- talks and budget

export function form(s, c, picks) {
  const before = s.office;
  P.formCabinet(s, c, picks);
  record(s, 'form', { picks: Object.fromEntries(Object.entries(picks).map(([id, chosen]) => [id, [...chosen]])) });
  if (before !== 'pm' && s.apTurn === s.turn) s.ap = Math.min(s.ap + 1, 3);
  if (before !== 'pm') s.notes.push({ w: 78, kind: 'politics', head: `${s.leader.toUpperCase()} FORMS A CABINET`, body: cabinetLine(s, c) });
  settle(s, c);
}
const cabinetLine = (s, c) => `${s.cabinet.in.length === 1 ? 'One party sits' : `${words(s.cabinet.in.length)} parties sit`} in it, with ${cabinetSeats(s)} seats of ${s.chamber.size} behind them.`;
const words = (n) => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][n] ?? n;
export function declineLead(s, c) { const { why } = s.talks ?? {}; P.declineLead(s, c); record(s, 'decline', { why }); settle(s, c); }
export function acceptPost(s, c, m) { P.acceptPost(s, c, m); record(s, 'accept', { ministry: m }); s.notes.push({ w: 60, kind: 'politics', head: `${s.leader.toUpperCase()} JOINS THE CABINET`, body: `The new ${c.scenario.ministries[m].title} says the country comes before party. The party is told separately.` }); settle(s, c); }
export function declinePost(s, c) { P.declinePost(s, c); record(s, 'refuse'); settle(s, c); }

/** The yearly settlement: coins on lines, and promises kept or broken. */
export function budget(s, c, lines) {
  if (s.phase !== 'budget') throw new Error('Not budget time');
  setBudget(s, c, lines);
  record(s, 'budget', { lines: { ...lines } });
  s.budgetDue = false;
  const verdicts = [];
  for (const [id, list] of Object.entries(s.cabinet.promises)) for (const p of list) {
    if (p.type !== 'line') continue;
    p.kept = lines[p.line] >= p.min;
    apply(s, c, p.kept ? [[`mood.${id}`, 11]] : [[`mood.${id}`, -17], ['trust', -1.5]]);
    verdicts.push({ bloc: id, kept: p.kept });
  }
  const broken = verdicts.filter((v) => !v.kept);
  s.notes.push({ w: broken.length ? 58 : 44, kind: 'home', head: broken.length ? 'BUDGET PASSES, FRIENDSHIPS SUFFER' : 'BUDGET PASSES', body: broken.length ? `${c.scenario.blocs[broken[0].bloc].name} remember being promised something else.` : 'The Finance Minister describes it as balanced. So was the acrobat, until February.' });
  settle(s, c);
  return verdicts;
}

/** Promised projects are looked at once a year. */
function auditProjects(s, c) {
  if (s.office !== 'pm' || ![7, 1].includes(monthOf(s.t + s.span))) return;
  for (const [id, list] of Object.entries(s.cabinet.promises)) for (const p of list) {
    if (p.type !== 'project' || s.t + s.span - p.since < 6) continue;
    const done = (s.projects[p.project] ?? 0) >= c.scenario.projects[p.project].steps;
    const moved = done || (s.flags.movedAt?.[p.project] ?? -99) >= s.t + s.span - 12;
    if (p.kept === moved && !moved) { apply(s, c, [[`mood.${id}`, -6]]); continue; }
    p.kept = moved;
    if (monthOf(s.t + s.span) === 1 || !moved) apply(s, c, moved ? [[`mood.${id}`, 7]] : [[`mood.${id}`, -12], ['trust', -1]]);
  }
}

// ---------------------------------------------------------------- actions

const isDone = (s, c, id) => (s.projects[id] ?? 0) >= c.scenario.projects[id].steps;

function why(s, c, a, target) {
  if (a.office !== 'any' && ![a.office].flat().includes(s.office)) return 'Not from where you are sitting.';
  if (a.from && s.t + s.span - 1 < T(a.from)) return `Not before ${label(T(a.from))}.`;
  if (a.to && s.t > T(a.to)) return 'The moment has passed.';
  if (a.once && s.flags[`did_${a.id}`]) return 'Already done.';
  const key = target ? `${a.id}:${target}` : a.id;
  if ((s.cool[key] ?? 0) > s.t) return `Again from ${label(s.cool[key])}.`;
  if (!test(s, a.if)) return a.needs ?? 'Conditions are not right.';
  if (a.special === 'project') {
    if (isDone(s, c, target)) return 'Finished.';
    const p = c.scenario.projects[target];
    if (p.from && s.t + s.span - 1 < T(p.from)) return `Not before ${label(T(p.from))}.`;
    if (!test(s, p.if)) return p.needs;
    if (s.flags.workedThisTurn[target]) return s.span > 1 ? 'Enough for this half-year.' : 'Enough for this month.';
    if (Object.keys(s.flags.workedThisTurn).filter((x) => x in c.scenario.projects).length >= BILLS) return 'The Saeima cannot digest more than two bills in one sitting.';
    if ((p.cost ?? 0) > s.stats.money) return `Needs ${p.cost} in the reserve.`;
  }
  if (a.special === 'work') {
    const r = s.regions[target];
    if (r.owner !== 'LV') return 'You do not hold it.';
    if (r.works >= 3) return 'Finished.';
    if (s.flags.workedThisTurn[target]) return 'Enough for this half-year.';
    if (s.stats.money < 1) return 'Needs 1 in the reserve.';
    if (s.t < T(c.regions[target].work.from)) return `Not before ${label(T(c.regions[target].work.from))}.`;
  }
  if ((a.cost ?? 0) > s.stats.money) return `Needs ${a.cost} in the reserve.`;
  if ((a.ap ?? 1) > s.ap) return s.ap === 0 ? 'No decisions left this turn.' : `Needs ${a.ap} decisions.`;
  return null;
}

const visibleNow = (s, a) => {
  if (a.office !== 'any' && ![a.office].flat().includes(s.office)) return false;
  if (a.to && s.t > T(a.to)) return false;
  if (a.from && s.t + s.span - 1 < T(a.from) - 6) return false;
  if (a.once && s.flags[`did_${a.id}`]) return false;
  if (a.show && !test(s, a.show)) return false;
  return true;
};

function oddsOf(s, c, a, target) {
  if (a.special === 'motion') return motionChance(s);
  if (a.special === 'project' && s.office !== 'pm') return sponsorChance(s, c, target);
  return a.odds ? chance(s, a.odds) : null;
}

/** Actions for a group: 'parliament', 'project', 'region', 'country:estonia', 'bloc'. */
export function listActions(s, c, group, target = null) {
  return c.actions.filter((a) => a.group === group && visibleNow(s, a)).map((a) => {
    const reason = s.phase === 'act' ? why(s, c, a, target) : 'Deal with what is on your desk first.';
    return { action: a, target, enabled: !reason, reason, odds: oddsOf(s, c, a, target), cost: a.special === 'project' ? c.scenario.projects[target].cost ?? 0 : a.special === 'work' ? 1 : a.cost ?? 0 };
  });
}
export const motionChance = (s) => clamp(P.rivalRisk({ ...s, span: 6 }) * 0.9 + 0.12 + (s.stats.party - 20) * 0.004, 0.08, 0.85);
/** Getting a law through without being head of government. */
export function sponsorChance(s, c, id) {
  const p = c.scenario.projects[id];
  const inside = s.office === 'minister';
  const near = inside && p.ministry === s.cabinet.ministry;
  const friends = (p.likes ?? []).filter((b) => s.cabinet?.in.includes(b)).length;
  const foes = (p.dislikes ?? []).filter((b) => s.cabinet?.in.includes(b)).length;
  return clamp((near ? 0.85 : inside ? 0.5 : 0.28) + friends * 0.08 - foes * 0.08, 0.1, 0.95);
}

/** One step of a national project, whoever takes it. */
export function stepProject(s, c, id, ctx = {}) {
  const p = c.scenario.projects[id];
  const n = (s.projects[id] ?? 0) + 1;
  if (p.cost) s.stats.money -= p.cost;
  s.projects[id] = n;
  s.flags.workedThisTurn[id] = true;
  (s.flags.movedAt ??= {})[id] = s.t;
  const effects = [...(p.each ?? []), ...(p.likes ?? []).map((b) => [`mood.${b}`, 5]), ...(p.dislikes ?? []).map((b) => [`mood.${b}`, -5])];
  const deltas = apply(s, c, effects, ctx);
  const finish = n >= p.steps;
  if (finish) {
    for (const d of apply(s, c, p.finish, ctx)) { const prev = deltas.find((x) => x.path === d.path); if (prev) prev.to = d.to; else deltas.push(d); }
    s.notes.push({ w: 76, kind: 'home', head: p.headline, body: p.body });
    s.marks.push('star');
  }
  return { deltas, text: p.texts[n - 1], finish };
}
function stepWork(s, c, region) {
  const r = s.regions[region]; const w = c.regions[region].work;
  s.stats.money -= 1;
  r.works += 1;
  s.flags.workedThisTurn[region] = true;
  const deltas = apply(s, c, [...w.each, ...(r.works >= 3 ? w.finish : [])]);
  if (r.works >= 3) { s.notes.push({ w: 70, kind: 'home', head: w.headline, body: w.body }); s.marks.push('star'); }
  deltas.unshift({ path: 'money', from: s.stats.money + 1, to: s.stats.money });
  return { deltas, text: w.texts[r.works - 1], finish: r.works >= 3 };
}

export function act(s, c, actionId, target = null) {
  const a = c.actionById[actionId];
  const reason = s.phase === 'act' ? why(s, c, a, target) : 'Not now.';
  if (reason) throw new Error(`${actionId}: ${reason}`);
  s.ap -= a.ap ?? 1;
  if (a.group.startsWith('country:')) s.flags.lastAbroad = s.t;
  if (a.cost) s.stats.money -= a.cost;
  if (a.cool) s.cool[target ? `${a.id}:${target}` : a.id] = s.t + a.cool;
  if (a.once) s.flags[`did_${a.id}`] = true;
  let out;
  if (a.special === 'project') {
    const odds = oddsOf(s, c, a, target);
    const won = odds === null || rand(s) < odds;
    out = won ? { won: true, risky: odds !== null, ...stepProject(s, c, target) }
      : { won: false, risky: true, deltas: apply(s, c, [['party', 0.4]]), text: 'The bill is sent to a committee. The committee is sent on holiday.' };
    out.title = c.scenario.projects[target].name;
  } else if (a.special === 'work') { out = { won: true, risky: false, ...stepWork(s, c, target) }; out.title = c.regions[target].work.name; }
  else if (a.special === 'dinner') {
    const name = c.scenario.blocs[target].name;
    out = { won: true, risky: false, deltas: apply(s, c, [[`mood.${target}`, s.office === 'pm' && s.cabinet.in.includes(target) ? 13 : 9]]), text: c.news.dinners[pickFresh(s, c.news.dinners.length, 'dinners')].replace('{bloc}', name), title: `Dinner with ${name}` };
  } else if (a.special === 'reshuffle') { s.talks = { kind: 'lead', why: 'reshuffle' }; s.phase = 'talks'; out = { won: true, risky: false, deltas: [], text: '', silent: true }; }
  else if (a.special === 'motion') {
    const won = rand(s) < motionChance(s);
    out = { won, risky: true, deltas: apply(s, c, won ? [['party', 0.6], ['trust', -2]] : [['party', -0.8], ['strength', 8]]), headline: won ? 'CABINET FALLS ON VOTE OF NO CONFIDENCE' : 'CABINET SURVIVES A VOTE', weight: won ? 85 : 52,
      text: won ? 'The motion carries by a handful of votes. The ministers clear their desks with practised hands.' : 'The motion fails. The cabinet’s friends enjoy your speech more than you did.' };
    if (won) { s.marks.push('chevron'); P.lookForCabinet(s, c, 'motion'); settleAfterFall(s, c); }
  } else if (a.special === 'resign') {
    const wasPm = s.office === 'pm';
    out = { won: true, risky: false, deltas: apply(s, c, [['party', 1.2], ...(wasPm ? [['trust', 1]] : [])]), headline: wasPm ? 'HEAD OF GOVERNMENT RESIGNS' : 'MINISTER WALKS OUT', weight: 80, text: 'You leave with your papers, your hat and, for the moment, your reputation.' };
    s.marks.push('chevron');
    if (wasPm) { s.cabinet = null; s.office = 'opposition'; P.rivalForms(s, c, { asked: false }); }
    else {
      const ids = s.cabinet.in.filter((x) => x !== s.bloc);
      const left = ids.reduce((x, b) => x + s.blocs[b].seats, 0);
      if (left < majority(s) && rand(s) < 0.65) P.lookForCabinet(s, c, 'resigned');
      else { s.cabinet = { ...s.cabinet, in: ids, you: null, ministry: null, strength: clamp(s.cabinet.strength - 18, 0, 100) }; s.office = 'opposition'; }
    }
    settleAfterFall(s, c);
  } else out = resolve(s, a, { c });
  if (a.cost && out.deltas) out.deltas.unshift({ path: 'money', from: s.stats.money + a.cost, to: s.stats.money });
  clampAll(s);
  if (out.headline) s.notes.push({ w: out.weight ?? 35, kind: 'action', head: out.headline, body: out.body ?? out.text });
  record(s, 'act', { id: a.id, ...(target ? { target } : {}), ...outcome(out) });
  return { ...out, action: a, target };
}
function settleAfterFall(s, c) {
  if (s.talks) { s.phase = 'talks'; return; }
  s.ap = Math.min(s.ap, maxActions(s));
  if (s.phase !== 'act') settle(s, c);
}

/** Every action with every target it can have; used by the automatic players and the tests. */
export function allActions(s, c) {
  const out = [];
  for (const g of new Set(c.actions.map((a) => a.group))) {
    const targets = g === 'project' ? Object.keys(c.scenario.projects) : g === 'region' ? Object.keys(s.regions) : g === 'bloc' ? Object.keys(s.blocs).filter((b) => b !== s.bloc && b !== 'red' && s.blocs[b].seats) : [null];
    for (const t of targets) out.push(...listActions(s, c, g, t));
  }
  return out;
}

// ---------------------------------------------------------------- end of turn

function rivalWorks(s, c) {
  const steps = s.span >= 4 ? 2 : 1;
  const done = [];
  for (let i = 0; i < steps; i++) {
    const pickd = chooseProject(s, c, rand(s));
    if (!pickd) break;
    if (pickd.region) { stepWork(s, c, pickd.region); done.push(c.regions[pickd.region].work.name); }
    else { stepProject(s, c, pickd.project, { skip: ['party', 'mood.'] }); done.push(c.scenario.projects[pickd.project].name); }
  }
  if (done.length) s.notes.push({ w: 5, kind: 'cabinet', head: null, body: done.join('; ') });
}

export function endTurn(s, c) {
  if (s.phase !== 'act') throw new Error('Finish what is on your desk first');
  const before = s.opening;
  if (s.office !== 'pm') rivalWorks(s, c);
  auditProjects(s, c);
  const season = runSeason(s, c);
  P.driftMoods(s, c);
  driftParty(s, c, P.baseline(s, c));
  if (s.t < T('1934-05')) for (const e of P.runPolitics(s, c)) { s.marks.push(e.type === 'walkout' ? 'zigzag' : 'chevron'); s.notes.push(politicsNote(s, c, e)); }
  clampAll(s);

  s.paper = buildPaper(s, c, { before, season });
  s.history.push({ t: s.t, span: s.span, office: s.office, motif: motif(s), head: s.paper.lead.head, stats: rounded(s.stats), seats: s.cabinet ? cabinetSeats(s) : 0 });
  s.marks = [];

  const ending = checkEnding(s, c);
  s.t += s.span;
  s.turn += 1;
  s.span = spanAt(s.t);
  s.phase = 'paper';
  if (ending) s.over = finalReport(s, c, ending);
  return s.paper;
}
function politicsNote(s, c, e) {
  const N = c.news.politics;
  const x = pick(s, N[e.type]);
  const name = e.bloc ? c.scenario.blocs[e.bloc].name : '';
  const fill = (t) => t.replaceAll('{BLOC}', name.toUpperCase()).replaceAll('{bloc}', name).replaceAll('{leader}', s.leader).replaceAll('{LEADER}', s.leader.toUpperCase());
  return { w: { walkout: 74, fallen: 92, rivalfell: 80 }[e.type], kind: 'politics', head: fill(x.head), body: fill(x.body) };
}
const rounded = (st) => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.round(v * 10) / 10]));

/** Which woven sign marks this turn on the belt. */
function motif(s) {
  if (s.marks.includes('cross')) return 'cross';
  if (s.marks.includes('chevron')) return 'chevron';
  if (s.marks.includes('star')) return 'star';
  if (s.marks.includes('zigzag')) return 'zigzag';
  return 'jumis';
}

function checkEnding(s, c) {
  if (s.t >= T('1934-05')) return 'final';
  // The neighbours lost their parliaments in 1926. It could happen here early, if nobody respects this one.
  if (s.t >= T('1926-07') && s.t < T('1934-01') && s.stats.trust < 14 && rand(s) < 0.35) return 'early';
  if (s.stats.people <= 6) return 'streets';
  return null;
}

export function closePaper(s, c) {
  if (s.phase !== 'paper') return;
  if (s.over) { s.phase = 'over'; return; }
  if (s.t === T('1934-05')) s.score = tally(s, c); // counted before the night of 15 May, so that no answer is the one that pays
  beginTurn(s, c);
}
