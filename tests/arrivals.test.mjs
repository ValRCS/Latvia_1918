// When dispatches come: chances that depend on the situation, returns, and the time since something was decided.
import test from 'node:test';
import assert from 'node:assert/strict';
import { comes, mayCome, since } from '../docs/js/engine/arrivals.js';
import { chance, test as holds } from '../docs/js/engine/republic/lang.js';
import { ownDice, rand } from '../docs/js/engine/rng.js';
import { parseMonth as T } from '../docs/js/engine/calendar.js';
import { readContent } from '../tools/content-node.mjs';
import { playCampaign, lcg, step, history } from '../tools/bots-1920.mjs';
import * as G from '../docs/js/engine/republic/turn.js';

const at = (month, log = [], more = {}) => ({ t: T(month), span: 6, done: Object.fromEntries(log.map((x) => [x.event, x.option])), log, stats: {}, rel: {}, flags: {}, rng: 1, ...more });

test('“since” counts the months, and says nothing about what has not happened', () => {
  const s = at('1925-01', [{ t: '1921-01', event: 'land', option: 'a' }, { t: '1923-07', event: 'land', option: 'b' }]);
  assert.equal(since(s, 'land'), 18, 'since the last time');
  assert.equal(holds(s, ['since.land', '>=', 18]), true);
  assert.equal(holds(s, ['since.land', '>=', 19]), false);
  for (const op of ['>=', '<=', '<', '>', '==']) assert.equal(holds(s, ['since.other', op, 0]), false, op);
});

test('“again” lets a dispatch return, and only after its time', () => {
  const e = { id: 'x', window: ['1920-09', '1934-02'] };
  const s = at('1923-01', [{ t: '1921-01', event: 'x', option: 'a' }]);
  assert.equal(mayCome(s, e), false, 'once is enough');
  assert.equal(mayCome(s, { ...e, again: 24 }), true);
  assert.equal(mayCome(s, { ...e, again: 25 }), false);
  assert.equal(mayCome(at('1934-03'), { ...e, again: 1 }), false, 'not outside its months');
});

test('a chance can depend on the situation', () => {
  const e = { id: 'x', chance: { base: 0.2, mods: [['farms', -0.02, 50]] } };
  const often = (farms) => { const s = at('1925-01', [], { stats: { farms } }); let n = 0; for (let i = 0; i < 4000; i++) if (comes(s, e, chance)) n++; return n / 4000; };
  assert.ok(Math.abs(often(50) - 0.2) < 0.03); assert.ok(Math.abs(often(30) - 0.6) < 0.03);
  const s = at('1925-01'); comes(s, { id: 'y' }, chance); assert.equal(s.rng, 1, 'what always comes takes no dice');
});

test('a dispatch that returns is recorded each time, and can be told differently', () => {
  const c = readContent('1920');
  const plan = { ...c.eventById.f_wolf, id: 'back', again: 12, window: ['1921-01', '1933-12'], filler: undefined, chance: undefined, if: undefined };
  plan.options = plan.options.map((o) => ({ ...o, more: [{ result: 'Once more.' }] }));
  const x = { ...c, events: [...c.events, plan], eventById: { ...c.eventById, back: plan } };
  const s = playCampaign(x, { seed: 3 });
  const times = s.log.filter((k) => k.event === 'back').map((k) => T(k.t));
  assert.ok(times.length >= 10, `${times.length} times`);
  times.slice(1).forEach((t, i) => assert.ok(t - times[i] >= 12));
  const r = lcg(3); const y = G.newGame(x, { from: history(x, 'lzs'), seed: 'told' }); const told = [];
  while (told.length < 2) { const e = G.currentEvent(y, x); if (e?.id === 'back') told.push(G.mine(y, e) ? G.decide(y, x, e.options[0].id).text : G.respond(y, x, 'back').text); else step(y, x, 'sensible', r); }
  assert.notEqual(told[0], 'Once more.');
});

test('the newspaper throws its own dice: another small story changes nothing in the country', () => {
  const c = readContent('1920');
  const more = { ...c, news: { ...c.news, local: [...c.news.local, ...Array.from({ length: 30 }, (_, i) => ({ id: `new${i}`, head: `NEW ${i}`, body: '…' }))] } };
  const [a, b] = [playCampaign(c, { seed: 21 }), playCampaign(more, { seed: 21 })];
  assert.ok(b.papers.some((p) => p.items.some((i) => i.head.startsWith('NEW '))));
  assert.deepEqual([a.stats, a.rng, a.log], [b.stats, b.rng, b.log]);
  const s = { seed: 'x', turn: 3, rng: 5 }; const d = ownDice(s, 'paper'); rand(d);
  assert.equal(s.rng, 5); assert.equal(rand(ownDice(s, 'paper')), rand(ownDice(s, 'paper'))); assert.notEqual(rand(ownDice(s, 'paper')), rand(ownDice({ ...s, turn: 4 }, 'paper')));
});
