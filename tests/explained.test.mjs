// What the desk explains is what the engine does: the odds, where the army stands, what came over from the last chapter, what a project is good for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import * as Bots from '../tools/bots.mjs';
import * as Bots20 from '../tools/bots-1920.mjs';
import { lcg } from '../tools/bots-1920.mjs';
import * as War from '../docs/js/engine/turn.js';
import * as Republic from '../docs/js/engine/republic/turn.js';
import * as Thirties from '../docs/js/engine/thirties/turn.js';
import { allocation, armyPower, attackChance, holdOdds, holdParts, occupierStrength, offenceParts, offensiveOdds, posts, reachable, winChance } from '../docs/js/engine/war.js';
import { resultOf } from '../docs/js/engine/chapters.js';
import { resultOf1920 } from '../docs/js/engine/republic/endings.js';
import { wayOf } from '../docs/js/engine/thirties/start.js';
import { broughtOver, handover } from '../docs/js/engine/handover.js';
import { useful } from '../docs/js/engine/useful.js';

const c18 = readContent('1918'); const c20 = readContent('1920'); const c34 = readContent('1934');
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} is not ${b}`);
/** Every state in which the player has decisions to take, over some campaigns. */
function* desks() {
  for (const bot of ['sensible', 'random']) for (let seed = 1; seed <= 8; seed++) {
    const r = lcg(seed); const s = War.newGame(c18, { party: 'lzs', seed: `why-${seed}` });
    while (s.phase !== 'over') {
      if (s.phase === 'event') Bots.playEvent(s, c18, bot, r); else if (s.phase === 'paper') War.closePaper(s, c18);
      else { yield s; Bots.playActions(s, c18, bot, r); yield s; War.endTurn(s, c18); }
    }
  }
}

test('the parts of the odds add up to the odds of the dice', () => {
  let attacks = 0; let holds = 0;
  for (const s of desks()) for (const r of Object.keys(c18.regions)) {
    if (reachable(s, c18, r)) {
      const x = offenceParts(s, c18, r); attacks += 1;
      near(x.odds, offensiveOdds(s, c18, r), 'odds'); near(x.odds, attackChance(c18, x.ours, x.theirs), 'odds from the two sides');
      near(x.army, x.sent + x.away.reduce((a, k) => a + k.x, 0), 'the army, sent or not'); near(x.ours, x.own + x.others.reduce((a, k) => a + k.x, 0), 'our side');
      near(x.theirs, occupierStrength(s, c18, r), 'their side'); near(x.theirs, x.foe.there + x.foe.reserves + x.foe.trenches, 'their parts');
      assert.ok(Math.abs(x.sent + x.steps.reduce((a, k) => a + k.x, 0) - x.own) < 0.3, 'the steps lead from what is sent to what fights');
    }
    if (s.regions[r].owner === 'LV') {
      const x = holdParts(s, c18, r); holds += x.length;
      near(x.reduce((p, k) => p * k.odds, 1), holdOdds(s, c18, r), 'the odds of holding'); for (const k of x) near(k.odds, 1 - winChance(k.theirs, k.ours), 'one side');
    }
  }
  assert.ok(attacks > 200 && holds > 50, `${attacks} attacks and ${holds} attacks on us`);
});

test('the list of fronts holds the whole army, once', () => {
  let lists = 0; let offensives = 0;
  for (const s of desks()) {
    const x = posts(s, c18); if (!x.length) continue;
    lists += 1; near(x.reduce((a, k) => a + k.x, 0), armyPower(s), 'the whole army');
    assert.deepEqual(x.map((k) => k.region).sort(), Object.keys(allocation(s, c18)).sort());
    for (const k of x) { near(k.odds, k.kind === 'attack' ? offensiveOdds(s, c18, k.region) : holdOdds(s, c18, k.region), k.region); if (k.kind === 'attack') offensives += 1; if (k.before) assert.ok(k.before > k.x); }
  }
  assert.ok(lists > 100 && offensives > 10, `${lists} lists, ${offensives} with an offensive`);
});

test('without the new weights, the old rules give the old odds', () => {
  const old = { scenario: { tables: {} } };
  for (const [a, d] of [[5, 10], [10, 10], [12, 14], [30, 5]]) assert.equal(attackChance(old, a, d), winChance(a, d));
  assert.ok(attackChance(c18, 9, 14) > winChance(9, 14), 'a weaker attack is not hopeless any more'); near(attackChance(c18, 10, 10), 0.5, 'even'); near(winChance(10, 10), 0.5, 'even');
});

test('the page between chapters shows the opening that the campaign really had', () => {
  for (const [party, seed] of [['lzs', 1], ['dem', 2], ['lsdsp', 3], ['lzs', 4]]) {
    const first = Bots.playCampaign(c18, { party, seed }); if (first.over.lost) continue;
    const from = resultOf(first, c18); const s = Republic.newGame(c20, { from, seed: `next-${seed}` }); const opening = structuredClone(s);
    const x = handover(s, c20); assert.ok(x);
    assert.deepEqual(x.mine.stats, opening.stats); assert.deepEqual(x.mine.rel, opening.rel); assert.equal(x.usual.party, party);
    assert.deepEqual(new Set(x.rows.map((r) => r.key)), new Set(Object.keys(opening.stats)), 'every figure is on the page');
    for (const r of x.rows.filter((k) => k.why === 'same')) assert.equal(x.mine.stats[r.key], x.usual.stats[r.key], `${r.key} really is the same for everybody`);
    // Later in the campaign it still tells of the beginning.
    const later = Bots20.playCampaign(c20, { party, seed: `next-${seed}`, from }); assert.deepEqual(handover(later, c20).mine.stats, opening.stats);
    const r2 = resultOf1920(later); const way = wayOf(r2); if (!way) continue;
    const t = Thirties.newGame(c34, { from: r2, way, seed: `third-${seed}` }); const y = handover(t, c34);
    assert.deepEqual(y.mine.stats, t.stats); assert.deepEqual(y.mine.rel, t.rel); assert.equal(y.mine.way, way); assert.equal(y.usual.way, way);
  }
});

test('nothing is told of a campaign that began from history, or under other rules', () => {
  const s = Republic.newGame(c20, { from: Bots20.history(c20, 'lzs'), seed: 'x' });
  assert.equal(broughtOver(s, c20), false); assert.equal(handover(s, c20), null);
  const own = Republic.newGame(c20, { from: { ...Bots20.history(c20, 'lzs'), source: 'played' }, seed: 'x' });
  assert.equal(broughtOver(own, c20), true); own.begun.rules = 'older'; assert.equal(broughtOver(own, c20), false);
  assert.equal(broughtOver(War.newGame(c18, { party: 'lzs', seed: 'x' }), c18), false); assert.equal(broughtOver(null, c20), false);
});

test('every project and every work in the regions is good for something, and says what it harms', () => {
  for (const c of [c20, c34]) for (const [id, p] of [...Object.entries(c.scenario.projects), ...Object.entries(c.regions).map(([k, r]) => [k, r.work])]) {
    const x = useful(p); assert.ok(x.main.length > 0, id); assert.equal(new Set([...x.main, ...x.also, ...x.harms]).size, x.main.length + x.also.length + x.harms.length, id);
  }
  assert.deepEqual(useful(c20.scenario.projects.language).harms, ['fair', 'recog']);
  assert.equal(useful(c20.scenario.projects.land).main[0], 'farms'); assert.ok(useful(c34.scenario.projects.east).harms.includes('rel.russia'));
});

test('the page between chapters is whole in both languages, and links and units are where they should be', async () => {
  const { Node } = await import('./fake-dom.mjs'); const { speakNode } = await import('../tools/content-node.mjs'); const { formless } = await import('../docs/js/engine/language.js');
  const { broughtSheet } = await import('../docs/js/ui/brought.js');
  const read = (x) => (x instanceof Node ? x.kids.flatMap(read) : [String(x)]);
  for (const code of ['lv', 'en']) {
    speakNode(code);
    for (const [party, seed] of [['lzs', 1], ['lsdsp', 3]]) {
      const first = Bots.playCampaign(readContent('1918'), { party, seed }); const a = readContent('1920'); const s = Republic.newGame(a, { from: resultOf(first, readContent('1918')), seed: `p-${seed}` });
      const later = Bots20.playCampaign(a, { party, seed: `p-${seed}`, from: s.begun.from }); const r = resultOf1920(later); const b = readContent('1934'); const pages = [[s, a]];
      if (wayOf(r)) pages.push([Thirties.newGame(b, { from: r, way: wayOf(r), seed: 'p' }), b]);
      for (const [x, c] of pages) { const text = read(broughtSheet(x, c, {})).join(' | '); assert.ok(text.length > 800); assert.doesNotMatch(text, /undefined|NaN|\{|\[object/, text); if (code === 'lv') assert.doesNotMatch(text, /\b(the|and|with|your)\b/, text); }
    }
  }
  speakNode('en'); assert.deepEqual([...formless], []);
});
