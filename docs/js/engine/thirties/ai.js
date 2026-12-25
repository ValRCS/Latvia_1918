// What others do when the player is not in charge: rival cabinets, and history itself once the player has been shown out.
import { apply, test } from './lang.js';
import { comeChance, estoniaChance, leashChance } from './sum.js';
import { rand } from '../rng.js';
import { parseMonth } from '../calendar.js';

const T = parseMonth;

/** A rival cabinet pushes on with what its partners care about, and from 1938 with the army as well. */
export function chooseWork(s, c, roll) {
  const list = [];
  for (const [id, p] of Object.entries(c.scenario.projects)) {
    if (p.way === 'leader' || (s.projects[id] ?? 0) >= p.steps || s.flags.workedThisTurn[id]) continue;
    if (p.from && s.t + s.span - 1 < T(p.from)) continue;
    if (!test(s, p.if) || (p.cost ?? 0) > s.stats.money - 1) continue;
    const likes = (p.likes ?? []).filter((b) => s.cabinet.in.includes(b)).length;
    const dislikes = (p.dislikes ?? []).filter((b) => s.cabinet.in.includes(b)).length;
    const w = 0.5 + likes - dislikes * 0.7;
    if (w > 0) list.push([{ project: id }, w]);
  }
  for (const [id, r] of Object.entries(c.regions)) if (s.regions[id].owner === 'LV' && s.regions[id].works < 3 && s.stats.money >= 2 && !s.flags.workedThisTurn[id] && s.t >= T(r.work.from) && !s.war) list.push([{ region: id }, 0.4]);
  if (s.t >= T('1938-01')) list.push([{ action: 'train' }, 1.2], [{ action: 'guns' }, s.stats.money >= 1 ? 1.2 : 0]);
  let x = roll * list.reduce((a, l) => a + l[1], 0);
  for (const [what, w] of list) { x -= w; if (x <= 0 && w > 0) return what; }
  return null;
}

/** The player has been shown out, or voted out. The rest happens without him, by the same sums. */
export function withoutYou(s, c) {
  const F = s.flags;
  if (s.t < T('1939-10') && F.guests === undefined) {
    // Years pass under somebody else. Everything drifts towards what it was in reality.
    for (const k of ['men', 'arms', 'law', 'people']) s.stats[k] += (c.rules.opening.others[k] - s.stats[k]) * 0.45;
    s.stats.army = Math.sqrt(s.stats.men * s.stats.arms);
    F.estonia = rand(s) < estoniaChance(s, c) ? 'stood' : 'signed';
    F.guests = comeChance(s, c, 'october') < 0.45 ? 1 : 2;
  }
  F.guests ??= 0;
  if (!F.passedJune) {
    F.passedJune = true;
    if (rand(s) < comeChance(s, c, 'june')) { F.fallen = s.stats.law >= 48 ? 'protest' : 'quiet'; return; }
  }
  if (rand(s) < leashChance(s, c)) { F.client = true; return; }
  if (rand(s) < comeChance(s, c, 'november')) F.fallen = 'late';
}
export { apply };
