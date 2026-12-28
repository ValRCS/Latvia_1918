// The turn cycle of the parliamentary years:
// cabinet talks -> budget (January) -> dispatches -> decisions -> resolution -> newspaper -> next turn.
// Pure game logic, like chapter 1: no DOM, no network, no clock. Everything random uses s.rng.

import * as lang from './lang.js';
import { WORDS, makeCycle, merge, pickFresh } from '../cycle.js';
import { fill as filled, fillAll, tr, words } from '../language.js';
import { hashSeed, rand, pick } from '../rng.js';
import { label, monthOf, parseMonth, yearOf } from '../calendar.js';
import { comes, mayCome } from '../arrivals.js';
import { LINES, ceiling, clampAll, defaultBudget, driftParty, income, runSeason, setBudget } from './economy.js';
import * as P from './parliament.js';
import { cabinetLeaning, chooseProject } from './ai.js';
import { settleOpening } from './start.js';
import { votes, workAt } from './works.js';
import './special.js';
import { buildPaper } from './news.js';
import { finalReport, tally } from './endings.js';
import { record } from '../log.js';
import { bind } from '../press.js';
import { dress } from '../wording.js';
import { BUILD } from '../version.js';
import { begun, goOn } from '../begun.js';

const { apply: applyEffects, cabinetSeats, chance, clamp, majority, test } = lang;
export { pickFresh };
export const SAVE_VERSION = 1;
/** How many national projects can move forward in one turn. */
export const BILLS = 2;
export const DEFAULT_LINES = { farms: 2, schools: 2, army: 2, towns: 2, trade: 2 };
const T = parseMonth;
const apply = (s, c, effects, more = {}) => applyEffects(s, effects, { c, ...more });
/** Anything with variants, as it is worded in the present situation. */
export const dressed = (s, item) => dress(item, (v) => test(s, v.if));

/** Begins from a result: the player's own chapter 1, or the historical one with a party chosen. */
export function newGame(c, { from, seed = String(Date.now()) }) {
  const S = c.scenario;
  const s = {
    v: SAVE_VERSION, chapter: '1920', build: BUILD, ...begun(c, { from: structuredClone(from) }), seed: String(seed), rng: hashSeed(seed),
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

/** Turns in which something can still be done before the last night of the chapter, this one included. */
export function turnsLeft(s) { let n = 0; for (let t = s.t; t < T('1934-05'); t += spanAt(t)) n += 1; return n; }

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

  const due = c.events.filter((e) => !e.filler && !e.dynamic && mayCome(s, e));
  const queue = due.filter((e) => comes(s, e, chance))
    .sort((a, b) => (b.priority ?? 50) - (a.priority ?? 50)).map((e) => e.id);
  const angry = unhappyPartner(s);
  if (angry && s.t < T('1934-03') && rand(s) < 0.75) { s.extra.ultimatum = { bloc: angry, pretext: pickFresh(s, c.news.pretexts.length, 'pretexts') }; queue.push('ultimatum'); }
  const live = queue.filter((id) => test(s, c.eventById[id].if)).length;
  // How many small ones a turn gets that has none, one or two of its own. Campaigns from before 0.8.1 have the first line of figures.
  const wanted = (c.scenario.fillers ?? [1, 0.55])[live] ?? 0;
  if (wanted && s.t < T('1934-03')) {
    const fillers = c.events.filter((e) => e.filler && mayCome(s, e) && test(s, e.if));
    const n = Math.floor(wanted) + (wanted % 1 && rand(s) < wanted % 1 ? 1 : 0);
    for (let i = 0; i < n && fillers.length; i++) queue.push(fillers.splice(Math.floor(rand(s) * fillers.length), 1)[0].id);
  }
  s.queue = queue;
  settle(s, c);
}

const unhappyPartner = (s) => (s.office !== 'pm' || !s.cabinet ? null : s.cabinet.in.filter((id) => id !== s.bloc && s.blocs[id].mood < 40).sort((a, b) => s.blocs[a].mood - s.blocs[b].mood)[0] ?? null);

/** What comes before any dispatch: cabinet talks, then the budget. */
function first(s, c) {
  if (s.talks) { s.phase = 'talks'; return true; }
  if (!s.budgetDue) return false;
  if (s.office === 'pm') { s.phase = 'budget'; return true; }
  s.budgetDue = false;
  const wants = {};
  for (const id of s.cabinet.in) for (const p of c.scenario.blocs[id].prices) if (p.type === 'line' && rand(s) < 0.75) wants[p.line] = p.min;
  setBudget(s, c, fit(defaultBudget(s, c, wants), ceiling(s, c)));
  return false;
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
function fill(s, c, plain) {
  const e = dressed(s, plain);
  if (!e.dynamic && !e.regional) return e;
  if (e.regional) {
    const r = c.regions[s.lost ?? 'latgale'].name;
    return fillAll(e, { REGION: r.toUpperCase(), region: r });
  }
  const x = s.extra[e.id];
  if (!x) return null;
  const [pretext, gift] = c.news.pretexts[x.pretext];
  return fillAll(JSON.parse(JSON.stringify(e).replaceAll('@bloc', x.bloc)), { bloc: c.scenario.blocs[x.bloc].name, pretext, gift });
}

export const lobbyChance = (s, c) => clamp((s.office === 'minister' ? 0.5 : 0.25) + (s.stats.party - P.baseline(s, c)) * 0.015 + (50 - (s.cabinet?.strength ?? 50)) * 0.005, 0.1, 0.85);
/** What it does to the player to back, denounce or lobby a cabinet. */
export function stance(s, { stance: way, bad, swayed }) {
  const inside = s.office === 'minister';
  return {
    back: [['strength', 6], ['party', bad ? -1 : inside ? 0.7 : 0.4], ['trust', 0.6]],
    denounce: [['strength', inside ? -14 : -8], ['party', bad ? 2 : inside ? 0.2 : 0.6]],
    lobby: swayed ? [['party', bad ? -1 : 1.3]] : [['party', -0.2]],
  }[way];
}

const cycle = makeCycle({ lang, clampAll, maxActions, mine: (s, e) => mine(s, e), first, fill, subject, lean: cabinetLeaning, lobbyChance, stance, why: special, odds: oddsOf, cost: costOf, perform, dress: dressed, words: WORDS });
export const { currentEvent, eventOptions, decide, respond, listActions, act } = cycle;
const { settle } = cycle;
/** Picks up a saved campaign. Before version 0.7.1 a dispatch could carry a project past its last step. */
export function resume(s, c) {
  goOn(s, c);
  for (const [id, n] of Object.entries(s.projects)) s.projects[id] = Math.min(n, c.scenario.projects[id]?.steps ?? n);
  return cycle.resume(s, c);
}

// ---------------------------------------------------------------- talks and budget

export function form(s, c, picks) {
  const before = s.office;
  P.formCabinet(s, c, picks);
  record(s, 'form', { picks: Object.fromEntries(Object.entries(picks).map(([id, chosen]) => [id, [...chosen]])) });
  if (before !== 'pm' && s.apTurn === s.turn) s.ap = Math.min(s.ap + 1, 3);
  if (before !== 'pm') s.notes.push({ w: 78, kind: 'politics', head: tr('notes.forms', { LEADER: s.leader.toUpperCase() }), body: tr(s.cabinet.in.length === 1 ? 'notes.behindOne' : 'notes.behind', { n: words('numbers')[s.cabinet.in.length], seats: cabinetSeats(s), size: s.chamber.size }) });
  settle(s, c);
}
export function declineLead(s, c) { const { why } = s.talks ?? {}; P.declineLead(s, c); record(s, 'decline', { why }); settle(s, c); }
export function acceptPost(s, c, m) { P.acceptPost(s, c, m); record(s, 'accept', { ministry: m }); s.notes.push({ w: 60, kind: 'politics', head: tr('notes.joinsTheCabinet', { toUpperCase: s.leader.toUpperCase() }), body: tr('notes.theNewSaysThe', { title: c.scenario.ministries[m].title }) }); settle(s, c); }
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
  s.notes.push({ w: broken.length ? 58 : 44, kind: 'home', head: broken.length ? tr('notes.budgetPassesFriendshipsSuffer') : tr('notes.budgetPasses'), body: broken.length ? tr('notes.rememberBeingPromisedSomething', { bloc: c.scenario.blocs[broken[0].bloc].name }) : tr('notes.theFinanceMinisterDescribes') });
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

/** Reasons that only this chapter knows. */
function special(s, c, a, target) {
  if (a.special === 'project') {
    if (isDone(s, c, target)) return tr('notes.finished');
    const p = c.scenario.projects[target];
    if (!test(s, p.show)) return WORDS.conditions;
    if (p.from && s.t + s.span - 1 < T(p.from)) return WORDS.notBefore(label(T(p.from)));
    if (!test(s, p.if)) return p.needs;
    if (s.flags.workedThisTurn[target]) return s.span > 1 ? tr('notes.enoughForThisHalf') : tr('notes.enoughForThisMonth');
    if (Object.keys(s.flags.workedThisTurn).filter((x) => x in c.scenario.projects).length >= BILLS) return tr('notes.theSaeimaCannotDigest');
    if ((p.cost ?? 0) > s.stats.money) return WORDS.needsReserve(p.cost);
    const v = votes(s, c, target);
    if (v && v.yes < v.need) return tr('votes.short', { need: v.need, n: v.yes });
  }
  if (a.special === 'work') {
    const at = workAt(s, c, target);
    if (s.regions[target].owner !== 'LV') return tr('notes.youDoNotHold');
    if (at.done) return tr('notes.finished');
    if (s.flags.workedThisTurn[target]) return tr('notes.enoughForThisHalf');
    if (s.stats.money < 1) return WORDS.needsReserve(1);
    if (s.t < T(at.work.from)) return WORDS.notBefore(label(T(at.work.from)));
  }
  return null;
}
function oddsOf(s, c, a, target) {
  if (a.special === 'motion') return motionChance(s);
  if (a.special === 'project' && s.office !== 'pm') return c.scenario.projects[target].vote ? null : sponsorChance(s, c, target); // two thirds are two thirds, whoever brings the bill
  return null;
}
function costOf(s, c, a, target) { return a.special === 'project' ? c.scenario.projects[target].cost ?? 0 : a.special === 'work' ? 1 : null; }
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
  // Whoever votes for a law that needs more than a majority has done a favour, and knows it.
  const favours = p.vote && !ctx.skip ? votes(s, c, id).list.filter((x) => x.for && x.id !== s.bloc).map((x) => [`mood.${x.id}`, -p.vote.favour]) : [];
  const effects = [...favours, ...(p.each ?? []), ...(p.likes ?? []).map((b) => [`mood.${b}`, 5]), ...(p.dislikes ?? []).map((b) => [`mood.${b}`, -5])];
  const deltas = apply(s, c, effects, ctx);
  const finish = n >= p.steps;
  if (finish) {
    merge(deltas, apply(s, c, p.finish, ctx));
    s.notes.push({ w: 76, kind: 'home', head: p.headline, body: p.body });
    s.marks.push('star');
  } else if (p.news?.[n - 1]) s.notes.push({ w: p.weight ?? 60, kind: 'home', ...p.news[n - 1] });
  return { deltas, text: p.texts[n - 1], finish };
}
function stepWork(s, c, region) {
  const { work: w, n, steps } = workAt(s, c, region); const finish = n + 1 >= steps;
  s.stats.money -= 1;
  s.regions[region].works += 1;
  s.flags.workedThisTurn[region] = true;
  const deltas = apply(s, c, [...w.each, ...(finish ? w.finish : [])]);
  if (finish) { s.notes.push({ w: 70, kind: 'home', head: w.headline, body: w.body }); s.marks.push('star'); }
  deltas.unshift({ path: 'money', from: s.stats.money + 1, to: s.stats.money });
  return { deltas, text: w.texts[n], finish };
}

function perform(s, c, a, target, chances) {
  let out;
  if (a.special === 'project') {
    const odds = chances();
    const won = odds === null || rand(s) < odds;
    out = won ? { won: true, risky: odds !== null, ...stepProject(s, c, target) }
      : { won: false, risky: true, deltas: apply(s, c, [['party', 0.4]]), text: tr('notes.theBillIsSent') };
    out.title = c.scenario.projects[target].name;
  } else if (a.special === 'work') { const { work } = workAt(s, c, target); out = { won: true, risky: false, ...stepWork(s, c, target) }; out.title = work.name; }
  else if (a.special === 'dinner') {
    const name = c.scenario.blocs[target].name;
    out = { won: true, risky: false, deltas: apply(s, c, [[`mood.${target}`, s.office === 'pm' && s.cabinet.in.includes(target) ? 13 : 9]]), text: filled(c.news.dinners[pickFresh(s, c.news.dinners.length, 'dinners')], { bloc: name }), title: tr('notes.dinnerWith', { name }) };
  } else if (a.special === 'reshuffle') { s.talks = { kind: 'lead', why: 'reshuffle' }; s.phase = 'talks'; out = { won: true, risky: false, deltas: [], text: '', silent: true }; }
  else if (a.special === 'motion') {
    const won = rand(s) < motionChance(s);
    out = { won, risky: true, deltas: apply(s, c, won ? [['party', 0.6], ['trust', -2]] : [['party', -0.8], ['strength', 8]]), headline: won ? tr('notes.cabinetFallsOnVote') : tr('notes.cabinetSurvivesAVote'), weight: won ? 85 : 52, ...(won ? {} : { body: tr('notes.itFailedTheCabinets') }),
      text: won ? tr('notes.theMotionCarriesBy') : tr('notes.theMotionFailsThe') };
    if (won) { s.marks.push('chevron'); P.lookForCabinet(s, c, 'motion'); settleAfterFall(s, c); }
  } else if (a.special === 'resign') {
    const wasPm = s.office === 'pm';
    out = { won: true, risky: false, deltas: apply(s, c, [['party', 1.2], ...(wasPm ? [['trust', 1]] : [])]), headline: wasPm ? tr('notes.headOfGovernmentResigns') : tr('notes.ministerWalksOut'), weight: 80, text: tr('notes.youLeaveWithYour'), body: tr('notes.leftWithSomePapers', { leader: s.leader }) };
    s.marks.push('chevron');
    if (wasPm) P.stepDown(s, c);
    else {
      const ids = s.cabinet.in.filter((x) => x !== s.bloc);
      const left = ids.reduce((x, b) => x + s.blocs[b].seats, 0);
      if (left < majority(s) && rand(s) < 0.65) P.lookForCabinet(s, c, 'resigned');
      else { s.cabinet = { ...s.cabinet, in: ids, you: null, ministry: null, strength: clamp(s.cabinet.strength - 18, 0, 100) }; s.office = 'opposition'; }
    }
    settleAfterFall(s, c);
  }
  return out;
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
    if (pickd.region) { const { work } = workAt(s, c, pickd.region); stepWork(s, c, pickd.region); done.push(work.name); }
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
  bind(s);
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
  const said = fillAll({ head: x.head, body: x.body }, { BLOC: name.toUpperCase(), bloc: name, leader: s.leader, LEADER: s.leader.toUpperCase() });
  return { w: { walkout: 74, fallen: 92, rivalfell: 80 }[e.type], kind: 'politics', ...said };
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
