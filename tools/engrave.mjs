// Draws the engravings that stand above some dispatches: white lines cut into dark ink, and carmine as the second colour.
//   node tools/engrave.mjs            writes docs/assets/engravings/<dispatch>.svg
// A dispatch has a picture if its wording has a `picture`: the description for people who cannot see it.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const W = 640; const H = 200; const INK = '#17292f'; const PALE = '#dfe7e4'; const RED = '#9d2f3d'; const DEEP = '#0c191d';
const n = (v) => String(Math.round(v * 10) / 10);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
let dice = 1; const rnd = () => { dice = (dice * 16807) % 2147483647; return dice / 2147483647; };
const between = (a, b) => a + rnd() * (b - a);

const path = (d, fill = PALE, more = '') => `<path d="${d}" fill="${fill}"${more && ` ${more}`}/>`;
const cut = (d, w = 1, color = PALE, op = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(w)}"${op < 1 ? ` stroke-opacity="${op}"` : ''}/>`;
const box = (x, y, w, h, fill = PALE) => path(`M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`, fill);
const disc = (x, y, r, fill = PALE, more = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${more && ` ${more}`}/>`;
const group = (inner, more) => `<g ${more}>${inner}</g>`;
const at = (x, y, k, inner, flip = 1) => group(inner, `transform="translate(${n(x)} ${n(y)}) scale(${n(k * 10) / 10 * flip} ${n(k * 10) / 10})"`);

/** The engraver’s sky: cuts that swell where there is light. tone(x, y) is 0 for none, 1 for all the light there is. */
function sky(y0, y1, step, tone, { x0 = 0, x1 = W, wave = 1.6, color = PALE, dx = 32 } = {}) {
  let d = '';
  for (let y = y0, k = 0; y <= y1; y += step, k++) {
    const pts = []; for (let x = x0; x <= x1 + 1; x += dx) pts.push([x, y + Math.sin(x / 63 + k * 0.9) * wave, clamp(tone(x, y)) * step * 0.41]);
    if (pts.every((p) => p[2] < 0.12)) continue;
    d += `M${pts.map((p) => `${n(p[0])} ${n(p[1] - p[2])}`).join('L')}L${pts.reverse().map((p) => `${n(p[0])} ${n(p[1] + p[2])}`).join('L')}Z`;
  }
  return path(d, color);
}
const glow = (cx, cy, r, base = 0.1, most = 0.9) => (x, y) => base + most * Math.exp(-(((x - cx) / r) ** 2) - ((y - cy) / (r * 0.6)) ** 2);
/** Short cuts, for snow, rain, grass and water. */
const strokes = (count, f, w, color = PALE, op = 1) => cut(Array.from({ length: count }, f).join(''), w, color, op);
const rain = (count, y1 = H) => strokes(count, () => { const l = between(8, 22); return `M${n(between(0, W + 40))} ${n(between(-10, y1))}l${n(-l * 0.34)} ${n(l)}`; }, 0.9, PALE, 0.5);
const snow = (count) => { let o = ''; for (let i = 0; i < count; i++) o += `M${n(between(0, W))} ${n(between(0, H))}h.1`; return `<path d="${o}" fill="none" stroke="${PALE}" stroke-width="2.4" stroke-linecap="round" stroke-opacity=".85"/>`; };
function water(y0, y1 = H, step = 5) {
  let d = ''; let e = '';
  for (let y = y0; y < y1; y += step) { const k = (y - y0) / (y1 - y0 || 1); for (let x = between(-20, 0); x < W;) { const l = between(12, 34) * (1 + k); const s = `M${n(x)} ${n(y)}q${n(l / 2)} ${n(1.4 + k * 1.8)} ${n(l)} 0`; if (k < 0.5) d += s; else e += s; x += l + between(5, 20) * (1 + k); } }
  return cut(d, 0.9, PALE, 0.62) + cut(e, 1.5, PALE, 0.62);
}
const firs = (list, y) => path(list.map(([x, h]) => `M${x} ${y}l${n(-h * 0.3)} 0l${n(h * 0.24)} ${n(-h * 0.42)}h${n(-h * 0.14)}l${n(h * 0.2)} ${n(-h * 0.58)}l${n(h * 0.2)} ${n(h * 0.58)}h${n(-h * 0.14)}l${n(h * 0.24)} ${n(h * 0.42)}z`).join(''), DEEP);

const HATS = {
  none: '', cap: 'M-7 -1.5Q-7 -8 0 -8Q7 -8 7.5 -2.5L11 -1.6L10.6 0L-7 -1Z', bowler: 'M-11 -2.4H11V-.6H-11ZM-6.8 -2.2Q-7 -10 0 -10Q7 -10 6.8 -2.2Z', top: 'M-10.5 -3H10.5V-1H-10.5ZM-6 -3L-6.6 -17H6.6L6 -3Z',
  scarf: 'M-7.6 3Q-8.6 -8 0 -8Q8.6 -8 7.6 3L4.6 6Q5.4 -3 0 -3.4Q-5.4 -3 -4.6 6Z', cloche: 'M-8 1.5Q-8 -8.4 0 -8.4Q8 -8.4 8 1.5L10 2.6Q0 -1 -10 2.6Z', soldier: 'M-7.4 -1.6L-7 -7.6Q0 -10 7.4 -7.6L7.4 -1.6H11.4V0H-7.4Z', wide: 'M-15 -1Q0 -5 15 -1Q0 1.4 -15 -1ZM-6.4 -2.6Q-6 -9.4 0 -9.4Q6 -9.4 6.4 -2.6Z',
};
/** Somebody, 100 high, standing at 0 0. Drawn once and scaled. arm: where the hand is. */
function person({ coat = PALE, face = PALE, hat = 'cap', hatColor = null, skirt = false, legs = PALE, arm = null, held = '', line = INK } = {}) {
  const edge = `stroke="${line}" stroke-width="1.6" stroke-linejoin="round"`;
  const body = skirt ? 'M-11 -74Q0 -81 11 -74L14 -46L23 -5H-23L-14 -46Z' : 'M-13 -74Q0 -81 13 -74L16 -44L18 -22H-18L-16 -44Z';
  return `${skirt ? path('M-10 -6h7v6h-9zM3 -6h7l2 6h-9z', legs, edge) : path('M-13 -24H-1.6L-3 0H-15ZM1.6 -24H13L15 0H3Z', legs, edge)}${path(body, coat, edge)}${disc(0, -86, 7.4, face, edge)}${group(path(HATS[hat], hatColor ?? coat, edge), 'transform="translate(0 -88)"')}${skirt ? '' : cut('M0 -72V-24', 1.4, line, 0.8)}${arm ? cut(`M${arm[0] > 0 ? 10 : -10} -68L${arm[0] > 0 ? 17 : -17} ${n((arm[1] - 68) / 2 - 2)}L${arm[0]} ${arm[1]}`, 8.6, line) + cut(`M${arm[0] > 0 ? 10 : -10} -68L${arm[0] > 0 ? 17 : -17} ${n((arm[1] - 68) / 2 - 2)}L${arm[0]} ${arm[1]}`, 6, coat) : ''}${held}`;
}
const stand = (x, y, h, o = {}) => at(x, y, h / 100, person(o), o.flip ? -1 : 1);
/** Latvia’s flag on a pole, 0 0 at its foot. */
const flag = (x, y, h, w = 34) => cut(`M${x} ${y}V${y - h}`, 2.2) + path(`M${x} ${y - h}q${w / 4} -4 ${w / 2} 0t${w / 2} 0v${n(w * 0.52)}q${-w / 4} 4 ${-w / 2} 0t${-w / 2} 0z`, RED) + path(`M${x} ${n(y - h + w * 0.21)}q${w / 4} -4 ${w / 2} 0t${w / 2} 0v${n(w * 0.11)}q${-w / 4} 4 ${-w / 2} 0t${-w / 2} 0z`, PALE);
const windows = (x, y, cols, rows, dx, dy, w, h, fill = INK) => { let d = ''; for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) d += `M${n(x + i * dx)} ${n(y + r * dy)}h${w}v${h}h${-w}z`; return path(d, fill); };
/** Cuts across a shape, to turn it away from the light. */
let clips = 0;
const hatch = (d, x0, x1, y0, y1, step, slope, color = INK, w = 1.1, op = 0.7) => { const id = `c${clips++}`; let k = ''; for (let x = x0 - Math.abs(slope); x < x1 + Math.abs(slope); x += step) k += `M${n(x)} ${y0}L${n(x + slope)} ${y1}`; return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${cut(k, w, color, op)}</g>`; };

const SCENES = {
  // The hall from the back stalls: the curtain is open, three flags, a table with people who have just become a state.
  proclamation() {
    let o = sky(16, 128, 5, glow(320, 74, 210, 0.08, 0.72), { x0: 128, x1: 512, wave: 0.6 });
    // twice as wide as high, and the stripes two, one and two parts
    for (const x of [208, 320, 432]) o += box(x - 46, 18, 92, 18.4, RED) + box(x - 46, 36.4, 92, 9.2) + box(x - 46, 45.6, 92, 18.4, RED) + cut(`M${x - 46} 18h92v46h-92z`, 1, INK, 0.5);
    o += box(120, 128, 400, 13, DEEP) + cut('M120 128H520', 2);
    const row = [[186, 'none'], [214, 'none'], [242, 'none'], [270, 'none'], [372, 'none'], [400, 'none'], [428, 'none'], [456, 'none']];
    for (const [x, hat] of row) o += at(x, 134, 0.46, person({ hat, coat: DEEP, legs: DEEP, line: PALE }));
    o += path('M166 108H474V128H166Z', PALE) + hatch('M166 108H474V128H166Z', 166, 474, 108, 128, 7, 2, INK, 1, 0.55) + box(160, 105, 320, 4.5);
    for (const x of [226, 292, 346, 410]) o += path(`M${x} 105l1.5 -8h7l1.5 8z`, INK) + cut(`M${x} 105l1.5 -8h7l1.5 8z`, 0.8);
    o += at(320, 128, 0.62, person({ hat: 'none', coat: DEEP, legs: DEEP, line: PALE, arm: [27, -56], held: path('M20 -62l15 -4l4 17l-15 4z', PALE) }));
    o += path('M294 128l4 -26h44l4 26z', RED, `stroke="${INK}" stroke-width="1.4"`);
    for (const s of [1, -1]) { // the curtain
      const c = `M0 0H132Q148 60 116 104Q106 118 120 150H0Z`;
      o += group(path(c, RED) + hatch(c, 0, 150, 0, 150, 15, -14, INK, 3.2, 0.45) + hatch(c, 6, 150, 0, 150, 15, -14, PALE, 0.9, 0.55) + path('M100 96Q122 96 130 108Q116 112 98 108Z', PALE), s === 1 ? '' : `transform="translate(${W} 0) scale(-1 1)"`);
    }
    o += box(0, 0, W, 11, RED); { let d = ''; for (let x = 0; x < W; x += 20) d += `M${x} 10q10 13 20 0z`; o += path(d, RED) + cut(d, 1, PALE, 0.7); }
    // heads in the stalls, the nearest largest
    for (const [y, r, step, shift] of [[158, 9, 31, 4], [178, 12, 41, -12], [201, 16, 55, 10]]) for (let x = shift, i = 0; x < W + 20; x += step + between(-4, 4), i++) {
      const hat = rnd(); o += path(`M${n(x - r * 1.9)} ${y + 30}Q${n(x - r * 1.8)} ${n(y + r * 1.1)} ${n(x)} ${n(y + r)}Q${n(x + r * 1.8)} ${n(y + r * 1.1)} ${n(x + r * 1.9)} ${y + 30}Z`, DEEP, `stroke="${PALE}" stroke-width="1" stroke-opacity=".8"`) + disc(x, y, r * 0.8, DEEP, `stroke="${PALE}" stroke-width="1.1" stroke-opacity=".9"`) + (hat > 0.72 ? path(`M${n(x - r * 1.25)} ${n(y - r * 0.2)}Q${n(x)} ${n(y - r * 0.7)} ${n(x + r * 1.25)} ${n(y - r * 0.2)}Q${n(x + r * 0.8)} ${n(y - r * 1.4)} ${n(x)} ${n(y - r * 1.35)}Q${n(x - r * 0.8)} ${n(y - r * 1.4)} ${n(x - r * 1.25)} ${n(y - r * 0.2)}Z`, hat > 0.9 ? RED : INK, `stroke="${PALE}" stroke-width="1" stroke-opacity=".9"`) : '');
    }
    return o;
  },

  // The last train west, at night, in the snow.
  riga_falls() {
    let o = sky(5, 118, 5.5, (x, y) => 0.06 + 0.5 * Math.exp(-(((x - 560) / 150) ** 2) - ((y - 120) / 60) ** 2), { wave: 2.2 });
    // the glow of the suburbs, and roofs in front of it
    o += path('M420 122V104h16l8 -9l8 9h14V92h12v12h22l10 -12l10 12h18V96h8v8h20l9 -11l9 11h26v18z', DEEP) + path('M592 122V88l5 -26l5 26v34z', DEEP) + windows(440, 109, 8, 1, 21, 0, 4, 5, RED);
    // smoke
    const puff = (x, y, r) => disc(x, y, r, INK, `stroke="${PALE}" stroke-width="1.3"`) + cut(`M${n(x - r * 0.6)} ${n(y + r * 0.2)}q${n(r * 0.5)} ${n(r * 0.6)} ${n(r * 1.1)} ${n(r * 0.1)}M${n(x - r * 0.3)} ${n(y - r * 0.4)}q${n(r * 0.4)} ${n(-r * 0.3)} ${n(r * 0.8)} 0`, 1, PALE, 0.7);
    for (const [x, y, r] of [[246, 22, 23], [214, 17, 21], [186, 26, 19], [160, 24, 15], [140, 36, 13], [124, 47, 10], [116, 58, 7]]) o += puff(x, y, r);
    // the ground
    o += path('M0 150Q160 142 320 148T640 143V200H0Z', PALE) + strokes(46, () => { const x = between(0, 620); const y = between(156, 197); return `M${n(x)} ${n(y)}q${n(between(8, 20))} ${n(between(-2, 2))} ${n(between(20, 42))} 0`; }, 1, INK, 0.4);
    // the train: engine to the left, waggons away to the right
    o += path('M60 146V104H76V96H70V90H104V96H98V104H146V146Z', DEEP, `stroke="${PALE}" stroke-width="1.5"`) + path('M108 104V72h15l3 32z', DEEP, `stroke="${PALE}" stroke-width="1.5"`) + path('M44 104q0 -4 8 -4h52v46H44z', DEEP, `stroke="${PALE}" stroke-width="1.5"`);
    o = o.replace('', '') + path('M146 146V88h36v58z', DEEP, `stroke="${PALE}" stroke-width="1.5"`) + box(141, 83, 46, 6, PALE) + box(153, 97, 20, 17, RED) + cut('M50 112H140M50 122H140M50 132H140', 1, PALE, 0.55) + disc(44, 116, 7, PALE) + path('M36 116L0 104V131Z', PALE, 'fill-opacity=".55"') + cut('M108 74h16', 3);
    for (const [x, r] of [[66, 11], [94, 11], [122, 11], [160, 11], [50, 6]]) o += disc(x, 160 - r, r, DEEP, `stroke="${PALE}" stroke-width="2"`) + cut(`M${x - r} ${160 - r}h${2 * r}M${x} ${160 - 2 * r}v${2 * r}`, 1);
    for (const [x, w, k] of [[200, 104, 0], [314, 100, 1], [424, 92, 0], [526, 84, 1]]) {
      const top = 96 + (x - 200) * 0.03; o += path(`M${x} 148V${n(top)}Q${x + w / 2} ${n(top - 9)} ${x + w} ${n(top)}V148Z`, INK, `stroke="${PALE}" stroke-width="1.5"`) + cut(Array.from({ length: Math.floor(w / 9) }, (_, i) => `M${x + 6 + i * 9} ${n(top + 3)}V146`).join(''), 0.9, PALE, 0.5) + (k ? '' : path(`M${n(x + w * 0.36)} 148V${n(top + 10)}h${n(w * 0.28)}v${n(38 - (x - 200) * 0.03)}z`, RED, `stroke="${PALE}" stroke-width="1.2"`)) + path(`M${x} ${n(top)}Q${x + w / 2} ${n(top - 9)} ${x + w} ${n(top)}l0 -4Q${x + w / 2} ${n(top - 14)} ${x} ${n(top - 4)}Z`, PALE) + disc(x + 18, 152, 7, DEEP, `stroke="${PALE}" stroke-width="1.6"`) + disc(x + w - 18, 152, 7, DEEP, `stroke="${PALE}" stroke-width="1.6"`);
    }
    o += cut('M0 161H640', 2.4, INK);
    // the ministries on the platform
    const crate = (x, y, w, h) => box(x, y, w, h, INK) + cut(`M${x + 3} ${y + 3}h${w - 6}v${h - 6}h${6 - w}zM${x + 3} ${y + 3}l${w - 6} ${h - 6}`, 1);
    o += crate(268, 172, 24, 18) + crate(292, 176, 18, 14) + crate(274, 158, 19, 14);
    o += stand(246, 194, 52, { coat: INK, legs: INK, hat: 'bowler', arm: [30, -52], line: PALE }) + stand(330, 192, 52, { coat: RED, hat: 'scarf', skirt: true, legs: INK, line: PALE }) + stand(352, 193, 31, { coat: INK, legs: INK, hat: 'cap', line: PALE }) + stand(398, 190, 50, { coat: INK, legs: INK, hat: 'soldier', line: PALE, held: cut('M15 -20L19 -112', 3, PALE) });
    // a typewriter, carried like a child
    o += stand(196, 195, 53, { coat: INK, legs: INK, hat: 'cap', line: PALE, arm: [24, -50], held: path('M10 -46h30l-3 -12h-24zM15 -58v-9h20v9z', PALE, `stroke="${INK}" stroke-width="1.6"`) });
    o += cut('M470 192V84', 3.4, INK) + path('M461 84h18l-4 -14h-10z', PALE, `stroke="${INK}" stroke-width="1.6"`) + stand(496, 191, 50, { coat: INK, legs: INK, hat: 'wide', skirt: true, line: PALE }) + crate(512, 176, 22, 15);
    return o + snow(150);
  },

  // The iron bridge, the towers behind it, and a company of students.
  bridges() {
    let o = sky(5, 112, 5.5, (x, y) => 0.1 + 0.6 * Math.exp(-(((x - 120) / 120) ** 2) - ((y - 100) / 46) ** 2) + 0.16 * (y / 112), { wave: 2 });
    // the old town on the far bank
    o += path('M330 118V96h10V84h8V96h12l0 -9l9 -9l9 9v9h14V62l4 -8l1 -22l1 -20l1 20l1 22l4 8v34h18v-10l8 -8l8 8v10h12V70q0 -7 7 -9l2 -14l2 14q7 2 7 9v26h22V54l5 -6l0 -10l4 -10l1 -16l1 16l4 10l0 10l5 6v42h20v-12l10 -8l10 8v12h26V82h12v14h40v22z', DEEP, `stroke="${PALE}" stroke-width="1" stroke-opacity=".75"`) + windows(344, 101, 19, 1, 15, 0, 3.6, 6, PALE);
    o += path('M0 118V108Q90 100 190 108T330 112V118Z', DEEP);
    o += box(0, 118, W, 82, INK) + water(121, 172, 5);
    // five spans
    let d = ''; let k = '';
    for (let i = 0; i < 5; i++) { const x = 20 + i * 122; d += `M${x} 122Q${x + 61} 52 ${x + 122} 122`; k += `M${x} 122H${x + 122}`; for (let j = 1; j < 8; j++) { const t = j / 8; const y = 122 - 2 * t * (1 - t) * 70; k += `M${n(x + 122 * t)} 122V${n(y)}`; if (j < 7) { const t2 = (j + 1) / 8; k += `M${n(x + 122 * t)} 122L${n(x + 122 * t2)} ${n(122 - 2 * t2 * (1 - t2) * 70)}`; } } }
    o += cut(d, 7, INK) + cut(k, 3, INK) + cut(d, 3.4) + cut(k, 1.2) + box(0, 121, W, 6, PALE) + cut('M0 124H640', 1, INK);
    for (let i = 0; i <= 5; i++) o += path(`M${12 + i * 122} 127h16l3 30h-22z`, PALE) + hatch(`M${12 + i * 122} 127h16l3 30h-22z`, 8 + i * 122, 32 + i * 122, 127, 157, 4, 0, INK, 1, 0.5);
    // what is falling
    const burst = (x, y, r) => cut(Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 6.283; const l = r * (i % 2 ? 1 : 0.7); return `M${n(x + Math.cos(a) * 4)} ${n(y + Math.sin(a) * 4)}L${n(x + Math.cos(a) * l)} ${n(y + Math.sin(a) * l)}`; }).join(''), 2.2, RED) + disc(x, y, 4.5, PALE);
    o += burst(300, 34, 22) + burst(560, 40, 16) + burst(92, 58, 15);
    // two aeroplanes
    const plane = (x, y, q) => at(x, y, q, path('M-24 -9H24V-6H-24ZM-22 3H22V6H-22ZM-4 -3L30 -1L38 -8L40 -1L32 2L-4 4Q-10 2 -4 -3Z', PALE) + cut('M-16 -7V4M-8 -7V4M8 -7V4M16 -7V4', 1.2));
    o += plane(196, 26, 1) + plane(140, 48, 0.7);
    // the students behind their sandbags
    let bags = ''; for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) bags += path(`M${n(196 + i * 27 + r * 13)} ${190 - r * 11 + 9}q-3 -11 6 -11h15q9 0 6 11z`, PALE, `stroke="${INK}" stroke-width="1.6"`);
    for (const [x, c] of [[226, INK], [268, RED], [312, INK], [354, INK], [396, RED]]) o += at(x, 201, 0.54, person({ hat: 'cap', coat: INK, hatColor: c, legs: INK, line: PALE, arm: [26, -66], held: cut('M-6 -60L52 -80', 4.4, INK) + cut('M-6 -60L52 -80', 2.4) }), -1);
    o += path('M0 200V184Q150 176 330 183T640 178V200Z', DEEP) + bags;
    o += stand(478, 199, 56, { coat: INK, legs: INK, hat: 'soldier', line: PALE, arm: [-24, -48] }) + flag(520, 199, 74, 38);
    return o;
  },

  // A parish house, a flag and a very long queue.
  election() {
    let o = sky(5, 104, 5.5, glow(560, 40, 150, 0.14, 0.7), { wave: 2 }) + disc(556, 38, 15);
    o += firs([[14, 34], [30, 42], [48, 30], [232, 26], [248, 34], [262, 24], [604, 30], [622, 40]], 112) + path('M0 112Q140 100 320 108T640 104V200H0Z', INK) + cut('M0 112Q140 100 320 108T640 104', 1.2, PALE, 0.8);
    o += strokes(120, () => { const y = between(114, 198); const l = 2 + (y - 110) / 14; return `M${n(between(0, W))} ${n(y)}l${n(between(-1.5, 1.5))} ${n(-l)}`; }, 1, PALE, 0.55);
    // birches
    for (const [x, h] of [[318, 82], [342, 92], [578, 100]]) o += cut(`M${x} 128Q${x + 3} ${128 - h / 2} ${x - 1} ${128 - h}`, 3.6) + cut(Array.from({ length: 7 }, (_, i) => `M${x - 1.6} ${118 - i * 10}h${2 + (i % 3)}`).join(''), 1.6, INK) + strokes(22, () => `M${n(x + between(-20, 20))} ${n(128 - h + between(-10, 34))}q${n(between(-3, 3))} 4 ${n(between(-2, 2))} 8`, 1.2, PALE, 0.9);
    // the house
    const roof = 'M48 72L72 40H214L238 72Z';
    o += path('M58 134V70H228V134Z', PALE) + path(roof, RED) + hatch(roof, 48, 238, 40, 72, 9, -9, INK, 1.3, 0.5) + box(96, 26, 11, 18, PALE) + windows(72, 86, 2, 1, 26, 0, 14, 20) + windows(176, 86, 2, 1, 26, 0, 14, 20) + cut('M79 86v20M105 86v20M183 86v20M209 86v20M72 96h14M98 96h14M176 96h14M202 96h14', 1.4) + path('M130 134V82h26v52z', INK) + path('M136 134V90h14v44z', RED) + cut('M58 78H228M58 114H126M160 114H228M58 124H126M160 124H228', 0.9, INK, 0.45);
    o += flag(246, 134, 92, 36) + path('M122 78h42v-9h-42z', INK) + cut('M126 73.5h34', 2);
    // the queue, out of the door and round
    const who = [['wide', true, RED], ['cap', false, PALE], ['scarf', true, PALE], ['soldier', false, PALE], ['cap', false, PALE], ['scarf', true, RED], ['bowler', false, PALE], ['cloche', true, PALE], ['cap', false, PALE], ['scarf', true, PALE], ['top', false, PALE], ['cap', false, RED], ['scarf', true, PALE], ['soldier', false, PALE], ['wide', true, PALE], ['cap', false, PALE], ['scarf', true, RED], ['bowler', false, PALE]];
    who.forEach(([hat, skirt, coat], i) => { const t = i / (who.length - 1); const x = 160 + 470 * t + 12 * Math.sin(i * 2); const y = 142 + 50 * Math.sin(t * 2.6) ** 1.2; const size = 34 + 26 * Math.sin(t * 2.6); o += stand(x, y, size, { hat, skirt, coat, legs: PALE, flip: true, held: i === 9 ? cut('M16 -46L22 0', 3) : i === 12 ? path('M-34 -14h16v-14h-16z', PALE, `stroke="${INK}" stroke-width="1.6"`) : '' }); });
    // somebody who has already voted, and his dog
    o += stand(40, 190, 56, { hat: 'wide', coat: PALE, arm: [30, -40], held: cut('M30 -40Q50 -30 60 -20', 1.4) }) + at(78, 190, 0.5, path('M-18 -22Q0 -26 14 -22L20 -32L26 -30L34 -26L32 -21L22 -18L20 -12V0H15V-12H-10V0H-15V-14L-26 -26L-23 -28Z', PALE));
    return o;
  },

  // A manor, a chain, and somebody who writes down what it says.
  landlaw() {
    let o = sky(5, 92, 5.5, glow(120, 88, 190, 0.12, 0.7), { wave: 2.2 });
    o += path('M0 98Q180 88 330 95T640 90V200H0Z', INK) + firs([[330, 26], [346, 34], [362, 28], [598, 34], [616, 42], [632, 30]], 98);
    // the oaks of the avenue
    for (const [x, r] of [[388, 17], [574, 19]]) o += cut(`M${x} 100V${100 - r}`, 4, DEEP) + disc(x, 100 - r * 1.7, r, DEEP, `stroke="${PALE}" stroke-width="1" stroke-opacity=".7"`) + strokes(20, () => { const a = between(0, 6.28); const q = between(0, r * 0.8); return `M${n(x + Math.cos(a) * q)} ${n(100 - r * 1.7 + Math.sin(a) * q)}q3 -3 6 0`; }, 0.9, PALE, 0.7);
    // the house with its columns
    const roof = 'M418 58L434 40H530L546 58Z';
    o += box(422, 58, 120, 42) + path(roof, RED) + hatch(roof, 418, 546, 40, 58, 8, -6, INK, 1.2, 0.5) + path('M458 58L482 42L506 58Z', PALE, `stroke="${INK}" stroke-width="1.4"`) + windows(430, 66, 2, 2, 14, 16, 6, 9) + windows(514, 66, 2, 2, 14, 16, 6, 9) + box(460, 60, 44, 40, INK) + cut('M463 60V100M473.500 60V100M491 60V100M501 60V100'.replace('.500', '.5'), 4) + box(479, 82, 7, 18, RED) + box(454, 98, 56, 4);
    // furrows
    let f = ''; for (let i = -16; i <= 22; i++) f += `M${n(300 + i * 7)} 99Q${n(300 + i * 22)} 130 ${n(290 + i * 58)} 202`; o += cut(f, 1.3, PALE, 0.5);
    // the chain, from stake to stake
    const stake = (x, y, h) => cut(`M${x} ${y}V${y - h}`, 4.4, PALE) + cut(`M${x} ${y}V${y - h}`, 4.4, RED).replace('stroke-width="4.4"', `stroke-width="4.4" stroke-dasharray="${n(h / 6)}"`);
    o += cut('M170 176Q300 192 446 152', 1.6).replace('fill="none"', 'fill="none" stroke-dasharray="6 2.5"') + stake(170, 184, 62) + stake(446, 160, 42) + stake(330, 124, 20);
    o += stand(196, 192, 84, { hat: 'cap', coat: PALE, arm: [-24, -30], flip: false }) + stand(424, 164, 54, { hat: 'cap', coat: PALE, arm: [30, -44] });
    // the instrument, and the man who believes it
    o += cut('M92 190L112 126L132 190M112 126V194', 3) + path('M98 116h28v9h-28z', RED, `stroke="${PALE}" stroke-width="1.2"`) + box(88, 118, 11, 5) + stand(64, 194, 90, { hat: 'bowler', coat: PALE, arm: [30, -60], held: path('M16 -66h26v18h-26z', PALE, `stroke="${INK}" stroke-width="1.8"`) + cut('M20 -61h18M20 -57h18M20 -53h12', 1.2, INK) });
    // the owner, who is watching
    o += stand(562, 178, 66, { hat: 'top', coat: DEEP, legs: DEEP, line: PALE, arm: [-26, -34], held: cut('M-26 -34L-32 0', 3) }) + at(596, 178, 0.55, path('M-18 -22Q0 -26 14 -22L20 -32L26 -30L34 -26L32 -21L22 -18L20 -12V0H15V-12H-10V0H-15V-14L-26 -26L-23 -28Z', PALE), -1);
    return o;
  },

  // More posters than wall.
  election1() {
    let o = box(0, 0, W, 170, INK) + sky(4, 168, 6, (x, y) => 0.16 + 0.05 * Math.sin(x / 40 + y), { wave: 0 });
    let joints = ''; for (let y = 4, r = 0; y < 170; y += 12, r++) for (let x = (r % 2) * 14; x < W; x += 28) joints += `M${x} ${y}v12`; o += cut(joints, 1, PALE, 0.25);
    const sheet = (x, y, w, h, a, kind, c = PALE) => { const back = c === PALE ? INK : PALE; const text = (y0, rows, w0 = w - 10) => cut(Array.from({ length: rows }, (_, i) => `M${n(-w0 / 2)} ${n(y0 + i * 6)}h${n(w0 * (i === rows - 1 ? 0.6 : 1))}`).join(''), 2, back, 0.85);
      const art = { no: () => `${group(cut(`M${n(-w * 0.3)} ${n(-h * 0.3)}L${n(w * 0.3)} ${n(h * 0.12)}M${n(w * 0.3)} ${n(-h * 0.3)}L${n(-w * 0.3)} ${n(h * 0.12)}`, 7, c === PALE ? RED : PALE), '')}${text(h * 0.24, 3)}`, fist: () => path('M-11 10V-8q0 -6 5 -6h12q6 0 6 6V4l-5 6v12H-7V10z', back) + cut('M-5 -13V-2M1 -13V-2M7 -12V-2', 1.6, c) + text(h * 0.3, 2), corn: () => cut(`M0 ${n(h * 0.16)}V${n(-h * 0.32)}`, 2.4, back) + path([0, 1, 2, 3].map((i) => `M0 ${n(-h * 0.3 + i * 8)}q9 -3 10 -10q-9 1 -10 10q-9 -3 -10 -10q9 1 10 10`).join(''), back) + text(h * 0.26, 3), head: () => disc(0, -h * 0.14, w * 0.2, back) + path(`M${n(-w * 0.34)} ${n(h * 0.2)}q0 ${n(-h * 0.17)} ${n(w * 0.34)} ${n(-h * 0.17)}t${n(w * 0.34)} ${n(h * 0.17)}z`, back) + path(`M${n(-w * 0.17)} ${n(-h * 0.07)}q${n(w * 0.17)} ${n(h * 0.07)} ${n(w * 0.34)} 0`, c) + text(h * 0.3, 2), big: () => text(-h * 0.34, Math.floor(h * 0.7 / 6)), nr: () => cut(`M-9 ${n(-h * 0.22)}h16l-9 ${n(h * 0.14)}q10 0 9 ${n(h * 0.1)}q-2 ${n(h * 0.09)} -16 ${n(h * 0.06)}`, 5, c === PALE ? RED : PALE) + text(h * 0.24, 3), sun: () => disc(0, -h * 0.12, w * 0.16, back) + cut(Array.from({ length: 12 }, (_, i) => { const t = i * 0.5236; return `M${n(Math.cos(t) * w * 0.21)} ${n(-h * 0.12 + Math.sin(t) * w * 0.21)}L${n(Math.cos(t) * w * 0.34)} ${n(-h * 0.12 + Math.sin(t) * w * 0.34)}`; }).join(''), 2.4, back) + text(h * 0.26, 3) }[kind];
      return group(box(-w / 2, -h / 2, w, h, c) + cut(`M${-w / 2} ${-h / 2}h${w}v${h}h${-w}z`, 1.2, INK) + art(), `transform="translate(${x} ${y}) rotate(${a})"`); };
    const S = [[36, 58, 62, 84, -2, 'head'], [98, 44, 56, 66, 3, 'nr'], [92, 112, 66, 62, -3, 'big', RED], [156, 74, 58, 92, 1, 'corn'], [214, 46, 54, 74, -4, 'no'], [212, 116, 64, 58, 3, 'fist', RED], [272, 70, 60, 86, 2, 'sun'], [332, 48, 58, 78, -2, 'head', RED], [334, 118, 60, 52, 2, 'big'], [392, 78, 58, 88, 3, 'nr'], [450, 50, 56, 72, -3, 'corn', RED], [452, 116, 62, 54, -1, 'no'], [512, 74, 62, 92, 2, 'fist'], [574, 48, 58, 76, -3, 'sun', RED], [574, 116, 64, 52, 3, 'big'], [626, 70, 52, 84, 1, 'head'], [30, 128, 60, 44, 4, 'big']];
    for (const x of S) o += sheet(...x);
    o += path('M0 158H640V200H0Z', DEEP) + cut('M0 158H640', 2) + strokes(40, () => `M${n(between(0, W))} ${n(between(164, 198))}h${n(between(10, 34))}`, 1, PALE, 0.35);
    // the boy with the paste, and a ladder that is too short
    o += cut('M296 196L322 84M316 196L342 84', 3.4) + cut(Array.from({ length: 8 }, (_, i) => `M${n(299 + i * 3)} ${184 - i * 13}h20`).join(''), 2.6) + stand(318, 150, 64, { hat: 'cap', coat: INK, legs: INK, line: PALE, arm: [30, -98], held: cut('M30 -98L46 -118', 4) + path('M42 -126h16v10h-16z', PALE) }) + path('M352 196l-3 -18h22l-3 18z', PALE) + cut('M349 178q11 -14 22 0', 1.6);
    // three voters who read
    o += stand(420, 197, 82, { hat: 'wide', skirt: true, coat: RED, legs: PALE }) + stand(150, 197, 86, { hat: 'bowler', coat: PALE, arm: [22, -46], held: path('M10 -58h26v20h-26z', PALE, `stroke="${INK}" stroke-width="1.8"`) + cut('M14 -53h18M14 -48h18M14 -43h18', 1.2, INK) }) + stand(192, 197, 80, { hat: 'scarf', skirt: true, coat: PALE }) + stand(556, 197, 84, { hat: 'cap', coat: PALE, arm: [-15, -76] }) + stand(592, 197, 50, { hat: 'cap', coat: INK, legs: INK, line: PALE });
    return o;
  },

  // Rain since May. A farm up to its windows, and a cow that does not like boats.
  floods() {
    let o = sky(6, 116, 6, (x, y) => 0.14 + (y / 116) * 0.4, { wave: 2.4 });
    o += path('M0 126L0 116Q60 110 120 114T260 112T420 116T560 111L640 115V126Z', DEEP) + firs([[22, 30], [38, 38], [52, 28], [484, 30], [500, 38], [516, 28], [606, 34], [624, 26]], 118) + box(0, 124, W, 76, INK) + water(127);
    let last = null; for (let i = 0; i < 6; i++) { const k = 1 - i * 0.145; const x = 612 - i * 84; const b = 158 - i * 7; const h = 104 * k; o += cut(`M${x} ${n(b)}V${n(b - h)}M${n(x - 14 * k)} ${n(b - h + 9 * k)}h${n(28 * k)}M${n(x - 11 * k)} ${n(b - h + 18 * k)}h${n(22 * k)}`, 3.6 * k); const y = b - h + 9 * k; if (last) for (const s of [-1, 1]) o += cut(`M${n(last.x + 14 * last.k * s)} ${n(last.y)}Q${n((last.x + x) / 2)} ${n((last.y + y) / 2 + 9)} ${n(x + 14 * k * s)} ${n(y)}`, 0.9, PALE, 0.7); last = { x, y, k }; }
    const roof = 'M52 92L84 48H186L218 92Z';
    o += path('M64 140V90H206V140Z', PALE) + path(roof, RED) + hatch(roof, 52, 218, 48, 92, 13, -14, INK, 1.5, 0.5) + box(154, 32, 12, 20) + path('M86 128V110h22v18M160 128V110h22v18', INK) + cut('M97 110v18M171 110v18', 1.8) + cut('M64 100H206M64 134H206', 0.9, INK, 0.4);
    o += box(60, 140, 150, 60, INK) + water(141, 200, 5).replace(/<path/g, '<path clip-path="url(#w)"') + `<clipPath id="w"><path d="M60 139h150v61H60z"/></clipPath>` + cut(Array.from({ length: 5 }, (_, i) => `M${70 + i * 7} ${144 + i * 6}h${n(130 - i * 14)}`).join(''), 2, PALE, 0.5);
    o += at(338, 176, 1.1, path('M-62 -16Q0 2 66 -18Q57 8 33 9H-28Q-55 5 -62 -16Z', PALE, `stroke="${INK}" stroke-width="2"`) + cut('M-56 -13Q0 2 60 -14', 1.6, INK) + path('M-44 -14V-34Q-42 -44 -33 -44T-22 -34V-12Z', RED) + disc(-33, -51, 7) + path('M-41 -54Q-33 -63 -25 -54Z', PALE) + cut('M-26 -32L-74 14', 3) + path('M-4 -12V-37Q-3 -42 4 -42H33L43 -54L46 -50L56 -48Q59 -43 54 -40L46 -37L43 -29V-14H37V-25H8V-14Z', PALE) + path('M4 -41q10 -3 13 5t-9 10zM27 -37q9 -2 10 5t-10 6z', INK) + cut('M45 -51l-3 -7M51 -50l2 -7', 2));
    return o + rain(130);
  },

  // Very orderly, in its best hats.
  banks() {
    let o = box(0, 0, W, 170, INK) + sky(5, 150, 6, (x, y) => 0.13 + 0.06 * Math.sin(y / 9), { wave: 0 });
    // the bank
    o += path('M158 150V44H482V150Z', PALE) + path('M146 44V32H494V44Z', PALE, `stroke="${INK}" stroke-width="1.6"`) + path('M170 32L320 2L470 32Z', PALE, `stroke="${INK}" stroke-width="1.6"`) + path('M196 28L320 7L444 28Z', INK) + cut('M206 27H434M232 22H408M260 17H380', 1, PALE, 0.6) + cut('M212 38.500H428'.replace('.500', '.5'), 4, INK).replace('fill="none"', 'fill="none" stroke-dasharray="9 5 5 5 12 5"');
    o += path('M170 150V52H470V150Z', DEEP);
    for (let i = 0; i < 6; i++) { const x = 176 + i * 56; if (i === 2 || i === 3) continue; o += ''; }
    for (const x of [174, 226, 392, 444]) o += path(`M${x} 150V56h22v94z`, PALE) + cut(`M${x + 5} 60V146M${x + 11} 60V146M${x + 17} 60V146`, 1.3, INK, 0.7) + box(x - 4, 52, 30, 6) + box(x - 4, 146, 30, 5);
    o += path('M268 150V66Q320 50 372 66V150Z', RED, `stroke="${PALE}" stroke-width="2"`) + cut('M320 58V150M276 74h36v30h-36zM328 74h36v30h-36zM276 110h36v34h-36zM328 110h36v34h-36z', 1.8, PALE, 0.9) + disc(315, 108, 2.6) + disc(325, 108, 2.6);
    o += path('M296 88h48v26h-48z', PALE, `stroke="${INK}" stroke-width="1.6"`) + cut('M302 95h36M302 101h36M302 107h22', 2, INK);
    // the neighbours
    o += path('M0 150V38h136v112z', DEEP, `stroke="${PALE}" stroke-width="1.2" stroke-opacity=".7"`) + windows(14, 52, 4, 2, 31, 40, 17, 26, INK) + cut(Array.from({ length: 8 }, (_, i) => `M${14 + (i % 4) * 31} ${52 + (i >> 2) * 40}h17v26h-17z`).join(''), 1.1, PALE, 0.75) + path('M504 150V24h136v126z', DEEP, `stroke="${PALE}" stroke-width="1.2" stroke-opacity=".7"`) + cut(Array.from({ length: 12 }, (_, i) => `M${518 + (i % 4) * 31} ${36 + Math.floor(i / 4) * 38}h17v26h-17z`).join(''), 1.1, PALE, 0.75);
    // steps and pavement
    o += path('M140 150H500L510 158H130Z', PALE) + path('M128 159H512L522 167H118Z', PALE) + box(0, 168, W, 32, DEEP) + cut('M0 168H640', 1.6) + strokes(44, () => `M${n(between(0, W))} ${n(between(174, 198))}h${n(between(8, 30))}`, 1, PALE, 0.35);
    const who = [['top', false, PALE], ['cloche', true, RED], ['bowler', false, PALE], ['wide', true, PALE], ['cap', false, PALE], ['bowler', false, PALE], ['cloche', true, PALE], ['top', false, PALE], ['wide', true, RED], ['cap', false, PALE], ['bowler', false, PALE], ['cloche', true, PALE], ['cap', false, PALE], ['wide', true, PALE], ['bowler', false, PALE], ['top', false, PALE], ['scarf', true, RED], ['cap', false, PALE]];
    who.forEach(([hat, skirt, coat], i) => { const x = 336 - i * 20.5; o += i < 1 ? stand(x, 160, 62, { hat, skirt, coat }) : ''; });
    who.slice(1).forEach(([hat, skirt, coat], i) => { const x = 372 + i * 17.5 * (i < 16 ? 1 : 1); if (x < 650) o += stand(x, 190 + (i % 2) * 3, 68 + (i % 3) * 3, { hat, skirt, coat, flip: true, held: i === 5 ? path('M-34 -34h20v14h-20z', PALE, `stroke="${INK}" stroke-width="1.6"`) : i === 3 ? cut('M16 -44L24 0', 3) : '' }); });
    // and somebody who only wants to see what they are doing
    o += stand(96, 194, 72, { hat: 'cap', coat: PALE, arm: [26, -60] }) + stand(62, 194, 70, { hat: 'cloche', skirt: true, coat: PALE });
    return o;
  },

  // A model of the old town, and a hand that is improving it.
  oldtown() {
    let o = sky(6, 128, 6, glow(400, 60, 260, 0.08, 0.5), { wave: 0.5 });
    o += path('M0 150L70 128H590L640 150V200H0Z', PALE) + hatch('M0 150L70 128H590L640 150V200H0Z', 0, 640, 128, 200, 26, -70, INK, 1, 0.28) + path('M0 186H640V200H0Z', INK) + cut('M0 186H640', 2);
    const house = (x, y, w, h, roof, kind = 'gable', c = PALE) => { const top = kind === 'step' ? `M${x} ${y - h}v-6h${n(w * 0.18)}v-7h${n(w * 0.16)}v-7h${n(w * 0.32)}v7h${n(w * 0.16)}v7h${n(w * 0.18)}v6z` : kind === 'bow' ? `M${x} ${y - h}q2 ${n(-roof * 0.5)} ${n(w * 0.3)} ${n(-roof * 0.55)}q0 ${n(-roof * 0.45)} ${n(w * 0.2)} ${n(-roof * 0.45)}t${n(w * 0.2)} ${n(roof * 0.45)}q${n(w * 0.28)} ${n(roof * 0.05)} ${n(w * 0.3)} ${n(roof * 0.55)}z` : `M${x} ${y - h}l${n(w / 2)} ${-roof}l${n(w / 2)} ${roof}z`; const edge = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"`; return path(`M${x} ${y}v${-h}h${w}v${h}z`, c, edge) + path(top, kind === 'gable' ? RED : c, edge) + windows(x + w * 0.18, y - h + 6, 2, Math.max(1, Math.floor((h - 8) / 14)), w * 0.38, 14, n(w * 0.2), 8) + path(`M${n(x + w * 0.4)} ${y}v-9h${n(w * 0.22)}v9z`, INK); };
    // what is still there
    o += path('M96 150V84h28v66z', PALE, `stroke="${INK}" stroke-width="1.6"`) + path('M94 84h32l-4 -14h-24zM98 70h24l-3 -16h-18zM101 54h18l-9 -46z', RED, `stroke="${INK}" stroke-width="1.6"`) + windows(103, 92, 2, 3, 9, 16, 5, 10) + disc(110, 63, 4);
    for (const x of [[22, 158, 34, 38, 22, 'gable'], [58, 156, 32, 44, 20, 'step'], [128, 156, 34, 40, 24, 'bow'], [164, 158, 32, 46, 22, 'gable'], [198, 156, 36, 36, 20, 'step'], [40, 178, 38, 34, 22, 'bow'], [82, 178, 36, 30, 22, 'gable'], [122, 178, 38, 36, 18, 'step'], [164, 180, 36, 30, 22, 'gable']]) o += house(...x);
    // the square: nothing, with a balcony
    o += cut('M250 174H560L528 138H276Z', 1.6, INK).replace('fill="none"', 'fill="none" stroke-dasharray="7 4"') + strokes(80, () => `M${n(between(282, 522))} ${n(between(146, 170))}h.1`, 2, INK, 0.75).replace('fill="none"', 'fill="none" stroke-linecap="round"');
    o += path('M566 160V104h56v56z', PALE, `stroke="${INK}" stroke-width="1.8"`) + windows(573, 111, 4, 3, 12, 15, 6, 9) + path('M556 136h20v4h-20z', RED) + cut('M557 136v-7h18v7M563 129v7M569 129v7', 1.4, INK) + box(560, 98, 68, 6);
    // the hand
    o += group(house(-19, 0, 38, 32, 22, 'gable') + strokes(8, () => `M${n(between(-16, 16))} ${n(between(3, 14))}l${n(between(-3, 3))} 5`, 1.4, PALE, 0.9), 'transform="translate(330 96) rotate(-9)"');
    const hand = 'M640 0V44L560 58Q520 64 484 62L420 60Q376 62 352 74Q342 78 340 70Q340 62 356 54Q376 44 404 40L436 34L396 30Q372 30 350 42Q340 46 338 38Q338 30 354 22Q382 10 420 12L470 14Q500 14 524 0Z';
    o += path(hand, PALE, `stroke="${INK}" stroke-width="2"`) + cut('M436 34Q452 33 466 38M404 40Q430 44 452 52M356 54Q350 60 346 70M354 22Q348 30 345 40M484 62Q500 50 498 36', 1.6, INK) + hatch(hand, 440, 560, 0, 70, 6, -20, INK, 0.9, 0.3) + path('M540 0L556 60L640 44V0Z', PALE, `stroke="${INK}" stroke-width="2"`) + path('M566 0L580 57L640 45V0Z', RED) + hatch('M566 0L580 57L640 45V0Z', 560, 640, 0, 60, 7, 8, INK, 1.6, 0.5) + disc(561, 40, 3, INK);
    return o;
  },

  // Sixteen thousand people, one moment before the first note.
  songs38() {
    let o = sky(4, 70, 5, glow(320, 70, 260, 0.1, 0.8), { wave: 1 });
    o += path('M0 74L60 44H580L640 74V84H0Z', DEEP, `stroke="${PALE}" stroke-width="1.2"`) + cut(Array.from({ length: 27 }, (_, i) => `M${n(60 + i * 20)} 45L${n(i * 24.6)} 74`).join(''), 1, PALE, 0.4);
    for (const x of [40, 160, 280, 360, 480, 600]) o += flag(x, 44 + Math.abs(x - 320) * 0.02 + (x === 40 || x === 600 ? 12 : 0), 34, 26);
    // the choirs, row above row
    for (let r = 0; r < 9; r++) {
      const y = 86 + r * 9.4 + r * r * 0.32; const size = 3.1 + r * 0.42; const step = size * 2.5; let heads = ''; let red = ''; let shawls = ''; let crowns = '';
      for (let x = (r % 2) * step * 0.5 - 4; x < W + 6; x += step) { const yy = y + ((x - 320) / 320) ** 2 * (11 - r * 0.4); const b = `M${n(x - size * 1.15)} ${n(yy + size * 3.4)}q0 ${n(-size * 2.5)} ${n(size * 1.15)} ${n(-size * 2.5)}t${n(size * 1.15)} ${n(size * 2.5)}z`; const dressed = Math.sin(x * 0.021 + r * 0.5) + rnd() * 0.5; if (dressed > 0.62) red += b; else shawls += b; heads += `M${n(x - size * 0.72)} ${n(yy)}a${n(size * 0.72)} ${n(size * 0.78)} 0 1 1 0 .1z`; if (dressed > 0.4 && r > 2) crowns += `M${n(x - size * 0.8)} ${n(yy - size * 0.4)}l${n(size * 0.1)} ${n(-size * 0.7)}h${n(size * 1.4)}l${n(size * 0.1)} ${n(size * 0.7)}z`; }
      o += box(0, y + 9, W, 14, INK) + path(shawls, PALE, `stroke="${INK}" stroke-width=".8"`) + path(red, RED, `stroke="${PALE}" stroke-width=".6"`) + path(heads, PALE, `stroke="${INK}" stroke-width=".8"`) + path(crowns, RED);
    }
    // the conductor
    o += path('M268 200L278 176H362L372 200Z', DEEP, `stroke="${PALE}" stroke-width="1.6"`) + cut('M280 182H360M274 190H366', 1, PALE, 0.6);
    o += at(320, 178, 0.94, person({ hat: 'none', coat: DEEP, legs: DEEP, line: PALE }) + cut('M-12 -70L-36 -88L-50 -112M12 -70L36 -88L48 -114', 9.6, PALE) + cut('M-12 -70L-36 -88L-50 -112M12 -70L36 -88L48 -114', 6.8, DEEP) + disc(-51, -115, 4.4) + disc(49, -117, 4.4) + cut('M49 -117L66 -146', 2.4));
    for (const x of [248, 392]) o += path(`M${x - 13} 200L${x - 10} 172q10 -12 20 0L${x + 13} 200z`, DEEP, `stroke="${PALE}" stroke-width="1.4"`) + strokes(16, () => `M${n(x + between(-12, 12))} ${n(between(140, 176))}q3 -6 0 -10`, 1.6);
    return o;
  },

  // The southern border, September 1939. They hand over their rifles and ask for water.
  redarmy() {
    let o = sky(5, 96, 5.5, (x, y) => 0.1 + 0.62 * Math.exp(-(((x - 330) / 230) ** 2) - ((y - 98) / 34) ** 2), { wave: 2.6 });
    o += path('M0 100Q200 92 360 98T640 94V200H0Z', INK) + cut('M0 100Q200 92 360 98T640 94', 1.2, PALE, 0.8) + firs([[12, 26], [28, 34], [44, 24], [62, 30], [560, 26], [576, 36], [594, 28], [612, 38], [630, 28]], 100);
    // the road, and those who are on it
    o += path('M318 98H332L470 200H96Z', PALE, 'fill-opacity=".9"') + strokes(26, () => { const y = between(112, 198); const k = (y - 98) / 102; return `M${n(325 - k * 40 + between(-150, 110) * k)} ${n(y)}h${n(6 + k * 18)}`; }, 1, INK, 0.5);
    for (let i = 0; i < 26; i++) { const k = (i / 25) ** 1.7; const y = 101 + k * 66; const side = i % 3 - 1; const x = 325 - k * 30 + side * (2 + k * 38) + between(-2, 2); o += at(x, y, (7 + k * 52) / 100, person({ hat: i % 4 ? 'soldier' : 'none', coat: INK, legs: INK, line: i > 9 ? PALE : INK, held: i > 11 && i % 5 === 2 ? path('M-14 -90l28 -4l-1 6l-27 4z', PALE) : '' })); }
    // an aeroplane that has come down among the turnips
    o += at(530, 128, 0.95, path('M-40 -20H34V-15H-40ZM-6 -8L44 -4L56 -16L60 -4L50 1L-6 4Q-18 -1 -6 -8Z', PALE, `stroke="${INK}" stroke-width="1.6"`) + cut('M-26 -16L-10 -4M18 -16L4 -5M-10 4L-16 14M2 4L6 14', 1.8) + disc(-16, 15, 4.4) + disc(6, 15, 4.4) + cut('M-21 -20L-17 14', 2.4) + box(18, -6, 8, 6, RED)) + strokes(60, () => { const x = between(468, 636); const y = between(134, 196); return `M${n(x)} ${n(y)}q-3 -5 -5 -5M${n(x)} ${n(y)}q0 -5 1 -7M${n(x)} ${n(y)}q3 -5 5 -5`; }, 1.1, PALE, 0.7) + strokes(26, () => { const x = between(8, 120); const y = between(120, 178); return `M${n(x)} ${n(y)}q-3 -5 -5 -5M${n(x)} ${n(y)}q0 -5 1 -7M${n(x)} ${n(y)}q3 -5 5 -5`; }, 1.1, PALE, 0.7);
    // our side: the post, the pole that is up, the heap of rifles, a bucket
    const striped = (d, w) => cut(d, w + 2, INK) + cut(d, w) + cut(d, w, RED).replace('fill="none"', 'fill="none" stroke-dasharray="13 13"');
    o += striped('M150 198V118', 10) + striped('M150 126L236 30', 6) + path('M136 118h28l-5 -10h-18z', PALE);
    o += stand(112, 197, 84, { hat: 'soldier', coat: PALE, arm: [24, -50] }) + stand(196, 196, 80, { hat: 'scarf', skirt: true, coat: RED, arm: [28, -44], held: path('M20 -44h18l-3 17h-12z', PALE, `stroke="${INK}" stroke-width="1.6"`) + cut('M20 -44q9 -13 18 0', 1.6) });
    o += Array.from({ length: 15 }, (_, i) => { const x = 404 + i * 5.4; const lean = (i % 5) * 7 - 14; const d = `M${n(x - 28)} ${193 - (i % 3) * 5}L${n(x + 28 + lean / 3)} ${n(188 - (i % 4) * 7 + lean * 0.35)}`; return cut(d, 5, INK) + cut(d, 2.6) + cut(`M${n(x - 28)} ${193 - (i % 3) * 5}l12 -1`, 5.4); }).join('');
    o += stand(388, 197, 78, { hat: 'soldier', coat: INK, legs: INK, line: PALE, arm: [30, -36], held: cut('M10 -30L62 -44', 5, INK) + cut('M10 -30L62 -44', 3) });
    return o;
  },

  // A piano in the rain, with a price on it.
  repatriation() {
    let o = sky(5, 116, 5.5, (x, y) => 0.1 + (y / 116) * 0.34, { wave: 1.2 });
    // the ship at the end of the street
    o += path('M392 124V84H640V124Z', DEEP) + path('M372 88H640V120H398Q380 110 372 88Z', DEEP, `stroke="${PALE}" stroke-width="1.6"`) + box(430, 64, 190, 24, PALE) + windows(438, 71, 17, 1, 10.6, 0, 5, 6) + box(456, 50, 130, 15, PALE) + cut('M456 57.500H586'.replace('.500', '.5'), 3, INK).replace('fill="none"', 'fill="none" stroke-dasharray="6 5"') + path('M492 50L496 14H522L520 50Z', RED, `stroke="${PALE}" stroke-width="1.4"`) + path('M546 50L550 18H572L570 50Z', RED, `stroke="${PALE}" stroke-width="1.4"`) + path('M495 24H522V30H494.500ZM549 27H572V33H548.500Z'.replaceAll('.500', '.5'), PALE) + cut('M410 88V30M612 64V22M410 34L456 52M410 34L380 90', 1.4) + cut('M384 100H640', 1, PALE, 0.7) + windows(406, 105, 21, 1, 11, 0, 3.4, 3.4, PALE);
    o += cut('M508 12Q486 2 470 8T430 2M561 16Q548 4 530 6', 5, PALE, 0.45);
    // houses to the left
    const gable = 'M0 60L40 18L80 60V150H0Z'; o += path(gable, DEEP, `stroke="${PALE}" stroke-width="1.4"`) + hatch(gable, 0, 80, 18, 150, 7, 0, PALE, 0.8, 0.22) + path('M14 104h20v24h-20zM46 104h20v24h-20zM14 68h20v22h-20zM46 68h20v22h-20zM32 40h16v14h-16z', PALE) + cut('M24 68v22M56 68v22M24 104v24M56 104v24M14 78h20M46 78h20M14 115h20M46 115h20M40 40v14', 1.8, INK);
    const step = 'M84 150V56h10v-10h12v-10h12v-9h22v9h12v10h12v10h10v94z'; o += path(step, INK, `stroke="${PALE}" stroke-width="1.4"`) + hatch(step, 84, 174, 27, 150, 7, 0, PALE, 0.8, 0.22) + path('M118 150v-44h22v44z', RED, `stroke="${PALE}" stroke-width="1.4"`) + disc(135, 129, 1.8) + path('M96 66h18v24h-18zM144 66h18v24h-18zM120 66h18v24h-18z', PALE) + cut('M105 66v24M153 66v24M129 66v24M96 77h18M144 77h18M120 77h18', 1.8, INK);
    // the pavement
    o += path('M0 150H380L420 126H640V200H0Z', INK) + cut('M0 150H376L418 126H640', 1.8) + strokes(90, () => { const y = between(156, 198); return `M${n(between(0, W))} ${n(y)}q6 -3 12 0`; }, 1.2, PALE, 0.42);
    // everything that does not fit into a crate
    const edge = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"`;
    o += path('M246 118Q246 98 268 98H322Q344 98 346 120L350 128V146H238V128Z', PALE, edge) + path('M262 98Q276 62 334 62Q352 64 344 100L322 98Z', PALE, edge) + hatch('M262 98Q276 62 334 62Q352 64 344 100L322 98Z', 250, 350, 62, 100, 7, -12, INK, 1.1, 0.5) + path('M238 128H350V137H238Z', INK) + cut('M242 129v7M248 129v7M254 129v7M260 129v7M266 129v7M272 129v7M278 129v7M284 129v7M290 129v7M296 129v7M302 129v7M308 129v7M314 129v7M320 129v7M326 129v7M332 129v7M338 129v7M344 129v7', 3.4) + path('M246 146h9l-3 42h-5zM333 146h9l-1 42h-5zM290 146h6l-1 30h-4z', PALE, edge);
    o += cut('M318 100Q330 108 336 112', 1.4, INK) + path('M326 108l24 6l-5 19l-24 -6z', PALE, edge) + cut('M331 114l13 3.500M330 120l12 3'.replace('.500', '.5'), 2, RED);
    o += path('M364 188V150h4v-28h26v28h4v38h-5v-20h-24v20z', PALE, edge) + path('M366 150h30v9h-30z', RED) + cut('M374 126v22M381 126v22M388 126v22', 1.4, INK);
    o += path('M206 190V120q0 -6 6 -8q0 -14 9 -14t9 14q6 2 6 8v70z', PALE, edge) + disc(221, 122, 9, INK) + cut('M221 122V115.500M221 122h5'.replace('.500', '.5'), 1.6) + path('M214 138h14v40h-14z', INK) + cut('M221 138v26', 1.4) + disc(221, 166, 4);
    // the lemon tree, and the person who will water it
    o += path('M130 190l-4 -20h24l-4 20z', RED, `stroke="${PALE}" stroke-width="1.4"`) + cut('M138 170V136', 2.6) + disc(138, 126, 15, DEEP, `stroke="${PALE}" stroke-width="1.2"`) + strokes(26, () => { const a = between(0, 6.28); const q = between(0, 14); return `M${n(138 + Math.cos(a) * q)} ${n(126 + Math.sin(a) * q)}q3 -4 6 -2`; }, 1.4) + disc(131, 130, 3.2) + disc(146, 122, 3.2) + disc(139, 117, 3);
    o += stand(92, 194, 84, { hat: 'scarf', skirt: true, coat: PALE, hatColor: PALE, arm: [26, -52], held: path('M22 -52h18v17h-18z', PALE, `stroke="${INK}" stroke-width="1.6"`) + cut('M40 -42L54 -54', 3) + cut('M24 -52q7 -9 14 0', 1.8) });
    // those who are going
    o += stand(470, 172, 54, { hat: 'bowler', coat: PALE, held: path('M14 -24h24v18h-24z', RED, `stroke="${INK}" stroke-width="1.8"`) }) + stand(500, 172, 50, { hat: 'cloche', skirt: true, coat: PALE }) + stand(522, 172, 32, { hat: 'cap', coat: RED }) + stand(580, 164, 44, { hat: 'wide', skirt: true, coat: PALE }) + stand(604, 164, 46, { hat: 'top', coat: PALE });
    return o + rain(120);
  },
};

export const NAMES = Object.keys(SCENES);
export function engraving(name) { dice = 7; clips = 0; for (const x of name) dice = (dice * 31 + x.charCodeAt(0)) % 2147483647; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${box(0, 0, W, H, INK)}${SCENES[name]()}</svg>\n`; }

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const name of NAMES) writeFileSync(new URL(`../docs/assets/engravings/${name}.svg`, import.meta.url), engraving(name));
