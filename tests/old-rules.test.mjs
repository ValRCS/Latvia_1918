// A campaign keeps the rules it was begun with, so the screens of today must also be able to draw the rules of yesterday.
// In 0.9.5 the adviser asked for a project that rules from before 0.9.3 do not have, and the page stayed empty.
import './fake-dom.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readContent } from '../tools/content-node.mjs';
import { ENGINE } from '../docs/js/engine/begun.js';
import { replay } from '../docs/js/engine/replay.js';
import * as War from '../docs/js/ui/panels.js';
import * as Peace from '../docs/js/ui/republic/panels.js';
import * as Last from '../docs/js/ui/thirties/panels.js';
import '../docs/js/engine/turn.js';
import '../docs/js/engine/republic/turn.js';
import '../docs/js/engine/thirties/turn.js';

const SCREENS = {
  1918: [War, () => ['situation', 'army', 'home', 'council', 'abroad']],
  1920: [Peace, () => ['situation', 'parliament', 'budget', 'projects', 'abroad']],
  1934: [Last, (s) => ['situation', s.way === 'leader' ? 'regime' : 'parliament', 'projects', 'abroad', 'defence', 'budget']],
};
const on = new Proxy({}, { get: () => () => {} });
const kept = JSON.parse(gunzipSync(readFileSync(new URL(`golden/engine-${ENGINE}.json.gz`, import.meta.url))));
const contents = {};

for (const id of Object.keys(SCREENS)) test(`chapter ${id}: every tab can be drawn all through campaigns with older rules`, () => {
  const [{ renderPanel }, tabs] = SCREENS[id];
  let drawn = 0;
  for (const g of kept.campaigns.filter((x) => x.chapter === id)) {
    replay(g, (print) => contents[print] ??= readContent(id, kept.rules[print]), (x, out, s, c) => {
      if (s.phase !== 'act') return;
      for (const t of tabs(s)) {
        try { assert.ok(renderPanel(s, c, { panel: { type: 'tab', id: t }, picks: {}, lines: null, open: {} }, on).text.length > 20); drawn++; }
        catch (err) { throw new Error(`${t}, seed ${g.seed}, turn ${s.turn}: ${err.message}`, { cause: err }); }
      }
    });
  }
  assert.ok(drawn > 1000, `${drawn} pages`);
});

test('the rules in this test are really older: they know no crisis works', () => {
  const old = Object.values(contents).find((c) => c.chapter.id === '1920');
  assert.ok(old && !old.scenario.projects.relief && readContent('1920').scenario.projects.relief);
});
