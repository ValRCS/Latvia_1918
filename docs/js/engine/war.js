// The war: who attacks where, who holds, and what it costs.
// All strengths are "effective thousands of men".

import { clamp, heldBy, soften } from './dsl.js';
import { parseMonth, monthKey } from './calendar.js';
import { rand } from './rng.js';

export const HOSTILE = ['RED', 'WRA'];
export const tableAt = (table, t) => {
  let v = 0;
  for (const [k, x] of Object.entries(table)) if (parseMonth(k) <= t) v = x;
  return v;
};

/** Combat power of the Latvian army: armed men, then morale. */
export function armyPower(s) {
  const { men, arms, morale } = s.stats;
  const armed = Math.min(men, arms);
  return (armed + (men - armed) * 0.3) * (0.55 + morale / 110);
}

/** Adds and multiplies in the order given: [{ id, add } or { id, times }]. The same steps are shown to the player, see offenceParts(). */
const fold = (steps, from = 0) => steps.reduce((x, k) => (k.add !== undefined ? x + k.add : x * k.times), from);

/** Probability that attackers of strength a beat defenders of strength d. */
export function winChance(a, d) {
  if (a <= 0.01) return 0;
  return clamp(0.5 + (2.2 * (a - d)) / (a + d), 0.03, 0.97);
}

/** The same for an offensive of our own. Rules since 0.9.1 have a curve for it that has no step at the bottom: the worse the odds, the lower. */
export function attackChance(c, a, d) {
  const k = c.scenario.tables.attackCurve;
  if (!k) return winChance(a, d);
  return a <= 0.01 ? 0 : clamp(1 / (1 + (d / a) ** k), 0.01, 0.97);
}

const friendly = (s, owner) => owner === 'LV' || (owner === 'GER' && s.stance === 'ally') || (owner === 'EST');

const adjacentTo = (s, c, r, pred) => c.regions[r].adjacent.some((x) => pred(s.regions[x].owner));

/** Can the Latvian army (or friends beside it) reach this region? */
export function reachable(s, c, r) {
  if (s.regions[r].owner === 'LV' || s.regions[r].owner === 'EST') return false;
  if (s.regions[r].owner === 'GER' && s.stance === 'withdrawing') return false;
  return adjacentTo(s, c, r, (o) => friendly(s, o));
}

/** Decide this turn's movements by everyone except the player. */
export function planMoves(s, c) {
  const T = c.scenario.tables;
  const { t } = s;
  const plan = [];
  const owner = (r) => s.regions[r].owner;

  if (!s.flags.armistice) {
    const commit = tableAt(T.redCommit, t);
    const n = tableAt(T.redTargets, t);
    if (commit > 0.02 && s.forces.red > 0.5) {
      const targets = T.redPriority.filter((r) => owner(r) !== 'RED'
        && (c.regions[r].bordersRussia || adjacentTo(s, c, r, (o) => o === 'RED'))
        && !(owner(r) === 'GER' && s.stance === 'hostile')).slice(0, n);
      for (const r of targets) plan.push({ side: 'RED', target: r, power: (s.forces.red * commit) / targets.length, share: commit / targets.length });
    }
  }

  const gerCommit = tableAt(T.gerCommit, t);
  if (gerCommit > 0 && ['ally', 'hostile'].includes(s.stance) && s.forces.ger > 1) {
    const goal = ['zemgale', 'riga'].find((r) => owner(r) === 'RED' && adjacentTo(s, c, r, (o) => o === 'GER' || o === 'LV'));
    const early = goal === 'riga' && t < parseMonth('1919-05');
    if (goal && !early) plan.push({ side: 'GER', target: goal, power: s.forces.ger * gerCommit, share: gerCommit });
  }

  const estCommit = tableAt(T.estCommit, t);
  if (estCommit > 0 && s.rel.estonia > -30) {
    const goal = owner('vidzeme') === 'RED' ? 'vidzeme' : null;
    if (goal) {
      const north = s.flags.northBrigade ? 2 : 0;
      plan.push({ side: 'EST', target: goal, power: s.forces.est * estCommit + north, share: estCommit });
    }
  }

  if (s.forces.wra > 1) {
    const commit = tableAt(T.wraCommit, t);
    let goal = null;
    if (owner('zemgale') === 'WRA') goal = monthKey(t) === '1919-11' && owner('kurzeme') === 'LV' ? 'kurzeme' : ['riga', 'kurzeme'].find((r) => owner(r) === 'LV');
    else if (owner('zemgale') !== 'RED') goal = 'zemgale';
    if (goal && commit > 0) plan.push({ side: 'WRA', target: goal, power: s.forces.wra * commit, share: commit });
  }
  return plan;
}

/** How the Latvian army divides itself between its tasks this turn. */
export function allocation(s, c, extraOffensive) {
  const offensive = extraOffensive ?? s.orders.offensive;
  const threatened = [...new Set(s.plan.filter((m) => HOSTILE.includes(m.side) && friendly(s, s.regions[m.target].owner) && s.regions[m.target].owner !== 'EST').map((m) => m.target))];
  const w = {};
  // By default the staff matches its reserves to the size of each threat.
  const danger = (r) => s.plan.filter((m) => m.target === r && HOSTILE.includes(m.side)).reduce((a, m) => a + m.power, 0);
  for (const r of threatened) w[r] = (0.5 + danger(r)) * (s.focus === r ? 2.2 : 1);
  if (offensive) w[offensive] = Math.max(1.5, 0.9 * occupierStrength(s, c, offensive)) * (s.focus ? 1 : 1.3);
  const sum = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  const p = armyPower(s);
  return Object.fromEntries(Object.entries(w).map(([r, x]) => [r, (p * x) / sum]));
}

const fleetOn = (s) => (s.flags.fleetUntil || 0) >= s.t;

/** What holds region r against one side, step by step. */
function defenceSteps(s, c, r, side, share) {
  const o = s.regions[r].owner;
  return [
    { id: 'local', add: 0.5 }, { id: 'army', add: share },
    s.stance === 'ally' && c.regions[r].germanFront && { id: 'GER', add: s.forces.ger * 0.45 },
    r === 'vidzeme' && (s.flags.northBrigade || o === 'EST') && { id: 'EST', add: s.forces.est * 0.5 },
    r === 'riga' && s.flags.estTrains && side === 'WRA' && { id: 'trains', add: 3 },
    side === 'WRA' && s.flags.lithFront && { id: 'LIT', add: 1.5 },
    { id: 'trenches', times: 1 + 0.15 * s.regions[r].fort },
    { id: 'ground', times: c.regions[r].terrain?.[side] ?? 1 },
    c.regions[r].coast && fleetOn(s) && { id: 'ships', times: 1.3 },
    s.flags.defBonus && { id: 'plan', times: 1 + s.flags.defBonus },
  ].filter(Boolean);
}
export function defence(s, c, r, side, share) {
  if (s.regions[r].owner === 'GER' && s.stance === 'withdrawing') return 0.35;
  return fold(defenceSteps(s, c, r, side, share));
}

/** The present occupier of region r: the troops that stand there, the reserves close behind them, and the trenches. */
export function occupier(s, c, r) {
  const o = s.regions[r].owner;
  const k = c.scenario.tables.occupierShare;
  const n = heldBy(s, o).length;
  const share = n >= 3 ? k.wide : n === 2 ? k.two : k.one;
  const force = { RED: s.forces.red, GER: s.forces.ger, WRA: s.forces.wra }[o] ?? 1;
  const reserves = o === 'RED' && c.regions[r].redDepth ? tableAt(c.scenario.tables.redReserves, s.t) : 1;
  const base = Math.max(0.6, force * share * reserves);
  const total = base * (1 + 0.15 * s.regions[r].fort);
  const there = Math.min(base, force * share);
  return { side: o, there, reserves: base - there, times: reserves, trenches: total - base, total };
}
/** Strength with which he would defend it. */
export const occupierStrength = (s, c, r) => occupier(s, c, r).total;

/** Everything the attackers bring against region r, with the Latvian part separate. */
export function assault(s, c, r, latvianShare) {
  const helpers = s.plan.filter((m) => m.target === r && (m.side === 'EST' || (m.side === 'GER' && s.stance === 'ally')));
  let allied = helpers.reduce((a, m) => a + m.power, 0);
  let poland = 0;
  if (r === 'latgale' && s.flags.polishPact) poland = 8;
  const steps = [
    { id: 'part', times: c.scenario.tables.attackShare }, // an attacker cannot use everyone
    c.regions[r].coast && fleetOn(s) && { id: 'ships', times: 1.15 },
    s.flags.offBonus && { id: 'plan', times: 1 + s.flags.offBonus },
    r === 'zemgale' && s.flags.estTrains && s.regions[r].owner === 'WRA' && { id: 'trains', add: 2 },
    s.regions[r].owner === 'WRA' && s.flags.lithFront && { id: 'LIT', add: 1.5 },
  ].filter(Boolean);
  const own = fold(steps, latvianShare);
  // Even Germans who have turned on the government may be striking the same enemy on the same day.
  const rival = s.stance === 'hostile' ? s.plan.find((m) => m.side === 'GER' && m.target === r) : null;
  return { own, allied, poland, rival, total: own + allied + poland + (rival?.power ?? 0), helpers, steps };
}

/** Honest odds of a player offensive, given everything currently ordered. */
export function offensiveOdds(s, c, r) {
  const share = allocation(s, c, r)[r] ?? 0;
  return attackChance(c, assault(s, c, r, share).total, occupierStrength(s, c, r));
}

/** What the steps come to, one by one: [{ id, x }], x being what each adds or takes away. */
function told(steps, from) {
  let x = from;
  return steps.map((k) => { const next = fold([k], x); const out = { id: k.id, x: next - x, ...(k.times !== undefined ? { times: k.times } : {}) }; x = next; return out; }).filter((k) => Math.abs(k.x) >= 0.05);
}
/**
 * How the odds of an offensive come about, from the same steps as the odds themselves:
 * army    the whole army        away  [{ region, x }], what has to stay elsewhere     sent  what is left for this attack
 * steps   [{ id, x, times }]    own   what comes of it      others  [{ side, x }]      ours, theirs  the two sides      foe  see occupier()
 */
export function offenceParts(s, c, r) {
  const alloc = allocation(s, c, r); const sent = alloc[r] ?? 0;
  const a = assault(s, c, r, sent); const foe = occupier(s, c, r);
  const others = [...a.helpers.map((m) => ({ side: m.side, x: m.power })), a.poland && { side: 'POL', x: a.poland }, a.rival && { side: 'GER', x: a.rival.power }].filter(Boolean);
  return { army: armyPower(s), away: Object.entries(alloc).filter(([k]) => k !== r).map(([region, x]) => ({ region, x })), sent, steps: told(a.steps, sent), own: a.own, others, ours: a.total, foe, theirs: foe.total, odds: attackChance(c, a.total, foe.total) };
}
/** The same for a region of ours that is about to be attacked: one entry for each side that comes. */
export function holdParts(s, c, r) {
  const share = allocation(s, c)[r] ?? 0;
  return s.plan.filter((m) => m.target === r && HOSTILE.includes(m.side)).map((m) => {
    const ours = defence(s, c, r, m.side, share);
    return { side: m.side, theirs: m.power, ours, steps: told(defenceSteps(s, c, r, m.side, share), 0), odds: 1 - winChance(m.power, ours) };
  });
}
/** Where the army stands this turn: [{ region, x, kind: 'hold' | 'attack', side, odds, before }]. before: what stood there without the offensive, if that was more. */
export function posts(s, c) {
  const now = allocation(s, c); const goal = s.orders.offensive;
  const quiet = goal ? allocation({ ...s, orders: { ...s.orders, offensive: null } }, c) : now;
  return Object.entries(now).map(([region, x]) => (region === goal
    ? { region, x, kind: 'attack', side: s.regions[region].owner, odds: offensiveOdds(s, c, region) }
    : { region, x, kind: 'hold', side: s.plan.find((m) => m.target === region && HOSTILE.includes(m.side)).side, odds: holdOdds(s, c, region), ...(quiet[region] - x >= 0.5 ? { before: quiet[region] } : {}) }))
    .sort((a, b) => b.x - a.x);
}

/** Honest odds that region r survives the attacks now expected against it. */
export function holdOdds(s, c, r) {
  const alloc = allocation(s, c);
  let p = 1;
  for (const m of s.plan) {
    if (m.target !== r || !HOSTILE.includes(m.side)) continue;
    p *= 1 - winChance(m.power, defence(s, c, r, m.side, alloc[r] ?? 0));
  }
  return p;
}

function bleed(s, fraction) {
  const f = clamp(fraction, 0, 0.35);
  const lost = s.stats.men * f;
  s.stats.men -= lost;
  s.stats.arms = Math.max(0, s.stats.arms - Math.min(s.stats.arms, s.stats.men) * f * 0.7);
  return lost;
}

/** Fight every battle of the turn. Returns reports for the newspaper. */
export function resolveWar(s, c) {
  const reports = [];
  const alloc = allocation(s, c);
  const total = armyPower(s) || 1;
  const lerp = (a, b, x) => a + (b - a) * clamp(x, 0, 1);
  const start = Object.fromEntries(Object.entries(s.regions).map(([k, v]) => [k, v.owner]));
  const forceKey = { RED: 'red', GER: 'ger', WRA: 'wra', EST: 'est' };

  // 1. Enemy attacks.
  for (const m of s.plan.filter((x) => HOSTILE.includes(x.side))) {
    const r = m.target;
    const o = s.regions[r].owner;
    if (o === m.side) continue;
    const walkover = o === 'GER' && s.stance === 'withdrawing';
    const share = alloc[r] ?? 0;
    const d = defence(s, c, r, m.side, share);
    const p = walkover ? 1 : winChance(m.power, d);
    const lost = rand(s) < p;
    const x = m.power / (m.power + d);
    let casualties = 0;
    if (!walkover && share > 0) casualties = bleed(s, (share / total) * lerp(0.02, 0.17, x));
    if (!walkover) s.forces[forceKey[m.side]] *= 1 - m.share * lerp(0.3, 0.06, x);
    if (lost) {
      s.regions[r] = { owner: m.side, fort: 0 };
      if (!walkover) s.stats.morale += soften(s.stats.morale, -7);
    } else {
      s.stats.morale += soften(s.stats.morale, 5);
      if (s.regions[r].fort > 0 && rand(s) < 0.5) s.regions[r].fort -= 1;
    }
    reports.push({ type: lost ? 'lost' : 'held', region: r, side: m.side, from: o, walkover, casualties, close: Math.abs(p - 0.5) < 0.22 });
  }

  // 2. Offensives: the player's, joined by any allies striking the same region.
  const goals = new Set(s.plan.filter((m) => ['GER', 'EST'].includes(m.side)).map((m) => m.target));
  if (s.orders.offensive) goals.add(s.orders.offensive);
  for (const r of goals) {
    const o = s.regions[r].owner;
    if (o === 'LV' || o !== start[r]) continue;
    const mine = s.orders.offensive === r;
    const share = mine ? alloc[r] ?? 0 : 0;
    const a = assault(s, c, r, share);
    const hostileGerman = a.rival;
    const attack = a.total;
    if (attack <= 0) continue;
    const d = occupierStrength(s, c, r);
    const win = rand(s) < (mine ? attackChance(c, attack, d) : winChance(attack, d));
    const x = d / (attack + d);
    let casualties = 0;
    if (mine) casualties = bleed(s, (share / total) * lerp(0.03, 0.2, x));
    const f = forceKey[o];
    if (f) s.forces[f] *= win ? 0.72 : 0.92;
    if (win) {
      const estonian = a.helpers.some((h) => h.side === 'EST');
      const german = hostileGerman || a.helpers.some((h) => h.side === 'GER');
      let to = 'LV';
      if (german && !(mine && a.own >= (hostileGerman ? 0.6 : c.regions[r].flagShare ?? 0.35) * attack)) to = 'GER';
      else if (!mine && estonian) to = s.flags.northBrigade ? 'LV' : 'EST';
      s.regions[r] = { owner: to, fort: 0 };
      if (mine) {
        s.stats.morale += soften(s.stats.morale, 9);
        s.stats.arms += s.stats.men * 0.05;
      }
      reports.push({ type: 'gained', region: r, side: o, to, mine, estonian, german: !!german, polish: a.poland > 0, casualties });
    } else {
      if (mine) s.stats.morale += soften(s.stats.morale, -7);
      reports.push({ type: 'repulsed', region: r, side: o, mine, estonian: a.helpers.some((h) => h.side === 'EST'), german: a.helpers.some((h) => h.side === 'GER') || !!hostileGerman, casualties });
    }
  }
  s.orders.offensive = null;
  delete s.flags.defBonus;
  delete s.flags.offBonus;
  return reports;
}

/** Outside armies grow and shrink along historical lines, pulled off course by events. */
export function driftForces(s, c) {
  const T = c.scenario.tables;
  s.forces.red += (tableAt(T.red, s.t) - s.forces.red) * 0.4;
  if (s.stance !== 'gone') s.forces.ger += (tableAt(T.ger, s.t) * (s.flags.gerFactor ?? 1) - s.forces.ger) * 0.5;
  s.forces.est += (tableAt(T.est, s.t) - s.forces.est) * 0.5;
  // Berlin is forced to cut Bermondt off: from October on his army wastes away.
  if (s.forces.wra > 0 && s.t >= parseMonth('1919-10')) s.forces.wra *= s.t >= parseMonth('1919-12') ? 0.6 : 0.76;
  if (s.forces.wra > 0 && s.t >= parseMonth('1919-10') && !heldBy(s, 'WRA').length) s.forces.wra *= 0.5;
  if (s.forces.wra < 1.5) s.forces.wra = 0;
}
