// The half-yearly newspaper of chapter 2. Wording comes from data/lang/en/1920/news.json.
import { ownDice, pick, rand } from '../rng.js';
import { label, monthKey, parseMonth } from '../calendar.js';
import { test } from './lang.js';
import { governs } from './parliament.js';
import { among, backPage, isOpen, onePublic } from '../press.js';

export function buildPaper(s, c, { before, season }) {
  const N = c.news;
  const d = ownDice(s, 'paper');
  const items = s.notes.filter(isOpen).filter((n, i, all) => n.head && all.findIndex((x) => x.head === n.head) === i);
  if (season.empty) items.push({ kind: 'home', w: 50, ...pick(d, N.empty) });
  else if (season.prices && rand(d) < 0.7) items.push({ kind: 'home', w: 42, ...pick(d, N.prices) });
  if (s.t >= parseMonth('1930-07') && s.t < parseMonth('1933-07') && rand(d) < 0.6) items.push({ kind: 'home', w: 45, ...pick(d, N.slump) });

  const used = new Set(s.flags.usedNews ?? []);
  // A thin half-year still needs a front page. It is about how the country is doing.
  if (!items.some((n) => n.w >= 40)) {
    const open = N.front.filter((x) => !used.has(x.id) && test(s, x.if));
    const dated = open.find((x) => x.if?.[0] === 'date');
    if (open.length) { const x = dated ?? pick(d, open); used.add(x.id); items.push({ kind: 'home', w: 40, head: x.head, body: x.body }); }
  }
  let local = N.local.filter((x) => !used.has(x.id) && test(s, x.if));
  if (local.length < 4) {
    for (const k of [...used]) if (k.startsWith('l')) used.delete(k);
    local = N.local.filter((x) => test(s, x.if));
  }
  let need = Math.max(1, 4 - items.length);
  while (need-- > 0 && local.length) {
    const [x] = local.splice(Math.floor(rand(d) * local.length), 1);
    used.add(x.id);
    items.push({ kind: 'local', w: 12 + rand(d) * 6, head: x.head, body: x.body });
  }
  items.sort((a, b) => b.w - a.w);

  const voices = N.voices.filter((x) => !used.has(x.id) && test(s, x.if));
  let voice = null;
  if (voices.length) { const v = pick(d, voices); used.add(v.id); voice = { from: v.from, text: v.text }; }
  s.flags.usedNews = [...used];

  const months = Array.from({ length: s.span }, (_, i) => monthKey(s.t + i));
  const lead = items.shift(); const cabinet = governs(s, c);
  return {
    no: s.turn, date: label(s.t, s.span), place: 'RĪGA',
    lead: { head: lead.head, body: lead.body, kind: lead.kind },
    items: [cabinet, ...among(items, 5, onePublic(s))].filter(Boolean),
    cabinet: s.notes.filter((n) => n.kind === 'cabinet').map((n) => n.body),
    world: months.map((m) => N.world[m]).filter(Boolean).slice(0, 2),
    voice, ...backPage(s, N, test),
    archive: months.map((m) => ({ month: m, text: c.archive[m] })).filter((x) => x.text),
    before, after: { ...s.stats },
  };
}
