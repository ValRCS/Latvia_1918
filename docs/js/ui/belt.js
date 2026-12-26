// The campaign as a woven belt: one traditional sign for each turn.
import { h, svg } from './dom.js';
import { label } from '../engine/calendar.js';

const PATTERNS = {
  star: ['..X...X..', '..XX.XX..', 'XXXXXXXXX', '.XXX.XXX.', '..X...X..', '.XXX.XXX.', 'XXXXXXXXX', '..XX.XX..', '..X...X..'],
  cross: ['X.......X', 'XX.....XX', '.XX...XX.', '..XX.XX..', '...XXX...', '..XX.XX..', '.XX...XX.', 'XX.....XX', 'X.......X'],
  zigzag: ['X...X...X', 'XX.XXX.XX', '.XXX.XXX.', '..X...X..', '.........', 'X...X...X', 'XX.XXX.XX', '.XXX.XXX.', '..X...X..'],
  chevron: ['....X....', '...XXX...', '..XX.XX..', '.XX...XX.', 'XX..X..XX', '...XXX...', '..XX.XX..', '.XX...XX.', 'XX.....XX'],
  jumis: ['.XX...XX.', 'X..X.X..X', 'X...X...X', '...X.X...', '..X...X..', '..X...X..', '...X.X...', '....X....', '..XXXXX..'],
};
export const MEANING = {
  star: 'Auseklis, the morning star: ground gained',
  cross: 'Crossed threads: ground lost',
  zigzag: 'Zigzag: a front that held',
  chevron: 'Chevron: a change in politics',
  jumis: 'Jumis, the double ear: a quiet turn',
};

export const MEANING_1920 = {
  star: 'Auseklis, the morning star: something finished',
  chevron: 'Chevron: a change of cabinet',
  zigzag: 'Zigzag: a partner walked out',
  jumis: 'Jumis, the double ear: a quiet half-year',
  cross: 'Crossed threads: ground lost',
};

function sign(kind, px) {
  const g = svg('g', { fill: 'var(--carmine)' });
  PATTERNS[kind].forEach((row, y) => {
    let x = 0;
    while (x < 9) {
      if (row[x] !== 'X') { x++; continue; }
      let w = 1;
      while (row[x + w] === 'X') w++;
      g.append(svg('rect', { x: x * px, y: y * px, width: w * px, height: px }));
      x += w;
    }
  });
  return g;
}

/** total: how many turns to leave room for, or 0 for a finished belt. on.oldPaper(no): a sign opens the newspaper of its turn. */
export function belt(s, total, meaning = MEANING, on = null) {
  const px = 3; const cell = 9 * px + 12; const H = 9 * px + 16;
  const n = total ? Math.max(total, s.history.length + 1) : s.history.length;
  const W = n * cell + (total ? 12 : 6);
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'belt', width: W, height: H, role: 'img', 'aria-label': `Campaign so far: ${s.history.length} turns. ${s.history.map((x) => `${label(x.t, x.span)}: ${meaning[x.motif].split(':')[1].trim()}`).join('; ')}` });
  const done = s.history.length;
  const woven = done * cell + 6;
  root.append(svg('rect', { x: 0, y: 0, width: W, height: H, class: 'belt-warp' }));
  for (let x = 3; x < W; x += 6) root.append(svg('line', { x1: x, x2: x, y1: 0, y2: H, class: 'belt-thread' }));
  if (done) {
    root.append(svg('rect', { x: 0, y: 0, width: woven, height: H, class: 'belt-cloth' }));
    for (let x = 0; x < woven - 5; x += 6) {
      root.append(svg('rect', { x: x + 1, y: 1.5, width: 3, height: 3, fill: 'var(--carmine)' }), svg('rect', { x: x + 1, y: H - 4.5, width: 3, height: 3, fill: 'var(--carmine)' }));
    }
  }
  s.history.forEach((x, i) => {
    const g = sign(x.motif, px);
    g.setAttribute('transform', `translate(${i * cell + 9} 8)`);
    const old = on?.oldPaper && Array.isArray(s.papers) && s.papers.some((p) => p.no === i + 1);
    g.append(svg('title', {}, `${label(x.t, x.span)} – ${x.head}${old ? '. Read it again' : ''}`));
    if (old) { // the whole square can be pressed, not only the threads
      g.append(svg('rect', { x: -6, y: -8, width: cell, height: H, class: 'belt-hit' }));
      g.addEventListener('click', () => on.oldPaper(i + 1));
    }
    root.append(g);
  });
  return h('div', { class: 'belt-wrap', title: 'Your campaign, woven turn by turn' }, root);
}
