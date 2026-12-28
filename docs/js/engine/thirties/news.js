// The newspaper of chapter 3. What may be printed depends on who is reading over the editor's shoulder.
import { ownDice, pick, rand } from '../rng.js';
import { label, monthKey } from '../calendar.js';
import { test } from './lang.js';
import { governs } from '../republic/parliament.js';
import { report } from './reports.js';
import { among, backPage, isOpen, onePublic } from '../press.js';
import { fillAll } from '../language.js';

/** The most stories in one number, without the leading article. */
const MOST = 5;

export function buildPaper(s, c, { before, season, battles }) {
  const N = c.news; const F = s.flags;
  const d = ownDice(s, 'paper');
  // Nothing is printed twice within two years. If there is nothing new, the newspaper is shorter.
  const printed = F.printed ??= Object.fromEntries((F.usedNews ?? []).map((id) => [id, s.t]));
  delete F.usedNews; // as versions before 0.5.2 kept it
  const allowed = (list) => list.filter((x) => test(s, x.if));
  const fresh = (list) => allowed(list).filter((x) => s.t - (printed[x.id] ?? -99) >= 24);
  const take = (list) => { const x = pick(d, list); printed[x.id] = s.t; return x; };
  /** Something has to be said about every battle, but not the same thing twice in one number. */
  const saidNow = new Set();
  const tell = (list) => { const open = fresh(list); const rest = allowed(list).filter((x) => !saidNow.has(x.id)); const x = take(open.length ? open : rest.length ? rest : allowed(list)); saidNow.add(x.id); return x; };

  const lastNumber = !!F.fallen; const inWar = !!s.war || battles.length > 0;
  // When the state has fallen, only what was really announced is printed. The rest is nobody’s business.
  // When Rīga has been taken in a war, the last number has room for nothing but that.
  const items = lastNumber && battles.length ? [] : s.notes.filter(isOpen).filter((n, i, all) => n.head && (!lastNumber || n.w >= 60) && all.findIndex((x) => x.head === n.head) === i);
  // In June 1940 one place can be fought over twice in a month. The newspaper knows how it ended.
  const fought = battles.filter((b, i) => battles.findLastIndex((x) => x.region === b.region) === i).map((b) => ({ ...b, dead: battles.filter((x) => x.region === b.region).reduce((a, x) => a + x.dead, 0) }));
  for (const b of fought) {
    const r = c.regions[b.region]; const all = N.battles[b.held ? 'held' : 'lost'];
    const t = tell(all.filter((x) => (b.region === 'riga' ? x.riga : !x.riga)));
    const said = fillAll({ head: t.head, body: t.body }, { REGION: r.name.toUpperCase(), region: r.name, TOWN: r.town.toUpperCase(), town: r.town, dead: Math.round(b.dead * 10) * 100 });
    items.push({ kind: 'war', w: (b.held ? 86 : 90) + (b.region === 'riga' ? 8 : 0), ...said });
  }
  if (!lastNumber) {
    // An empty reserve is news once a year. The Finance Minister mentions it more often.
    if (season.empty && s.t - (F.emptyAt ?? -99) >= 12) { F.emptyAt = s.t; items.push({ kind: 'home', w: 50, ...tell(N.empty) }); }
    if (season.came > 0.5) items.push({ kind: 'home', w: 46, ...tell(N.guns.came) });
    if (season.lost > 0.5) items.push({ kind: 'home', w: 56, ...tell(N.guns.lost) });
    // The neighbours in the same war, the day on which it ends, and the day on which two of them are no longer there.
    const next = fresh(N.neighbours);
    if (next.length) { const x = take(next); items.push({ kind: 'abroad', w: x.w ?? 74, head: x.head, body: x.body }); }
    if (!items.some((n) => n.w >= 40)) {
      const open = fresh(N.front);
      if (open.length) { const x = take(open); items.push({ kind: 'home', w: 40, head: x.head, body: x.body }); }
    }
    // In war, and in the month of a peace, nobody writes about cows. There are other small stories then.
    const small = fresh(inWar || test(s, ['signed', '==', true]) ? N.wartime : N.local);
    let need = Math.max(1, (s.span >= 3 ? 5 : 4) - items.length);
    while (need-- > 0 && small.length) {
      const [x] = small.splice(Math.floor(rand(d) * small.length), 1);
      printed[x.id] = s.t;
      items.push({ kind: 'local', w: 12 + rand(d) * 6, head: x.head, body: x.body });
    }
  }
  if (!items.length) items.push({ kind: 'home', w: 1, ...N.blank });
  items.sort((a, b) => b.w - a.w);

  let voice = null;
  const voices = lastNumber ? [] : fresh(N.voices);
  if (voices.length) { const v = take(voices); voice = { from: v.from, text: v.text }; }

  const months = Array.from({ length: s.span }, (_, i) => monthKey(s.t + i));
  const lead = items.shift(); const cabinet = lastNumber || s.way !== 'saeima' ? null : governs(s, c);
  const seen = (k) => { const r = report(s, c, k); return [r.lo, r.hi]; };
  const plain = ({ head, body, kind }) => ({ head, body, kind });
  return {
    no: s.turn, date: label(s.t, s.span), place: 'RĪGA', bare: lastNumber, ...(inWar && !lastNumber ? { tagline: N.warTagline } : {}),
    lead: plain(lead), items: [cabinet, ...among(items, MOST, onePublic(s, { war: inWar, last: lastNumber }))].filter(Boolean),
    cabinet: s.notes.filter((n) => n.kind === 'cabinet').map((n) => n.body),
    world: months.map((m) => N.world[m]).filter(Boolean).slice(0, 2),
    voice, ...(lastNumber ? {} : backPage(s, N, test)),
    archive: months.map((m) => ({ month: m, text: c.archive[m] })).filter((x) => x.text),
    before, after: { ...s.stats }, told: s.way === 'leader' ? { people: seen('people'), army: seen('army') } : null,
  };
}
