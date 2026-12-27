// A small declarative language so that events and actions can live in JSON.
// makeLanguage() builds it for a given set of figures; each chapter has its own.
//
// Conditions:  ["rel.britain", ">=", 20]   {"any":[...]}   {"all":[...]}   {"not": cond}
// Effects:     ["morale", 5]               add to a number (clamped)
//              ["flag.convention", true]   set a flag, owner, seat, stance...
//              ["=", "flag.plot", 0]       set a number outright
//              ["fn", "recruit", 1.5]      call a registered function (special.js)
//              ["since.land", ">=", 12]    a year or more after the dispatch “land” was answered
// Odds:        {"base": 0.5, "mods": [["rel.britain", 0.004, 20]]}   base + coef * (value - ref)

import { monthKey } from './calendar.js';
import { rand } from './rng.js';
import { since } from './arrivals.js';

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const heldBy = (s, owner) => Object.keys(s.regions).filter((r) => s.regions[r].owner === owner);

/** Moods have diminishing returns: the higher they stand, the less a success adds. */
export function soften(x, d) {
  if (d > 0) return d * clamp((100 - x) / 50, 0.12, 1);
  return d * clamp(0.35 + x / 50, 0.35, 1);
}

/**
 * stats:  { name: [lowest, highest] }, kept in s.stats
 * soft:   names of the stats with diminishing returns
 * curve:  (x, d) => how much of a change d is left when the figure stands at x
 * read:   (s, path) => value for paths only this chapter knows, or undefined
 * write:  (s, path, value) => true if it handled the path
 * shown:  (path) => true if a change is worth telling the player about
 * watch:  (s) => further paths that a registered function might change
 * paths:  names of what only this chapter knows: whole paths, or what stands before the dot
 */
const COMMON = ['office', 'party', 'date', 'held', 'span', 'rel', 'region', 'flag', 'done', 'since'];
export function makeLanguage({ stats, soft, curve = soften, read, write, shown = () => false, watch = () => [], paths = [] }) {
  const registry = {};
  const register = (name, fn) => { registry[name] = fn; };
  const isRegistered = (name) => name in registry;
  const known = new Set([...Object.keys(stats), ...COMMON, ...paths]);
  /** Is there anything of that name? */
  const knows = (path) => known.has(path) || known.has(path.split('.')[0]);

  function get(s, path) {
    if (path in stats) return s.stats[path];
    switch (path) {
      case 'office': return s.office;
      case 'party.id': return s.party;
      case 'date': return monthKey(s.t);
      case 'held': return heldBy(s, 'LV').length;
      case 'span': return s.span;
    }
    const own = read(s, path);
    if (own !== undefined) return own;
    const [head, key] = path.split('.');
    switch (head) {
      case 'rel': return s.rel[key];
      case 'region': return s.regions[key].owner;
      case 'flag': return s.flags[key] ?? 0;
      case 'done': return s.done[key] ?? 0;
      case 'since': return since(s, key); // months, see arrivals.js
    }
    throw new Error(`Unknown path: ${path}`);
  }

  function test(s, cond) {
    if (cond === undefined || cond === null) return true;
    if (!Array.isArray(cond)) {
      if (cond.any) return cond.any.some((c) => test(s, c));
      if (cond.all) return cond.all.every((c) => test(s, c));
      if (cond.not) return !test(s, cond.not);
      throw new Error(`Bad condition: ${JSON.stringify(cond)}`);
    }
    if (cond.length && typeof cond[0] !== 'string') return cond.every((c) => test(s, c)); // implicit all
    if (!cond.length) return true;
    const [path, op, want] = cond;
    const v = get(s, path);
    switch (op) {
      case '==': return v === want || (want === true && !!v) || (want === false && !v);
      case '!=': return !(v === want || (want === true && !!v) || (want === false && !v));
      case '>': return v > want;
      case '<': return v < want;
      case '>=': return v >= want;
      case '<=': return v <= want;
      case 'in': return want.includes(v);
    }
    throw new Error(`Unknown operator: ${op}`);
  }

  function setPath(s, path, value) {
    if (path in stats) { s.stats[path] = clamp(value, ...stats[path]); return; }
    if (write(s, path, value)) return;
    const [head, key] = path.split('.');
    if (head === 'rel') s.rel[key] = clamp(value, -100, 100);
    else if (head === 'flag') s.flags[key] = value;
    else throw new Error(`Cannot set path: ${path}`);
  }

  const visible = (path) => path in stats || path.startsWith('rel.') || path.startsWith('region.') || shown(path);

  /**
   * Applies effects in order. Returns the visible changes as [{path, from, to}].
   * ctx.skip lists paths, or prefixes ending in a dot, to ignore (used when a rival cabinet acts instead of the player).
   */
  function apply(s, effects = [], ctx = {}) {
    const before = new Map();
    const remember = (path) => { if (visible(path) && !before.has(path)) before.set(path, get(s, path)); };
    const snapshot = () => {
      for (const k of Object.keys(stats)) remember(k);
      for (const k of Object.keys(s.rel)) remember(`rel.${k}`);
      for (const k of Object.keys(s.regions)) remember(`region.${k}`);
      for (const k of watch(s)) remember(k);
    };
    const skipped = (path) => ctx.skip?.some((k) => k === path || (k.endsWith('.') && path.startsWith(k)));
    for (const e of effects) {
      if (e[0] === 'fn') {
        snapshot();
        if (!registry[e[1]]) throw new Error(`Unknown function: ${e[1]}`);
        registry[e[1]](s, ctx, ...e.slice(2));
        continue;
      }
      const absolute = e[0] === '=';
      const [path, value] = absolute ? e.slice(1) : e;
      if (skipped(path)) continue;
      remember(path);
      if (absolute || typeof value !== 'number') setPath(s, path, value);
      else if (soft.has(path)) setPath(s, path, s.stats[path] + curve(s.stats[path], value));
      else setPath(s, path, (Number(get(s, path)) || 0) + value);
    }
    const out = [];
    for (const [path, from] of before) {
      const to = get(s, path);
      if (from !== to && !(typeof from === 'number' && Math.abs(to - from) < 0.05)) out.push({ path, from, to });
    }
    return out;
  }

  function chance(s, odds) {
    if (odds === undefined) return 1;
    let p = odds.base;
    for (const [path, coef, ref = 0] of odds.mods ?? []) {
      let v = get(s, path);
      if (typeof v === 'boolean') v = v ? 1 : 0;
      p += coef * ((Number(v) || 0) - ref);
    }
    return clamp(p, odds.min ?? 0.05, odds.max ?? 0.95);
  }

  /** Resolves {effects, odds, win, lose, result, headline, body}. */
  function resolve(s, item, ctx = {}) {
    const deltas = apply(s, item.effects, ctx);
    let branch = item;
    let won = true;
    if (item.odds) {
      won = rand(s) < chance(s, item.odds);
      branch = (won ? item.win : item.lose) ?? {};
      for (const d of apply(s, branch.effects, ctx)) {
        const prev = deltas.find((x) => x.path === d.path);
        if (prev) prev.to = d.to; else deltas.push(d);
      }
    }
    return {
      won,
      risky: !!item.odds,
      text: branch.result ?? item.result ?? '',
      headline: branch.headline ?? item.headline ?? null,
      body: branch.body ?? item.body ?? null,
      weight: branch.weight ?? item.weight ?? null,
      deltas: deltas.filter((d) => d.from !== d.to),
    };
  }

  /** What these effects alone would do to the figures of the given names, without doing it. Registered functions are left out. */
  function foresee(s, effects, names) {
    const x = Object.fromEntries(names.map((k) => [k, s.stats[k]]));
    for (const e of effects) if (names.includes(e[0]) && typeof e[1] === 'number') x[e[0]] += soft.has(e[0]) ? curve(x[e[0]], e[1]) : e[1];
    return Object.fromEntries(names.map((k) => [k, x[k] - s.stats[k]]));
  }

  return { stats, get, test, apply, chance, resolve, register, isRegistered, knows, foresee };
}

// ---------------------------------------------------------------- chapter 1

export const STATS = {
  men: [0, 200], arms: [0, 200], morale: [0, 100], treasury: [0, 999], food: [0, 100],
  people: [0, 100], conf: [0, 100], party: [0, 100], recog: [0, 100],
};

const war = makeLanguage({
  stats: STATS,
  soft: new Set(['morale', 'people', 'conf', 'party', 'recog']),
  paths: ['seat', 'stance', 'fort', 'force'],
  read(s, path) {
    if (path === 'seat') return s.seat;
    if (path === 'stance') return s.stance;
    const [head, key] = path.split('.');
    if (head === 'fort') return s.regions[key].fort;
    if (head === 'force') return s.forces[key] ?? 0;
    return undefined;
  },
  write(s, path, value) {
    const [head, key] = path.split('.');
    if (path === 'seat') s.seat = value;
    else if (path === 'stance') s.stance = value;
    else if (head === 'region') { s.regions[key].owner = value; s.regions[key].fort = 0; }
    else if (head === 'fort') s.regions[key].fort = clamp(value, 0, 3);
    else if (head === 'force') s.forces[key] = Math.max(0, value);
    else return false;
    return true;
  },
});
export const { get, test, apply, chance, resolve, register, isRegistered, knows, foresee } = war;
