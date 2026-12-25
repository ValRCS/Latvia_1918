// Neighbours that are no longer there.
import { parseMonth as T } from '../../engine/calendar.js';

/** Poland falls in September 1939; Estonia and Lithuania in the month of the June ultimatum, once it has been answered. */
export function isGone(s, id) {
  if (id === 'poland') return s.t >= T('1939-10');
  return ['estonia', 'lithuania'].includes(id) && (s.t >= T('1940-07') || (s.t === T('1940-06') && s.phase !== 'event'));
}
