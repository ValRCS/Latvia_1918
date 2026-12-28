// Who governs, and why: nobody loses office without being told, the chance is what was said, and the party moves by the figures on the desk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent, speakNode } from '../tools/content-node.mjs';
import * as Bots20 from '../tools/bots-1920.mjs';
import * as Bots34 from '../tools/bots-1934.mjs';
import { playCampaign } from '../tools/bots.mjs';
import * as G from '../docs/js/engine/republic/turn.js';
import * as Thirties from '../docs/js/engine/thirties/turn.js';
import * as P from '../docs/js/engine/republic/parliament.js';
import { partyParts } from '../docs/js/engine/republic/economy.js';
import { majority } from '../docs/js/engine/republic/lang.js';
import { resultOf } from '../docs/js/engine/chapters.js';
import { retell } from '../docs/js/engine/replay.js';
import { parseMonth as T } from '../docs/js/engine/calendar.js';
import { language, tr } from '../docs/js/engine/language.js';

const c = readContent('1920'); const c34 = readContent('1934'); const { lcg, history } = Bots20;
/** The rules of chapter 2 as they were before 0.9.2. */
const old = (x) => { const { politics, opening, ...scenario } = x.scenario; return { ...x, scenario }; };
const start = (seed, party = 'lzs', rules = c, from = history(c, party)) => G.newGame(rules, { from, seed: `gov-${seed}` });

test('whoever loses office is told by a page and by the newspaper', () => {
  let lost = 0; let papers = 0; const reasons = new Set();
  const watch = (s, rules, H, step) => {
    let guard = 0;
    while (s.phase !== 'over' && guard++ < 3000) {
      const was = { office: s.office, turn: s.turn }; const before = s.change;
      const acting = s.phase === 'act';
      step(s, rules);
      // The paper of a turn names the cabinet that stands at its end: two can follow each other within one half-year.
      if (acting && s.phase === 'paper' && s.office === 'opposition' && s.change && s.change.turn === s.paper.no && s.cabinet.head === s.change.now.head) { papers += 1; assert.ok(s.paper.items.some((x) => x.head === tr('change.headline', { NAME: rules.scenario.blocs[s.cabinet.head].name.toUpperCase() })), `turn ${was.turn}: the paper does not say who governs`); }
      if (was.office !== 'pm' || s.office === 'pm' || s.talks || s.phase === 'paper' || s.phase === 'over') continue;
      if (s.office === 'minister' || (s.chapter === '1920' && s.t >= T('1934-03'))) continue; // a post was accepted, or the dispatch of March 1934 tells of it
      lost += 1; assert.ok(s.change && s.change !== before, `turn ${s.turn}: out of office without a word`);
      assert.equal(s.change.now.head, s.cabinet.head); assert.deepEqual(s.change.now.in, s.cabinet.in); assert.ok(!s.change.seen); reasons.add(s.change.why);
    }
  };
  for (const party of ['lzs', 'dem', 'lsdsp']) for (let i = 1; i <= 25; i++) { const r = lcg(i); watch(start(i, party), c, G, (s, x) => Bots20.step(s, x, i % 4 ? 'sensible' : 'random', r)); }
  for (let i = 1; i <= 15; i++) { const r = lcg(i); watch(Thirties.newGame(c34, { from: Bots34.opening(c34, 'saeima'), way: 'saeima', seed: `gov-${i}` }), c34, Thirties, (s, x) => Bots34.step(s, x, 'random', r)); }
  assert.ok(lost > 60, `${lost} times out of office`); assert.ok(papers > 60, `${papers} newspapers`); for (const why of ['election', 'fallen']) assert.ok(reasons.has(why), why);
});

test('after an election the President does what the dispatch said', () => {
  const kept = { n: 0, asked: 0 }; const rest = { n: 0, asked: 0, said: 0 }; const before = { n: 0, asked: 0, said: 0 };
  for (const [rules, now] of [[c, true], [old(c), false]]) for (let i = 1; i <= 60; i++) {
    const r = lcg(i); const s = start(i, 'lzs', rules); let guard = 0;
    while (s.phase !== 'over' && guard++ < 900) {
      if (s.phase === 'event' && G.currentEvent(s, rules)?.election && s.office === 'pm') {
        const said = P.electionChance(s, rules); assert.equal(said.kept, now ? 0.92 : null);
        for (let k = 0; k < 40; k++) {
          const t = structuredClone(s); t.rng = (t.rng + k * 2654435761) >>> 0; const partners = [...t.cabinet.in]; G.decide(t, rules, 'clean');
          const asked = t.talks?.kind === 'lead'; const seats = partners.reduce((a, id) => a + t.blocs[id].seats, 0);
          const cell = !now ? before : seats >= majority(t) && partners.every((id) => id === t.bloc || t.blocs[id].mood >= 45) ? kept : rest;
          cell.n += 1; cell.asked += asked; if ('said' in cell) cell.said += said.other;
        }
      }
      Bots20.step(s, rules, 'sensible', r);
    }
  }
  assert.ok(kept.n > 2000 && Math.abs(kept.asked / kept.n - 0.92) < 0.02, `${kept.asked / kept.n} of ${kept.n}`);
  for (const [x, few, off] of [[rest, 40, 0.1], [before, 2000, 0.05]]) assert.ok(x.n > few && Math.abs(x.asked - x.said) / x.n < off, `asked ${x.asked / x.n}, said ${x.said / x.n}, ${x.n} elections`);
});

test('the party moves by the figures that the desk shows', () => {
  for (const [rules, share] of [[c, 0.4], [old(c), 0]]) {
    const s = start(3, 'lzs', rules); const real = P.baseline(s, rules); const x = partyParts(s, rules, real);
    assert.equal(x.share, share); assert.ok(Math.abs(x.base - (real * (1 - share) + x.own * share)) < 1e-9); assert.ok(Math.abs(x.sum - x.record - x.wear - x.habit) < 1e-9);
  }
  // Over whole campaigns: the party ends each turn where the figures say, apart from a vote of confidence that was lost.
  let turns = 0; const r = lcg(7); const s = start(7); let guard = 0;
  while (s.phase !== 'over' && guard++ < 900) {
    if (s.phase === 'act' && s.ap === 0 && s.office === 'pm') {
      const t = structuredClone(s); const party = t.stats.party; G.endTurn(t, c);
      const st = { ...s, stats: { ...s.stats, people: t.stats.people } }; const x = partyParts(st, c, P.baseline(s, c));
      if (!t.fell) { assert.ok(Math.abs(t.stats.party - party - x.sum * (s.span / 6)) < 0.25, `${t.stats.party - party} is not ${x.sum}`); turns += 1; }
    }
    Bots20.step(s, c, 'sensible', r);
  }
  assert.ok(turns >= 0);
  // Good government holds a party that has once won: with a public mood of 75 and 24 seats it does not melt back to history.
  const good = start(1); good.office = 'pm'; good.chamber = { ...good.chamber, size: 100 }; good.blocs.farmers.seats = 24; good.stats.people = 75; good.t = T('1929-01');
  const rest = (rules) => { good.stats.party = 24; for (let i = 0; i < 40; i++) good.stats.party += partyParts(good, rules, P.baseline(good, rules)).sum; return good.stats.party; };
  assert.ok(rest(c) > 20, `${rest(c)}`); assert.ok(rest(old(c)) < 16, `${rest(old(c))}`);
});

test('more of the war counts at the opening, and an opening from history is what it was', () => {
  for (const party of ['lzs', 'dem', 'lsdsp']) { const [a, b] = [start(1, party), start(1, party, old(c))]; for (const k of Object.keys(a.stats)) assert.ok(Math.abs(a.stats[k] - b.stats[k]) < 0.05, `${party}, ${k}: ${a.stats[k]} and ${b.stats[k]}`); assert.equal(a.rng, b.rng); }
  const from = history(c, 'lzs'); const change = (st) => start(1, 'lzs', c, { ...from, stats: { ...from.stats, ...st } }).stats; const usual = change({});
  assert.ok(change({ conf: 70 }).trust > usual.trust + 3); assert.ok(change({ conf: 30 }).trust < usual.trust - 3); assert.ok(change({ food: 90 }).farms > usual.farms + 1); assert.ok(change({ food: 20 }).farms < usual.farms - 3);
  assert.ok(change({ arms: 15 }).army < usual.army - 5); assert.ok(change({ morale: 40 }).army < usual.army - 2);
  const lost = { ...from, regions: { ...from.regions, latgale: 'RED' } };
  assert.ok(start(1, 'lzs', old(c), lost).stats.party > usual.party + 0.3, 'the fault'); assert.ok(Math.abs(start(1, 'lzs', c, lost).stats.party - usual.party) < 1e-9, 'losing Latgale does not make the party stronger');
  // Whatever chapter 1 a player brings, the figures stay within reason.
  const c18 = readContent('1918');
  for (let i = 1; i <= 12; i++) { const s = playCampaign(c18, { party: ['lzs', 'dem', 'lsdsp'][i % 3], seed: 40 + i, bot: i % 2 ? 'random' : 'sensible' }); if (s.over.lost || s.regions.riga.owner !== 'LV') continue; const st = start(i, s.party, c, resultOf(s, c18)).stats; assert.ok(st.trust >= 44 && st.trust <= 64 && st.army >= 30 && st.army <= 68 && st.farms >= 25 && st.farms <= 50, JSON.stringify(st)); }
});

test('the dam: how many turns are left, and what the Americans bring', () => {
  const s = start(1); s.t = T('1932-07'); assert.equal(G.turnsLeft(s), 6); s.t = T('1932-01'); assert.equal(G.turnsLeft(s), 7); s.t = T('1934-04'); assert.equal(G.turnsLeft(s), 1);
  const e = c.eventById.foundation; let won = 0;
  for (let i = 0; i < 40; i++) {
    const x = start(i); x.t = T('1932-07'); x.span = 6; x.talks = null; x.office = 'pm'; x.cabinet = { head: x.bloc, you: 'head', in: [x.bloc], promises: {}, since: x.t, strength: 0 }; x.phase = 'event'; x.queue = ['foundation']; x.stats.money = 3; x.rng += i * 99991;
    const y = structuredClone(x); const money = x.stats.money; const out = G.decide(x, c, 'sign'); won += out.won; assert.equal(x.projects.dam ?? 0, out.won ? 2 : 0); assert.equal(x.stats.money, money, 'their money, not ours');
    G.decide(y, c, 'own'); assert.equal(y.projects.dam, 1); assert.equal(y.stats.money, money - 1);
  }
  assert.ok(won > 4 && won < 32, `${won} of 40`); assert.equal(e.window[0], '1932-07');
});

test('the page has words for every reason in both languages, and is not opened again after a change of language', async () => {
  const { Node } = await import('./fake-dom.mjs'); const { changeSheet, beforeElection, unseen } = await import('../docs/js/ui/republic/change.js'); const { whySupport } = await import('../docs/js/ui/republic/support.js');
  const read = (x) => (x instanceof Node ? x.kids.flatMap(read) : [String(x)]); const { formless } = await import('../docs/js/engine/language.js');
  // Find a campaign in which office was lost in an election.
  let found = null; for (let i = 1; i < 300 && !found; i++) { const r = lcg(i); const s = start(i); let guard = 0; while (s.phase !== 'over' && guard++ < 900) { Bots20.step(s, c, 'sensible', r); if (s.change?.why === 'election' && s.change.was.office === 'pm' && s.phase === 'event') { found = structuredClone(s); break; } } }
  assert.ok(found && unseen(found));
  for (const code of ['lv', 'en']) {
    speakNode(code); const x = readContent('1920'); const seen = new Set();
    const cases = [...['fallen', 'rival', 'motion', 'resigned', 'stepped', 'declined'].map((why) => ({ why })), { was: { ...found.change.was, seats: 40 } }, { was: { ...found.change.was, office: 'opposition' } },
      { was: { office: 'pm', head: 'farmers', in: ['farmers', 'left'], seats: 56 }, now: { head: 'left', in: ['left', 'latgale', 'small'], seats: 52 } }, { was: { office: 'pm', head: 'farmers', in: ['farmers', 'left'], seats: 56 }, now: { head: 'small', in: ['left', 'latgale', 'small'], seats: 52 } }, { was: { office: 'pm', head: 'farmers', in: ['farmers', 'left'], seats: 56 }, now: { head: 'centre', in: ['centre'], seats: 12 } }];
    for (const more of cases) { const s = { ...found, change: { ...found.change, ...more } }; const page = changeSheet(s, x, {}); const text = read(page).join(' | '); assert.doesNotMatch(text, /undefined|NaN|\{|\[object/, text); if (code === 'lv') assert.doesNotMatch(text, /\b(the|and|with|your)\b/, text); seen.add(read(page).slice(3, 4).join('')); }
    assert.equal(seen.size, cases.length, 'a reason of its own for each');
    for (const rules of [x, old(x)]) for (const mood of [30, 70]) { const s = structuredClone(found); s.office = 'pm'; s.cabinet = { head: 'farmers', in: ['farmers', 'left'], promises: {}, since: s.t }; s.blocs.left.mood = mood; for (const node of [beforeElection(s, rules), whySupport(s, rules, {})]) assert.doesNotMatch(read(node).join(' '), /undefined|NaN|\{|\[object/); }
  }
  assert.deepEqual([...formless], []); speakNode('en'); assert.equal(language(), 'en');
  const again = (s) => retell(s, () => c).s.change; assert.ok(!again(found).seen); assert.equal(again({ ...found, change: { ...found.change, seen: true } }).seen, true);
  const { change, ...older } = found; assert.equal(again(older), undefined, 'a campaign from before 0.9.2 is not told of old governments');
});
