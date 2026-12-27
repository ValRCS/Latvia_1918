// How one chapter hands its Latvia to the next.
//
// A finished campaign is boiled down to a "result": plain facts in a shape that does not depend on
// the rules that produced them. The historical opening of each chapter is written in the same shape,
// so a chapter can begin from either without knowing which it was given.

import { heldBy } from './dsl.js';
import { monthKey, parseMonth } from './calendar.js';
import { tr } from './language.js';

export const RESULT_VERSION = 1;
const OWNERS = ['LV', 'RED', 'GER', 'WRA', 'EST'];
const REGIONS = ['kurzeme', 'zemgale', 'riga', 'vidzeme', 'latgale'];

/** May this finished campaign go on? Returns { ok, missing: [plain-language reasons] }. */
export function continuation(s, c) {
  const rule = c.chapter.continueIf;
  const missing = [];
  if (!s.over || !rule) return { ok: false, missing: [tr('chapter.aFinishedCampaign')] };
  const held = heldBy(s, 'LV');
  for (const r of rule.must) if (!held.includes(r)) missing.push(c.regions[r].name);
  if (held.length < rule.regions) missing.push(tr('chapter.atLeastOfThe', { regions: rule.regions, length: held.length }));
  if (rule.ceasefire && !s.flags.armistice) missing.push(tr('chapter.aCeasefireWithSoviet'));
  if (s.over.id === 'forgotten') missing.push(tr('chapter.aPartyToLead'));
  else if (s.over.lost && !missing.length) missing.push(tr('chapter.aGovernment'));
  return { ok: missing.length === 0, missing };
}

/** The facts the next chapter needs, and nothing about how they came about. */
export function resultOf(s, c) {
  const last = s.history.at(-1);
  const round = (x) => Math.round(x * 10) / 10;
  return {
    kind: 'latvia-result', v: RESULT_VERSION, chapter: c.chapter.id, source: 'played', campaign: s.seed,
    date: monthKey(Math.min(last.t + last.span - 1, parseMonth(c.scenario.end))),
    party: s.party, leader: s.leader, office: s.office,
    regions: Object.fromEntries(REGIONS.map((r) => [r, s.regions[r].owner])),
    stats: Object.fromEntries(Object.entries(s.stats).map(([k, v]) => [k, round(v)])),
    rel: Object.fromEntries(Object.entries(s.rel).map(([k, v]) => [k, Math.round(v)])),
    seats: s.election ? { ...s.election.seats } : null,
    treaty: !!s.flags.treaty, ceasefire: !!s.flags.armistice,
    choices: { ...s.done },
    promises: { land: !!s.flags.landPromise, university: !!s.flags.university, valkaCeded: !!s.flags.valkaCeded },
    inflation: round(s.flags.inflation ?? 0), timesOut: s.flags.timesOut ?? 0,
    score: s.over?.score ?? null,
  };
}

/** The historical opening of a chapter, for a player who brings no campaign of their own. */
export const openingFrom = (base, { party, leader, office }) => validResult({ ...base, party, leader, office });

const BLOCS = ['red', 'left', 'latgale', 'minor', 'centre', 'small', 'farmers', 'right'];
const numbers = (x, keys) => !!x && keys.every((k) => Number.isFinite(x[k]));
/** The result of chapter 2, from which chapter 3 can go on. */
function valid1920(r) {
  if (!['lzs', 'dem', 'lsdsp'].includes(r.party) || !['pm', 'minister', 'opposition'].includes(r.office)) return null;
  if (typeof r.leader !== 'string' || typeof r.campaign !== 'string' || !['mine', 'theirs', 'parliament'].includes(r.regime)) return null;
  if (!r.regions || !REGIONS.every((x) => ['LV', 'RED'].includes(r.regions[x]?.owner) && Number.isFinite(r.regions[x].works))) return null;
  if (!numbers(r.stats, ['money', 'farms', 'schools', 'army', 'towns', 'trade', 'people', 'trust', 'recog', 'fair', 'party'])) return null;
  if (!numbers(r.rel, ['estonia', 'russia', 'lithuania', 'poland', 'germany', 'britain', 'finland', 'sweden'])) return null;
  if (!numbers(r.seats, BLOCS) || !numbers(r.moods, BLOCS) || BLOCS.reduce((a, k) => a + r.seats[k], 0) !== 100) return null;
  return r.projects && r.treaties ? r : null;
}

/** Accept only a result that a chapter can safely begin from. */
export function validResult(r) {
  if (!r || r.kind !== 'latvia-result' || r.v !== RESULT_VERSION) return null;
  if (r.chapter === '1920') return valid1920(r);
  if (!['lzs', 'dem', 'lsdsp'].includes(r.party) || !['pm', 'opposition'].includes(r.office)) return null;
  if (typeof r.leader !== 'string' || !/^\d{4}-\d{2}$/.test(r.date ?? '')) return null;
  if (!r.regions || !REGIONS.every((x) => OWNERS.includes(r.regions[x]))) return null;
  for (const k of ['stats', 'rel']) if (!r[k] || !Object.values(r[k]).length || !Object.values(r[k]).every(Number.isFinite)) return null;
  if (r.seats && Object.values(r.seats).reduce((a, b) => a + b, 0) !== 150) return null;
  return r;
}
