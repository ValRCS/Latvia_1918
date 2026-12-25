// The cabinets of others, and the judgement of the automatic players used in the tests.
import { rand } from '../rng.js';
import { parseMonth } from '../calendar.js';

/** Which way would the sitting cabinet lean on an event? Usually history's way. */
export function cabinetLeaning(s, options) {
  const w = options.map((o) => o.lean ?? (o.historical ? 5 : 1.2));
  let x = rand(s) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < options.length; i++) { x -= w[i]; if (x <= 0) return options[i].id; }
  return options[0].id;
}

/** A rival cabinet pushes on with whatever its partners care about. The dam it leaves to others. */
export function chooseProject(s, c, roll) {
  const list = [];
  for (const [id, p] of Object.entries(c.scenario.projects)) {
    if ((s.projects[id] ?? 0) >= p.steps || s.flags.workedThisTurn[id] || id === 'dam') continue;
    if (p.from && s.t + s.span - 1 < parseMonth(p.from)) continue;
    if ((p.cost ?? 0) > s.stats.money - 1) continue;
    const likes = (p.likes ?? []).filter((b) => s.cabinet.in.includes(b)).length;
    const dislikes = (p.dislikes ?? []).filter((b) => s.cabinet.in.includes(b)).length;
    const w = 0.4 + likes - dislikes * 0.8 + (id === 'land' ? 0.8 : 0) + (id === 'lats' ? 1.6 : 0);
    if (w > 0) list.push([{ project: id }, w]);
  }
  for (const [id, r] of Object.entries(c.regions)) {
    if (s.regions[id].owner !== 'LV' || s.regions[id].works >= 3 || s.stats.money < 2 || s.flags.workedThisTurn[id] || s.t < parseMonth(r.work.from)) continue;
    list.push([{ region: id }, id === 'latgale' && !s.cabinet.in.includes('latgale') ? 0.2 : 0.5]);
  }
  let x = roll * list.reduce((a, l) => a + l[1], 0);
  for (const [what, w] of list) { x -= w; if (x <= 0) return what; }
  return null;
}
