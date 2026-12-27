// The page that Moscow would write about Latvia: every reason with its weight, and what comes out.
import { h } from '../dom.js';
import { armyCounts, comeChance, linesCount, nextTest, parts, totals } from '../../engine/thirties/sum.js';
import { sight, spread } from '../../engine/thirties/reports.js';
import { chanceText, span, speaker } from './words.js';
import { parseMonth } from '../../engine/calendar.js';
import { percentSign } from '../../engine/language.js';

export const VISIBLE_FROM = parseMonth('1938-07');
/** Not while they are coming: then it has been added up. */
export const sumIsOpen = (s) => s.t >= VISIBLE_FROM && !s.war && !s.flags.fallen && s.flags.june !== 'come';
export const moscowSpread = (s, c, when = nextTest(s)) => spread(s, c, (v) => comeChance(v, c, when));

/** The two totals, as far as the reports allow: [draws, costs], each [lowest, highest]. */
export function bothSides(s, c, when = nextTest(s)) {
  const [a, b] = [sight(s, c, 'lo'), sight(s, c, 'hi')].map((v) => totals(v, c, when));
  return [0, 1].map((i) => [Math.min(a[i], b[i]), Math.max(a[i], b[i])]);
}

/** Each line at the lowest and the highest that the reports allow. */
function lines(s, c, when) {
  const [a, b] = [sight(s, c, 'lo'), sight(s, c, 'hi')].map((v) => parts(v, c, when));
  const join = (x, y) => [...new Set([...x, ...y].map(([id]) => id))].map((id) => { const p = x.find((r) => r[0] === id)?.[1] ?? 0; const q = y.find((r) => r[0] === id)?.[1] ?? 0; return [id, Math.min(p, q), Math.max(p, q)]; });
  return { draws: join(a.draws, b.draws), costs: join(a.costs, b.costs) };
}

export function sumPage(s, c, link) {
  const t = speaker(c); const when = nextTest(s);
  const { draws, costs } = lines(s, c, when);
  const [lo, hi] = moscowSpread(s, c, when);
  const [[dl, dh], [cl, ch]] = bothSides(s, c, when);
  const most = Math.max(dh, ch, 1);
  const column = (title, rows, kind, a, b) => h('div', { class: `sum-${kind}` }, h('h4', {}, title),
    h('dl', { class: 'ledger' }, rows.map(([id, x, y]) => [h('dt', {}, t(`sum.${id.replace('.', '_')}`)), h('dd', {}, span(x, y))]), h('dt', {}, h('b', {}, t('sum.total'))), h('dd', {}, span(a, b))),
    h('div', { class: 'sum-bar' }, h('i', { style: { width: `${(((a + b) / 2) / most) * 100}%` } })));
  const [x1, x2] = spread(s, c, (v) => (v.stats.army ? armyCounts(v, c) / v.stats.army : 0));
  const share = percentSign(span(x1 * 100, x2 * 100));
  const after = s.flags.peace && s.t < parseMonth('1940-06'); // a war has been fought, and the summer is still to come
  return h('section', { class: 'sum' }, h('h2', {}, t('sum.title')), h('p', { class: 'sum-test' }, t(`sum.test.${after ? 'peace' : when}`)), h('p', { class: 'lede' }, t('sum.lede')),
    after && h('p', {}, t('sum.peace')),
    h('p', { class: `sum-chance ${hi < 0.35 ? 'good' : lo > 0.65 ? 'bad' : 'warn'}` }, t(`sum.${when}`, { p: chanceText(lo, hi) })),
    h('div', { class: 'sum-columns' }, column(t('sum.draws'), draws, 'draws', dl, dh), column(t('sum.costs'), costs, 'costs', cl, ch)),
    h('p', { class: 'small' }, t('sum.tip', { multiple: x2 < 0.5 ? t('sum.half') : x1 >= 1 ? t('sum.full') : t('sum.less', { x: share }) })),
    linesCount(s, c) < s.stats.lines && h('p', { class: 'small' }, t('sum.west'), ' ', link(t('tabs.projects'), 'projects')),
    s.way === 'leader' && h('p', { class: 'small' }, t('sum.range')));
}
