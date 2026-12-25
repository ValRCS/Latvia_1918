// The newspaper of chapter 3. What may be printed depends on who is reading over the editor's shoulder.
import { pick, rand } from '../rng.js';
import { label, monthKey } from '../calendar.js';
import { test } from './lang.js';
import { report } from './reports.js';

export function buildPaper(s, c, { before, season, battles }) {
  const N = c.news; const F = s.flags;
  // When the state has fallen, only what was really announced is printed. The rest is nobody’s business.
  const items = s.notes.filter((n) => n.head && (!F.fallen || n.w >= 60));
  for (const b of battles) {
    const t = pick(s, N.battles[b.held ? 'held' : 'lost']); const r = c.regions[b.region];
    const put = (x) => x.replaceAll('{REGION}', r.name.toUpperCase()).replaceAll('{region}', r.name).replaceAll('{TOWN}', r.town.toUpperCase()).replaceAll('{town}', r.town).replaceAll('{dead}', String(Math.round(b.dead * 10) * 100));
    items.push({ kind: 'war', w: (b.held ? 86 : 90) + (b.region === 'riga' ? 8 : 0), head: put(t.head), body: put(t.body) });
  }
  if (season.empty && !F.fallen) items.push({ kind: 'home', w: 50, ...pick(s, N.empty) });
  if (season.came > 0.5) items.push({ kind: 'home', w: 46, ...pick(s, N.guns.came) });
  if (season.lost > 0.5) items.push({ kind: 'home', w: 56, ...pick(s, N.guns.lost) });

  const used = new Set(F.usedNews ?? []);
  const fresh = (list) => list.filter((x) => !used.has(x.id) && test(s, x.if));
  const take = (list) => { const x = pick(s, list); used.add(x.id); return x; };
  if (!F.fallen && !items.some((n) => n.w >= 40)) {
    const open = fresh(N.front);
    if (open.length) { const x = take(open); items.push({ kind: 'home', w: 40, head: x.head, body: x.body }); }
  }
  // In war, and at the end, nobody writes about cows.
  let local = F.fallen || s.war ? [] : fresh(N.local);
  if (!F.fallen && !s.war && local.length < 4) { for (const x of N.local) used.delete(x.id); local = fresh(N.local); }
  let need = Math.max(1, 5 - items.length);
  while (need-- > 0 && local.length) {
    const [x] = local.splice(Math.floor(rand(s) * local.length), 1);
    used.add(x.id);
    items.push({ kind: 'local', w: 12 + rand(s) * 6, head: x.head, body: x.body });
  }
  if (!items.length) items.push({ kind: 'home', w: 1, ...N.blank });
  items.sort((a, b) => b.w - a.w);

  let voice = null;
  const voices = F.fallen ? [] : fresh(N.voices);
  if (voices.length) { const v = take(voices); voice = { from: v.from, text: v.text }; }
  F.usedNews = [...used];

  const months = Array.from({ length: s.span }, (_, i) => monthKey(s.t + i));
  const lead = items.shift();
  const seen = (k) => { const r = report(s, c, k); return [r.lo, r.hi]; };
  return {
    no: s.turn, date: label(s.t, s.span), place: 'RĪGA', bare: !!F.fallen,
    lead: { head: lead.head, body: lead.body, kind: lead.kind },
    items: items.slice(0, 5).map(({ head, body, kind }) => ({ head, body, kind })),
    cabinet: s.notes.filter((n) => n.kind === 'cabinet').map((n) => n.body),
    world: months.map((m) => N.world[m]).filter(Boolean).slice(0, 2),
    voice,
    archive: months.map((m) => ({ month: m, text: c.archive[m] })).filter((x) => x.text),
    before, after: { ...s.stats }, told: s.way === 'leader' ? { people: seen('people'), army: seen('army') } : null,
  };
}
