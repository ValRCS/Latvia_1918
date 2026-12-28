// The map behind the first screen: the one the game is played on, drawn faintly.
// The land is always the same. What lies on it belongs to the chapter that is chosen:
// armies passing through, a country being built, or two large neighbours.
import { svg } from './dom.js';
import { ANCHOR, BUILT, BUILT_AT, TO, curve } from './map.js';

const ARMIES = [['RED', 'latgale'], ['RED', 'vidzeme'], ['WRA', 'zemgale'], ['GER', 'kurzeme'], ['EST', 'vidzeme']];
const arrow = ([side, to]) => svg('path', { d: curve(ANCHOR[side][to] ?? ANCHOR[side].default, TO[to]), class: `move ${side}`, 'marker-end': `url(#back-${side})` });
const work = ([id, d]) => svg('path', { d, transform: `translate(${BUILT_AT[id].join(' ')}) scale(1.5)`, class: id === 'kurzeme' ? 'track' : '' });

function draw(M) {
  const lands = Object.entries(M.countries);
  const coast = svg('g', { class: 'waterlines' });
  for (const w of [34, 22, 11]) for (const d of [...lands.map(([, d]) => d), M.latvia]) coast.append(svg('path', { d, 'stroke-width': w }));
  return svg('svg', { viewBox: M.viewBox.join(' '), preserveAspectRatio: 'xMidYMid slice', focusable: 'false' },
    svg('defs', {}, [...new Set(ARMIES.map(([side]) => side))].map((side) => svg('marker', { id: `back-${side}`, viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 4.2, markerHeight: 4.2, orient: 'auto' },
      svg('path', { d: 'M0 0L10 5L0 10L2.5 5Z', class: `arrow-head ${side}` })))),
    coast,
    svg('g', { class: 'back-lands' }, lands.map(([id, d]) => svg('path', { d, class: id }))),
    svg('path', { d: M.latvia, class: 'back-latvia' }),
    svg('g', { class: 'back-regions' }, Object.values(M.regions).map((d) => svg('path', { d }))),
    svg('path', { d: M.daugava, class: 'back-river' }),
    svg('path', { d: M.latvia, class: 'back-outline' }),
    svg('g', { class: 'back-story', 'data-of': '1918' }, ARMIES.map(arrow)),
    svg('g', { class: 'back-story built', 'data-of': '1920' }, Object.entries(BUILT).map(work)));
}

/** Drawn once. A change of chapter only changes what lies on the land, so that it can fade. */
export function showBackdrop(host, c) {
  if (!host.firstChild) host.append(draw(c.map));
  host.dataset.chapter = c.chapter.id;
}
