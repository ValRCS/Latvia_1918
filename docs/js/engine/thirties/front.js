// The war that did not take place: the winter of 1939–40, if Latvia says no and Moscow comes.
// The five regions of chapter 1 again, for at most four turns. There is one question: is Rīga held until March?
import { clamp, heldBy } from './lang.js';
import { armyCounts, linesCount, north, sigmoid } from './sum.js';
import { estonia } from './situation.js';
import { monthKey } from '../calendar.js';
import { noise, rand } from '../rng.js';

export const ORDER = ['latgale', 'vidzeme', 'zemgale', 'riga', 'kurzeme'];

/** What the defence is worth, before anybody asks where. */
export function defence(s, c) {
  const R = c.rules.war;
  return R.perArmy * armyCounts(s, c) + R.perLines * linesCount(s, c) + (s.flags.estonia === 'stood' ? R.estonia : 0) + R.perNorth * north(s, c) + (s.war?.spirit ?? 0);
}
/** The chance of holding a region against one attack. */
export function holdChance(s, c, region) {
  const R = c.rules.war;
  const place = (R.terrain[region] ?? 0) + (s.flags.mainFront ? (s.flags.mainFront === region ? R.mainFront : -R.elsewhere) : 0) - (s.war ? spare(s, c, region) * R.concentrated : 0);
  return clamp(sigmoid((defence(s, c) + place - R.attack) / R.steepness), 0.03, 0.95);
}
const attacks = (s, c) => c.rules.war.attacks[monthKey(s.t)] ?? 0;
/**
 * Where they will attack this turn. The front follows the map: only Latgale has a border with the Soviet Union, so what
 * lies behind it opens when it has fallen. From the north they can come if they have bases in Estonia.
 */
export function targets(s, c) {
  const n = attacks(s, c);
  const near = (r) => c.regions[r].bordersRussia || (r === 'vidzeme' && estonia(s) === 'bases') || c.regions[r].adjacent.some((x) => s.regions[x].owner === 'RED');
  return ORDER.filter((r) => s.regions[r].owner === 'LV' && near(r)).slice(0, n);
}
/** What was meant for a second place, and has nowhere else to go, falls on the first. */
function spare(s, c, region) { const at = targets(s, c); return at[0] === region ? Math.max(0, attacks(s, c) - at.length) : 0; }
/** Taking ground back, once, with everything that can be spared. */
export const counterChance = (s, c, region) => clamp(holdChance(s, c, region) * c.rules.war.counter, 0.03, 0.8);

/** The turn's fighting. Returns what happened, region by region. */
export function fight(s, c) {
  const R = c.rules.war; const reports = [];
  for (const region of targets(s, c)) {
    const held = rand(s) < holdChance(s, c, region);
    const dead = Math.max(0.15, (held ? R.deadHeld : R.deadLost) * (1 + noise(s, 0.2)) * Math.max(1, s.span * 0.75));
    s.flags.dead = Math.round(((s.flags.dead ?? 0) + dead) * 10) / 10;
    if (!held) s.regions[region].owner = 'RED';
    s.stats.men -= R.menPerBattle; s.stats.arms -= R.armsPerBattle;
    reports.push({ region, held, dead });
    if (region === 'riga' && !held) break;
  }
  s.stats.people += reports.some((r) => !r.held) ? -5 : 3;
  s.war.months += s.span;
  if (s.war.spirit) s.war.spirit *= 0.6;
  return reports;
}
export const rigaLost = (s) => s.regions.riga.owner !== 'LV';
export const stillHeld = (s) => heldBy(s, 'LV');

/** The chance that an army told to resist in June 1940 is still there in July. With garrisons inside the country it hardly is. */
export function juneChance(s, c) {
  const R = c.rules.war;
  return clamp(sigmoid((defence(s, c) - (s.flags.guests ? R.juneWithGuests : R.june)) / R.steepness), 0.005, 0.6);
}
