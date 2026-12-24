// Time is an absolute month index: year * 12 + (month - 1).

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

export function parseMonth(text) {
  const [y, m] = text.split('-').map(Number);
  return y * 12 + (m - 1);
}
export const yearOf = (t) => Math.floor(t / 12);
export const monthOf = (t) => (t % 12) + 1;
export const monthKey = (t) => `${yearOf(t)}-${String(monthOf(t)).padStart(2, '0')}`;

export function label(t, span = 1) {
  if (span === 1) return `${MONTHS[monthOf(t) - 1]} ${yearOf(t)}`;
  const e = t + span - 1;
  return `${MONTHS[monthOf(t) - 1]}–${MONTHS[monthOf(e) - 1]} ${yearOf(e)}`;
}

/** Months left in the calendar quarter that contains t, counting t itself. */
export const monthsToQuarterEnd = (t) => 3 - (t % 3);

/** True if the window [from, to] overlaps the turn that starts at t and lasts span months. */
export function overlaps(t, span, from, to) {
  return parseMonth(from) <= t + span - 1 && parseMonth(to) >= t;
}
