// Time is an absolute month index: year * 12 + (month - 1).

import { fill, words } from './language.js';

const month = (t) => words('months')[monthOf(t) - 1];

export function parseMonth(text) {
  const [y, m] = text.split('-').map(Number);
  return y * 12 + (m - 1);
}
export const yearOf = (t) => Math.floor(t / 12);
export const monthOf = (t) => (t % 12) + 1;
export const monthKey = (t) => `${yearOf(t)}-${String(monthOf(t)).padStart(2, '0')}`;

/** “July 1920”, “July–December 1920”. style 'head' is for places with little room. */
export function label(t, span = 1, style = 'date') {
  const e = t + span - 1;
  return fill(words(style)[span === 1 ? 'one' : 'span'], { month: month(t), last: month(e), year: yearOf(e) });
}

/** Months left in the calendar quarter that contains t, counting t itself. */
export const monthsToQuarterEnd = (t) => 3 - (t % 3);

/** True if the window [from, to] overlaps the turn that starts at t and lasts span months. */
export function overlaps(t, span, from, to) {
  return parseMonth(from) <= t + span - 1 && parseMonth(to) >= t;
}
