// Chapter 3: what would come, and what would stand, in signs that can be counted. See ../forces.js for what a row is.
// Here one sign is a tenth of a hundred points of the war rule, so equal rows are an even chance.
import { shareOut, sign } from '../forces.js';
import { parseMonth as T, monthKey } from '../calendar.js';
import { defence, holdChance, targets } from './front.js';
import { blowOf, isSummer } from './summer.js';
import { armyCounts, linesCount, north } from './sum.js';
import { sight, spread } from './reports.js';

const signsOf = (x, c) => Math.max(1, Math.round(x / c.rules.war.signs.worth));

/** What the Red Army brings against one place. It grows in the spring of 1940, and with garrisons inside the country. */
export function attackOn(s, c, region = null) {
  const W = c.rules.war;
  if (isSummer(s, c)) return blowOf(s, c);
  if (s.war || s.t < T('1940-05')) return W.attack + (s.war && region ? nowhereElse(s, c, region) * W.concentrated : 0);
  return s.flags.guests ? W.juneWithGuests : W.june;
}
/** Attacks that were meant for a second place and have nowhere else to go: they fall on the first. */
function nowhereElse(s, c, region) { const at = targets(s, c); return at[0] === region ? Math.max(0, (c.rules.war.attacks[monthKey(s.t)] ?? 0) - at.length) : 0; }

function redArmy(n, c) {
  const tanks = Math.round(n * c.rules.war.signs.tanks);
  return [sign('rifle', 'RED', n - tanks), sign('tank', 'RED', tanks)].filter(Boolean);
}

/** The defence at one place, or of the country in general, as far as the reports agree. Whatever only some of them have is unsure. */
function ours(s, c, region) {
  const W = c.rules.war; const ground = (region && W.terrain[region]) || 0;
  const pull = region && s.flags.mainFront ? (s.flags.mainFront === region ? W.mainFront : -W.elsewhere) : 0;
  const total = (v) => defence(v, c) + ground + pull;
  const [lo, hi] = spread(s, c, total);
  const v = sight(s, c, 'lo'); const n = signsOf(lo, c);
  const row = shareOut([
    { kind: 'rifle', side: 'LV', x: W.perArmy * armyCounts(v, c) + (s.war?.spirit ?? 0) + pull + Math.min(0, ground) },
    { kind: 'rifle', side: 'EST', x: s.flags.estonia === 'stood' ? W.estonia : 0 },
    { kind: 'rifle', side: 'FIN', x: isSummer(s, c) ? 0 : W.perNorth * north(v, c) },
    { kind: 'trench', side: 'LV', x: W.perLines * linesCount(v, c) },
    { kind: region === 'riga' ? 'river' : 'forest', side: 'LAND', x: Math.max(0, ground) },
  ], n);
  return [...row, sign('rifle', 'LV', signsOf(hi, c) - n, true)].filter(Boolean);
}

/** For the desk: { them, us }, if they came today. */
export const ifTheyCame = (s, c) => ({ them: redArmy(signsOf(attackOn(s, c), c), c), us: ours(s, c, null) });

export const COMPARED_FROM = T('1938-07');
export const AT_THE_BORDER = T('1939-09');

/**
 * What there is to see on the map:
 * fronts  in war, [{ region, kind: 'hold', them, us, odds: [lo, hi], main }]
 * ours    the army, once it has been called up or somebody stands on the other side
 * theirs  the Red Army at the border, from September 1939
 * inside  the part of it that has bases in the country
 */
export function forces1934(s, c) {
  if (s.flags.fallen) return { fronts: [], ours: null, theirs: null, inside: null };
  if (s.war) return { ours: null, theirs: null, inside: null, fronts: targets(s, c).map((region) => ({ region, kind: 'hold', main: s.flags.mainFront === region, odds: spread(s, c, (v) => holdChance(v, c, region)), them: redArmy(signsOf(attackOn(s, c, region), c), c), us: ours(s, c, region) })) };
  const near = s.t >= AT_THE_BORDER;
  const all = signsOf(attackOn(s, c), c); const inside = near && (s.flags.guests || s.flags.oldBases) ? 1 : 0;
  return { fronts: [], ours: near || s.callup > 0 ? ours(s, c, null) : null, theirs: near ? redArmy(all - (s.t >= T('1940-05') ? inside : 0), c) : null, inside: inside ? [sign('rifle', 'RED', inside)] : null };
}
