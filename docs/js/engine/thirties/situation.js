// The situation: what is true this month, in one place. Decisions, dispatches, the newspaper and the screens
// ask here (through the paths listed in lang.js) instead of each working it out for itself.
import { monthOf, parseMonth as T } from '../calendar.js';

/** The calendar months of this turn, 1 to 12. */
export const monthsOf = (s) => Array.from({ length: s.span }, (_, i) => monthOf(s.t + i));

const SEASON = [null, 'winter', 'winter', 'winter', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
/** A turn with a summer month in it is summer: whatever needs warm weather is done then. Otherwise most of its months decide. */
export function season(s) {
  const all = monthsOf(s).map((m) => SEASON[m]);
  if (all.includes('summer')) return 'summer';
  return ['winter', 'spring', 'autumn'].sort((a, b) => all.filter((x) => x === b).length - all.filter((x) => x === a).length)[0];
}

/** Poland falls in September 1939; Estonia and Lithuania in the month of the June ultimatum, once it has been answered. */
export function isGone(s, id) {
  // Beside a Latvia that fights in the summer of 1940, Estonia fights as long as it does, and Lithuania, if it does at all, until July.
  if (s.war?.summer && s.flags[id] === 'stood' && (id === 'estonia' || (id === 'lithuania' && s.t < T('1940-07')))) return false;
  if (id === 'poland') return s.t >= T('1939-10');
  return ['estonia', 'lithuania'].includes(id) && (s.t >= T('1940-07') || (s.t === T('1940-06') && s.phase !== 'event'));
}

/** free: not asked yet. bases: signed. stood: refused, and nothing happened. alone: refused, and you did not. fighting, peace: beside you. */
export function estonia(s) {
  if (isGone(s, 'estonia')) return 'gone';
  const f = s.flags.estonia;
  if (f === 'signed') return 'bases';
  if (f === 'alone') return 'alone';
  if (f !== 'stood') return 'free';
  return s.war ? 'fighting' : s.flags.peace ? 'peace' : 'stood';
}

/** What a neighbour's name should be followed by, if it is more than a matter of friendship. An id of ui.standing, or null. */
export function standing(s, id) {
  if (isGone(s, id)) return null;
  if (id === 'russia') return s.war ? 'war' : s.flags.peace ? (s.flags.summer ? 'treatySummer' : 'treaty') : s.done.june_held ? 'truce' : null;
  if (id === 'estonia') return { fighting: 'fighting', bases: 'bases', peace: 'peace' }[estonia(s)] ?? null;
  if (id === 'finland') return s.t < T('1939-12') ? null : s.t >= T('1940-03') ? 'peace' : s.war ? 'fighting' : 'war';
  if (id === 'lithuania' && s.war?.summer && s.flags.lithuania === 'stood') return 'fighting';
  if (id === 'lithuania') return s.t >= T('1939-10') ? 'bases' : null;
  return null;
}
