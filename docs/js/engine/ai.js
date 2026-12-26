// A cabinet that can govern by itself. It runs the country while the player is in
// opposition, and it is also the "sensible player" used by the automated tests.

import { heldBy } from './dsl.js';
import { monthlyBalance } from './economy.js';
import { offensiveOdds, holdOdds, HOSTILE, reachable } from './war.js';
import { rand } from './rng.js';
import { parseMonth } from './calendar.js';

export function scoreAction(s, c, a, region) {
  const st = s.stats;
  const b = monthlyBalance(s, c);
  const threatened = s.plan.filter((m) => HOSTILE.includes(m.side) && s.regions[m.target].owner === 'LV');
  const war = !s.flags.armistice;
  switch (a.id) {
    case 'volunteers': return b.net > -3 || st.treasury > 12 ? 7 - st.men * 0.08 : 0;
    case 'conscription': return b.net > -1 || st.treasury > 25 ? (war ? 9 : 0) : 0;
    case 'drill': return st.morale < 45 && st.men > 2 ? 6 : 1;
    case 'salvage': return st.arms < st.men * 1.1 ? 7 : 2;
    case 'notes': return st.treasury < 7 || (b.net < -4 && st.treasury < 15) ? 9 : 0;
    case 'council': return st.conf < 42 ? 9 : 1;
    case 'speech': return st.people < 45 ? 6 : 2;
    case 'ration': return st.food < 25 ? 8 : 0;
    case 'kitchens': return st.food > 40 && st.people < 45 ? 5 : 0;
    case 'land': return 5;
    case 'watch': return (s.flags.plot ?? 0) > 30 && s.stance === 'ally' ? 6.5 : 0;
    case 'university': return st.treasury > 12 ? 4.5 : 0;
    case 'offensive': {
      if (!region) return 0;
      if (s.regions[region].owner === 'GER' && s.stance !== 'hostile') return 0;
      const p = offensiveOdds(s, c, region);
      const cover = threatened.length ? Math.min(...threatened.map((m) => holdOdds(s, c, m.target))) : 1;
      return p > 0.6 && (cover > 0.6 || p > 0.85) ? 14 + p : 0;
    }
    case 'fortify': return threatened.some((m) => m.target === region) && holdOdds(s, c, region) < 0.85 ? 8 : 0;
    case 'gb-arms': return st.arms < st.men * 1.1 + 2 ? 9 : 2;
    case 'gb-fleet': return threatened.some((m) => c.regions[m.target].coast) ? 7 : 0;
    case 'gb-relief': return st.food < 45 ? 9 : 3;
    case 'gb-loan': return st.treasury < 25 ? 8 : 3;
    case 'gb-envoy': return 4.5;
    case 'ee-envoy': return s.rel.estonia < 30 ? 4 : 1;
    case 'ee-trains': return 9;
    case 'de-arms': return st.arms < st.men && st.treasury > 6 ? 6 : 0;
    case 'de-volunteers': return s.forces.ger < 6 ? 5 : 1;
    case 'se-arms': return st.arms < st.men && st.treasury > 5 ? 6 : 0;
    case 'pl-pact': return 10;
    case 'lt-front': return s.t >= parseMonth('1919-08') ? 4 : 2;
    case 'lt-transit': return 4;
    case 'ru-talks': return s.t >= parseMonth('1919-12') || heldBy(s, 'LV').length === 5 ? 9 : 1;
    case 'ru-riflemen': return 3;
    default: return a.id.endsWith('-envoy') ? 1.5 : 1;
  }
}

/** Pick the best available action, with a little human inconsistency. r: whose dice, those of the campaign unless told otherwise. */
export function chooseAction(s, c, options, jitter = 2, r = () => rand(s)) {
  let best = null;
  for (const o of options) {
    const v = scoreAction(s, c, o.action, o.region) + r() * jitter;
    if (!best || v > best.v) best = { ...o, v };
  }
  return best && best.v > 1.8 ? best : null;
}

/** Which way would the sitting cabinet lean on an event? Usually history's way. */
export function cabinetLeaning(s, options) {
  const weights = options.map((o) => o.lean ?? (o.historical ? 5 : 1.2));
  let x = rand(s) * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < options.length; i++) { x -= weights[i]; if (x <= 0) return options[i].id; }
  return options[0].id;
}
export { reachable };
