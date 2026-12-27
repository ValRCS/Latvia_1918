// The last page: the campaign played back on a small map, and a picture of it to send to somebody.
import { h, svg } from './dom.js';
import { label } from '../engine/calendar.js';
import { PATTERNS } from './belt.js';
import { tr } from '../engine/language.js';

const VIEW = [282, 246, 656, 392]; // Latvia, and a little of everybody else
const STEP = 850;

/** Who held what, turn by turn. Chapters 1 and 3 keep it in the history; the second one has nothing to show, because nothing moved. */
const owners = (s, c) => s.history.filter((x) => x.owners).map((x) => ({ ...x, held: Array.isArray(x.owners) ? Object.fromEntries(Object.keys(c.regions).map((r, i) => [r, x.owners[i] ? 'LV' : 'RED'])) : x.owners }));

export function playback(s, c) {
  const turns = owners(s, c);
  if (new Set(turns.map((x) => JSON.stringify(x.held))).size < 2) return null;
  const M = c.map;
  const lands = Object.keys(c.regions).map((id) => [id, svg('path', { d: M.regions[id], class: 'region' })]);
  const map = svg('svg', { viewBox: VIEW.join(' '), class: 'played', role: 'img' },
    Object.values(M.countries).map((d) => svg('path', { d, class: 'land other' })), lands.map(([, p]) => p), svg('path', { d: M.daugava, class: 'river' }), svg('path', { d: M.latvia, class: 'outline' }));
  const when = h('strong', {}); const head = h('span', {});
  const at = h('input', { type: 'range', min: 0, max: turns.length - 1, value: turns.length - 1, 'aria-label': tr('keepsake.turn'), oninput: () => { stop(); show(Number(at.value)); } });
  const button = h('button', { type: 'button', class: 'play', onclick: () => (clock ? stop() : play()) }, tr('keepsake.playItBack'));
  let clock = null;
  const show = (i) => {
    const x = turns[i];
    for (const [id, p] of lands) p.setAttribute('class', `region ${x.held[id]}`);
    when.textContent = label(x.t, x.span); head.textContent = x.head; at.value = i;
    const ours = Object.entries(x.held).filter(([, o]) => o === 'LV').map(([id]) => c.regions[id].name);
    map.setAttribute('aria-label', tr(ours.length ? 'keepsake.held' : 'keepsake.nothing', { when: label(x.t, x.span), list: ours.join(', ') }));
    at.setAttribute('aria-valuetext', `${label(x.t, x.span)}: ${x.head}`);
  };
  const stop = () => { clearInterval(clock); clock = null; button.textContent = tr('keepsake.playItBack'); };
  const play = () => {
    let i = Number(at.value) >= turns.length - 1 ? 0 : Number(at.value); show(i); button.textContent = tr('keepsake.stop');
    clock = setInterval(() => { if (!map.isConnected || i >= turns.length - 1) stop(); else show(++i); }, STEP);
  };
  show(turns.length - 1);
  return h('section', { class: 'playback' }, h('h3', {}, tr('keepsake.turnByTurn')), map, h('div', { class: 'reel' }, button, at), h('p', { class: 'reel-head' }, when, head));
}

// ------------------------------------------------------------ the picture

const W = 1200; const H = 630;
const C = { night: '#12262d', sea: '#193640', land: '#2c4850', linen: '#f4f1ea', mist: '#b7c7c9', carmine: '#9d2f3d', RED: '#7d3a2f', GER: '#66756f', WRA: '#a9792b', EST: '#4d7f9f' };

/** The words in as many lines as they need. Gives back where the next line would begin. */
function write(g, text, x, y, width, size) {
  let line = '';
  for (const word of text.split(' ')) { if (line && g.measureText(`${line} ${word}`).width > width) { g.fillText(line, x, y); line = word; y += size; } else line = line ? `${line} ${word}` : word; }
  g.fillText(line, x, y);
  return y + size;
}

export async function draw(s, c) {
  const canvas = h('canvas', { width: W, height: H }); const g = canvas.getContext('2d');
  const say = `${s.over.title} ${s.leader}`;
  await Promise.all(['96px "League Gothic"', '26px "Old Standard"', '600 20px "Libre Franklin"'].map((f) => document.fonts?.load(f, `${say}${tr('letters')}`))).catch(() => {});
  g.fillStyle = C.night; g.fillRect(0, 0, W, H);
  // the map, in the right half
  g.save(); g.beginPath(); g.rect(560, 0, 640, 490); g.clip(); g.fillStyle = C.sea; g.fillRect(560, 0, 640, 490);
  const k = 0.98; g.translate(560 - 282 * k, 60 - 246 * k); g.scale(k, k);
  const shape = (d, fill) => { g.fillStyle = fill; g.fill(new Path2D(d)); g.strokeStyle = C.night; g.lineWidth = 1.4; g.stroke(new Path2D(d)); };
  for (const d of Object.values(c.map.countries)) shape(d, C.land);
  for (const [id, d] of Object.entries(c.map.regions)) { const o = s.over.free === false ? 'RED' : s.regions[id].owner; shape(d, o === 'LV' ? C.linen : C[o] ?? C.RED); } // when the state has fallen, no region is ours, whoever stood in it last
  g.strokeStyle = '#4f93ad'; g.lineWidth = 3.2; g.stroke(new Path2D(c.map.daugava)); g.strokeStyle = C.carmine; g.lineWidth = 3.4; g.stroke(new Path2D(c.map.latvia));
  g.restore();
  // what became of it
  g.fillStyle = C.carmine; g.fillRect(48, 48, 464, 8); g.fillRect(48, 64, 464, 8); g.fillStyle = '#fff'; g.fillRect(48, 56, 464, 8);
  g.fillStyle = C.mist; g.font = '600 21px "Libre Franklin", Arial'; g.fillText(tr('keepsake.where', { years: c.chapter.years }), 48, 112);
  g.fillStyle = C.linen; const size = s.over.title.length > 26 ? 66 : 82; g.font = `${size}px "League Gothic", Impact`; const y = write(g, s.over.title, 48, 118 + size, 470, size);
  g.fillStyle = C.mist; g.font = 'italic 26px "Old Standard", serif'; g.fillText(s.leader, 48, y - size + 46);
  g.fillStyle = C.linen; g.font = '104px "League Gothic", Impact'; const score = String(s.over.score); g.fillText(score, 48, 462); const w = g.measureText(score).width;
  g.fillStyle = C.mist; g.font = '600 19px "Libre Franklin", Arial'; g.fillText(tr('keepsake.outOf100'), 62 + w, 436); g.fillText(tr('keepsake.historyItselfAbout', { history: s.over.history }), 62 + w, 462);
  // the belt along the bottom
  const n = s.history.length; const cell = Math.min(52, W / n); const px = (cell * 27) / 39 / 9; const top = 490; const tall = H - top - 40;
  g.fillStyle = '#20393f'; g.fillRect(0, top, W, tall); g.fillStyle = C.linen; g.fillRect(0, top, Math.min(W, n * cell + 6), tall); g.fillStyle = C.carmine;
  for (let x = 2; x < Math.min(W, n * cell) - 2; x += 9) { g.fillRect(x, top + 3, 4.5, 4.5); g.fillRect(x, H - 40 - 7.5, 4.5, 4.5); }
  s.history.forEach((x, i) => PATTERNS[x.motif].forEach((row, r) => { for (let q = 0; q < 9; q++) if (row[q] === 'X') g.fillRect(i * cell + cell * 0.15 + 3 + q * px, top + (tall - 9 * px) / 2 + r * px, px + 0.4, px + 0.4); }));
  g.fillStyle = C.mist; g.font = '600 17px "Libre Franklin", Arial'; g.fillText(tr('keepsake.address'), 48, H - 13);
  return canvas;
}

/** Offers the picture to whatever the device uses for sending things, or else as a file. */
async function send(s, c) {
  const canvas = await draw(s, c);
  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  const file = new File([blob], `latvia-${c.chapter.id}-${s.over.score}.png`, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: s.over.title }); return; } catch (err) { if (err.name === 'AbortError') return; } }
  const url = URL.createObjectURL(blob); h('a', { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const picture = (s, c) => h('button', { type: 'button', 'data-action': 'picture', onclick: () => send(s, c) }, tr('keepsake.aPictureToSend'));
