// How strong everybody is, in signs that can be counted: rifles, trenches, an armoured train.
// This file only counts. How a sign looks, and where it stands on the map, belongs to ui/signs.js.
//
// One sign stands for strength in this battle, not for heads, so that the rows explain the odds under them. What a sign
// is worth stands in the data (chapter 1: scenario.json, chapter 3: rules.json). What helps without being troops,
// such as the river or the ships, multiplies the defence, and is one sign each.
//
// A row is a list of { kind, side, n, unsure }: n equal signs. Those marked unsure are drawn as outlines: do not count on them.
import { HOSTILE, allocation, armyPower, assault, holdOdds, occupierStrength, offensiveOdds } from './war.js';

const some = (x, worth) => (x >= worth / 2 ? Math.round(x / worth) : 0);
export const sign = (kind, side, n, unsure = false) => (n > 0 ? { kind, side, n, ...(unsure ? { unsure } : {}) } : null);
export const countOf = (row) => row.reduce((a, x) => a + (x.unsure ? 0 : x.n), 0);
/** Troops are at least one sign, or nobody would be there. */
export const troops = (side, x, worth, kind = 'rifle') => sign(kind, side, Math.max(1, Math.round(x / worth)));

/** Shares out n signs between parts, [{ kind, side, x }], so that the row is exactly as long as the whole. */
export function shareOut(parts, n) {
  const all = parts.map((p) => ({ ...p, x: Math.max(0, p.x) }));
  const sum = all.reduce((a, p) => a + p.x, 0) || 1;
  for (const p of all) { p.exact = (p.x / sum) * n; p.n = Math.floor(p.exact); }
  let left = n - all.reduce((a, p) => a + p.n, 0);
  for (const p of [...all].sort((a, b) => (b.exact - b.n) - (a.exact - a.n))) if (left-- > 0) p.n++;
  return all.map((p) => sign(p.kind, p.side, p.n)).filter(Boolean);
}

// ------------------------------------------------------------ chapter 1

const fleet = (s) => (s.flags.fleetUntil ?? 0) >= s.t;

/** The Latvian army at one place: effective strength in rifles, and as outlines the men there who have none. */
function own(s, x, worth) {
  const without = Math.max(0, s.stats.men - s.stats.arms) * (x / (armyPower(s) || 1));
  return [troops('LV', x, worth), sign('rifle', 'LV', some(without, worth), true)];
}

/** Who helps to hold a region, beside the Latvian army: the same helpers as in defence() of war.js. */
function helpers(s, c, r, sides, worth) {
  const F = s.flags; const o = s.regions[r].owner; const wra = sides.includes('WRA');
  return [
    s.stance === 'ally' && c.regions[r].germanFront && sign('rifle', 'GER', some(s.forces.ger * 0.45, worth)),
    r === 'vidzeme' && (F.northBrigade || o === 'EST') && sign('rifle', 'EST', some(s.forces.est * 0.5, worth)),
    r === 'riga' && F.estTrains && wra && sign('train', 'EST', 1),
    wra && F.lithFront && sign('rifle', 'LIT', 1),
    sign('trench', 'LV', s.regions[r].fort),
    sides.some((x) => (c.regions[r].terrain?.[x] ?? 1) > 1) && sign(r === 'riga' ? 'river' : 'forest', 'LAND', 1),
    c.regions[r].coast && fleet(s) && sign('ship', 'GB', 1),
  ];
}

/**
 * Chapter 1, while the player decides:
 * fronts     [{ region, kind: 'hold' | 'attack', them, us, odds: [lo, hi], main }]
 * garrisons  [{ region, row }], whoever holds a region that is not ours
 * resting    { region, row } when no front needs the army
 */
export function forces1918(s, c) {
  const { worth } = c.scenario.signs;
  const share = allocation(s, c);
  const fronts = [];
  for (const region of new Set(s.plan.filter((m) => HOSTILE.includes(m.side) && s.regions[m.target].owner === 'LV').map((m) => m.target))) {
    const coming = s.plan.filter((m) => m.target === region && HOSTILE.includes(m.side));
    const p = holdOdds(s, c, region);
    fronts.push({ region, kind: 'hold', main: s.focus === region, odds: [p, p], them: coming.map((m) => troops(m.side, m.power, worth)), us: [...own(s, share[region] ?? 0, worth), ...helpers(s, c, region, coming.map((m) => m.side), worth)].filter(Boolean) });
  }
  const goal = s.orders.offensive;
  if (goal) {
    const a = assault(s, c, goal, share[goal] ?? 0); const p = offensiveOdds(s, c, goal); const there = s.regions[goal].owner;
    fronts.push({ region: goal, kind: 'attack', main: s.focus === goal, odds: [p, p], them: [troops(there, occupierStrength(s, c, goal), worth), sign('trench', there, s.regions[goal].fort)].filter(Boolean),
      us: [troops('LV', a.own, worth), ...a.helpers.map((m) => troops(m.side, m.power, worth)), a.poland && troops('POL', a.poland, worth), a.rival && troops('GER', a.rival.power, worth), c.regions[goal].coast && fleet(s) && sign('ship', 'GB', 1)].filter(Boolean) });
  }
  const garrisons = Object.entries(s.regions).filter(([, r]) => r.owner !== 'LV').map(([region, r]) => ({ region, row: [troops(r.owner, r.owner === 'EST' ? s.forces.est * 0.5 : occupierStrength(s, c, region), worth)] }));
  const busy = Object.keys(share).length > 0;
  const at = ['vidzeme', 'zemgale', 'kurzeme', 'latgale', 'riga'].find((r) => s.regions[r].owner === 'LV');
  return { fronts, garrisons, resting: !busy && at ? { region: at, row: own(s, armyPower(s), worth).filter(Boolean) } : null };
}
