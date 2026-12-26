// The monthly newspaper of chapter 1. Wording comes from data/lang/en/1918/news.json; this file chooses and arranges it.

import { ownDice, pick, rand } from './rng.js';
import { label, monthKey, yearOf, monthOf } from './calendar.js';
import { test, heldBy } from './dsl.js';
import { among, backPage, isOpen, onePublic } from './press.js';

const fill = (text, map) => text.replace(/\{(\w+)\}/g, (m, k) => map[k] ?? m);
const round = (men) => (men * 1000 < 60 ? 'a few dozen' : men < 1 ? `some ${Math.round(men * 20) * 50}` : `about ${(Math.round(men * 10) * 100).toLocaleString('en-GB')}`);

function battleItem(d, c, r) {
  const N = c.news.battles;
  const region = c.regions[r.region];
  const key = r.type === 'lost' ? (r.walkover ? 'walkover' : 'lost') : r.type;
  const table = N[key];
  const specific = table[`${r.side}.${r.region}`] ?? table[r.side] ?? table.any;
  const t = pick(d, specific);
  const map = { region: region.name, town: region.town, TOWN: region.town.toUpperCase(), REGION: region.name.toUpperCase(), side: c.sides[r.side].plural, Side: c.sides[r.side].plural.replace(/^the /, 'The '), lost: round(r.casualties ?? 0) };
  let body = fill(t.body, map);
  if (r.type === 'gained') {
    const who = r.to === 'GER' ? N.flags.GER : r.to === 'EST' ? N.flags.EST : r.mine && r.polish ? N.flags.polish : r.mine && r.estonian ? N.flags.withEstonians : r.mine ? N.flags.LV : r.estonian ? N.flags.north : '';
    body = `${body} ${fill(who, map)}`.trim();
  }
  if (r.casualties > 0.02 && ['held', 'lost', 'repulsed', 'gained'].includes(r.type)) body += ` Our losses: ${round(r.casualties)} killed, wounded and missing.`;
  const weight = { lost: 88, held: 74, gained: 90, repulsed: 66, walkover: 76 }[key] + (r.region === 'riga' ? 9 : 0);
  return { w: weight, kind: 'war', head: fill(t.head, map), body };
}

export function buildPaper(s, c, { reports, bad, moved, politics, before }) {
  const N = c.news;
  const d = ownDice(s, 'paper');
  const items = s.notes.filter(isOpen).filter((n) => n.head);
  for (const r of reports) items.push(battleItem(d, c, r));

  if (politics?.type && N.politics[politics.type]) items.push({ kind: 'politics', w: 82, ...pick(d, N.politics[politics.type]) });
  else if (politics?.warning) items.push({ kind: 'politics', w: 52, ...pick(d, N.politics.warning) });
  if (moved) {
    const m = N.seat[moved.to];
    if (m) items.push({ kind: 'politics', w: moved.to === 'riga' ? 78 : 70, ...m });
  }
  if (bad.famine) items.push({ kind: 'home', w: 72, ...pick(d, N.famine) });
  else if (bad.hungry) items.push({ kind: 'home', w: 54, ...pick(d, N.hungry) });
  if (bad.unpaid) items.push({ kind: 'home', w: 56, ...pick(d, N.unpaid) });

  // Quiet-page fillers so that the paper is never empty.
  const used = new Set(s.flags.usedNews ?? []);
  let local = N.local.filter((x) => !used.has(x.id) && test(s, x.if));
  if (local.length < 4) {
    for (const k of [...used]) if (k.startsWith('l')) used.delete(k);
    local = N.local.filter((x) => test(s, x.if));
  }
  let need = Math.max(1, 5 - items.length);
  while (need-- > 0 && local.length) {
    const i = Math.floor(rand(d) * local.length);
    const [x] = local.splice(i, 1);
    used.add(x.id);
    items.push({ kind: 'local', w: 12 + rand(d) * 6, head: x.head, body: x.body });
  }
  items.sort((a, b) => b.w - a.w);

  const voices = N.voices.filter((x) => !used.has(x.id) && test(s, x.if));
  let voice = null;
  if (voices.length) { const v = pick(d, voices); used.add(v.id); voice = { from: v.from, text: v.text }; }
  s.flags.usedNews = [...used];

  const months = Array.from({ length: s.span }, (_, i) => monthKey(s.t + i));
  const lead = items.shift();
  return {
    no: s.turn,
    date: label(s.t, s.span),
    year: yearOf(s.t) - 1917,
    month: monthOf(s.t),
    place: c.seats[s.seat].dateline,
    lead: { head: lead.head, body: lead.body, kind: lead.kind },
    items: among(items, 5, onePublic(s)),
    cabinet: s.notes.filter((n) => n.kind === 'cabinet').map((n) => n.body),
    world: months.map((m) => N.world[m]).filter(Boolean).slice(0, 2),
    voice, ...backPage(s, N, test),
    archive: months.map((m) => ({ month: m, text: c.archive[m] })).filter((x) => x.text),
    before,
    after: { ...s.stats },
    held: heldBy(s, 'LV').length,
  };
}
