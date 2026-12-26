// When a dispatch may come. A rule can say more than “once, in these months”:
//   chance  0.7, or { base, mods } like the odds of an answer: likelier in some situations than in others
//   again   24: it may come back that many months after it was last answered
//   since.<dispatch> in a condition: the months since it was answered. Before that no comparison with it holds.
import { overlaps, parseMonth } from './calendar.js';
import { rand } from './rng.js';

/** Months since a dispatch was last answered, or undefined. Read from the record, so that no campaign has to remember more. */
export function since(s, id) {
  for (let i = (s.log?.length ?? 0) - 1; i >= 0; i--) if (s.log[i].event === id) return s.t - parseMonth(s.log[i].t);
  return undefined;
}

/** Its months are here, and it has not been dealt with, or long enough ago. */
export function mayCome(s, e) {
  if (!overlaps(s.t, s.span, e.window[0], e.window[1])) return false;
  return !s.done[e.id] || (e.again !== undefined && (since(s, e.id) ?? -1) >= e.again);
}

/** Does it come this time? odds: (s, {base, mods}) => probability, from the language of the chapter. */
export const comes = (s, e, odds) => e.chance === undefined || rand(s) < (typeof e.chance === 'number' ? e.chance : odds(s, e.chance));
