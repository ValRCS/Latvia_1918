// Armies as signs, in the manner of the picture statistics of the 1930s: every sign is worth the same, and more is
// shown by more signs, never by bigger ones. What there is to show comes from engine/forces.js.
import { h, svg } from './dom.js';

// Every shape stands on a base line at y = 0, looks to the right and is about 34 wide.
const SHAPE = {
  rifle: 'M-18 -1.2L-17.2 -7.4L-8.6 -6.2L-6 -7.6L-1 -7.6L-1 -8.9L1.4 -8.9L1.4 -7.6L10 -7.6L10 -7L18.6 -7L18.6 -5.4L10 -5.4L9 -4.6L-3.6 -4.2L-4 -2.4L-5.6 -2.4L-6.2 -4.2L-8.8 -3.6L-16.4 -0.2Z',
  tank: 'M-14 0Q-16.5 -1 -16.5 -3.4Q-16.5 -6.4 -13 -6.6L-8 -6.8L-7 -8.4L-6 -8.4L-6 -13.4L4.6 -13.4L5 -11.8L15.6 -11.8L15.6 -10.2L5.2 -10.2L5.2 -8.4L8.4 -8.4L9.4 -6.8L13 -6.6Q16.5 -6.4 16.5 -3.4Q16.5 -1 14 0Z',
  trench: 'M-14 0L-14 -4.4L-10.5 -4.4L-10.5 -8.6L-5.5 -8.6L-5.5 -4.4L-2.5 -4.4L-2.5 -8.6L2.5 -8.6L2.5 -4.4L5.5 -4.4L5.5 -8.6L10.5 -8.6L10.5 -4.4L14 -4.4L14 0Z',
  train: 'M-18 -2.6L-18 -8.6L-11 -8.6L-10 -12.4L-3.6 -12.4L-2.6 -8.6L2.6 -8.6L3.6 -12.4L9 -12.4L9 -11.2L16.4 -11.2L16.4 -9.8L10 -9.8L10.4 -8.6L18 -8.6L18 -2.6L15.4 -2.6Q14.4 0 12.6 0Q10.8 0 9.8 -2.6L6.8 -2.6Q5.8 0 4 0Q2.2 0 1.2 -2.6L-1.2 -2.6Q-2.2 0 -4 0Q-5.8 0 -6.8 -2.6L-9.8 -2.6Q-10.8 0 -12.6 0Q-14.4 0 -15.4 -2.6Z',
  ship: 'M-17 -7L-14.5 -.6L13.5 -.6L18 -8L10 -8L10 -10.6L5.5 -10.6L5.5 -13.4L3.5 -13.4L3.5 -10.6L.5 -10.6L.5 -14L-2 -14L-2 -10.6L-4 -10.6L-4 -13.4L-6 -13.4L-6 -10.6L-9.5 -10.6L-9.5 -8Z',
  river: 'M-15 -8.6Q-11 -12 -7.5 -8.6T0 -8.6T7.5 -8.6T15 -8.6V-6Q11 -2.8 7.5 -6T0 -6T-7.5 -6T-15 -6ZM-15 -3Q-11 -6.4 -7.5 -3T0 -3T7.5 -3T15 -3V-.6Q11 2.6 7.5 -.6T0 -.6T-7.5 -.6T-15 -.6Z',
  forest: 'M-12.6 0V-2.4H-17L-12 -7.4H-14.6L-11 -13L-7.4 -7.4H-10L-5 -2.4H-9.4V0ZM-1.6 0V-2.4H-6L-1 -7.4H-3.6L0 -13L3.6 -7.4H1L6 -2.4H1.6V0ZM9.4 0V-2.4H5L10 -7.4H7.4L11 -13L14.6 -7.4H12L17 -2.4H12.6V0Z',
};
const CELL = 30; const ROW = 13; const SMALLER = 0.76; const LINE = 6; const MOST = 18;

const flat = (row) => row.flatMap((x) => Array.from({ length: x.n }, () => x));

/**
 * Signs in lines of `across`: { node, w, h }. left: they look to the left, as those do who come from the east.
 * marks: how many of each kind are new, by `${side} ${kind}`. The newest are the last of their kind.
 */
export function rowOf(row, { across = LINE, left = false, marks = {}, most = MOST } = {}) {
  let all = row; let more = 0;
  const total = flat(row).length;
  if (total > most) { // the long file of rifles is cut short, not the things beside it
    const longest = [...row].sort((a, b) => b.n - a.n)[0]; more = Math.min(total - most, longest.n - 1);
    all = row.map((x) => (x === longest ? { ...x, n: x.n - more } : x));
  }
  const list = all.flatMap((x) => { const fresh = x.unsure ? 0 : marks[`${x.side} ${x.kind}`] ?? 0; return Array.from({ length: x.n }, (_, i) => ({ ...x, fresh: i >= x.n - fresh })); });
  const node = svg('g', {}, list.map((x, i) => svg('path', { d: SHAPE[x.kind], 'data-kind': x.kind, class: `sign ${x.side} ${x.unsure ? 'unsure' : ''} ${x.fresh ? 'fresh' : ''}`, transform: `translate(${(i % across) * CELL + CELL / 2} ${Math.floor(i / across) * ROW + ROW - 1}) scale(${left ? -SMALLER : SMALLER} ${SMALLER})` })));
  const lines = Math.ceil(list.length / across); const last = list.length - (lines - 1) * across;
  if (more) node.append(svg('text', { class: 'and-more', x: (last % across) * CELL + 4, y: (last === across ? lines : lines - 1) * ROW + ROW - 2 }, `+${more}`));
  return { node, w: Math.min(across, list.length) * CELL, h: (more && last === across ? lines + 1 : lines) * ROW };
}

// ------------------------------------------------------------ in words, for whoever does not see them

export const WORDS = {
  hold: 'hold {p}', attack: 'attack {p}', main: 'Main front', them: 'Against you', us: 'For you', unsure: 'Not certain', and: ' and ',
  kinds: { rifle: ['rifle', 'rifles'], tank: ['tank', 'tanks'], trench: ['line of trenches', 'lines of trenches'], train: ['armoured train', 'armoured trains'], ship: ['warships', 'warships'], river: ['the river', 'the river'], forest: ['the ground', 'the ground'] },
  sides: { EST: 'Estonian', GER: 'German', POL: 'Polish', LIT: 'Lithuanian', FIN: 'Finnish', GB: 'British' },
};
function inWords(row, W) {
  const one = (x) => { const what = W.kinds[x.kind][x.n === 1 ? 0 : 1]; const whose = W.sides[x.side]; return ['river', 'forest'].includes(x.kind) ? what : x.kind === 'ship' ? `${whose} ${what}` : `${x.n} ${whose ? `${whose} ` : ''}${what}`; };
  const sure = row.filter((x) => !x.unsure).map(one); const not = row.filter((x) => x.unsure).map(one);
  return `${sure.join(', ')}.${not.length ? ` ${W.unsure}: ${not.join(', ')}.` : ''}`;
}
export const sentence = (them, us, W = WORDS) => `${W.them}: ${inWords(them, W)} ${W.us}: ${inWords(us, W)}`;

/** A row for the desk or the help page, as wide as its place allows. */
export function rowPicture(row, label, { across = 9, left = false, marks } = {}) {
  const r = rowOf(row, { across, left, marks, most: 27 });
  return svg('svg', { class: 'sign-row', viewBox: `0 0 ${across * CELL} ${r.h + 3}`, role: 'img', 'aria-label': label }, r.node);
}
export const signPicture = (kind, side, unsure = false) => svg('svg', { class: 'sign-key', viewBox: `0 0 ${CELL} ${ROW + 3}`, 'aria-hidden': 'true' }, rowOf([{ kind, side, n: 1, unsure }], { across: 1 }).node);

/** What the signs mean, for the help page: lines of [kind, side, words, unsure]. */
export const signKey = (lines) => h('ul', { class: 'signs-key' }, lines.map(([kind, side, words, unsure]) => h('li', {}, signPicture(kind, side, unsure), h('span', {}, words))));

// ------------------------------------------------------------ what has just come

const seen = new Map();
/** Which signs of a row are new since the last decision of this turn. They stay marked until the next one. */
export function freshIn(s, place, row) {
  const now = {}; for (const x of row) if (!x.unsure) now[`${x.side} ${x.kind}`] = (now[`${x.side} ${x.kind}`] ?? 0) + x.n;
  const old = seen.get(place); const at = `${s.seed}/${s.turn}`; const step = s.log?.length ?? 0;
  if (!old || old.at !== at) { seen.set(place, { at, step, now, marks: {} }); return {}; }
  if (old.step === step) { old.now = now; return old.marks; }
  const marks = {}; for (const [k, n] of Object.entries(now)) if (n > (old.now[k] ?? 0)) marks[k] = n - (old.now[k] ?? 0);
  seen.set(place, { at, step, now, marks });
  return marks;
}

// ------------------------------------------------------------ on the map

// Beside the country, near the arrow, where nothing has to be read. The narrow map is a part of the wide one.
const PLATE = {
  wide: { latgale: [990, 566], vidzeme: [914, 246], riga: [508, 318], zemgale: [404, 664], kurzeme: [262, 547] },
  narrow: { latgale: [774, 684], vidzeme: [774, 236], riga: [452, 302], zemgale: [511, 690], kurzeme: [256, 640] },
};
const GARRISON = { kurzeme: [391, 452], zemgale: [512, 545], riga: [578, 384, 2], vidzeme: [668, 404], latgale: [800, 540] };
const FIELD = { wide: { ours: [700, 404, 4], theirs: [985, 460, 4] }, narrow: { ours: [700, 404, 4], theirs: [870, 316, 2] } };

/** One front: who comes, who stands, and the odds. It takes the player to the region. */
function plate(s, front, { name, odds, words: W, small, open }) {
  const [x, y] = PLATE[small ? 'narrow' : 'wide'][front.region]; const k = small ? 1.28 : 1.1;
  const them = rowOf(front.them, { left: front.them[0].side === 'RED' }); const us = rowOf(front.us, { marks: freshIn(s, front.region, front.us) });
  const w = LINE * CELL + 16; const tall = them.h + us.h + 34; const top = -tall / 2; const mid = (front.odds[0] + front.odds[1]) / 2;
  const tone = front.kind === 'attack' ? 'attack' : mid >= 0.65 ? 'ok' : mid >= 0.4 ? 'warn' : 'bad';
  them.node.setAttribute('transform', `translate(${-w / 2 + 8} ${top + 4})`);
  us.node.setAttribute('transform', `translate(${-w / 2 + 8} ${top + them.h + 9})`);
  const verdict = W[front.kind].replace('{p}', odds(...front.odds));
  const g = svg('g', { class: `front-plate ${tone} ${front.main ? 'main' : ''}`, transform: `translate(${x} ${y}) scale(${k})`, role: 'img', 'data-front': front.region, 'aria-label': `${name}${front.main ? `, ${W.main.toLowerCase()}` : ''}: ${verdict}. ${sentence(front.them, front.us, W)}` },
    front.main && svg('g', { class: 'main-tab', transform: `translate(${w / 2} ${top - 17})` }, svg('rect', { x: -(W.main.length * 6.6 + 14), width: W.main.length * 6.6 + 14, height: 18 }), svg('text', { x: -7, y: 13 }, W.main)),
    svg('rect', { class: 'back', x: -w / 2, y: top, width: w, height: tall, rx: 3 }), them.node,
    svg('line', { x1: -w / 2 + 8, x2: w / 2 - 8, y1: top + them.h + 7, y2: top + them.h + 7 }), us.node,
    svg('text', { x: -w / 2 + 9, y: -top - 7, class: 'where' }, name), svg('text', { x: w / 2 - 9, y: -top - 7, class: 'odds' }, verdict));
  g.addEventListener('click', () => open(front.region));
  return g;
}
function standing(row, [x, y, across = 3], { small, left = false, ink = false, marks, label }) {
  const k = small ? 1.22 : 1.04; const r = rowOf(row, { across, left, marks });
  return svg('g', { class: `standing ${ink ? 'ink' : ''}`, transform: `translate(${x - (r.w * k) / 2} ${y - 12}) scale(${k})`, role: 'img', 'aria-label': label }, r.node);
}

/** g: the layer to draw on. F: what engine/forces.js or engine/thirties/forces.js says there is. */
export function drawForces(g, s, F, { names, odds, small, open, words = WORDS, inside = [] }) {
  const said = (row) => inWords(row, words); const first = [];
  for (const { region, row } of F.garrisons ?? []) first.push(standing(row, GARRISON[region], { small, left: row[0].side === 'RED', label: `${names[region]}: ${said(row)}` }));
  if (F.resting) first.push(standing(F.resting.row, GARRISON[F.resting.region], { small, ink: true, marks: freshIn(s, 'resting', F.resting.row), label: `${names[F.resting.region]}: ${said(F.resting.row)}` }));
  const field = FIELD[small ? 'narrow' : 'wide'];
  if (F.ours) first.push(standing(F.ours, field.ours, { small, ink: true, marks: freshIn(s, 'field', F.ours), label: `${words.us}: ${said(F.ours)}` }));
  if (F.theirs) first.push(standing(F.theirs, field.theirs, { small, left: true, label: `${words.them}: ${said(F.theirs)}` }));
  if (F.inside) for (const [x, y] of inside) first.push(standing(F.inside, [x, y, 1], { small, label: said(F.inside) }));
  g.prepend(...first);
  g.append(...F.fronts.map((x) => plate(s, x, { name: names[x.region], odds, words, small, open })));
}

/** Both rows for the desk, one above the other. */
export function versus(s, { them, us }, { place, words = WORDS, across = 9, titles = null } = {}) {
  const r = (row, t, more) => [t && h('p', { class: 'small' }, t), rowPicture(row, `${more.left ? words.them : words.us}: ${inWords(row, words)}`, { across, marks: more.marks })];
  return h('div', { class: 'versus' }, r(them, titles?.[0], { left: true }), r(us, titles?.[1], { marks: freshIn(s, place, us) }));
}
