// Moscow's sum: what draws it to Latvia, and what taking Latvia would cost. Every reason is a line on the screen.
// All weights are in data/1934/rules.json. What the model leaves out, and why it is kinder than history,
// is explained in design/chapter-3-1934-1940.md.

import { clamp, unity } from './lang.js';
import { parseMonth } from '../calendar.js';

export const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const T = parseMonth;

/** How far the general staffs of Latvia and Estonia have become one, 0–100. */
export function commonStaff(s, c) {
  const R = c.rules.neighbours;
  return clamp(R.staff.base + R.staff.perStep * (s.projects.staff ?? 0) + R.staff.perFriendship * Math.max(0, s.rel.estonia), 0, 100);
}
export function north(s, c) {
  const R = c.rules.neighbours.north;
  return clamp(R.perStep * (s.projects.north ?? 0) + R.perFriendship * Math.max(0, s.rel.finland), 0, 100);
}
/** The army as Moscow counts it: guns and men, multiplied by the country behind them. */
export function armyCounts(s, c) {
  return s.stats.army * armyWorth(s, c) * c.rules.army.callup[s.callup];
}
/** What a gun is worth, before anybody is called up: 1 is its full worth. It is the country behind it that decides. */
export const armyWorth = (s, c) => { const R = c.rules.army; return Math.max(R.least, R.alone + R.perUnity * unity(s)); };
/** What the army lacks most in the country behind it: people, law or fair. */
export function weakest(s) {
  const st = s.stats;
  return [['people', 0.45 * (100 - st.people)], ['law', 0.3 * (100 - st.law)], ['fair', 0.25 * (100 - st.fair)]].sort((a, b) => b[1] - a[1])[0][0];
}
/** Fortifications help fully only when they face the right way. */
export const linesCount = (s, c) => s.stats.lines * ((s.projects.east ?? 0) > 0 ? 1 : c.rules.army.linesFacingWest);

/** Which of the three tests is the next one. After a war and a peace of one's own there is none in June 1940: see comeChance. */
export const nextTest = (s) => (s.t < T('1939-11') && s.flags.guests === undefined && !s.war ? 'october' : s.t <= T('1940-06') && !s.flags.passedJune && !s.flags.peace ? 'june' : 'november');

/** After a war and a peace of one's own, and only then, it matters how one gets on with Moscow: points for (+) or against (−) Latvia in autumn 1940. */
export function relations(s, c) {
  const R = c.rules.sum.relations;
  return clamp(s.rel.russia * R.perPoint, -R.most, R.most);
}

/** { draws, costs }: lists of [id, points, details]. Texts belong to the screen. */
export function parts(s, c, when = nextTest(s)) {
  const R = c.rules.sum; const u = unity(s);
  const draws = [['coast', R.coast], [`moment.${when}`, R.moment[when]]];
  const g = s.flags.guests ?? 0;
  if (when !== 'october' && g) draws.push([g === 2 ? 'guests' : 'fewGuests', R.guests[when][g === 2 ? 1 : 0]]);
  if (u < 50) draws.push(['disunity', (50 - u) * R.perDisunity]);
  const sulk = Object.values(s.pillars).reduce((a, p) => a + Math.max(0, R.sulk.below - p.mood), 0) * R.sulk.each;
  if (sulk >= 0.05) draws.push(['sulk', sulk]);
  if (s.flags.pretexts) draws.push(['pretexts', s.flags.pretexts * R.perPretext]);
  if (s.flags.peace && when === 'november') {
    // Every answer that was given in the summer after the war is on this page.
    draws.push(['unfinished', R.unfinished], ['given', Math.max(0, s.flags.given ?? 0)], ['refused', Math.max(0, s.flags.refused ?? 0)], ['cold', Math.max(0, -relations(s, c))]);
  }
  const costs = [['army', armyCounts(s, c) * R.army]];
  if (s.flags.peace && when === 'november') costs.push(['warm', Math.max(0, relations(s, c))]);
  if (s.flags.estonia === 'stood') costs.push(['estonia', R.estonia[when]]);
  if (s.flags.fought && R.fought[when]) costs.push(['fought', R.fought[when]]);
  costs.push(['north', north(s, c) * R.north[when]]);
  if (when === 'october') costs.push(['lithuania', Math.max(0, s.rel.lithuania) * R.lithuania]);
  if (when !== 'october' || R.law.october !== undefined) costs.push(['stake', s.stats.stake * R.stake[when]], ['law', s.stats.law * R.law[when]]);
  if (when === 'june' && u > 50) costs.push(['unity', (u - 50) * R.perUnity]);
  costs.push(['lines', linesCount(s, c) * R.lines], ['witnesses', s.stats.recog * R.witnesses]);
  if (s.flags.powers && when !== 'october') costs.push(['powers', R.powers]);
  return { draws: draws.filter(([, x]) => x >= 0.05), costs: costs.filter(([, x]) => x >= 0.05) };
}
const total = (rows) => rows.reduce((a, r) => a + r[1], 0);
/** What draws Moscow minus what it would cost. Above zero it probably comes. */
export function balance(s, c, when) { const p = parts(s, c, when); return total(p.draws) - total(p.costs); }
export const totals = (s, c, when) => { const p = parts(s, c, when); return [total(p.draws), total(p.costs)]; };
/** The chance that it goes through with it, if it comes to that. */
export function comeChance(s, c, when = nextTest(s)) {
  const R = c.rules.sum;
  // Finland, the only country that had fought and signed, was pressed in the summer of 1940 but not invaded. Its question came in November.
  if (when === 'june' && s.flags.peace) return 0;
  return clamp(sigmoid(balance(s, c, when) / R.steepness), R.never, R.always);
}

/** The chance that Estonia refuses the bases, on 28 September 1939. */
export function estoniaChance(s, c) {
  const R = c.rules.neighbours.estonia;
  const x = R.perStaff * commonStaff(s, c) + R.perNorth * north(s, c) + R.perArmy * s.stats.army + R.callup[s.callup] + (s.flags.pledge ?? 0) * R.perPledge - R.wants;
  return clamp(sigmoid(x / R.steepness), R.least, R.most);
}

/** The chance that Germany's friendship has become a leash by November 1940. */
export function leashChance(s, c) {
  const R = c.rules.leash;
  return s.stats.stake < R.from ? 0 : clamp(sigmoid((s.stats.stake - R.middle) / R.steepness), 0, 0.95);
}
