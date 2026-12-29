// Diagnostic for the 0.9.6 review, run from the project root on Node 24.24.0.
// Read the original fixture in both processes. Never rewrite a golden file.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readContent } from '../../tools/content-node.mjs';
import { facts, replay, same } from '../../docs/js/engine/replay.js';

const fixture = JSON.parse(gunzipSync(readFileSync(new URL('../../tests/golden/engine-1.json.gz', import.meta.url))));
const cache = new Map();
const runs = fixture.campaigns.map(g => {
  const state = replay(g, print => {
    if (!cache.has(print)) cache.set(print, readContent(g.chapter, fixture.rules[print]));
    return cache.get(print);
  });
  const result = facts(state);
  return { state, turnsMatch: JSON.stringify(g.facts.turns) === JSON.stringify(result.turns),
    endMatches: g.facts.end === result.end };
});

if (process.argv[2] === '--child') {
  process.stdout.write(JSON.stringify(runs));
} else {
  const alternate = JSON.parse(execFileSync(process.execPath,
    ['--no-use-std-math-pow', fileURLToPath(import.meta.url), '--child'], { maxBuffer: 64 * 1024 * 1024 }));
  for (const [mode, list] of [['normal', runs], ['alternate', alternate]]) {
    console.log(mode, list.length, 'replays');
    for (const r of list) if (!r.turnsMatch || !r.endMatches) console.log(
      r.state.chapter, r.state.seed, { turnsMatch: r.turnsMatch, endMatches: r.endMatches });
  }
  let equal = 0, max = 0, count = 0, where = '';
  const compare = (a, b, path) => {
    if (a === b) return;
    if (typeof a === 'number' && typeof b === 'number') {
      count++;
      if (Math.abs(a - b) > max) { max = Math.abs(a - b); where = path; }
    } else if (a && b && typeof a === 'object' && typeof b === 'object') {
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) compare(a[k], b[k], path + '.' + k);
    } else console.log('Other difference', path);
  };
  runs.forEach(({ state }, i) => {
    const other = alternate[i].state;
    if (same(state, other)) equal++;
    compare(JSON.parse(JSON.stringify(state)), other, state.chapter + '/' + state.seed);
  });
  console.log({ equalBySame: equal, differentNumericLeaves: count, maxAbsoluteDifference: max, where });
}
