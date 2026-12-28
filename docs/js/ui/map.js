// The map: Latvia in the middle, everyone else around it.
import { workAt } from '../engine/republic/works.js';
import { svg } from './dom.js';
import { forces1918 } from '../engine/forces.js';
import { percent, relWord } from './format.js';
import { drawForces } from './signs.js';
import { parseMonth } from '../engine/calendar.js';
import { tr, words } from '../engine/language.js';

const SEAT_CITY = { riga: 'Rīga', jelgava: 'Jelgava', liepaja: 'Liepāja', cesis: 'Cēsis', rezekne: 'Rēzekne' };
const REGION_LABEL = { kurzeme: [391, 432], zemgale: [604, 530], riga: [574, 474], vidzeme: [668, 372], latgale: [806, 470] };
// Name, text anchor, and offset from the dot. Border towns are labelled inwards.
const CITY_DOTS = [['Liepāja', 'start', 7, 4], ['Jelgava', 'start', 7, 4], ['Cēsis', 'start', 7, 4], ['Valka', 'end', -7, 8], ['Daugavpils', 'start', 7, -9], ['Rēzekne', 'end', -7, 4], ['Ventspils', 'start', 7, 4]];
/** Towns are known by these names in map.json, whatever the language of the labels. */
const TOWN_IN = { 'Liepāja': 'kurzeme', Ventspils: 'kurzeme', Jelgava: 'zemgale', 'Cēsis': 'vidzeme', Valka: 'vidzeme', Daugavpils: 'latgale', 'Rēzekne': 'latgale' };
const town = (name) => words('towns')[name] ?? name;
const FOREIGN = [['Tallinn', 'start'], ['Pskov', 'start'], ['Petrograd', 'end'], ['Kaunas', 'start'], ['Vilnius', 'start'], ['Königsberg', 'start'], ['Stockholm', 'end'], ['Helsinki', 'start']];
// Where arrows leave and arrive, chosen to keep the names readable. The odds stand on the plates of signs.js.
const FROM = { kurzeme: [402, 488], zemgale: [592, 548], riga: [590, 425], vidzeme: [690, 330], latgale: [762, 528] };
export const TO = { kurzeme: [424, 462], zemgale: [486, 512], riga: [548, 462], vidzeme: [735, 408], latgale: [782, 540] };
let narrow = false;
let act = null; // what a click on the map does

export const ANCHOR = { RED: { latgale: [965, 470], vidzeme: [915, 335], default: [965, 470] }, EST: { default: [735, 222] }, WRA: { default: [480, 640] }, GER: { default: [350, 610] } };

let root = null;
let layers = {};

export function mountMap(host, c, on) {
  const M = c.map;
  act = on;
  root = svg('svg', { viewBox: M.viewBox.join(' '), class: 'map', preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': tr('map.mapOfLatviaAnd') });
  const defs = svg('defs', {},
    hatch('h-RED', 'var(--red)', 'rgba(255,214,190,.24)', 45), hatch('h-GER', 'var(--grey)', 'rgba(230,240,230,.2)', 135),
    hatch('h-WRA', 'var(--ochre)', 'rgba(20,12,0,.34)', 90), hatch('h-EST', 'var(--est)', 'rgba(255,255,255,.18)', 0),
    ...['RED', 'WRA', 'GER', 'EST', 'LV'].map((k) => svg('marker', { id: `a-${k}`, viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 4.2, markerHeight: 4.2, orient: 'auto-start-reverse' }, svg('path', { d: 'M0 0L10 5L0 10L2.5 5Z', class: `arrow-head ${k}` }))));
  const coast = svg('g', { class: 'waterlines', 'aria-hidden': 'true' });
  for (const w of [34, 22, 11]) for (const d of [...Object.values(M.countries), M.latvia]) coast.append(svg('path', { d, 'stroke-width': w }));

  const lands = svg('g', { class: 'lands' });
  lands.append(svg('path', { d: M.countries.other, class: 'land other' }));
  for (const [id, k] of Object.entries(c.countries)) {
    if (!M.countries[id]) continue;
    lands.append(hit(svg('path', { d: M.countries[id], class: `land ${id}`, 'data-country': id }), k.name, () => on.country(id)));
  }
  const regions = svg('g', { class: 'regions' });
  for (const [id, r] of Object.entries(c.regions)) {
    regions.append(hit(svg('path', { d: M.regions[id], class: 'region', 'data-region': id }), r.name, () => on.region(id)));
  }
  const river = svg('path', { d: M.daugava, class: 'river', 'aria-hidden': 'true' });
  const outline = svg('path', { d: M.latvia, class: 'outline', 'aria-hidden': 'true' });
  layers = { overlay: svg('g', { class: 'overlay' }), labels: svg('g', { class: 'labels', 'aria-hidden': 'true' }) };

  for (const [name, anchor] of FOREIGN) {
    const [x, y] = M.cities[name];
    layers.labels.append(svg('circle', { cx: x, cy: y, r: 2.6, class: 'dot foreign' }), svg('text', { x: anchor === 'end' ? x - 6 : x + 6, y: y + 4, class: 'city foreign', 'text-anchor': anchor, 'data-city': name }, town(name)));
  }
  for (const [id, k] of Object.entries(c.countries)) {
    const [one, ...rest] = k.name.split(' ');
    const g = svg('g', { class: `country-label ${id}`, transform: `translate(${k.label.join(' ')})`, 'data-at': k.label.join(' '), 'data-id': id },
      svg('text', { class: 'country-name' }, svg('tspan', {}, one), rest.length > 0 && svg('tspan', { class: 'rest' }, ` ${rest.join(' ')}`)), svg('text', { class: 'country-rel', y: 19, 'data-rel': id }, ''), k.shutNote && svg('text', { class: 'country-note', y: 37 }, ''));
    layers.labels.append(g);
  }
  // Britain has no land here: its ships are the way in.
  const [bx, by] = c.countries.britain.label;
  const ships = hit(svg('g', { class: 'ships', 'data-country': 'britain', transform: `translate(${bx} ${by - 48})` },
    svg('rect', { x: -112, y: -28, width: 224, height: 104, class: 'ship-hit' }), shipShape(-42, 0, 1), shipShape(38, 9, 0.8)), tr('map.britainAndTheAllies'), () => on.country('britain'));

  root.append(defs, coast, lands, ships, regions, river, outline, layers.labels, layers.overlay);
  host.querySelector('svg.map')?.remove();
  host.prepend(root);
  watch?.disconnect();
  if (typeof ResizeObserver !== 'undefined') { watch = new ResizeObserver(fitNames); watch.observe(host); }
}

let watch = null;
const id = (label) => label.dataset.id;
/** Keeps the names of the neighbours inside the part of the map that can be seen. On a small screen a long name takes two lines. */
function fitNames() {
  const m = root?.getScreenCTM?.(); const box = root?.parentNode?.getBoundingClientRect?.();
  if (!m || !box?.width) return;
  const edge = { left: (box.left - m.e) / m.a, right: (box.right - m.e) / m.a, top: (box.top - m.f) / m.d, bottom: (box.bottom - m.f) / m.d };
  for (const g of root.querySelectorAll('.country-label')) {
    const [x, y] = g.dataset.at.split(' ').map(Number);
    const rest = g.querySelector('.rest');
    if (rest) for (const [k, v] of [['x', 0], ['dy', '1em']]) if (narrow) rest.setAttribute(k, v); else rest.removeAttribute(k);
    g.querySelector('.country-rel').setAttribute('y', narrow ? (rest ? 54 : 24) : 19);
    g.querySelector('.country-note')?.setAttribute('y', id(g) === 'lithuania' && !narrow ? -29 : narrow ? 45 : 37); // Kaunas is below
    const q = g.getBBox(); const pad = 8;
    const seen = x + q.x < edge.right && x + q.x + q.width > edge.left && y + q.y < edge.bottom && y + q.y + q.height > edge.top;
    const into = (at, from, size, lo, hi) => Math.max(lo + pad - from, Math.min(hi - pad - from - size, at));
    g.setAttribute('transform', `translate(${seen ? into(x, q.x, q.width, edge.left, edge.right) : x} ${seen ? into(y, q.y, q.height, edge.top, edge.bottom) : y})`);
  }
}

function hatch(id, base, line, angle) {
  return svg('pattern', { id, width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: `rotate(${angle})` },
    svg('rect', { width: 7, height: 7, fill: base }), svg('rect', { width: 2.4, height: 7, fill: line }));
}
function hit(node, name, fn) {
  node.setAttribute('tabindex', '0');
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', name);
  node.append(svg('title', {}, name));
  node.addEventListener('click', fn);
  node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  return node;
}
function shipShape(x, y, k) {
  return svg('path', { class: 'ship', transform: `translate(${x} ${y}) scale(${k})`, d: 'M-34 6L-29 14L27 14L36 4L20 4L20 -2L11 -2L11 -9L7 -9L7 -2L1 -2L1 -13L-4 -13L-4 -2L-8 -2L-8 -9L-12 -9L-12 -2L-19 -2L-19 4L-34 4Z M-25 1h-9v2h9z M22 0h9v2h-9z' });
}

/** The bent line of an arrow. */
export function curve([x1, y1], [x2, y2]) {
  const mx = (x1 + x2) / 2 - (y2 - y1) * 0.18; const my = (y1 + y2) / 2 + (x2 - x1) * 0.18;
  return `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`;
}
const arrow = (from, to, side) => svg('path', { d: curve(from, to), class: `move ${side}`, 'marker-end': `url(#a-${side})` });

function origin(s, c, m) {
  const near = c.regions[m.target].adjacent.find((r) => s.regions[r].owner === m.side) ?? (m.side === 'GER' ? c.regions[m.target].adjacent.find((r) => s.regions[r].owner === 'LV') : null);
  if (near && !(m.side === 'RED' && c.regions[m.target].bordersRussia && s.regions.latgale.owner !== 'RED')) return FROM[near];
  return ANCHOR[m.side][m.target] ?? ANCHOR[m.side].default;
}

/** A part of the map that is on screen, for chapters that add something of their own. */
export const layer = (selector) => (selector === '.map' ? root : root?.querySelector(selector));
/** An attack by the Red Army on a region, for chapter 3. */
export const warArrow = (s, c, target, from) => arrow(from ?? origin(s, c, { side: 'RED', target }), TO[target], 'RED');

/** Armies and fronts, for the chapters that have them. */
export const showForces = (s, c, F, props) => drawForces(layers.overlay, s, F, { small: narrow, open: (id) => act.region(id), names: Object.fromEntries(Object.entries(c.regions).map(([id, r]) => [id, r.name])), ...props });

/** Land, borders and relations: the same in war and peace. */
function drawLand(s, c, selected) {
  for (const p of root.querySelectorAll('.region')) {
    const id = p.dataset.region;
    const o = s.regions[id].owner;
    p.setAttribute('class', `region ${o}${selected === id ? ' selected' : ''}`);
    p.setAttribute('aria-label', tr('map.held', { region: c.regions[id].name, side: c.sides[o].name }));
    p.querySelector('title').textContent = tr('map.held', { region: c.regions[id].name, side: c.sides[o].name });
  }
  for (const p of root.querySelectorAll('[data-country]')) p.classList.toggle('selected', selected === p.dataset.country);
  for (const t of root.querySelectorAll('[data-rel]')) {
    const v = Math.round(s.rel[t.dataset.rel]);
    t.textContent = relWord(v);
    t.setAttribute('class', `country-rel ${v >= 10 ? 'good' : v <= -10 ? 'bad' : ''}`);
  }
  fitNames();
}
function drawTowns(g, s, c) {
  for (const [name, anchor, dx, dy] of CITY_DOTS) {
    const [x, y] = c.map.cities[name];
    const light = s.regions[TOWN_IN[name]].owner === 'LV';
    g.append(svg('circle', { cx: x, cy: y, r: 3, class: `dot ${light ? 'on-light' : ''}` }), svg('text', { x: x + dx, y: y + dy, class: `city ${light ? 'on-light' : ''}`, 'text-anchor': anchor }, town(name)));
  }
}

export function drawMap(s, c, selected) {
  if (!root) return;
  const M = c.map;
  drawLand(s, c, selected);
  root.querySelector('.ships').classList.toggle('present', (s.flags.fleetUntil ?? 0) >= s.t);

  const g = layers.overlay;
  g.replaceChildren();
  drawTowns(g, s, c);
  const inPlay = s.phase === 'act';
  if (inPlay) {
    for (const m of s.plan) g.append(arrow(origin(s, c, m), TO[m.target], m.side));
    if (s.orders.offensive) {
      const near = c.regions[s.orders.offensive].adjacent.find((x) => s.regions[x].owner === 'LV') ?? c.regions[s.orders.offensive].adjacent[0];
      // Shifted a little when an ally is striking the same place, so that both arrows can be seen.
      const shared = s.plan.some((m) => m.target === s.orders.offensive) ? 16 : 0;
      const beside = ([x, y]) => [x + shared, y + shared * 0.5];
      g.append(arrow(beside(FROM[near]), beside(TO[s.orders.offensive]), 'LV'));
    }
  }
  for (const [id, r] of Object.entries(c.regions)) {
    const [x, y] = REGION_LABEL[id];
    const light = s.regions[id].owner === 'LV';
    g.append(svg('text', { x, y: y - 6, class: `region-name ${light ? 'on-light' : ''}` }, r.name));
    const fort = s.regions[id].fort;
    if (fort > 0) for (let i = 0; i < fort; i++) g.append(svg('path', { class: 'fort', d: 'M-6 5L-6 -1L-3 -1L-3 -4L3 -4L3 -1L6 -1L6 5Z', transform: `translate(${x - (fort - 1) * 7 + i * 14} ${y + 6})` }));
  }
  const [sx, sy] = s.seat === 'saratov' ? [286, 520] : M.cities[SEAT_CITY[s.seat]];
  const seat = svg('g', { class: 'seat', transform: `translate(${sx} ${sy})` });
  if (s.seat === 'saratov') seat.append(shipShape(-10, 0, 0.8), svg('g', { transform: 'translate(-14 -10)' }, flag()), svg('text', { x: -14, y: 32, class: 'seat-text' }, 'Saratov'));
  else seat.append(flag());
  if (s.seat === 'riga') g.append(svg('circle', { cx: sx, cy: sy, r: 3.5, class: 'dot on-light' }));
  g.append(seat);
  if (inPlay) showForces(s, c, forces1918(s, c), { odds: percent });
}
function flag() {
  return svg('g', { class: 'flag' }, svg('line', { x1: 0, y1: 0, x2: 0, y2: -30, class: 'pole' }),
    svg('rect', { x: 0.8, y: -30, width: 24, height: 5.4, fill: 'var(--carmine)' }), svg('rect', { x: 0.8, y: -24.6, width: 24, height: 2.8, fill: '#fff' }), svg('rect', { x: 0.8, y: -21.8, width: 24, height: 5.4, fill: 'var(--carmine)' }));
}

// Small drawings of what has been built, one for each region, beside its name.
export const BUILT = {
  riga: 'M-13 7V0Q-13 -9 -4 -9Q5 -9 5 0V7ZM5 7V1Q5 -6 11 -6Q17 -6 17 1V7Z',
  kurzeme: 'M-18 -3H18M-18 4H18M-14 -7V8M-7 -7V8M0 -7V8M7 -7V8M14 -7V8',
  zemgale: 'M-14 8V-2L-7 -6V-2L0 -6V8ZM4 8V-14H9V8Z',
  vidzeme: 'M-3 8V3Q-9 -1 -9 -6Q-9 -14 0 -14Q9 -14 9 -6Q9 -1 3 3V8Z',
  latgale: 'M-12 8V-2L0 -11L12 -2V8ZM-3 8V1H3V8Z',
};
// What a finished reform looks like from above, and where. Those that cannot be seen from there have no sign.
const SCHOOL = 'M-12 8V-3L0 -11L12 -3V8ZM-2 8V2H2V8ZM-9 0H-5V4H-9ZM5 0H9V4H5Z';
const FINISHED = {
  1920: {
    land: [[[404, 508]], 'M-11 8V-1L-4 -8L3 -1V8ZM-6 8V3H-2V8ZM6 8V-9H8V8ZM8 -9L14 -6L8 -3Z'],
    lats: [[[592, 398]], 'M0 -9A9 9 0 1 0 0 9A9 9 0 1 0 0 -9ZM-3 -5H-0.6V3.2H4V5.4H-3Z'],
    insurance: [[[600, 312]], 'M-11 8V-4H11V8ZM-1.8 -13H1.8V-10H4.6V-6.6H-4.6V-10H-1.8ZM-8 0H-4V4H-8ZM4 0H8V4H4ZM-2 8V1H2V8Z'],
    minority: [[[742, 566]], 'M0 6Q-6 1.5 -13 4V-7Q-6 -9.5 0 -5Q6 -9.5 13 -7V4Q6 1.5 0 6ZM-0.7 -4V4.4H0.7V-4Z'],
    university: [[[716, 440], [858, 434]], SCHOOL],
    baltic: [[[774, 364]], 'M-5 -7A7 7 0 1 0 -5 7A7 7 0 1 0 -5 -7ZM5 -7A7 7 0 1 0 5 7A7 7 0 1 0 5 -7Z', 'line'],
    moscow: [[[818, 564]], 'M-13 -8H13V4H-13ZM-9 5A2.6 2.6 0 1 0 -8.9 5ZM9 5A2.6 2.6 0 1 0 9.1 5ZM-3 -6V2H3V-6Z'],
    dam: [[[692, 500]], 'M-15 -5V6H15V-5L10 -5V0H5V-5H-1V0H-6V-5ZM-15 8Q-10 5 -5 8T5 8T15 8V10H-15Z'],
    radio: [[[626, 436]], 'M-7 10L0 -14L7 10M-5 3H5M-3.4 -3H3.4M-10 -14Q-14 -18 -10 -22M10 -14Q14 -18 10 -22M-5 -15Q-7 -18 -5 -21M5 -15Q7 -18 5 -21', 'line'],
  },
  1934: {
    dam: [[[692, 500]], 'M-15 -5V6H15V-5L10 -5V0H5V-5H-1V0H-6V-5ZM-15 8Q-10 5 -5 8T5 8T15 8V10H-15Z'],
    arsenal: [[[626, 440]], 'M-13 8V-2L-5 -6V-2L3 -6V-2H6L7 -14H10L11 -2H13V8ZM-9 2H-6V5H-9ZM-2 2H1V5H-2ZM5 2H8V5H5Z'],
  },
};
export const BUILT_AT = { riga: [516, 452], kurzeme: [391, 459], zemgale: [681, 541], vidzeme: [748, 396], latgale: [853, 516] };

// The second work of a region: a narrow line up the coast, a house with balconies, a factory with a wireless set, a mast between two towers, a second chimney.
const NEXT = {
  kurzeme: 'M-14 -2H14M-14 3H14M-11 -5V6M-5.5 -5V6M0 -5V6M5.5 -5V6M11 -5V6',
  zemgale: 'M-15 8V-6H15V8ZM-12 -3V0H-6V-3ZM-3 -3V0H3V-3ZM6 -3V0H12V-3ZM-12 3V6H-6V3ZM-3 3V6H3V3ZM6 3V6H12V3Z',
  riga: 'M-14 8V-4H14V8ZM-10 2A4 4 0 1 0 -2 2A4 4 0 1 0 -10 2ZM2 -1V1H11V-1ZM2 3V5H11V3ZM8 -4L14 -13L15.4 -12L10.2 -4Z',
  vidzeme: 'M-13 9L-10 -13H-8L-5 9H-7.4L-8 4H-10L-10.6 9ZM5 9L8 -13H10L13 9H10.6L10 4H8L7.4 9ZM-9 -12Q0 -6 9 -12V-10.4Q0 -4.4 -9 -10.4Z',
  latgale: 'M-14 8V-3H-2V8ZM1 8V-14H5V8ZM8 8V0H14V8ZM-11 0H-8V4H-11ZM-7 0H-4V4H-7Z',
};
const NEXT_AT = { riga: [588, 430], kurzeme: [340, 452], zemgale: [490, 514], vidzeme: [664, 464], latgale: [776, 540] };

/** Whether the region at this place is ours. The drawn regions know. */
function at(s, c, x, y) {
  const p = root.createSVGPoint?.(); if (!p) return true; p.x = x; p.y = y;
  const r = [...root.querySelectorAll('.region')].find((n) => n.isPointInFill?.(p));
  return !r || s.regions[r.dataset.region].owner === 'LV';
}

/** Chapter 2: no fronts, no arrows. What there is to see is what has been built. */
export function drawPeace(s, c, selected) {
  if (!root) return;
  drawLand(s, c, selected);
  root.querySelector('.ships').classList.toggle('present', false);
  root.querySelector('[data-city="Petrograd"]').textContent = town(s.t >= 1924 * 12 + 1 ? 'Leningrad' : 'Petrograd');
  const g = layers.overlay;
  g.replaceChildren();
  drawTowns(g, s, c);
  for (const [id, r] of Object.entries(c.regions)) {
    const [x, y] = REGION_LABEL[id];
    const x0 = s.regions[id];
    g.append(svg('text', { x, y: y - 6, class: `region-name ${x0.owner === 'LV' ? 'on-light' : ''}` }, r.name));
    if (x0.owner !== 'LV' || !x0.works) continue;
    const next = workAt(s, c, id);
    if (next.second && next.n) {
      const [nx, ny] = NEXT_AT[id];
      g.append(svg('g', { class: `built ${next.done ? 'done' : ''}`, transform: `translate(${nx} ${ny}) scale(1.1)`, 'data-next': id }, svg('title', {}, next.work.name), svg('path', { d: NEXT[id], class: id === 'kurzeme' ? 'track' : '' }),
        !next.done && Array.from({ length: next.steps }, (_, i) => svg('rect', { x: -next.steps * 4.5 + i * 9 + 1, y: 12, width: 7, height: 4, class: i < next.n ? 'on' : 'off' }))));
    }
    const [bx, by] = BUILT_AT[id];
    g.append(svg('g', { class: `built ${x0.works >= 3 ? 'done' : ''}`, transform: `translate(${bx} ${by}) scale(1.6)` }, svg('title', {}, r.work.name), svg('path', { d: BUILT[id], class: id === 'kurzeme' ? 'track' : '' }),
      x0.works < 3 && [0, 1, 2].map((i) => svg('rect', { x: -13 + i * 9, y: 12, width: 7, height: 4, class: i < x0.works ? 'on' : 'off' }))));
  }
  const P = c.scenario.projects;
  for (const [id, [places, d, how]] of Object.entries(FINISHED[c.chapter.id] ?? {})) {
    const name = id === 'radio' ? s.done.radio && tr('map.rigaRadio') : (s.projects[id] ?? 0) >= P[id]?.steps && P[id].name;
    if (!name) continue;
    for (const [x, y] of places) if (at(s, c, x, y)) g.append(svg('g', { class: `finished ${how ?? ''}`, transform: `translate(${x} ${y})`, 'data-finished': id }, svg('title', {}, name), svg('path', { d })));
  }
  // Who is no longer governed by a parliament. Nobody says a word about it, apart from the year.
  for (const [id, k] of Object.entries(c.countries)) {
    const shut = !!k.shut && s.t >= parseMonth(k.shut);
    for (const land of root.querySelectorAll(`.land.${id}:not(.piece)`)) land.classList.toggle('shut', shut);
    const note = root.querySelector(`.country-label.${id} .country-note`); if (note) note.textContent = shut ? k.shutNote : '';
  }
  fitNames();
  const [sx, sy] = c.map.cities['Rīga'];
  g.append(svg('circle', { cx: sx, cy: sy, r: 3.5, class: 'dot on-light' }), svg('g', { class: 'seat', transform: `translate(${sx} ${sy})` }, flag()));
}

/** What part of the map is shown: 'wide' beside the desk, 'small' above it, 'phone' where every line counts. */
const CROPS = { wide: '0 0 1200 880', small: '128 130 780 626', phone: '128 188 780 500' };
export function cropMap(size) {
  narrow = size !== 'wide';
  root?.setAttribute('viewBox', CROPS[size]);
  fitNames();
}
