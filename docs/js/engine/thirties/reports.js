// What a leader is told. Without a parliament or a free newspaper nobody says how things are, so some
// figures are only known as a range. The truth is always inside it. With a Saeima everything is shouted.

import { HIDDEN, PILLARS, clamp, strengthOf } from './lang.js';
import { rand } from '../rng.js';

const hidden = (s) => (s.way === 'leader' ? [...HIDDEN, ...PILLARS.map((p) => `mood.${p}`)] : []);

/** A new turn, new reports: how far above the lowest guess the truth lies, from 0 to 1. */
export function writeReports(s, c) {
  const [lo, hi] = c.rules.reports.truthLies;
  s.told = Object.fromEntries(hidden(s).map((k) => [k, Math.round((lo + rand(s) * (hi - lo)) * 1000) / 1000]));
}
const valueOf = (s, key) => (key.startsWith('mood.') ? s.pillars[key.slice(5)].mood : s.stats[key]);

/** How wide the ranges are at present. */
export function width(s, c) {
  const R = c.rules.reports;
  return s.way === 'leader' ? R.narrowest + (100 - s.stats.candour) * R.perMissingCandour : 0;
}

/** { lo, hi } for a figure; both are the figure itself if it is known. Whole numbers that always hold the truth. */
export function report(s, c, key) {
  if (key === 'army' && report(s, c, 'men').exact && report(s, c, 'arms').exact) return { lo: s.stats.army, hi: s.stats.army, exact: true };
  if (key === 'army') return { lo: Math.floor(strengthOf({ men: report(s, c, 'men').lo, arms: report(s, c, 'arms').lo })), hi: Math.ceil(strengthOf({ men: report(s, c, 'men').hi, arms: report(s, c, 'arms').hi })) };
  const x = valueOf(s, key);
  if (!(key in (s.told ?? {})) || s.inspected?.includes(key)) return { lo: x, hi: x, exact: true };
  const w = width(s, c);
  const lo = Math.max(0, x - w * s.told[key]);
  return { lo: Math.floor(lo), hi: Math.ceil(clamp(lo + w, x, 100)) };
}

/** The state as it would be if every report were true at its lower ('lo') or upper ('hi') end, or in its middle ('mid'), which is what the staff believes. */
export function sight(s, c, end) {
  if (s.way !== 'leader') return s;
  const v = { ...s, stats: { ...s.stats }, pillars: { ...s.pillars } };
  const at = (key) => { const r = report(s, c, key); return end === 'mid' ? (r.lo + r.hi) / 2 : r[end]; };
  for (const k of HIDDEN) v.stats[k] = at(k);
  v.stats.army = strengthOf(v.stats);
  for (const p of PILLARS) v.pillars[p] = { ...s.pillars[p], mood: at(`mood.${p}`) };
  return v;
}

/** The lowest and the highest value of f, a figure that only rises or only falls with what is hidden. */
export function spread(s, c, f) {
  if (s.way !== 'leader') { const x = f(s); return [x, x]; }
  const a = f(sight(s, c, 'lo')); const b = f(sight(s, c, 'hi'));
  return a < b ? [a, b] : [b, a];
}

/** The range of the odds of a gamble. Each reason is taken at its own worst and best, so the true odds are inside. */
export function oddsRange(s, c, odds, get) {
  if (!odds) return null;
  const [low, high] = [sight(s, c, 'lo'), sight(s, c, 'hi')];
  let lo = odds.base; let hi = odds.base;
  for (const [path, k, ref = 0] of odds.mods ?? []) {
    const [a, b] = [low, high].map((v) => { const x = get(v, path); return k * ((typeof x === 'boolean' ? Number(x) : Number(x) || 0) - ref); });
    lo += Math.min(a, b); hi += Math.max(a, b);
  }
  const keep = (x) => clamp(x, odds.min ?? 0.05, odds.max ?? 0.95);
  return [keep(lo), keep(hi)];
}
