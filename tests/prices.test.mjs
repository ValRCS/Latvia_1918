// Every answer and every button says beforehand what it takes in money, men, rifles and food.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import { losses } from '../docs/js/engine/losses.js';
import * as Bots18 from '../tools/bots.mjs';
import * as Bots20 from '../tools/bots-1920.mjs';
import * as Bots34 from '../tools/bots-1934.mjs';
import * as War from '../docs/js/engine/turn.js';
import * as Republic from '../docs/js/engine/republic/turn.js';
import * as Thirties from '../docs/js/engine/thirties/turn.js';

const KEYS = { 1918: ['treasury', 'men', 'arms', 'food'], 1920: ['money'], 1934: ['money', 'men', 'arms'] };

/** Tries everything that can be done in this state on a copy, and compares what is gone with what was said. */
function tryAll(s, c, G, seen, wrong) {
  const keys = KEYS[c.chapter.id];
  const compare = (what, item, run, exact) => {
    const copy = structuredClone(s); const said = losses(s, c, item);
    if ((item.effects ?? []).some((e) => e[1] === 'firstBlow')) return; // a battle is fought at once, and nobody knows beforehand what it costs
    run(copy); seen.add(what);
    for (const k of keys) {
      const gone = s.stats[k] - copy.stats[k]; const x = said.find((y) => y.key === k) ?? { sure: 0, worst: 0 };
      if (gone > x.worst + 0.06) wrong.push(`${what}: ${k} ${gone.toFixed(2)}, said ${x.worst}`);
      if (exact && x.sure > 0 && gone < x.sure - 0.06 && copy.stats[k] > 0.01 && !(item.effects ?? []).some((e) => e[0] === 'fn')) wrong.push(`${what}: ${k} only ${gone.toFixed(2)}, said ${x.sure}`);
    }
  };
  if (s.phase === 'event' && s.queue.length) {
    const e = G.currentEvent(s, c);
    const mine = G.mine ? G.mine(s, e) : s.office === 'pm' || e.personal;
    if (mine) for (const x of G.eventOptions(s, e, c)) if (x.enabled) compare(`${e.id}/${x.option.id}`, x.option, (copy) => G.decide(copy, c, x.option.id), true);
  }
  if (s.phase === 'act') for (const x of G.allActions(s, c)) if (x.enabled) {
    const a = x.action; const target = x.target ?? x.region;
    // A button may give something back, such as half the price of guns that never came. It must not take more than it says.
    compare(`${a.id}:${target ?? ''}`, a.special === 'counter' ? G.COUNTER : { ...a, cost: x.cost ?? a.cost }, (copy) => G.act(copy, c, a.id, target));
  }
}
const run = (id, G, play) => { const c = readContent(id); const seen = new Set(); const wrong = []; play(c, (s) => tryAll(s, c, G, seen, wrong)); assert.deepEqual([...new Set(wrong)], []); return seen.size; };

test('chapter 1 announces every price', () => {
  const n = run('1918', War, (c, look) => { for (const party of ['lzs', 'dem']) for (let seed = 1; seed <= 8; seed++) { const r = Bots18.lcg?.(seed) ?? Bots20.lcg(seed); const s = War.newGame(c, { party, seed: `price-${seed}` });
    while (s.phase !== 'over') { if (s.phase === 'event') { look(s); Bots18.playEvent(s, c, 'random', r); } else if (s.phase === 'act') { look(s); Bots18.playActions(s, c, 'sensible', r); War.endTurn(s, c); } else War.closePaper(s, c); } } });
  assert.ok(n > 120, `${n} answers tried`);
});
test('chapter 2 announces every price', () => {
  const n = run('1920', Republic, (c, look) => { for (const party of ['lzs', 'dem']) for (let seed = 1; seed <= 6; seed++) { const r = Bots20.lcg(seed); const s = Republic.newGame(c, { from: Bots20.history(c, party), seed: `price-${seed}` }); let i = 0;
    while (s.phase !== 'over' && i++ < 3000) { look(s); Bots20.step(s, c, 'random', r); } } });
  assert.ok(n > 150, `${n} answers tried`);
});
test('chapter 3 announces every price', () => {
  const n = run('1934', Thirties, (c, look) => { for (const way of ['leader', 'saeima']) for (let seed = 1; seed <= 6; seed++) { const r = Bots34.lcg(seed); const s = Thirties.newGame(c, { from: Bots34.opening(c, way), way, seed: `price-${seed}` }); let i = 0;
    while (s.phase !== 'over' && i++ < 3000) { look(s); Bots34.step(s, c, 'random', r); } } });
  assert.ok(n > 150, `${n} answers tried`);
});
