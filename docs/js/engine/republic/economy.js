// The yearly budget, and what half a year does to a country.
//
// Money is counted in coins of about 16 million lats, a tenth of an average year's spending.
// Each of five lines feeds one figure. Two coins keep an average figure where it is; the better
// things are, the more it takes to keep them there. What is not spent goes into the reserve.

import { clamp, heldBy, test } from './lang.js';
import { yearOf, monthKey, parseMonth } from '../calendar.js';
import { ministriesGiven } from './parliament.js';
import { tr } from '../language.js';
import { finishedWorks } from './works.js';

export const LINES = ['farms', 'schools', 'army', 'towns', 'trade'];

/** Coins a figure needs in a year just to stay where it is. */
export const need = (x) => 1 + x / 50;
const STEP = 2.5;
/** What a line does to its figure in half a year. */
export const lineEffect = (x, coins) => (coins - need(x)) * STEP;

const finished = (s, c, id) => id in c.scenario.projects && (s.projects[id] ?? 0) >= c.scenario.projects[id].steps;

/** The coins the government can count on this year, with the reasons. */
export function income(s, c) {
  const st = s.stats;
  const E = c.scenario.economy;
  const rows = [[tr('income.customsTaxesAndTimber'), Math.round(clamp(E.base + st.trade * E.perTrade + st.farms * E.perFarms, 4, 15))]];
  const missing = Object.keys(s.regions).length - heldBy(s, 'LV').length;
  if (missing) rows.push([tr('income.regionsThatPayNobody'), -missing]);
  const works = finishedWorks(s, c); const built = works.first + works.second / 2;
  if (built >= 2) rows.push([tr('income.publicWorksThatHave'), Math.floor(built / 2)]);
  if (finished(s, c, 'dam')) rows.push([tr('income.electricityFromTheDaugava'), 1]);
  if (s.flags.sovietTrade && s.t < parseMonth(E.slumpFrom)) rows.push([tr('income.sovietOrders'), 1]);
  if (s.flags.debt) rows.push([tr('income.interestOnWhatYou'), -s.flags.debt]);
  for (const [text, x, cond] of E.rows ?? []) if (test(s, cond)) rows.push([text, x]);
  const jobs = ministriesGiven(s);
  if (jobs) rows.push([tr('income.ministriesGivenToFriends'), -jobs]);
  return { rows, total: Math.max(3, rows.reduce((a, r) => a + r[1], 0)) };
}

/** The most that may be spent: this year's coins and up to three from the reserve. */
export const ceiling = (s, c) => income(s, c).total + Math.min(3, Math.floor(s.stats.money));

export function setBudget(s, c, lines) {
  const total = LINES.reduce((a, k) => a + lines[k], 0);
  if (!LINES.every((k) => Number.isInteger(lines[k]) && lines[k] >= 0 && lines[k] <= 6)) throw new Error('Whole coins only, up to six on a line');
  if (total > ceiling(s, c)) throw new Error('There is not that much money');
  const left = income(s, c).total - total;
  s.stats.money = clamp(s.stats.money + left, 0, 30);
  s.budget = { year: yearOf(s.t), lines: { ...lines }, income: income(s, c).total, left };
  return left;
}

/** A sound budget for a cabinet that nobody is steering: feed what is weakest, and the partners. */
export function defaultBudget(s, c, wants = {}) {
  const total = Math.max(3, income(s, c).total - (s.stats.money < 2 ? 1 : 0));
  const lines = Object.fromEntries(LINES.map((k) => [k, Math.min(wants[k] ?? 0, 3)]));
  let left = total - LINES.reduce((a, k) => a + lines[k], 0);
  const slump = s.t >= parseMonth(c.scenario.economy.slumpFrom) && s.t < parseMonth(c.scenario.economy.slumpTo);
  while (left > 0) {
    const pull = (k) => (need(s.stats[k]) - lines[k]) + (k === 'army' ? -0.35 : 0) + (slump && k === 'towns' ? 0.6 : 0) + (s.stats[k] < 35 ? 0.6 : 0);
    const k = [...LINES].filter((x) => lines[x] < 5).sort((a, b) => pull(b) - pull(a))[0];
    if (!k || (pull(k) < -0.9 && left <= 2)) break;
    lines[k] += 1;
    left -= 1;
  }
  return lines;
}

/** Half a year (or the part of one that the turn covers) of ordinary life. */
export function runSeason(s, c) {
  const st = s.stats;
  const k = s.span / 6;
  const E = c.scenario.economy;
  const notes = {};
  for (const line of LINES) st[line] += lineEffect(st[line], s.budget.lines[line]) * k;

  const t = E.trend[monthKey(s.t)] ?? E.trend.default;
  for (const [key, v] of Object.entries(t)) st[key] += v * (E.trend[monthKey(s.t)] ? 1 : k);
  if (t !== E.trend.default && (t.trade ?? 0) < 0 && s.flags.sovietTrade) st.trade += 1;

  if ((s.projects.lats ?? 0) < c.scenario.projects.lats.steps && s.t >= parseMonth(E.inflationFrom)) {
    st.people -= 3 * k; st.trade -= 1.5 * k; notes.prices = true;
    if (s.t >= parseMonth(E.inflationHurts)) st.money -= 0.5 * k;
  }
  if (st.money <= 0.05) notes.empty = true;

  const life = 0.28 * st.farms + 0.28 * st.towns + 0.24 * st.trade + 0.2 * st.schools;
  st.people += (life - st.people) * 0.24 * k;
  if ((t.trade ?? 0) < -5) { st.people -= 2.5 * k; st.trust -= 1.5 * k; }
  st.trust += (46 - st.trust) * 0.05 * k;
  st.recog += (45 - st.recog) * 0.03 * k;
  st.fair += (45 - st.fair) * 0.02 * k;
  clampAll(s);
  return notes;
}

/**
 * What moves the support for the player's party in half a year: the record, the wear of office, and habit. The desk explains it with the same figures.
 * real: what the party would win if nothing had ever changed. Under rules with a habit, voters also remember the party's own last result.
 */
export function partyParts(s, c, real) {
  const st = s.stats; const R = c.scenario.politics ?? {};
  const own = Math.min(46, (100 * s.blocs[s.bloc].seats) / s.chamber.size);
  const base = R.habit ? real * (1 - R.habit) + own * R.habit : real;
  const record = (st.people - 50) * (s.office === 'pm' ? R.record ?? 0.022 : s.office === 'minister' ? 0.012 : -0.012);
  const wear = s.office === 'pm' ? -0.5 : s.office === 'minister' ? -0.15 : 0.15;
  const habit = (base - st.party) * 0.2;
  return { real, own, base, share: R.habit ?? 0, record, wear, habit, sum: record + wear + habit };
}
/** Support for the player's party: habit, record, and the wear of office. */
export function driftParty(s, c, real) {
  s.stats.party = clamp(s.stats.party + partyParts(s, c, real).sum * (s.span / 6), 1, 48);
}

export function clampAll(s) {
  const st = s.stats;
  st.money = clamp(st.money, 0, 30);
  st.party = clamp(st.party, 1, 48);
  for (const x of ['farms', 'schools', 'army', 'towns', 'trade', 'people', 'trust', 'recog', 'fair']) st[x] = clamp(st[x], 0, 100);
}
