// The map behind the first screen is the map of the game, and belongs to the chapter that is chosen.
import { Node } from './fake-dom.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readContent } from '../tools/content-node.mjs';
import { showBackdrop } from '../docs/js/ui/backdrop.js';

test('the first screen shows the map of the game, once, whatever the chapter', () => {
  const host = new Node('div'); host.dataset = {};
  Object.defineProperty(host, 'firstChild', { get: () => host.kids[0] ?? null });
  for (const id of ['1918', '1920', '1934']) {
    const c = readContent(id);
    showBackdrop(host, c);
    assert.equal(host.dataset.chapter, id);
    assert.equal(host.kids.length, 1, 'drawn once');
    const paths = new Set(host.all((n) => n.localName === 'path').map((n) => n.getAttribute('d')));
    for (const d of [...Object.values(c.map.countries), ...Object.values(c.map.regions), c.map.latvia, c.map.daugava]) assert.ok(paths.has(d));
  }
  const heads = new Set(host.all((n) => n.localName === 'marker').map((n) => `url(#${n.getAttribute('id')})`));
  const arrows = host.all((n) => n.getAttribute('marker-end'));
  assert.equal(arrows.length, 5);
  for (const a of arrows) { assert.ok(heads.has(a.getAttribute('marker-end'))); assert.doesNotMatch(a.getAttribute('d'), /undefined|NaN/); }
});

test('nobody has to listen to it or can click on it', () => {
  assert.match(readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'), /<div id="backdrop" aria-hidden="true"><\/div>/);
  assert.match(readFileSync(new URL('../docs/css/style.css', import.meta.url), 'utf8'), /#backdrop \{[^}]*pointer-events: none/);
});
