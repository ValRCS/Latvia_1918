// The Saeima as a half-circle of seats, one dot for each deputy.
import { h, svg } from '../dom.js';
import { tr } from '../../engine/language.js';

/** Seat positions for n deputies: concentric half-circles, filled from left to right. */
function places(n) {
  const rows = n > 120 ? 8 : 7;
  const radii = Array.from({ length: rows }, (_, i) => 78 + i * (n > 120 ? 14.5 : 17));
  const sum = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map((r) => Math.floor((n * r) / sum));
  let left = n - counts.reduce((a, b) => a + b, 0);
  for (let i = rows - 1; left > 0; i = (i + rows - 1) % rows) { counts[i] += 1; left -= 1; }
  const out = [];
  counts.forEach((k, i) => { for (let j = 0; j < k; j++) { const a = Math.PI * (k === 1 ? 0.5 : j / (k - 1)); out.push({ a, x: 200 - Math.cos(a) * radii[i], y: 196 - Math.sin(a) * radii[i] }); } });
  return out.sort((p, q) => p.a - q.a || p.y - q.y);
}

/** seats: { bloc: n }. inside: blocs drawn solid; the rest are outlines. */
export function hemicycle(c, seats, { inside = null, centre = '', under = '', own = null } = {}) {
  const order = c.scenario.order.filter((id) => seats[id] > 0);
  const n = order.reduce((a, id) => a + seats[id], 0);
  const spots = places(n);
  const r = n > 120 ? 5.4 : 6.6;
  const root = svg('svg', { viewBox: '0 0 400 214', class: 'chamber', role: 'img', 'aria-label': `${order.map((id) => `${c.scenario.blocs[id].short} ${seats[id]}`).join(', ')}` });
  let k = 0;
  for (const id of order) {
    const g = svg('g', { class: `seat-dots b-${id}${!inside || inside.includes(id) ? '' : ' out'}${id === own ? ' own' : ''}` }, svg('title', {}, `${c.scenario.blocs[id].short}: ${seats[id]}`));
    for (let i = 0; i < seats[id]; i++, k++) g.append(svg('circle', { cx: spots[k].x.toFixed(1), cy: spots[k].y.toFixed(1), r }));
    root.append(g);
  }
  if (centre) root.append(svg('text', { x: 200, y: 180, class: 'chamber-n' }, centre), svg('text', { x: 200, y: 200, class: 'chamber-u' }, under));
  return root;
}

export const swatch = (id) => h('i', { class: `swatch b-${id}`, 'aria-hidden': 'true' });

/** Results of an election beside the previous chamber and the real one. */
export function results(s, c) {
  const E = c.scenario.elections[s.chamber.no - 1];
  const real = E.invented ? null : E.base; // an election that never took place has nothing to be compared with
  const seats = Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, b.seats]));
  return h('section', { class: 'results' }, hemicycle(c, seats, { centre: String(s.chamber.size), under: tr('peace.turnout', { turnout: s.chamber.turnout }), own: s.bloc }),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), h('th', { scope: 'col' }, tr('peace.seats')), h('th', { scope: 'col' }, tr('peace.change')), real && h('th', { scope: 'col' }, tr('peace.inReality')))),
      h('tbody', {}, c.scenario.order.filter((id) => seats[id] || real?.[id]).sort((a, b) => seats[b] - seats[a]).map((id) => {
        const d = seats[id] - (s.chamber.before?.[id] ?? 0);
        return h('tr', { class: id === s.bloc ? 'mine' : '' }, h('th', { scope: 'row' }, swatch(id), c.scenario.blocs[id].short), h('td', {}, String(seats[id])), h('td', { class: d > 0 ? 'up' : d < 0 ? 'down' : '' }, d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0'), real && h('td', {}, String(real[id])));
      }))),
    s.chamber.no === 1 && h('p', { class: 'small-print' }, tr('peace.changeIsMeasuredAgainst')));
}
