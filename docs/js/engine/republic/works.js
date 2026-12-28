// What is being built in the regions, and how the Saeima would vote on a law that needs more than a majority.
import { test } from './lang.js';

/** Steps of the first public work in a region. The rules may know a second one, which begins where the first is finished. */
export const FIRST = 3;
const secondOf = (c, region) => (c.regions[region].second?.steps ? c.regions[region].second : null);

/** The work that a region is at: { work, n: steps taken of it, steps, second, done: is there nothing left to build here? } */
export function workAt(s, c, region) {
  const all = s.regions[region].works; const next = secondOf(c, region);
  if (all < FIRST || !next) return { work: c.regions[region].work, n: Math.min(all, FIRST), steps: FIRST, second: false, done: all >= FIRST };
  return { work: next, n: Math.min(all - FIRST, next.steps), steps: next.steps, second: true, done: all >= FIRST + next.steps };
}
/** What is finished and in use there, first things first. */
export function finishedAt(s, c, region) {
  const all = s.regions[region].works; const next = secondOf(c, region);
  return [all >= FIRST && c.regions[region].work, next && all >= FIRST + next.steps && next].filter(Boolean);
}
/** How many first and how many second works are finished in the regions that are ours. */
export function finishedWorks(s, c) {
  const lists = Object.keys(s.regions).filter((r) => s.regions[r].owner === 'LV').map((r) => finishedAt(s, c, r).length);
  return { first: lists.filter((n) => n >= 1).length, second: lists.filter((n) => n >= 2).length };
}

/**
 * How the parties would vote on a project that needs a share of the whole house, such as an amendment of the constitution.
 * Returns { yes, need, size, list: [{ id, seats, for, wants: goodwill still missing, or null for never }] }.
 */
export function votes(s, c, id) {
  const V = c.scenario.projects[id].vote; if (!V) return null;
  const draft = V.wants.find((x) => test(s, x.if)) ?? V.wants.at(-1);
  const list = c.scenario.order.filter((b) => s.blocs[b].seats > 0).map((b) => {
    if (b === s.bloc) return { id: b, seats: s.blocs[b].seats, for: true, wants: 0 };
    if (!(b in draft.goodwill)) return { id: b, seats: s.blocs[b].seats, for: false, wants: null };
    const wants = Math.max(0, Math.ceil(draft.goodwill[b] - (s.cabinet?.in.includes(b) ? V.inside : 0) - s.blocs[b].mood - 1e-9));
    return { id: b, seats: s.blocs[b].seats, for: wants === 0, wants };
  });
  return { yes: list.filter((x) => x.for).reduce((a, x) => a + x.seats, 0), need: Math.ceil(s.chamber.size * V.share), size: s.chamber.size, list };
}
