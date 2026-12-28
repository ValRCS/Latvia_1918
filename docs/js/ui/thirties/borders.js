// The map of chapter 3: borders that change, neighbours that disappear, garrisons, and a war that did not take place.
import { svg } from '../dom.js';
import { drawPeace, layer, showForces, warArrow } from '../map.js';
import { forces1934 } from '../../engine/thirties/forces.js';
import { parseMonth as T } from '../../engine/calendar.js';
import { chanceText, list } from './words.js';
import { tr, words } from '../../engine/language.js';
import { isGone, standing } from '../../engine/thirties/situation.js';

// Pieces of a country that change hands: the outline of the old owner, seen through a rough window. Approximate, like all outer borders here.
const PIECES = [
  { id: 'memel', of: 'lithuania', to: 'germany', from: '1939-04', window: '300,560 352,566 366,612 392,650 440,676 462,694 420,716 300,720' },
  { id: 'west', of: 'poland', to: 'germany', from: '1939-10', window: '0,560 330,560 430,760 452,800 470,860 480,1150 0,1150' },
  { id: 'east', of: 'poland', to: 'russia', from: '1939-10', window: '430,560 1200,560 1200,1150 480,1150 470,860 452,800 430,760' },
  { id: 'vilnius', of: 'poland', to: 'lithuania', from: '1939-11', window: '540,640 640,600 712,640 716,700 700,770 668,812 600,820 540,780' },
];
const THROUGH_LITHUANIA = [600, 640]; // where the arrow begins that comes from the south in the summer of 1940
let pieces = [];

/** Adds the pieces to a freshly drawn map. They stay hidden until their month. */
export function mountBorders(c) {
  const lands = layer('.lands'); const defs = layer('defs');
  pieces = PIECES.map((p) => {
    defs.append(svg('clipPath', { id: `w-${p.id}` }, svg('polygon', { points: p.window })));
    const node = svg('path', { d: c.map.countries[p.of], class: `land piece ${p.to}`, 'clip-path': `url(#w-${p.id})`, 'aria-hidden': 'true' });
    lands.append(node);
    return { ...p, node, start: T(p.from) };
  });
}

const HARBOURS = { kurzeme: [['Liepāja', -17, -13], ['Ventspils', -17, -13]] };
const anchor = (x, y, name) => svg('g', { class: 'base', transform: `translate(${x} ${y})` }, svg('title', {}, name), svg('circle', { r: 9 }), svg('path', { d: 'M0 -5V5M-4.5 1.5Q-4 5 0 5Q4 5 4.5 1.5M-2.5 -2H2.5' }), svg('circle', { cx: 0, cy: -5.6, r: 1.3, class: 'ring' }));

export function drawThirties(s, c, selected) {
  drawPeace(s, c, selected);
  for (const p of pieces) p.node.classList.toggle('shown', s.t >= p.start);
  const gone = list(c, 'gone');
  const occupied = ['estonia', 'lithuania'].filter((id) => isGone(s, id));
  for (const id of ['estonia', 'lithuania']) layer(`.land.${id}:not(.piece)`)?.classList.toggle('occupied', occupied.includes(id));
  layer('.land.piece.lithuania')?.classList.toggle('occupied', occupied.includes('lithuania'));
  const say = (id, text, bad = true) => { const x = layer(`[data-rel="${id}"]`); if (x) { x.textContent = text; if (bad) x.setAttribute('class', 'country-rel bad'); } };
  for (const id of Object.keys(c.countries)) { const x = standing(s, id); if (x) say(id, list(c, 'standing')[x], x === 'war'); }
  if (isGone(s, 'poland')) say('poland', gone.poland[0]);
  for (const id of occupied) say(id, gone[id][0]);
  layer('.regions')?.classList.toggle('shut', s.way === 'leader' && !s.flags.saeima); // and it is light again when the Saeima is
  layer('.map')?.classList.toggle('dark', !!s.war || !!s.flags.fallen);
  layer('.ships')?.classList.toggle('closed', s.t >= T('1939-09'));

  const g = layer('.overlay');
  const guests = s.flags.guests || (s.flags.oldBases ? 1 : 0);
  if (guests && !s.flags.fallen) for (const [name, dx, dy] of HARBOURS.kurzeme.slice(0, guests === 1 ? 1 : 2)) { const [x, y] = c.map.cities[name]; g.append(anchor(x + dx, y + dy, tr('map.base', { town: words('towns')[name] ?? name }))); }
  if (s.phase !== 'act') return;
  const F = forces1934(s, c);
  for (const { region } of F.fronts) g.append(warArrow(s, c, region, s.war?.summer && region === 'zemgale' && isGone(s, 'lithuania') ? THROUGH_LITHUANIA : null));
  showForces(s, c, F, { odds: chanceText, words: list(c, 'signs'), inside: HARBOURS.kurzeme.slice(0, 1).map(([name]) => { const [x, y] = c.map.cities[name]; return [x - 46, y - 2]; }) });
}
