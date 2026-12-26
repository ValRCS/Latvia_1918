// The half-yearly newspaper of chapter 2. Wording comes from data/1920/news.json.
import { pick, rand } from '../rng.js';
import { label, monthKey, parseMonth } from '../calendar.js';
import { test } from './lang.js';
import { among, isOpen, onePublic } from '../press.js';

export function buildPaper(s, c, { before, season }) {
  const N = c.news;
  const items = s.notes.filter(isOpen).filter((n, i, all) => n.head && all.findIndex((x) => x.head === n.head) === i);
  if (season.empty) items.push({ kind: 'home', w: 50, ...pick(s, N.empty) });
  else if (season.prices && rand(s) < 0.7) items.push({ kind: 'home', w: 42, ...pick(s, N.prices) });
  if (s.t >= parseMonth('1930-07') && s.t < parseMonth('1933-07') && rand(s) < 0.6) items.push({ kind: 'home', w: 45, ...pick(s, N.slump) });

  const used = new Set(s.flags.usedNews ?? []);
  // A thin half-year still needs a front page. It is about how the country is doing.
  if (!items.some((n) => n.w >= 40)) {
    const open = N.front.map((x, i) => ({ x, i })).filter(({ x, i }) => !used.has(`f${i}`) && test(s, x.if));
    const dated = open.find(({ x }) => x.if?.[0] === 'date');
    if (open.length) { const { x, i } = dated ?? pick(s, open); used.add(`f${i}`); items.push({ kind: 'home', w: 40, head: x.head, body: x.body }); }
  }
  let local = N.local.filter((x, i) => !used.has(`l${i}`) && test(s, x.if));
  if (local.length < 4) {
    for (const k of [...used]) if (k.startsWith('l')) used.delete(k);
    local = N.local.filter((x) => test(s, x.if));
  }
  let need = Math.max(1, 4 - items.length);
  while (need-- > 0 && local.length) {
    const [x] = local.splice(Math.floor(rand(s) * local.length), 1);
    used.add(`l${N.local.indexOf(x)}`);
    items.push({ kind: 'local', w: 12 + rand(s) * 6, head: x.head, body: x.body });
  }
  items.sort((a, b) => b.w - a.w);

  const voices = N.voices.map((x, i) => ({ ...x, i })).filter((x) => !used.has(`v${x.i}`) && test(s, x.if));
  let voice = null;
  if (voices.length) { const v = pick(s, voices); used.add(`v${v.i}`); voice = { from: v.from, text: v.text }; }
  s.flags.usedNews = [...used];

  const months = Array.from({ length: s.span }, (_, i) => monthKey(s.t + i));
  const lead = items.shift();
  return {
    no: s.turn, date: label(s.t, s.span), place: 'RĪGA',
    lead: { head: lead.head, body: lead.body, kind: lead.kind },
    items: among(items, 5, onePublic(s)),
    cabinet: s.notes.filter((n) => n.kind === 'cabinet').map((n) => n.body),
    world: months.map((m) => N.world[m]).filter(Boolean).slice(0, 2),
    voice,
    archive: months.map((m) => ({ month: m, text: c.archive[m] })).filter((x) => x.text),
    before, after: { ...s.stats },
  };
}
