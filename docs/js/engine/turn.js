// The turn cycle: events -> decisions -> resolution -> newspaper -> next turn.
// Pure game logic: no DOM, no network, no clock. Everything random uses s.rng.

import { apply as applyEffects, chance, get, heldBy, resolve, test, clamp } from './dsl.js';
import { hashSeed, rand, pick } from './rng.js';
import { label, monthsToQuarterEnd, parseMonth } from './calendar.js';
import { clampAll, monthlyBalance, runMonth } from './economy.js';
import { driftForces, holdOdds, offensiveOdds, planMoves, reachable, resolveWar, HOSTILE } from './war.js';
import { cabinetLeaning, chooseAction } from './ai.js';
import './special.js';
import { buildPaper } from './news.js';
import { finalReport } from './endings.js';
import { outcome, record } from './log.js';
import { bind, keepPrivate } from './press.js';
import { dress, retold } from './wording.js';
import { comes, mayCome } from './arrivals.js';
import { BUILD } from './version.js';
import { begun, goOn } from './begun.js';

export const SAVE_VERSION = 1;

const apply = (s, c, effects) => applyEffects(s, effects, { c });
/** Anything with variants, as it is worded in the present situation. */
const dressed = (s, item) => dress(item, (v) => test(s, v.if));
const worn = (x) => (x.worn ? { worn: x.worn } : {});
const times = (s, same) => (s.log ?? []).filter(same).length;

export function newGame(c, { party = 'lzs', leader = '', seed = String(Date.now()) } = {}) {
  const S = c.scenario;
  const P = S.parties[party];
  const name = leader.trim() || P.defaultLeader;
  const s = {
    v: SAVE_VERSION, build: BUILD, ...begun(c, { party, leader: name }), scenario: S.id, seed: String(seed), rng: hashSeed(seed),
    t: parseMonth(S.start), span: 1, turn: 1, phase: 'event',
    party, leader: name, office: P.office,
    ap: 0, stats: { ...S.stats }, rel: { ...S.rel }, forces: { ...S.forces },
    regions: Object.fromEntries(Object.keys(c.regions).map((r) => [r, { owner: S.regions[r], fort: 0 }])),
    stance: 'withdrawing', seat: 'riga', focus: null, orders: { offensive: null },
    flags: { plot: 8, gerFactor: 1 }, done: {}, cool: {}, queue: [], leanings: {}, plan: [],
    notes: [], paper: null, history: [], log: [], election: null, cabinetName: null, over: null,
  };
  if (P.office !== 'pm') s.cabinetName = 'the Farmers’ Union cabinet';
  apply(s, c, P.effects);
  clampAll(s);
  beginTurn(s, c);
  return s;
}

/** Is the country still in crisis? Crisis turns last a month, calm ones a quarter. */
export function inCrisis(s) {
  if (!s.flags.armistice) return true;
  if (heldBy(s, 'WRA').length || s.forces.wra > 1) return true;
  if (heldBy(s, 'GER').length) return true;
  return s.stance === 'hostile';
}

export function maxActions(s) {
  if (s.office !== 'pm') return 2;
  const base = s.seat === 'saratov' ? 2 : 3;
  return base + (s.span > 1 ? 1 : 0);
}

export function beginTurn(s, c) {
  s.ap = maxActions(s);
  s.opening = { ...s.stats };
  s.notes = [];
  s.plan = planMoves(s, c);
  if (s.focus && s.regions[s.focus].owner !== 'LV') s.focus = null;
  // Everything scheduled for now is queued, even if its conditions do not hold yet: an earlier
  // decision this turn may create them. settle() drops whatever is still impossible when its turn comes.
  const due = c.events.filter((e) => !e.filler && mayCome(s, e));
  const queue = due.filter((e) => comes(s, e, chance))
    .sort((a, b) => (b.priority ?? 50) - (a.priority ?? 50)).map((e) => e.id);
  if (queue.filter((id) => test(s, c.eventById[id].if)).length < 2 && s.turn > 1) {
    const fillers = c.events.filter((e) => e.filler && mayCome(s, e) && test(s, e.if));
    if (fillers.length && rand(s) < 0.75) queue.push(pick(s, fillers).id);
  }
  s.queue = queue;
  s.leanings = {};
  s.phase = 'event';
  settle(s, c);
}

const eventNow = (s, c, id) => (c.eventById[id] ? dressed(s, c.eventById[id]) : null);

/** Skip queued events whose conditions no longer hold; open the action phase when none remain. */
function settle(s, c) {
  while (s.queue.length) {
    const e = eventNow(s, c, s.queue[0]);
    if (e && test(s, e.if)) {
      if (s.office !== 'pm' && !e.personal && !s.leanings[e.id]) {
        s.leanings[e.id] = cabinetLeaning(s, e.options.filter((o) => test(s, o.if)));
      }
      return;
    }
    s.queue.shift();
  }
  s.plan = planMoves(s, c);
  s.phase = 'act';
}

/** Picks up a saved campaign. A dispatch that no longer exists in the content is passed over. */
export function resume(s, c) {
  goOn(s, c);
  if (s.phase === 'event' && !c.eventById[s.queue[0]]) settle(s, c);
  return s;
}

function advanceQueue(s, e) {
  s.queue.shift();
  if (e.then && !s.done[e.then] && !s.queue.includes(e.then)) s.queue.unshift(e.then);
}

export const currentEvent = (s, c) => (s.phase === 'event' && s.queue.length ? eventNow(s, c, s.queue[0]) : null);

export function eventOptions(s, e) {
  return e.options.map((o) => ({ option: o, enabled: test(s, o.if), odds: o.odds ? chance(s, o.odds) : null }));
}

function takeOption(s, c, e, optionId, ctx) {
  const o = e.options.find((x) => x.id === optionId);
  if (!o || !test(s, o.if)) throw new Error(`Option ${optionId} is not available for ${e.id}`);
  const out = resolve(s, retold(o, times(s, (x) => x.event === e.id && x.option === o.id)), { ...ctx, c });
  if (!o.keepOpen) s.done[e.id] = o.id;
  if (out.headline) s.notes.push({ w: out.weight ?? e.weight ?? 60, kind: 'event', head: out.headline, body: out.body ?? out.text });
  else keepPrivate(s, e, o, out);
  clampAll(s);
  return { ...out, option: o };
}

/** The player decides an event as head of government (or as party leader for personal events). */
export function decide(s, c, optionId) {
  const e = currentEvent(s, c);
  if (!e) throw new Error('No event to decide');
  if (s.office !== 'pm' && !e.personal) throw new Error('The cabinet decides this one');
  const out = takeOption(s, c, e, optionId, {});
  record(s, 'decide', { event: e.id, option: optionId, ...worn(e), ...outcome(out) });
  advanceQueue(s, e);
  settle(s, c);
  return { ...out, event: e };
}

export const lobbyChance = (s, c) => clamp(0.3 + (s.stats.party - c.scenario.parties[s.party].baseline) * 0.01 + (50 - s.stats.conf) * 0.006, 0.1, 0.85);

/** The player reacts to an event from the opposition benches: back, lobby (for optionId) or denounce. */
export function respond(s, c, stance, optionId) {
  const e = currentEvent(s, c);
  if (!e) throw new Error('No event to answer');
  let choice = s.leanings[e.id];
  let swayed = null;
  if (stance === 'lobby') {
    swayed = rand(s) < lobbyChance(s, c);
    if (swayed) choice = optionId;
  }
  const out = takeOption(s, c, e, choice, { skip: ['party'] });
  const bad = out.risky && !out.won;
  const extra = {
    back: [['conf', 4], ['people', 1], ['party', bad ? -3 : 1.5]],
    denounce: [['conf', -6], ['people', -1], ['party', bad ? 6 : -1.5]],
    lobby: swayed ? [['party', bad ? -4 : 4]] : [['party', bad ? 3 : -1]],
  }[stance];
  const more = apply(s, c, extra);
  for (const d of more) {
    const prev = out.deltas.find((x) => x.path === d.path);
    if (prev) prev.to = d.to; else out.deltas.push(d);
  }
  record(s, 'respond', { event: e.id, stance, ...(stance === 'lobby' ? { wanted: optionId, swayed } : {}), option: choice, ...worn(e), ...outcome(out) });
  advanceQueue(s, e);
  settle(s, c);
  return { ...out, event: e, stance, swayed };
}

// ---------------------------------------------------------------- actions

function why(s, c, a, region) {
  const st = s.stats;
  if (a.office !== 'any' && a.office !== s.office) return a.office === 'pm' ? 'Only a head of government can do this.' : 'Only for a party out of office.';
  if (a.from && s.t + s.span - 1 < parseMonth(a.from)) return `Not before ${label(parseMonth(a.from))}.`;
  if (a.to && s.t > parseMonth(a.to)) return 'The moment has passed.';
  if (a.once && s.flags[`did_${a.id}`]) return 'Already done.';
  if ((s.cool[a.id] ?? 0) > s.t) return `Again from ${label(s.cool[a.id])}.`;
  if (!test(s, a.if)) return a.needs ?? 'Conditions are not right.';
  if (a.special === 'offensive') {
    if (!reachable(s, c, region)) return 'No friendly ground next to it to attack from.';
    if (s.orders.offensive) return 'One offensive at a time.';
    if (st.men < 0.4) return 'There is no army to speak of yet.';
  }
  if (a.special === 'fortify') {
    if (s.regions[region].owner !== 'LV') return 'You do not hold it.';
    if (s.regions[region].fort >= 3) return 'Dug in as deep as it will go.';
  }
  if ((a.cost ?? 0) > st.treasury) return `Needs ${a.cost} million roubles.`;
  if ((a.ap ?? 1) > s.ap) return s.ap === 0 ? 'No decisions left this turn.' : `Needs ${a.ap} decisions.`;
  return null;
}

const visibleNow = (s, a) => {
  if (a.office !== 'any' && a.office !== s.office) return false;
  if (a.to && s.t > parseMonth(a.to)) return false;
  if (a.from && s.t + s.span - 1 < parseMonth(a.from) - 1) return false;
  if (a.once && s.flags[`did_${a.id}`]) return false;
  if (a.show && !test(s, a.show)) return false;
  return true;
};

/** Actions for a group ('home', 'army', 'country:estonia', 'region'), with reasons when blocked. */
export function listActions(s, c, group, region = null) {
  return c.actions.filter((a) => a.group === group && visibleNow(s, a)).map((plain) => {
    const a = dressed(s, plain);
    const reason = s.phase === 'act' ? why(s, c, a, region) : 'Deal with the dispatches first.';
    let odds = a.odds ? chance(s, a.odds) : null;
    if (a.special === 'offensive' && !reason) odds = offensiveOdds(s, c, region);
    if (a.special === 'motion') odds = motionChance(s, c);
    return { action: a, region, enabled: !reason, reason, odds };
  }).filter((x) => !(x.action.special === 'offensive' && ['LV'].includes(s.regions[region].owner))
    && !(x.action.special === 'fortify' && s.regions[region].owner !== 'LV'));
}

export function motionChance(s, c) {
  const P = c.scenario.parties[s.party];
  const months = s.t - (s.flags.outSince ?? parseMonth(c.scenario.start));
  return clamp(0.12 + (55 - s.stats.conf) * 0.014 + (s.stats.party - P.baseline) * 0.012 + Math.min(months, 8) * 0.02, 0.05, 0.9);
}

function perform(s, c, a, region) {
  s.stats.treasury -= a.cost ?? 0;
  if (a.cool) s.cool[a.id] = s.t + a.cool;
  if (a.once) s.flags[`did_${a.id}`] = true;
  let out;
  if (a.special === 'offensive') {
    s.orders.offensive = region;
    if (s.regions[region].owner === 'GER' && ['ally', 'truce'].includes(s.stance)) {
      apply(s, c, [['rel.germany', -30], ['rel.britain', s.stance === 'ally' ? -10 : -5]]);
      s.stance = 'hostile';
    }
    out = { won: true, risky: false, text: `Orders have gone out. The army will strike at ${c.regions[region].name} when the turn ends.`, deltas: [] };
  } else if (a.special === 'motion') {
    const won = rand(s) < motionChance(s, c);
    const deltas = apply(s, c, won ? [['fn', 'takeOffice'], ['people', 2]] : [['party', -3], ['conf', 5]]);
    out = { won, risky: true, deltas, headline: won ? 'CABINET FALLS ON MOTION OF NO CONFIDENCE' : 'MOTION OF NO CONFIDENCE DEFEATED', weight: won ? 85 : 55,
      body: won ? 'The motion was carried. By evening the council had asked the mover to form a government.' : 'It failed. The cabinet’s friends are said to have enjoyed the debate more than its author did.',
      text: won ? 'The motion carries. By evening the council has asked you to form a government.' : 'The motion fails. The cabinet’s friends enjoy your speech more than you did.' };
  } else {
    const told = retold(a, times(s, (x) => x.do === 'act' && x.id === a.id));
    out = resolve(s, { ...told, effects: (told.effects ?? []).map((e) => (e[0] === 'fort' ? [`fort.${region}`, e[1]] : e)) }, { c });
  }
  clampAll(s);
  return out;
}

export function act(s, c, actionId, region = null) {
  const a = dressed(s, c.actionById[actionId]);
  const reason = s.phase === 'act' ? why(s, c, a, region) : 'Not now.';
  if (reason) throw new Error(`${actionId}: ${reason}`);
  s.ap -= a.ap ?? 1;
  if (a.group.startsWith('country:')) s.flags.lastAbroad = s.t;
  const out = perform(s, c, a, region);
  record(s, 'act', { id: a.id, ...(region ? { target: region } : {}), ...worn(a), ...outcome(out) });
  if (out.headline) s.notes.push({ w: out.weight ?? 35, kind: 'action', head: out.headline, body: out.body ?? out.text });
  return { ...out, action: a };
}

/** Withdraw an offensive that has not yet started. */
export function cancelOffensive(s, c) {
  if (s.phase !== 'act' || !s.orders.offensive || s.flags.ordered) return false;
  s.orders.offensive = null;
  s.ap += 1;
  s.stats.treasury += c.actionById.offensive.cost;
  record(s, 'cancel');
  return true;
}
export function setFocus(s, region) { s.focus = s.focus === region ? null : region; record(s, 'focus', { target: region, on: s.focus !== null }); }

/** A rival cabinet takes its own decisions while the player is out of office. */
function cabinetActs(s, c) {
  const realOffice = s.office;
  const realAp = s.ap;
  s.office = 'pm';
  s.ap = 3;
  const party = s.stats.party;
  for (let i = 0; i < 3; i++) {
    const options = allActions(s, c).filter((o) => o.enabled && o.action.office === 'pm' && !o.action.partisan);
    const choice = chooseAction(s, c, options);
    if (!choice) break;
    s.ap -= choice.action.ap ?? 1;
    const out = perform(s, c, choice.action, choice.region);
    if (out.headline) s.notes.push({ w: (out.weight ?? 35) - 5, kind: 'action', head: out.headline, body: out.body ?? out.text });
    if (choice.action.special !== 'offensive') s.notes.push({ w: 5, kind: 'cabinet', head: null, body: choice.action.label });
  }
  s.office = realOffice;
  s.ap = realAp;
  s.stats.party = party;
}

/** Every action in every group; used by the cabinet AI and by tests. */
export function allActions(s, c) {
  const out = [];
  const groups = new Set(c.actions.map((a) => a.group));
  for (const g of groups) {
    if (g === 'region') for (const r of Object.keys(s.regions)) out.push(...listActions(s, c, g, r));
    else out.push(...listActions(s, c, g));
  }
  return out;
}

// ---------------------------------------------------------------- end of turn

const SEATS = [['riga', 'riga'], ['zemgale', 'jelgava'], ['kurzeme', 'liepaja'], ['vidzeme', 'cesis'], ['latgale', 'rezekne']];
const SEAT_REGION = Object.fromEntries(SEATS.map(([r, seat]) => [seat, r]));

function moveSeat(s) {
  const held = (r) => s.regions[r].owner === 'LV';
  if (s.seat === 'saratov') {
    if (s.stance === 'hostile') return null;
    const next = SEATS.find(([r]) => held(r));
    if (next) { s.seat = next[1]; s.flags.exiled = false; return { from: 'saratov', to: next[1] }; }
    return null;
  }
  if (held(SEAT_REGION[s.seat])) {
    if (s.seat !== 'riga' && held('riga')) { const from = s.seat; s.seat = 'riga'; return { from, to: 'riga' }; }
    return null;
  }
  const from = s.seat;
  const next = ['liepaja', 'jelgava', 'cesis', 'rezekne'].find((x) => held(SEAT_REGION[x]));
  if (next) { s.seat = next; return { from, to: next }; }
  if (s.regions.kurzeme.owner === 'GER' && s.stance !== 'hostile') {
    s.regions.kurzeme = { owner: 'LV', fort: 0 };
    s.seat = 'liepaja';
    return { from, to: 'liepaja' };
  }
  if (s.turn <= 2) return null; // the capital is still nominally the government's in November–December 1918
  s.seat = 'saratov';
  s.flags.exileMonths = 0;
  s.stats.conf = clamp(s.stats.conf - 8, 0, 100);
  return { from, to: 'saratov' };
}

const WORTH = { riga: 2, kurzeme: 1, zemgale: 1, vidzeme: 1, latgale: 1 };

export function endTurn(s, c) {
  if (s.phase !== 'act') throw new Error('Finish the dispatches first');
  const before = s.opening ?? { ...s.stats };
  const owners = Object.fromEntries(Object.entries(s.regions).map(([r, x]) => [r, x.owner]));

  if (s.office !== 'pm') cabinetActs(s, c);
  const reports = resolveWar(s, c);

  // Territory changes hands: so does the public mood.
  for (const r of Object.keys(s.regions)) {
    const was = owners[r];
    const is = s.regions[r].owner;
    if (was === is) continue;
    const w = WORTH[r];
    if (is === 'LV') apply(s, c, [['people', 5 * w], ['conf', 6 * w], ['recog', 3 * w], ...(s.office === 'pm' ? [['party', 2 * w]] : [])]);
    else if (was === 'LV') apply(s, c, [['people', -4 * w], ['conf', -7 * w], ['recog', -2 * w], ...(s.office === 'pm' ? [['party', -1.5 * w]] : [])]);
  }

  const months = [];
  for (let i = 0; i < s.span; i++) {
    months.push(runMonth(s, c, s.t + i));
    driftForces(s, c);
  }
  const bad = { unpaid: months.some((m) => m.unpaid), hungry: months.some((m) => m.hungry), famine: months.some((m) => m.famine) };
  const moved = moveSeat(s);
  if (s.seat === 'saratov') s.flags.exileMonths = (s.flags.exileMonths ?? 0) + s.span;

  const politics = runPolitics(s, c);
  clampAll(s);
  delete s.flags.ordered;

  s.paper = buildPaper(s, c, { reports, bad, moved, politics, before });
  bind(s);
  s.history.push({ t: s.t, span: s.span, owners: Object.fromEntries(Object.entries(s.regions).map(([r, x]) => [r, x.owner])), office: s.office, motif: motif(s, reports, politics, owners), head: s.paper.lead.head, stats: roundStats(s.stats) });

  const ending = checkEnding(s, c);
  s.t += s.span;
  s.turn += 1;
  s.span = 1;
  if (!inCrisis(s)) s.span = monthsToQuarterEnd(s.t);
  s.phase = 'paper';
  if (ending) s.over = finalReport(s, c, ending);
  return s.paper;
}

const roundStats = (st) => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.round(v * 10) / 10]));

/** Which woven sign marks this turn on the belt. */
function motif(s, reports, politics, owners) {
  const gained = Object.keys(owners).some((r) => owners[r] !== 'LV' && s.regions[r].owner === 'LV');
  const lost = Object.keys(owners).some((r) => owners[r] === 'LV' && s.regions[r].owner !== 'LV');
  if (lost) return 'cross';
  if (gained) return 'star';
  if (politics?.type) return 'chevron';
  if (reports.some((r) => ['held', 'repulsed'].includes(r.type))) return 'zigzag';
  return 'jumis';
}

function runPolitics(s, c) {
  if (s.office === 'pm') {
    const st = s.stats;
    if (st.conf >= 24) return st.conf < 36 ? { type: null, warning: true } : null;
    let p = 0.25 + ((24 - st.conf) / 24) * 0.7;
    if (s.seat === 'saratov') p *= 0.4;
    if (rand(s) >= p) return { type: 'survived' };
    apply(s, c, [['fn', 'leaveOffice'], ['party', -4]]);
    return { type: 'fallen' };
  }
  if (s.stats.conf < 18) {
    const P = c.scenario.parties[s.party];
    const asked = rand(s) < 0.55 + (s.stats.party - P.baseline) * 0.02;
    if (asked) { apply(s, c, [['fn', 'takeOffice']]); return { type: 'called' }; }
    s.stats.conf = 50;
    return { type: 'reshuffle' };
  }
  return null;
}

function checkEnding(s, c) {
  const lv = heldBy(s, 'LV').length;
  if (heldBy(s, 'RED').length === 5 && (s.flags.exileMonths ?? 0) >= 3) return 'soviet';
  if (lv === 0 && s.seat === 'saratov' && (s.flags.exileMonths ?? 0) >= 6) return 'exile';
  if (s.stats.people <= 5) return 'revolution';
  if (s.stats.party <= 2) return 'forgotten';
  if (s.t + s.span > parseMonth(c.scenario.end)) return 'final';
  return null;
}

/** The player folds the newspaper away. */
export function closePaper(s, c) {
  if (s.phase !== 'paper') return;
  if (s.over) { s.phase = 'over'; return; }
  beginTurn(s, c);
}

/** What the staff can tell you about this turn's threats. */
export function threats(s, c) {
  const own = s.plan.filter((m) => HOSTILE.includes(m.side) && s.regions[m.target].owner === 'LV');
  const seen = new Set();
  return own.filter((m) => !seen.has(m.target) && seen.add(m.target)).map((m) => ({ region: m.target, side: m.side, hold: holdOdds(s, c, m.target) }));
}
export { monthlyBalance, get };
