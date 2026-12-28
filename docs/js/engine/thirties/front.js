// The war that did not take place: the winter of 1939–40, if Latvia says no and Moscow comes.
// The five regions of chapter 1 again, for at most four turns. There is one question: is Rīga held until March?
import { clamp, heldBy, strengthOf } from './lang.js';
import { armyCounts, armyWorth, linesCount, north, sigmoid } from './sum.js';
import { estonia } from './situation.js';
import { monthKey, parseMonth } from '../calendar.js';
import { noise, rand } from '../rng.js';
import { isSummer, summerDefence, summerFight, summerHold, summerOdds, summerTargets } from './summer.js';

export const ORDER = ['latgale', 'vidzeme', 'zemgale', 'riga', 'kurzeme'];

/** What the defence is worth, before anybody asks where. */
export function defence(s, c) {
  if (isSummer(s, c)) return summerDefence(s, c);
  const R = c.rules.war;
  return R.perArmy * armyCounts(s, c) + R.perLines * linesCount(s, c) + (s.flags.estonia === 'stood' ? R.estonia : 0) + R.perNorth * north(s, c) + (s.war?.spirit ?? 0);
}
/** The chance of holding a region against one attack. */
export function holdChance(s, c, region) {
  if (s.war?.summer) return summerHold(s, c, region);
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
  if (s.war?.summer) return summerTargets(s, c);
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
  if (s.war.summer) return summerFight(s, c);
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

/**
 * If they came this month: the chance that Rīga is still held in March. It follows the rules of the war month by month, with the main
 * front where the first attack falls, and with what a government does in such a winter (rules.war.effort): digging, calling for volunteers,
 * the answers to the dispatches. No ground is taken back.
 */
export function winterChance(s, c) {
  const R = c.rules.war; const season = c.rules.season; const E = R.effort ?? {}; const add = (x, d = 0) => x + d * clamp((100 - x) / 50, 0.12, 1);
  const first = { ...s, callup: 2, flags: { ...s.flags, guests: 0 }, war: { since: s.t, months: 0, spirit: 4 } };
  let ways = [[1, first]]; let lost = 0;
  for (const month of Object.keys(R.attacks).sort()) {
    const t = parseMonth(month); if (t < s.t) continue;
    const span = month === '1940-01' ? 2 : 1; const next = new Map();
    for (const [p, x] of ways) {
      const st = { ...x.stats, men: add(x.stats.men, E.men), arms: add(x.stats.arms, E.arms), lines: add(x.stats.lines, E.lines), people: add(x.stats.people, E.people) }; st.army = strengthOf(st);
      const now = { ...x, t, span, stats: st, war: { ...x.war, spirit: x.war.spirit + (E.spirit ?? 0) } }; const at = targets(now, c); now.flags = { ...now.flags, mainFront: at[0] ?? null };
      let open = [[p, now]];
      for (const region of at) open = open.flatMap(([q, y]) => {
        const hold = holdChance(y, c, region); const tired = (held) => { const st = { ...y.stats, men: y.stats.men - R.menPerBattle, arms: y.stats.arms - R.armsPerBattle }; return { ...y, stats: { ...st, army: strengthOf(st) }, regions: held ? y.regions : { ...y.regions, [region]: { ...y.regions[region], owner: 'RED' } } }; };
        if (region === 'riga') lost += q * (1 - hold);
        return region === 'riga' ? [[q * hold, tired(true)]] : [[q * hold, tired(true)], [q * (1 - hold), tired(false)]];
      });
      for (const [q, y] of open) {
        const key = ORDER.filter((r) => y.regions[r].owner === 'LV').join(); const known = next.get(key);
        const people = y.stats.people - season.callup[2] * span + (ORDER.some((r) => y.regions[r].owner !== x.regions[r].owner) ? -5 : 3);
        const after = { ...y, stats: { ...y.stats, people: clamp(people, 0, 100) }, war: { ...y.war, spirit: y.war.spirit * 0.6 } };
        if (!known) { next.set(key, [q, after]); continue; }
        const all = known[0] + q; const mix = (a, b) => (all > 0 ? (a * known[0] + b * q) / all : a);
        next.set(key, [all, { ...after, stats: Object.fromEntries(Object.keys(after.stats).map((k) => [k, mix(known[1].stats[k], after.stats[k])])) }]);
      }
    }
    ways = [...next.values()];
  }
  return clamp(1 - lost, 0, 1);
}

/** What speaks for and against an army that is told to resist in June 1940. */
export function juneReasons(s, c) {
  const against = []; const favour = [];
  if (s.flags.guests) against.push(s.flags.guests === 2 ? 'guests' : 'fewGuests');
  if (armyWorth(s, c) < 0.85) against.push('unity');
  if (s.flags.lithuania === 'stood') favour.push('lithuania');
  if (c.rules.summer && north(s, c) >= 50) favour.push('north');
  (s.flags.estonia === 'stood' ? favour : against).push(s.flags.estonia === 'stood' ? 'estonia' : 'alone');
  if (linesCount(s, c) >= 50) favour.push('lines'); else against.push('noLines');
  if (s.callup === 2) favour.push('calledUp'); else against.push('notCalled');
  return { against, favour };
}

/** The chance that an army told to resist in June 1940 is still there after a week. */
export const juneChance = (s, c) => (c.rules.summer ? summerOdds(s, c).week : oneRoll(s, c));
/** The same in one roll, which decided the whole war before 0.9.5. The last attack of the winter war still goes by it. */
export function oneRoll(s, c) {
  const R = c.rules.war;
  return clamp(sigmoid((defence(s, c) - (s.flags.guests ? R.juneWithGuests : R.june)) / R.steepness), 0.005, 0.6);
}
