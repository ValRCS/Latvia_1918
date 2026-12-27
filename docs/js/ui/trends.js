// How it has gone: a small line for each figure, from the first turn until now. Everything needed is in s.history.
import { h, svg } from './dom.js';
import { decimal, tr } from '../engine/language.js';

const W = 320; const H = 34;
/** The least that the scale of a line covers, so that a change of two points does not look like a landslide. */
const LEAST = 24;

/**
 * rows: [{ name, key }], or [{ name, of: (turn) => [low, high] }] for a figure that is only known roughly.
 * w: { title, pm, minister } and, if something is marked on the time axis, mark: { at: month, text }.
 */
export function trends(s, rows, w, { print = false } = {}) {
  const past = s.history.filter((x) => x.stats);
  if (past.length < 3) return null;
  const over = s.phase === 'over';
  const from = past[0].t; const to = past.at(-1).t + past.at(-1).span + (over ? 0 : 1);
  const x = (t) => ((t - from) / (to - from)) * W;
  const turns = over ? past : [...past, { t: s.t, span: 1, office: s.office }];
  const seen = new Set(turns.map((k) => k.office));
  // Turns in the same office are one band, so that no seams show between them.
  const bands = turns.reduce((all, k) => { const b = all.at(-1); if (b?.office === k.office) b.end = k.t + k.span; else all.push({ office: k.office, t: k.t, end: k.t + k.span }); return all; }, []).filter((b) => w[b.office]);
  const mark = w.mark && w.mark.at > from && w.mark.at < to ? w.mark : null;
  const f = (v) => v.toFixed(1);
  const row = ({ name, key, of, digits = 0 }) => {
    const pts = past.filter((k) => !of || of(k)).map((k) => { const v = of ? of(k) : k.stats[key]; const [lo, hi] = Array.isArray(v) ? v : [v, v]; return { t: k.t + k.span, lo, hi }; });
    if (pts.length < 3) return null;
    if (!over && !of) pts.push({ t: to, lo: s.stats[key], hi: s.stats[key] });
    const last = pts.at(-1); const all = pts.flatMap((p) => [p.lo, p.hi]); let low = Math.min(...all); let high = Math.max(...all);
    const spare = Math.max(0, LEAST * (digits ? 0.25 : 1) - (high - low)) / 2; low -= spare; high += spare;
    const y = (v) => H - 4 - ((v - low) / (high - low || 1)) * (H - 8);
    const say = (p) => (p.lo === p.hi ? decimal(p.lo, digits) : `${Math.round(p.lo)}–${Math.round(p.hi)}`);
    const line = (k) => pts.map((p) => `${f(x(p.t))} ${f(y(p[k]))}`);
    return h('li', {}, h('span', {}, name),
      svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': tr('trends.atFirstNowLowest', { name, say: say(pts[0]), say2: say(last), n: decimal(Math.min(...all), digits), n2: decimal(Math.max(...all), digits) }) },
        bands.map((b) => svg('rect', { x: f(x(b.t)), width: f(x(Math.min(b.end, to)) - x(b.t)), height: H, class: `in-${b.office}` })),
        mark && svg('path', { d: `M${f(x(mark.at))} 0V${H}`, class: 'mark' }),
        of ? svg('polygon', { points: [...line('hi'), ...line('lo').reverse()].join(' '), class: 'range' }) : svg('polyline', { points: line('lo').join(' '), class: 'line' })),
      h('b', {}, say(last)));
  };
  const key = [['pm', 'in-pm'], ['minister', 'in-minister']].filter(([o]) => seen.has(o) && w[o]).map(([o, k]) => h('li', { class: k }, w[o]));
  return h('section', { class: `trends ${print ? 'print' : ''}` }, h('h3', {}, w.title), h('ul', { class: 'trend' }, rows.map(row)),
    h('ul', { class: 'trend-key' }, key, mark && h('li', { class: 'at-mark' }, mark.text)));
}
