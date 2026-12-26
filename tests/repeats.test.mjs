// A second campaign has to be worth playing: most of what does not belong to the backbone of history should be new.
import test from 'node:test';
import assert from 'node:assert/strict';
import { inWords, repeats } from '../tools/repeats.mjs';

/** Not more than this of the first campaign may come again in the second one: dispatches, small stories; and numbers without a voice. */
const MOST = { 1918: [0.92, 0.5, 0.05], 1920: [0.77, 0.55, 0.02], 1934: [0.9, 0.8, 0.02] };
for (const [chapter, [events, stories, silent]] of Object.entries(MOST)) test(`a second campaign of chapter ${chapter} is not the first one again`, (t) => {
  const r = repeats(chapter, 72);
  t.diagnostic(inWords(r));
  assert.ok(r.again <= events && r.storiesAgain <= stories && r.silent <= silent, inWords(r));
  assert.ok(r.perTurn >= 2 && r.perTurn <= 3, `${r.perTurn.toFixed(2)} dispatches a turn`);
});
