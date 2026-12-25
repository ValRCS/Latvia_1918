// The rule for going on to the next chapter, and the result that is handed over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent, readData } from '../tools/content-node.mjs';
import { playEvent, playActions } from '../tools/bots.mjs';
import * as G from '../docs/js/engine/turn.js';
import { continuation, openingFrom, resultOf, validResult } from '../docs/js/engine/chapters.js';

const c = readContent();
function finish(seed, style, party = 'lzs') {
  const s = G.newGame(c, { party, seed });
  let x = 7; const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
  for (let guard = 0; s.phase !== 'over'; guard++) {
    assert.ok(guard < 300);
    if (s.phase === 'event') playEvent(s, c, style, r);
    else if (s.phase === 'act') { playActions(s, c, style, r); G.endTurn(s, c); } else G.closePaper(s, c);
  }
  return s;
}
const base = finish('chapter-base', 'sensible');
const ended = (lost, { armistice = true, id = 'amputated' } = {}) => {
  const s = structuredClone(base);
  for (const r of Object.keys(s.regions)) s.regions[r].owner = lost.includes(r) ? 'RED' : 'LV';
  s.flags.armistice = armistice; s.over = { ...s.over, id, lost: false };
  return s;
};

test('Rīga, two more regions and a ceasefire are enough to go on, and nothing less is', () => {
  assert.ok(continuation(ended([]), c).ok, 'the whole country');
  assert.ok(continuation(ended(['latgale']), c).ok, 'without Latgale');
  assert.ok(continuation(ended(['latgale', 'vidzeme']), c).ok, 'three regions with Rīga');
  assert.ok(!continuation(ended(['latgale', 'vidzeme', 'zemgale']), c).ok, 'two regions');
  assert.deepEqual(continuation(ended(['riga']), c).missing, ['Rīga']);
  assert.deepEqual(continuation(ended([], { armistice: false }), c).missing, ['a ceasefire with Soviet Russia']);
  assert.ok(!continuation(ended([], { id: 'forgotten' }), c).ok, 'a party that no longer exists');
});

test('a campaign that is still running has no result to hand on', () => {
  assert.ok(!continuation(G.newGame(c, { party: 'lzs', seed: 'x' }), c).ok);
});

test('results are complete, survive a file, and keep what the next chapter needs', () => {
  for (const [i, party] of ['lzs', 'dem', 'lsdsp'].entries()) for (const style of ['sensible', 'random']) {
    const s = finish(`result-${i}`, style, party);
    const r = JSON.parse(JSON.stringify(resultOf(s, c)));
    assert.ok(validResult(r), `${party} ${style}`);
    assert.equal(r.party, party);
    assert.equal(r.campaign, s.seed);
    for (const [id, x] of Object.entries(s.regions)) assert.equal(r.regions[id], x.owner);
    if (s.flags.treaty) assert.equal(r.date, '1920-08');
  }
});

test('campaigns finished in version 0.1 can still be handed on', () => {
  const old = ended([]);
  delete old.log; delete old.build;
  assert.ok(continuation(old, c).ok && validResult(resultOf(old, c)));
});

test('chapter 2 can begin from history in the same shape as from a campaign', () => {
  const start = readData('1920/start.json');
  const played = resultOf(base, c);
  assert.deepEqual(Object.keys(start).sort(), Object.keys(played).sort());
  for (const k of ['stats', 'rel', 'regions', 'seats', 'promises']) assert.deepEqual(Object.keys(start[k]).sort(), Object.keys(played[k]).sort(), k);
  for (const [id, option] of Object.entries(start.choices)) assert.ok(c.eventById[id]?.options.find((o) => o.id === option)?.historical, `${id}: ${option}`);
  for (const [party, office] of [['lzs', 'pm'], ['dem', 'opposition'], ['lsdsp', 'opposition']]) assert.equal(openingFrom(start, { party, office, leader: 'A' }).party, party);
});

test('damaged results are refused', () => {
  const good = resultOf(base, c);
  assert.ok(validResult(good));
  for (const bad of [null, {}, { ...good, v: 99 }, { ...good, party: 'kings' }, { ...good, regions: { riga: 'LV' } }, { ...good, stats: { men: 'many' } }, { ...good, seats: { lzs: 3 } }, { ...good, leader: 5 }]) assert.equal(validResult(bad), null);
});

test('the list of chapters leads from 1918 to 1940 without gaps', () => {
  for (const [i, x] of c.chapters.entries()) assert.equal(x.next, c.chapters[i + 1]?.id ?? null);
  assert.deepEqual(c.chapters.filter((x) => x.status === 'playable').map((x) => x.id), ['1918', '1920', '1934']);
  assert.equal(c.chapter.id, '1918');
});
