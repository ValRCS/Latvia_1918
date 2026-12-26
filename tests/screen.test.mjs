// What there is to look at: the engravings, the lines of the desk, neighbours that go dark, the playback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readContent } from '../tools/content-node.mjs';
import { NAMES, engraving } from '../tools/engrave.mjs';
import * as War from '../tools/bots.mjs';
import * as Peace from '../tools/bots-1920.mjs';
import * as Last from '../tools/bots-1934.mjs';
import { parseMonth as T } from '../docs/js/engine/calendar.js';
import './fake-dom.mjs';

const c1 = readContent('1918'); const c2 = readContent('1920'); const c3 = readContent('1934'); const all = [c1, c2, c3];
const folder = new URL('../docs/assets/engravings/', import.meta.url);

test('every engraving belongs to a dispatch, is described, is small, and is what the tool draws', () => {
  const with_ = all.flatMap((c) => c.events.filter((e) => e.picture).map((e) => ({ c, e })));
  assert.deepEqual(with_.map((x) => x.e.id).sort(), [...NAMES].sort());
  assert.deepEqual(readdirSync(folder).sort(), NAMES.map((n) => `${n}.svg`).sort());
  for (const c of all) assert.equal(c.events.filter((e) => e.picture).length, 4, c.chapter.id);
  for (const { e } of with_) {
    const file = readFileSync(new URL(`${e.id}.svg`, folder), 'utf8');
    assert.equal(file, engraving(e.id), `${e.id}: run node tools/engrave.mjs`);
    assert.doesNotMatch(file, /NaN|undefined|Infinity/, e.id);
    assert.ok(gzipSync(file).length < 12000, `${e.id}: ${gzipSync(file).length} bytes`);
    assert.ok(e.picture.length > 60 && e.picture.length < 260 && !/^(picture|image|drawing|engraving)/i.test(e.picture), `${e.id}: says what can be seen`);
    assert.ok(T(e.window[0]) < T('1940-06'), `${e.id}: no pictures of June 1940`);
  }
});

test('neighbours lose their light when they lose their parliament, and only then', () => {
  const dark = (c, month) => Object.entries(c.countries).filter(([, k]) => k.shut && T(month) >= T(k.shut)).map(([id]) => id).sort();
  assert.deepEqual(dark(c2, '1926-01'), ['russia']); assert.deepEqual(dark(c2, '1927-01'), ['lithuania', 'poland', 'russia']);
  assert.deepEqual(dark(c2, '1934-04'), ['estonia', 'germany', 'lithuania', 'poland', 'russia']); assert.deepEqual(dark(c3, '1934-05'), dark(c2, '1934-04'));
  for (const [id, k] of Object.entries(c2.countries)) assert.equal(!!k.shutNote, !!k.shut && id !== 'russia', id);
  for (const id of ['britain', 'finland', 'sweden']) assert.ok(!c3.countries[id].shut, id);
});

test('the lines of the desk: none without a history, and nothing that a leader is not told', async () => {
  const { course } = await import('../docs/js/ui/panels.js'); const two = await import('../docs/js/ui/republic/panels.js'); const three = await import('../docs/js/ui/thirties/panels.js');
  const names = (n) => n.all((x) => x.localName === 'svg').map((x) => x.attributes['aria-label']);
  const s1 = War.playCampaign(c1, { party: 'lzs', seed: 2 }); const s2 = Peace.playCampaign(c2, { party: 'dem', seed: 2 });
  assert.equal(course({ ...s1, history: s1.history.slice(0, 2) }), null, 'two turns are not a line');
  for (const [n, rows] of [[course(s1), 6], [two.course(s2), 7]]) { assert.equal(names(n).length, rows); for (const x of names(n)) assert.match(x, /^[A-Z].*: at first [\d.−-]+, now [\d.−-]+\. Lowest/); }
  const s3 = Last.playCampaign(c3, { way: 'leader', party: 'lzs', seed: 2, bot: 'mixed' }); const s4 = Last.playCampaign(c3, { way: 'saeima', party: 'dem', seed: 2, bot: 'mixed' });
  const shown = names(three.course(s3, c3)); assert.ok(!shown.some((x) => /^(Army|Your party)/.test(x)), shown.join('; '));
  assert.match(shown.find((x) => x.startsWith('Public mood')), /at first \d+–\d+, now \d+–\d+/, 'the mood as it was reported');
  assert.equal(names(three.course(s3, c3, { print: true })).length, 5); assert.equal(names(three.course(s4, c3)).length, 8);
  for (const n of [course(s1), two.course(s2), three.course(s3, c3), three.course(s4, c3)]) for (const x of n.all((y) => ['polyline', 'polygon'].includes(y.localName))) assert.doesNotMatch(x.attributes.points, /NaN|undefined/);
});

test('the playback is there when land has changed hands, and not when nothing moved', async () => {
  const { playback } = await import('../docs/js/ui/keepsake.js');
  assert.match(playback(War.playCampaign(c1, { party: 'lzs', seed: 2 }), c1).text, /Play it back/);
  assert.equal(playback(Peace.playCampaign(c2, { party: 'lzs', seed: 2 }), c2), null);
});
