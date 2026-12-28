// The war of the summer of 1940, if an army is told to resist in June. Four blows: 16–23 June, the end of June, July, and August with September.
// A place that breaks in June lets them drive on, so a weak army loses Rīga in the first week, and a strong one bends. From the end of June
// Moscow may prefer to sign. All weights are in rules.json, summer. Rules from before 0.9.5 have none, and there one roll decides: juneChance in front.js.
import { clamp, strengthOf } from './lang.js';
import { armyCounts, linesCount, north, sigmoid } from './sum.js';
import { estonia } from './situation.js';
import { noise, rand } from '../rng.js';
import { parseMonth } from '../calendar.js';

const ORDER = ['latgale', 'vidzeme', 'zemgale', 'riga', 'kurzeme'];
const JULY = 2; // the number of the blow of July
/** Is it this war, or, from May on, the one that may come? A Latvia with a peace of its own is not attacked in June. */
export const isSummer = (s, c) => !!c.rules.summer && (s.war ? !!s.war.summer : s.t >= parseMonth('1940-05') && !s.flags.peace && !s.flags.passedJune);
/** What the army is worth against one blow: as in winter, but the Finns have made their peace, and keep nobody busy any more. */
export function summerDefence(s, c) {
  const W = c.rules.war;
  return W.perArmy * armyCounts(s, c) + W.perLines * linesCount(s, c) + (s.flags.estonia === 'stood' ? W.estonia : 0) + (s.war?.spirit ?? 0);
}
/** What soldiers who are in the country already add to every blow: they have to be watched, and they are behind the front. */
export const inside = (s, c) => c.rules.summer.inside[s.flags.guests ?? 0];
export const blowOf = (s, c) => c.rules.summer.attack[Math.min(s.war?.stage ?? 0, 3)] + inside(s, c);
/** The chance of holding one place against one attack. */
export function summerHold(s, c, region) {
  const W = c.rules.war; const front = s.flags.mainFront;
  return clamp(sigmoid((summerDefence(s, c) + (W.terrain[region] ?? 0) + (front ? (front === region ? W.mainFront : -W.elsewhere) : 0) - blowOf(s, c)) / c.rules.summer.steepness), 0.02, 0.95);
}
/** Where they can come from. The north is closed as long as Estonia fights, and the south until July if Lithuania does. */
function open(s, c, region) {
  const stage = s.war?.stage ?? 0;
  return !!c.regions[region].bordersRussia || (region === 'vidzeme' && estonia(s) !== 'fighting') || (region === 'zemgale' && stage >= (s.flags.lithuania === 'stood' ? JULY : 1)) || c.regions[region].adjacent.some((x) => s.regions[x].owner === 'RED' && !(x === 'kurzeme' && s.flags.guests && stage === 0));
}
const next = (s, c, hit) => ORDER.find((r) => s.regions[r].owner === 'LV' && !hit.includes(r) && open(s, c, r));
/** Where this turn's attacks will begin. */
export function summerTargets(s, c) { const hit = []; while (hit.length < c.rules.summer.attacks) { const r = next(s, c, hit); if (!r) break; hit.push(r); } return hit; }

/** After an attack: fewer men, fewer guns, and perhaps a region less. */
function after(s, c, region, held) {
  const S = c.rules.summer; const stats = { ...s.stats, men: Math.max(0, s.stats.men - S.men), arms: Math.max(0, s.stats.arms - S.arms) }; stats.army = strengthOf(stats);
  return { ...s, stats, regions: held ? s.regions : { ...s.regions, [region]: { ...s.regions[region], owner: 'RED' } } };
}
const garrisonHolds = (s, c) => clamp(sigmoid((summerDefence(s, c) - c.rules.summer.kurzeme[s.flags.guests]) / c.rules.summer.steepness), 0.02, 0.95);
const more = (s, held) => (!held && (s.war.stage ?? 0) < JULY ? 1 : 0); // in June whatever breaks is driven through

/** One blow of the war. Returns what happened, region by region. */
export function summerFight(s, c) {
  const W = c.rules.war; const S = c.rules.summer; const reports = [];
  const strike = (region, chance) => {
    const held = rand(s) < chance; const dead = Math.max(0.15, (held ? W.deadHeld : W.deadLost) * (1 + noise(s, 0.2)) * Math.max(1, s.span * 0.75));
    s.flags.dead = Math.round(((s.flags.dead ?? 0) + dead) * 10) / 10;
    const x = after(s, c, region, held); s.stats = x.stats; s.regions = x.regions; reports.push({ region, held, dead });
    return held;
  };
  if (s.war.stage === 0 && s.flags.guests && s.regions.kurzeme.owner === 'LV') strike('kurzeme', garrisonHolds(s, c));
  const hit = [];
  for (let left = S.attacks; left > 0; left--) {
    const region = next(s, c, hit); if (!region) break;
    hit.push(region); const held = strike(region, summerHold(s, c, region)); left += more(s, held);
    if (region === 'riga' && !held) break;
  }
  if (s.flags.mainFront && s.regions[s.flags.mainFront].owner !== 'LV') s.flags.mainFront = null;
  s.stats.people += reports.some((r) => !r.held) ? -4 : 3;
  if (s.war.stage > 0) s.war.months += s.span;
  s.war.stage += 1; s.war.spirit *= S.lasting;
  return reports;
}

/** The chance that Moscow would rather sign at the end of this turn. The north carries the note. Whoever has troops in a country is in no hurry. */
export function settleChance(s, c) {
  const S = c.rules.summer.settle; const stage = s.war?.stage ?? 1;
  if (stage < 1) return 0;
  return clamp(S.base + S.north * north(s, c) + S.recog * Math.max(0, s.stats.recog - 45), 0, S.most) * (stage < JULY ? S.june : 1) * S.inside[s.flags.guests ?? 0];
}

/**
 * If the army were told to resist: { week, peace }, the chances that Rīga is held after the first blow, and that there is a peace before October.
 * It goes through the four blows with the main front where the first attack falls, and with what a government does in such months (effort).
 */
export function summerOdds(s, c) {
  const S = c.rules.summer; const E = S.effort; const add = (x, d) => x + d * clamp((100 - x) / 50, 0.12, 1); let week = 0; let peace = 0;
  let ways = [[1, { ...s, callup: 2, war: s.war?.summer ? s.war : { since: s.t, months: 0, summer: true, stage: 0, spirit: S.spirit } }]];
  for (let stage = ways[0][1].war.stage; stage < 4; stage++) {
    const together = new Map();
    const end = (p, x) => {
      const key = ORDER.filter((r) => x.regions[r].owner === 'LV').join(); const known = together.get(key); const all = (known?.[0] ?? 0) + p;
      if (!known) together.set(key, [p, x]); else together.set(key, [all, { ...x, stats: Object.fromEntries(Object.keys(x.stats).map((k) => [k, (known[1].stats[k] * known[0] + x.stats[k] * p) / all])) }]);
    };
    const go = (p, x, hit, left) => {
      const region = left > 0 && p > 1e-6 ? next(x, c, hit) : null;
      if (!region) { end(p, x); return; }
      const hold = summerHold(x, c, region);
      go(p * hold, after(x, c, region, true), [...hit, region], left - 1);
      if (region !== 'riga') go(p * (1 - hold), after(x, c, region, false), [...hit, region], left - 1 + more(x, false));
    };
    for (const [p, x] of ways) {
      const e = stage ? E : {}; const stats = { ...x.stats, men: add(x.stats.men, e.men ?? 0), arms: add(x.stats.arms, e.arms ?? 0), lines: add(x.stats.lines, e.lines ?? 0) }; stats.army = strengthOf(stats);
      const now = { ...x, stats, war: { ...x.war, stage, spirit: x.war.spirit + (e.spirit ?? 0) }, flags: { ...x.flags } }; now.flags.mainFront = next(now, c, []) ?? null;
      if (stage === 0 && now.flags.guests && now.regions.kurzeme.owner === 'LV') { const hold = garrisonHolds(now, c); go(p * hold, after(now, c, 'kurzeme', true), [], S.attacks); go(p * (1 - hold), after(now, c, 'kurzeme', false), [], S.attacks); } else go(p, now, [], S.attacks);
    }
    const left = [...together.values()].map(([p, x]) => { const q = settleChance({ ...x, war: { ...x.war, stage } }, c); peace += p * q; return [p * (1 - q), { ...x, stats: { ...x.stats, people: Math.max(0, x.stats.people - c.rules.season.callup[2] * (stage ? 1 : 0)) }, war: { ...x.war, spirit: x.war.spirit * S.lasting } }]; });
    if (stage === 0) week = left.reduce((a, [p]) => a + p, 0);
    ways = left;
  }
  return { week: s.war?.summer && s.war.stage ? 1 : week, peace };
}
/** On the night of 14 June: the chance that the President of Lithuania, who wants to resist, gets his way. Only a plan that is ready gives him anything to say. */
export function kaunasChance(s, c) { const L = c.rules.summer.lithuania; return clamp(L.base + L.perFriendship * Math.max(0, s.rel.lithuania), 0, L.most); }
