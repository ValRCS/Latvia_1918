// The turn cycle of chapter 3. With a Saeima: talks -> budget -> dispatches -> decisions -> resolution -> newspaper.
// Without one: budget -> dispatches -> decisions -> resolution -> newspaper, and nobody to ask.
// Pure game logic, like the other chapters: no DOM, no network, no clock. Everything random uses s.rng.

import * as lang from './lang.js';
import { WORDS, makeCycle, merge, pickFresh } from '../cycle.js';
import { fill as filled, fillAll, listing } from '../language.js';
import { hashSeed, rand, pick } from '../rng.js';
import { label, monthOf, parseMonth, yearOf } from '../calendar.js';
import { comes, mayCome } from '../arrivals.js';
import { LINES, ceiling, defaultBudget, driftParty, setBudget } from '../republic/economy.js';
import * as P from '../republic/parliament.js';
import { cabinetLeaning } from '../republic/ai.js';
import { chooseWork, withoutYou } from './ai.js';
import { appoint, chairsOf, driftRegime, palaceRisk, quick, CHAIRS, KINDS } from './regime.js';
import { runSeason } from './economy.js';
import { counterChance, fight, holdChance, juneChance, juneReasons, rigaLost, targets, winterChance } from './front.js';
import { comeChance, estoniaChance } from './sum.js';
import { settleChance, summerOdds } from './summer.js';
import { oddsRange, sight, spread, writeReports } from './reports.js';
import { settleOpening } from './start.js';
import { reopen } from './peace.js';
import { berlinChance, refusalChance, thawChance, throughNovember } from './special.js';
import { buildPaper } from './news.js';
import { finalReport } from './endings.js';
import { dress, retold } from '../wording.js';
import { record } from '../log.js';
import { bind } from '../press.js';
import { BUILD } from '../version.js';
import { begun, goOn } from '../begun.js';

const { apply: applyEffects, clamp, clampAll, cabinetSeats, chance, get, majority, resolve, test, PILLARS } = lang;
export const SAVE_VERSION = 1;
/** How many national projects a parliament can digest in one turn. */
export const BILLS = 2;
const T = parseMonth;
const apply = (s, c, effects, more = {}) => applyEffects(s, effects, { c, ...more });
const text = (c, key, map = {}) => c.say(`engine.${key}`, map);
/** Anything with variants, as it is worded in the present situation. */
export const dressed = (s, item) => dress(item, (v) => test(s, v.if));

/** What a counterattack does, written as the rules write it. */
export const COUNTER = { odds: {}, win: { effects: [['people', 6], ['men', -3], ['arms', -2]] }, lose: { effects: [['people', -2], ['men', -5], ['arms', -5]] } };

/** from: a finished chapter 2, or history in the same shape. way: 'leader' or 'saeima'. */
export function newGame(c, { from, way, seed = String(Date.now()) }) {
  const S = c.scenario;
  const s = {
    v: SAVE_VERSION, chapter: '1934', build: BUILD, ...begun(c, { from: structuredClone(from), way }), seed: String(seed), rng: hashSeed(seed), way,
    t: T(S.start), span: spanAt(T(S.start)), turn: 1, phase: 'event',
    party: from.party, bloc: S.parties[from.party].bloc, leader: from.leader, office: 'opposition', out: 0,
    ap: 0, stats: {}, rel: {}, regions: {}, pillars: {}, chairs: null, blocs: {}, chamber: null, cabinet: null, talks: null, fell: null,
    projects: {}, budget: { year: 1934, lines: { ...S.firstBudget }, income: 10, left: 0 }, budgetDue: false, orders: [], callup: 0, war: null,
    told: {}, inspected: [], flags: {}, done: {}, cool: {}, queue: [], leanings: {}, extra: {}, lost: null,
    notes: [], paper: null, history: [], log: [], marks: [], over: null,
    from: { source: from.source, campaign: from.campaign, date: from.date, regions: Object.fromEntries(Object.entries(from.regions).map(([k, r]) => [k, r.owner === 'LV'])), place: from.place, was: from.was ?? null },
  };
  settleOpening(s, c, from);
  clampAll(s);
  beginTurn(s, c);
  return s;
}

/** Time slows down as the danger comes nearer. */
export function spanAt(t) {
  if (t === T('1934-05')) return 2;
  if (t < T('1938-01')) return 6;
  if (t < T('1939-07')) return 3;
  if (t === T('1939-07') || t === T('1940-01') || t === T('1940-08') || t === T('1940-10')) return 2;
  return 1;
}
export const TURNS = 28;

export function maxActions(s) {
  const long = s.span >= 2;
  if (s.way === 'leader') return Math.max(2, (long ? 3 : 2) - (s.flags.saeima && long ? 1 : 0)) + (chairsOf(s, 'agrees') >= 3 && long ? 1 : 0);
  return (s.office === 'pm' && long ? 3 : 2) + (s.flags.decrees && s.t < T('1940-06') ? 1 : 0);
}

export function beginTurn(s, c) {
  s.ap = maxActions(s);
  s.opening = { ...s.stats };
  s.openingMoods = Object.fromEntries([...Object.entries(s.pillars), ...Object.entries(s.blocs)].map(([k, b]) => [k, b.mood]));
  s.notes = [];
  s.extra = {};
  s.leanings = {};
  s.inspected = [];
  s.phase = 'event';
  s.flags.workedThisTurn = {};
  writeReports(s, c);

  if (s.flags.fallen) { s.queue = [s.flags.fallen === 'conquered' ? 'riga_falls' : null, s.flags.fate ? null : 'monday'].filter(Boolean); settle(s, c); return; }
  if (s.fell) { const why = s.fell; s.fell = null; P.lookForCabinet(s, c, why); }
  s.budgetDue = monthOf(s.t) === 1 && s.budget.year !== yearOf(s.t);

  const due = c.events.filter((e) => !e.filler && !e.dynamic && !e.called && mayCome(s, e));
  const queue = due.filter((e) => comes(s, e, chance))
    .sort((a, b) => (b.priority ?? 50) - (a.priority ?? 50)).map((e) => e.id);
  // Once a year a minister who argues does what he was appointed for.
  if (s.way === 'leader' && s.t < T('1939-09') && s.span >= 2 && s.t - (s.flags.lastRefusal ?? T('1934-06')) >= 12) {
    const who = CHAIRS.filter((id) => s.chairs[id].kind === 'argues');
    if (who.length && rand(s) < 0.8) { const chair = pick(s, who); s.extra.refusal = { chair, name: s.chairs[chair].name, over: openRefusal(s, c) }; s.flags.lastRefusal = s.t; queue.push('refusal'); }
  }
  const angry = unhappyPartner(s);
  if (angry && !P.lastSpring(s) && rand(s) < 0.75) { s.extra.ultimatum = { bloc: angry, pretext: pickFresh(s, c.news.pretexts.length, 'pretexts') }; queue.push('ultimatum'); }
  const live = queue.filter((id) => test(s, c.eventById[id].if)).length;
  if (live < 3 && s.t < T('1939-09')) {
    const fillers = c.events.filter((e) => e.filler && mayCome(s, e) && test(s, e.if));
    const n = live === 0 ? 2 : live === 1 ? 1 : rand(s) < 0.6 ? 1 : 0;
    for (let i = 0; i < n && fillers.length; i++) queue.push(fillers.splice(Math.floor(rand(s) * fillers.length), 1)[0].id);
  }
  s.queue = queue;
  settle(s, c);
}
/** What a minister can refuse. Some of it only occurs to a leader whom nobody may contradict. */
function openRefusal(s, c) {
  const list = c.news.refusals;
  for (let n = 0; n < list.length; n++) { const i = pickFresh(s, list.length, 'refusals'); if (test(s, list[i].if)) return i; }
  return list.findIndex((x) => test(s, x.if));
}
const unhappyPartner = (s) => (s.way !== 'saeima' || s.office !== 'pm' || !s.cabinet ? null : s.cabinet.in.filter((id) => id !== s.bloc && s.blocs[id].mood < 40).sort((a, b) => s.blocs[a].mood - s.blocs[b].mood)[0] ?? null);

// ---------------------------------------------------------------- hooks for the shared cycle

function first(s, c) {
  if (s.flags.fallen) return false;
  if (s.talks) { s.phase = 'talks'; return true; }
  if (!s.budgetDue) return false;
  if (s.office === 'pm') { s.phase = 'budget'; return true; }
  s.budgetDue = false;
  const wants = s.t >= T('1938-01') ? { army: 3 } : {};
  for (const id of s.cabinet.in) for (const p of c.scenario.blocs[id].prices) if (p.type === 'line' && rand(s) < 0.6) wants[p.line] = p.min;
  setBudget(s, c, fit(defaultBudget(s, c, wants), ceiling(s, c)));
  return false;
}
export function fit(lines, most) {
  const out = { ...lines };
  while (LINES.reduce((a, k) => a + out[k], 0) > most) { const k = [...LINES].sort((a, b) => out[b] - out[a])[0]; out[k] -= 1; }
  return out;
}
/** When the state has fallen there is nothing more to decide. One page is printed, and the story ends. */
function last(s, c) {
  if (!s.flags.fallen) return false;
  s.phase = 'act';
  endTurn(s, c);
  return true;
}
const subject = (s, e) => (e.dynamic ? { ...s.extra[e.id] } : {});

/** Who decides? In the hours that matter the leaders of all parties sit in one room, and yours is the voice that breaks the tie. */
export const mine = (s, e) => s.office === 'pm' || !!e.personal || (s.office === 'minister' && !!e.ministry && e.ministry === s.cabinet.ministry);

function fill(s, c, plain) {
  const e = dressed(s, plain);
  if (!e.dynamic) return e;
  const x = s.extra[e.id];
  if (!x) return null;
  let out = JSON.stringify(e); const map = {};
  if (x.bloc) { const [pretext, gift] = c.news.pretexts[x.pretext].words; out = out.replaceAll('@bloc', x.bloc); Object.assign(map, { bloc: c.scenario.blocs[x.bloc].name, pretext, gift }); }
  if (x.chair) { const r = c.news.refusals[x.over]; out = out.replaceAll('@chair', x.chair); Object.assign(map, { name: c.name(x.name), chair: c.scenario.chairs[x.chair].name, matter: r.matter, reason: r.reason }); }
  if (x.round) map.round = c.say(`engine.round${x.round}`);
  if ('yes' in x) Object.assign(map, { yes: x.yes, no: x.no });
  if ('few' in x) map.terms = penTerms(c, x);
  return fillAll(JSON.parse(out), map);
}

/** What is on the page that is about to be signed. */
function penTerms(c, { few, got, not }) {
  const say = (k, list) => list.length > 0 && text(c, `pen.${k}`, { list: listing(list.map((x) => text(c, `asked.${x}`))) });
  return [say('got', got), say('not', not), !got.length && !not.length && text(c, 'pen.nothing'), text(c, few ? 'pen.few' : 'pen.many')].filter(Boolean).join(' ');
}

export const lobbyChance = (s, c) => clamp((s.office === 'minister' ? 0.55 : 0.3) + (s.stats.party - P.baseline(s, c)) * 0.015 + (50 - (s.cabinet?.strength ?? 50)) * 0.005, 0.1, 0.85);
function stance(s, { stance: way, bad, swayed }) {
  const inside = s.office === 'minister';
  return {
    back: [['strength', 6], ['party', bad ? -1 : inside ? 0.7 : 0.4], ['trust', 0.6]],
    denounce: [['strength', inside ? -14 : -8], ['party', bad ? 2 : inside ? 0.2 : 0.6]],
    lobby: swayed ? [['party', bad ? -1 : 1.3]] : [['party', -0.2]],
  }[way];
}

/** What a choice would do to the chance that matters, worked out before it is made. */
const GAUGES = {
  october: (s, c) => comeChance(s, c, 'october'), come: (s, c) => comeChance(s, c, 'june'), november: throughNovember,
  winter: winterChance, summer: (s, c) => summerOdds(s, c).peace, estonia: estoniaChance, june: juneChance, thaw: thawChance, berlin: berlinChance, house: (s, c, advice) => refusalChance(s, advice), alone: (s, c) => c.rules.leash.unnoticed,
};
export const GAUGE_IDS = Object.keys(GAUGES);
const HARMLESS = ['atLeastQuiet', 'advance']; // named effects that can be tried out without anything happening
export function after(s, c, item) {
  const x = structuredClone(s);
  const effects = item.effects ?? [];
  apply(x, c, effects.filter((e) => e[0] !== 'fn' || HARMLESS.includes(e[1])));
  clampAll(x);
  const advice = effects.find((e) => e[1] === 'rollcall')?.[2];
  const f = (v) => GAUGES[item.shows](v, c, advice);
  const [lo, hi] = spread(x, c, f);
  return { id: item.shows, lo, hi, likely: f(sight(x, c, 'mid')) };
}
function view(s, c, item) {
  const out = {};
  if (item.odds && s.way === 'leader') out.range = oddsRange(s, c, item.odds, get);
  if (item.shows) out.shows = after(s, c, item);
  if (item.also) out.also = after(s, c, { ...item, shows: item.also });
  if (item.shows === 'june') out.reasons = juneReasons(s, c);
  return out;
}

const isDone = (s, c, id) => (s.projects[id] ?? 0) >= c.scenario.projects[id].steps;
/** Every decision says for itself whether it can be taken in a war: true, false, or 'only'. tests/thirties-logic.test.mjs sees to it. */
function closedByWar(s, c, a, target) {
  if (!s.war) return a.war !== 'only' ? null : text(c, s.flags.peace ? 'peaceSigned' : 'noWar');
  if (a.war || (a.special === 'project' && c.scenario.projects[target].war)) return null;
  return text(c, a.group === 'country:russia' ? 'warWithThem' : 'thereIsAWar');
}
function why(s, c, a, target) {
  const war = closedByWar(s, c, a, target);
  if (war) return war;
  if (a.special === 'project') {
    if (isDone(s, c, target)) return text(c, 'finished');
    const p = c.scenario.projects[target];
    const n = s.projects[target] ?? 0;
    if (p.from && s.t + s.span - 1 < T(p.from)) return WORDS.notBefore(label(T(p.from)));
    if (p.to && s.t > T(p.to)) return WORDS.passed;
    if (!test(s, p.if)) return p.needs;
    if (p.stepIf?.[n + 1] && !test(s, p.stepIf[n + 1])) return p.stepNeeds[n + 1];
    if (s.flags.workedThisTurn[target]) return text(c, 'enoughNow');
    if (s.way === 'saeima' && !P.lastSpring(s) && Object.keys(s.flags.workedThisTurn).filter((x) => x in c.scenario.projects).length >= BILLS) return text(c, 'twoBills');
    if ((p.cost ?? 0) > s.stats.money) return WORDS.needsReserve(p.cost);
  }
  if (a.special === 'work') {
    const r = s.regions[target];
    if (r.owner !== 'LV') return text(c, 'notYours');
    if (r.works >= 3) return text(c, 'finished');
    if (s.flags.workedThisTurn[target]) return text(c, 'enoughNow');
    if (s.stats.money < 1) return WORDS.needsReserve(1);
    if (s.t < T(c.regions[target].work.from)) return WORDS.notBefore(label(T(c.regions[target].work.from)));
  }
  if (a.group === 'region' && a.special !== 'work' && s.regions[target].owner !== 'LV') return text(c, 'notYours');
  if (a.special === 'counter') {
    if (s.regions[target].owner === 'LV') return text(c, 'alreadyYours');
    if (!c.regions[target].adjacent.some((r) => s.regions[r].owner === 'LV')) return text(c, 'cannotReach');
    if (s.flags.countered === s.t) return text(c, 'enoughNow');
  }
  if (a.special === 'appoint') {
    const [chair, kind] = target.split(':');
    if (s.chairs[chair].kind === kind) return text(c, 'sameKind');
    if (s.t - s.chairs[chair].since < 6) return text(c, 'justAppointed');
  }
  if (a.special === 'callup') {
    if (s.callup >= a.level) return text(c, 'alreadyCalled');
  }
  return null;
}
const calm = (s) => ({ ...s, span: 6 });
export const motionChance = (s) => clamp(P.rivalRisk(calm(s)) * 0.9 + 0.12 + (s.stats.party - 20) * 0.004, 0.08, 0.85);
export function sponsorChance(s, c, id) {
  const p = c.scenario.projects[id]; const inside = s.office === 'minister';
  const near = inside && p.ministry === s.cabinet.ministry;
  const n = (list) => (list ?? []).filter((b) => s.cabinet?.in.includes(b)).length;
  return clamp((near ? 0.85 : inside ? 0.55 : 0.3) + n(p.likes) * 0.08 - n(p.dislikes) * 0.08, 0.1, 0.95);
}
function oddsOf(s, c, a, target) {
  if (a.special === 'motion') return motionChance(s);
  if (a.special === 'project' && s.office !== 'pm') return sponsorChance(s, c, target);
  if (a.special === 'counter') return counterChance(s, c, target);
  return null;
}
function costOf(s, c, a, target) { return a.special === 'project' ? c.scenario.projects[target].cost ?? 0 : a.special === 'work' ? 1 : null; }

/** One step of a national project, whoever takes it. */
export function stepProject(s, c, id, ctx = {}) {
  const p = c.scenario.projects[id];
  const n = (s.projects[id] ?? 0) + 1;
  if (p.cost) s.stats.money -= p.cost;
  s.projects[id] = n;
  s.flags.workedThisTurn[id] = true;
  (s.flags.movedAt ??= {})[id] = s.t;
  const moods = s.way === 'saeima' ? [...(p.likes ?? []).map((b) => [`bloc.${b}`, 5]), ...(p.dislikes ?? []).map((b) => [`bloc.${b}`, -5])] : [];
  const deltas = apply(s, c, [...(p.each ?? []), ...(p.step?.[n] ?? []), ...moods], ctx);
  const finish = n >= p.steps;
  if (finish) {
    merge(deltas, apply(s, c, p.finish, ctx));
    s.notes.push({ w: p.weight ?? 76, kind: 'home', head: p.headline, body: p.body });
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

function perform(s, c, a, target, chances) {
  const sure = { won: true, risky: false };
  if (a.special === 'project') {
    const odds = chances();
    const won = odds === null || rand(s) < odds;
    const out = won ? { won: true, risky: odds !== null, ...stepProject(s, c, target) } : { won: false, risky: true, deltas: apply(s, c, [['party', 0.4]]), text: text(c, 'committee') };
    return { ...out, title: c.scenario.projects[target].name };
  }
  if (a.special === 'work') return { ...sure, ...stepWork(s, c, target), title: c.regions[target].work.name };
  if (a.special === 'dinner') {
    const leader = s.way === 'leader';
    const name = (leader || target === 'army' ? c.scenario.pillars : c.scenario.blocs)[target].name;
    const list = leader ? c.news.audiences : c.news.dinners;
    const path = leader || target === 'army' ? `mood.${target}` : `bloc.${target}`;
    return { ...sure, deltas: apply(s, c, [[path, leader ? 11 : s.office === 'pm' && s.cabinet.in.includes(target) ? 13 : 9], ...(leader ? [['candour', 0.8]] : [])]), text: filled(list[pickFresh(s, list.length, 'dinners')].text, { who: name }), title: text(c, leader ? 'audience' : 'dinner', { who: name }) };
  }
  if (a.special === 'appoint') {
    const [chair, kind] = target.split(':');
    const old = s.chairs[chair];
    const effects = { argues: [['candour', 3]], agrees: [['candour', old.kind === 'argues' ? -7 : -3]], friend: [['candour', old.kind === 'argues' ? -5 : -1], ['mood.officials', -5]] }[kind];
    if (chair === 'war' && old.kind === 'argues') effects.push(['mood.army', -9]);
    if (chair === 'war' && kind === 'argues') effects.push(['mood.army', 7]);
    appoint(s, c, chair, kind);
    const who = c.name(s.chairs[chair].name);
    return { ...sure, deltas: apply(s, c, effects), title: c.scenario.chairs[chair].name, text: text(c, `appointed.${kind}`, { old: c.name(old.name), name: who }), headline: text(c, 'appointedHead', { chair: c.scenario.chairs[chair].name.toUpperCase() }), body: text(c, 'appointedBody', { old: c.name(old.name), name: who }), weight: 50 };
  }
  if (a.special === 'counter') {
    const won = rand(s) < chances();
    s.flags.countered = s.t;
    s.flags.dead = Math.round(((s.flags.dead ?? 0) + 0.8) * 10) / 10;
    if (won) { s.regions[target].owner = 'LV'; s.marks.push('star'); }
    const name = c.regions[target].name;
    return { won, risky: true, title: a.label, deltas: apply(s, c, (won ? COUNTER.win : COUNTER.lose).effects), text: text(c, won ? 'counterWon' : 'counterLost', { region: name }), headline: text(c, won ? 'counterWonHead' : 'counterLostHead', { REGION: name.toUpperCase() }), weight: 88, ...(won ? {} : { body: text(c, 'counterLostBody') }) };
  }
  if (a.special === 'motion') {
    const won = rand(s) < motionChance(s);
    const out = { won, risky: true, deltas: apply(s, c, won ? [['party', 0.6], ['trust', -2]] : [['party', -0.8], ['strength', 8]]), headline: text(c, won ? 'motionWonHead' : 'motionLostHead'), weight: won ? 85 : 52, text: text(c, won ? 'motionWon' : 'motionLost') };
    if (won) { s.marks.push('chevron'); P.lookForCabinet(s, c, 'motion'); settleAfterFall(s, c); }
    return out;
  }
  if (a.special === 'reshuffle') { s.talks = { kind: 'lead', why: 'reshuffle' }; s.phase = 'talks'; return { ...sure, deltas: [], text: '', silent: true }; }
  if (a.special === 'resign') {
    const wasPm = s.office === 'pm';
    const out = { ...sure, deltas: apply(s, c, [['party', 1.2], ...(wasPm ? [['trust', 1]] : [])]), headline: text(c, wasPm ? 'resignHead' : 'walkHead'), weight: 80, text: text(c, 'resign'), body: text(c, 'resignBody') };
    s.marks.push('chevron');
    if (wasPm) P.stepDown(s, c); else {
      const ids = s.cabinet.in.filter((x) => x !== s.bloc);
      const left = ids.reduce((x, b) => x + s.blocs[b].seats, 0);
      if (left < majority(s) && rand(s) < 0.65) P.lookForCabinet(s, c, 'resigned');
      else { s.cabinet = { ...s.cabinet, in: ids, you: null, ministry: null, strength: clamp(s.cabinet.strength - 18, 0, 100) }; s.office = 'opposition'; }
    }
    settleAfterFall(s, c);
    return out;
  }
  if (a.special === 'callup') s.callup = a.level;
  return null; // the rest is written in the data
}
function settleAfterFall(s, c) {
  if (s.talks) { s.phase = 'talks'; return; }
  s.ap = Math.min(s.ap, maxActions(s));
  if (s.phase !== 'act') settle(s, c);
}

const cycle = makeCycle({ lang, clampAll, maxActions, mine: (s, e) => mine(s, e), first, last: (s, c) => last(s, c), fill, subject, lean: cabinetLeaning, lobbyChance, stance, why, odds: oddsOf, cost: costOf, perform, view, dress: dressed, press: (s) => (s.way === 'saeima' || s.flags.saeima ? 'free' : 'regime'), words: WORDS });
export const { currentEvent, eventOptions, decide, respond, listActions, act } = cycle;
/** Picks up a saved campaign. One that signed its peace before version 0.6.1 has its relations with Moscow reopened now. */
export function resume(s, c) {
  goOn(s, c);
  if (s.flags.peace && !s.flags.reopened && !s.over) reopen(s, c);
  return cycle.resume(s, c);
}
const { settle } = cycle;
export { quick, KINDS, CHAIRS, holdChance, targets };

/** Where an action can be aimed. */
export function targetsOf(s, c, group) {
  if (group === 'project') return Object.keys(c.scenario.projects).filter((id) => { const p = c.scenario.projects[id]; return !p.way || p.way === s.way; });
  if (group === 'region' || group === 'front') return Object.keys(s.regions);
  if (group === 'pillar') return s.way === 'leader' ? PILLARS : ['army'];
  if (group === 'bloc') return Object.keys(s.blocs).filter((b) => b !== s.bloc && b !== 'red' && s.blocs[b].seats);
  if (group === 'chair') return s.way === 'leader' ? CHAIRS.flatMap((id) => KINDS.map((k) => `${id}:${k}`)) : [];
  return [null];
}
export function allActions(s, c) {
  return [...new Set(c.actions.map((a) => a.group))].flatMap((g) => targetsOf(s, c, g).flatMap((t) => listActions(s, c, g, t)));
}

/** In a war: where the army stands thickest. Costs nothing, and can be changed. */
export function setFocus(s, region) {
  if (s.phase !== 'act' || !s.war) return;
  s.flags.mainFront = s.flags.mainFront === region ? null : region;
  record(s, 'focus', { target: region, on: !!s.flags.mainFront });
}

// ---------------------------------------------------------------- talks and budget

export function form(s, c, picks) {
  const before = s.office;
  P.formCabinet(s, c, picks);
  record(s, 'form', { picks: Object.fromEntries(Object.entries(picks).map(([id, chosen]) => [id, [...chosen]])) });
  if (before !== 'pm' && s.apTurn === s.turn) s.ap = Math.min(s.ap + 1, maxActions(s));
  if (before !== 'pm') s.notes.push({ w: 78, kind: 'politics', head: text(c, 'formsHead', { LEADER: s.leader.toUpperCase() }), body: text(c, 'formsBody', { n: s.cabinet.in.length, seats: cabinetSeats(s), size: s.chamber.size }) });
  settle(s, c);
}
export function declineLead(s, c) { const { why: reason } = s.talks ?? {}; P.declineLead(s, c); record(s, 'decline', { why: reason }); settle(s, c); }
export function acceptPost(s, c, m) { P.acceptPost(s, c, m); record(s, 'accept', { ministry: m }); s.notes.push({ w: 60, kind: 'politics', head: text(c, 'joinsHead', { LEADER: s.leader.toUpperCase() }), body: text(c, 'joinsBody', { post: c.scenario.ministries[m].title }) }); settle(s, c); }
export function declinePost(s, c) { P.declinePost(s, c); record(s, 'refuse'); settle(s, c); }

export function budget(s, c, lines) {
  if (s.phase !== 'budget') throw new Error('Not budget time');
  setBudget(s, c, lines);
  record(s, 'budget', { lines: { ...lines } });
  s.budgetDue = false;
  let broken = null;
  for (const [id, list] of Object.entries(s.cabinet.promises)) for (const p of list) {
    if (p.type !== 'line') continue;
    p.kept = lines[p.line] >= p.min;
    apply(s, c, p.kept ? [[`bloc.${id}`, 11]] : [[`bloc.${id}`, -17], ['trust', -1.5]]);
    if (!p.kept) broken ??= id;
  }
  const key = s.flags.saeima ? 'budgetRestored' : s.way === 'leader' ? 'budgetSigned' : broken ? 'budgetBroken' : 'budgetPassed';
  const news = retold({ head: text(c, `${key}Head`), body: text(c, `${key}Body`, { bloc: broken ? c.scenario.blocs[broken].name : '' }), more: c.words.engine.budgetMore[key] }, yearOf(s.t) - 1935);
  s.notes.push({ w: broken ? 58 : 44, kind: 'home', head: news.head, body: news.body });
  settle(s, c);
}

/** Promised projects are looked at once a year. */
function auditProjects(s, c) {
  if (s.way !== 'saeima' || s.office !== 'pm' || P.lastSpring(s) || ![7, 1].includes(monthOf(s.t + s.span))) return;
  for (const [id, list] of Object.entries(s.cabinet.promises)) for (const p of list) {
    if (p.type !== 'project' || s.t + s.span - p.since < 6) continue;
    const moved = isDone(s, c, p.project) || (s.flags.movedAt?.[p.project] ?? -99) >= s.t + s.span - 12;
    if (p.kept === moved && !moved) { apply(s, c, [[`bloc.${id}`, -6]]); continue; }
    p.kept = moved;
    if (monthOf(s.t + s.span) === 1 || !moved) apply(s, c, moved ? [[`bloc.${id}`, 7]] : [[`bloc.${id}`, -12], ['trust', -1]]);
  }
}

// ---------------------------------------------------------------- end of turn

function rivalWorks(s, c) {
  const done = [];
  for (let i = 0; i < (s.span >= 2 ? 2 : 1); i++) {
    const what = chooseWork(s, c, rand(s));
    if (!what) break;
    if (what.region) { stepWork(s, c, what.region); done.push(c.regions[what.region].work.name); } else if (what.project) { stepProject(s, c, what.project, { skip: ['party', 'mood.', 'bloc.'] }); done.push(c.scenario.projects[what.project].name); } else {
      const a = dressed(s, c.actionById[what.action]);
      if (a.cost) s.stats.money -= a.cost;
      apply(s, c, a.effects, { skip: ['party', 'mood.', 'bloc.'] });
      done.push(a.label);
    }
  }
  if (done.length) s.notes.push({ w: 5, kind: 'cabinet', head: null, body: done.join('; ') });
}

export function endTurn(s, c) {
  if (s.phase !== 'act') throw new Error('Finish what is on your desk first');
  const before = s.opening;
  const F = s.flags;
  let season = {}; let battles = [];
  if (!F.fallen) {
    if (s.office !== 'pm') rivalWorks(s, c);
    auditProjects(s, c);
    if (s.war) {
      const week = s.war.week ?? []; delete s.war.week; // the first days of a summer war were fought before the month was over
      const soon = s.war.summer ? settleChance(s, c) : 0;
      battles = [...week, ...fight(s, c)];
      for (const b of battles) s.marks.push(b.held ? 'zigzag' : 'cross');
      if (rigaLost(s)) { F.fallen = 'conquered'; if (s.war.summer) F.weeks = s.war.stage - 1; s.war = null; } else if (s.war.summer) F.note = rand(s) < soon;
    }
    season = runSeason(s, c);
    if (s.way === 'leader') {
      driftRegime(s, c);
      if (!F.out && !F.fallen && rand(s) < palaceRisk(s, c)) F.out = F.saeima && rand(s) < 0.6 ? 'voted' : 'door';
    } else {
      s.pillars.army.mood = clamp(s.pillars.army.mood + (50 - s.pillars.army.mood) * 0.08 * (s.span / 6), 0, 100);
      P.driftMoods(s, c);
      driftParty(s, c, P.baseline(s, c));
      if (!F.fallen) for (const e of P.runPolitics(s, c)) { s.marks.push(e.type === 'walkout' ? 'zigzag' : 'chevron'); s.notes.push(politicsNote(s, c, e)); }
    }
    clampAll(s);
  }

  if (F.fallen) s.marks.push('cross');
  else if (F.out) s.marks.push('chevron');

  s.paper = buildPaper(s, c, { before, season, battles });
  bind(s);
  s.history.push({ t: s.t, span: s.span, office: s.office, motif: motif(s), head: s.paper.lead.head, stats: rounded(s.stats), ...(s.way === 'leader' ? { told: toldNow(s, c) } : {}), owners: Object.values(s.regions).map((r) => r.owner === 'LV') });
  s.marks = [];

  let ending = false;
  if (F.out && !F.fallen) { F.fate = F.out; s.outAt = s.t; withoutYou(s, c); ending = true; }
  if (F.fallen && F.fate) ending = true;
  if (s.t + s.span > T(c.scenario.end)) ending = true;
  s.t += s.span;
  s.turn += 1;
  s.span = spanAt(s.t);
  s.phase = 'paper';
  if (ending) s.over = finalReport(s, c);
  return s.paper;
}
/** What was reported about the public mood, for the last page. */
function toldNow(s, c) { const [lo, hi] = spread(s, c, (v) => v.stats.people); return [Math.floor(lo), Math.ceil(hi)]; }
function politicsNote(s, c, e) {
  const x = pick(s, c.news.politics[e.type]);
  const name = e.bloc ? c.scenario.blocs[e.bloc].name : '';
  const said = fillAll({ head: x.head, body: x.body }, { BLOC: name.toUpperCase(), bloc: name, leader: s.leader, LEADER: s.leader.toUpperCase() });
  return { w: { walkout: 74, fallen: 92, rivalfell: 80 }[e.type], kind: 'politics', ...said };
}
const rounded = (st) => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.round(v * 10) / 10]));
const motif = (s) => ['cross', 'star', 'chevron', 'zigzag'].find((k) => s.marks.includes(k)) ?? 'jumis';

/** The player folds the newspaper away. */
export function closePaper(s, c) {
  if (s.phase !== 'paper') return;
  if (s.over) { s.phase = 'over'; return; }
  beginTurn(s, c);
}
export { chance, resolve };
