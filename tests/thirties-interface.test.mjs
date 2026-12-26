// Chapter 3: what the player is told must be true. Advice leads somewhere, labels are finished, hidden figures stay hidden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import { opening, step, lcg } from '../tools/bots-1934.mjs';
import * as G from '../docs/js/engine/thirties/turn.js';
import { HIDDEN, PILLARS } from '../docs/js/engine/thirties/lang.js';
import { advice, objective } from '../docs/js/ui/thirties/advice.js';
import { tabsOf } from '../docs/js/ui/thirties/panels.js';
import { isGone } from '../docs/js/engine/thirties/situation.js';
import { describe, hiddenFigure } from '../docs/js/ui/thirties/words.js';
import { bothSides, sumIsOpen } from '../docs/js/ui/thirties/sum.js';

const c = readContent('1934');
const WAYS = ['leader', 'saeima'];
const finished = (t, where) => assert.ok(typeof t === 'string' && t.trim() && !/undefined|NaN|\[object|\{\w+\}|null/.test(t), `${where}: ${t}`);

/** Every decision phase of a number of campaigns, before and after the decisions. */
function* desks(count, bot) {
  for (let i = 0; i < count; i++) {
    const way = WAYS[i % 2]; const party = ['lzs', 'dem', 'lsdsp'][i % 3];
    const s = G.newGame(c, { from: opening(c, way, party), way, seed: `desk-${bot}-${i}` });
    const r = lcg(i + 1);
    while (s.phase !== 'over') { yield s; step(s, c, bot, r); }
    yield s;
  }
}

test('every link an adviser offers leads somewhere that has something to offer', () => {
  let seen = 0;
  for (const bot of ['random', 'sensible', 'mixed']) for (const s of desks(24, bot)) {
    finished(objective(s, c)[0] ?? objective(s, c), 'objective');
    if (s.phase !== 'act') continue;
    for (const a of advice(s, c)) {
      finished(a.text, a.id); finished(a.who, a.id);
      for (const [text, target] of a.links) {
        seen++; finished(text, a.id);
        assert.ok(tabsOf(s).includes(target) || c.regions[target] || c.countries[target], `${a.id}: ${target}`);
        if (c.countries[target]) assert.ok(!isGone(s, target), `${a.id}: ${target} is gone`);
        if (c.regions[target]) assert.equal(s.regions[target].owner, 'LV', `${a.id}: ${target} is lost`);
      }
    }
  }
  assert.ok(seen > 500, `only ${seen} links seen`);
});

test('every label of a change is finished, and gives no number for what a leader cannot know', () => {
  for (const bot of ['random', 'sensible']) for (const s of desks(12, bot)) {
    for (const line of s.paper?.turn ?? []) finished(String(line.text ?? line), 'paper');
    const all = [...HIDDEN, 'army', ...PILLARS.map((p) => `mood.${p}`), 'farms', 'towns', 'law', 'fair', 'money', 'stake'].map((path) => ({ path, from: 10, to: 20 }));
    if (s.way === 'saeima') for (const d of describe(all.filter((d) => !d.path.startsWith('mood.')), s, c)) finished(d.text, d.text);
    else for (const [i, d] of all.entries()) {
      const [label] = describe([d], s, c); if (!label) continue;
      finished(label.text, d.path);
      assert.equal(/\d/.test(label.text), !hiddenFigure(s, d.path), `${all[i].path}: ${label.text}`);
    }
  }
});

test('the two sides of Moscow’s sum are shown only while there is a sum', () => {
  let open = 0;
  for (const s of desks(16, 'mixed')) if (sumIsOpen(s)) { open++; for (const x of [bothSides(s, c)].flat(3)) if (typeof x === 'number') assert.ok(Number.isFinite(x)); }
  assert.ok(open > 50);
});
