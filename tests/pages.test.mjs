// Every page that does not depend on the campaign, and those of a played one, built without a browser:
// a missing import or a missing word shows itself here. Looks are checked by eye.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import * as War from '../tools/bots.mjs';
import * as Peace from '../tools/bots-1920.mjs';
import * as Last from '../tools/bots-1934.mjs';
import * as G1 from '../docs/js/engine/turn.js';

/** Just enough of a document to build nodes in and to read their text. */
class Node { constructor(tag) { this.localName = tag; this.kids = []; this.attributes = {}; this.style = { setProperty() {} }; }
  setAttribute(k, v) { this.attributes[k] = String(v); } getAttribute(k) { return this.attributes[k] ?? null; } addEventListener() {}
  append(...x) { for (const y of x) { assert.ok(y !== undefined && y !== null, 'nothing was appended'); this.kids.push(y); } } prepend(...x) { this.kids.unshift(...x); }
  get text() { return this.kids.map((k) => (k instanceof Node ? k.text : String(k))).join(' '); }
  all(test) { return this.kids.flatMap((k) => (k instanceof Node ? [...(test(k) ? [k] : []), ...k.all(test)] : [])); } }
globalThis.document ??= { createElement: (t) => new Node(t), createElementNS: (_, t) => new Node(t), querySelector: () => null, querySelectorAll: () => [] };

const on = new Proxy({}, { get: (_, k) => (k === 'openDrive' ? () => null : k === 'open' ? () => false : k === 'saves' ? () => [] : () => {}) });
const whole = (node, where) => { const t = node.text; assert.ok(t.length > 80, `${where} is empty`); assert.doesNotMatch(t, /undefined|\[object|NaN|\{\w+\}/, `${where}: ${/.{0,60}(undefined|\[object|NaN|\{\w+\}).{0,40}/.exec(t)?.[0]}`); return node; };
const c1 = readContent('1918'); const c2 = readContent('1920'); const c3 = readContent('1934');

test('help and sources of every chapter', async () => {
  const one = await import('../docs/js/ui/sheets.js'); const two = await import('../docs/js/ui/republic/sheets.js'); const three = await import('../docs/js/ui/thirties/sheets.js');
  const signs = (n) => n.all((x) => x.attributes.class === 'signs-key').flatMap((x) => x.kids).length;
  assert.ok(signs(whole(one.helpSheet(on), 'help 1')) >= 7); whole(one.sourcesSheet(on), 'sources 1');
  whole(two.helpSheet(on), 'help 2'); whole(two.sourcesSheet(on), 'sources 2');
  assert.ok(signs(whole(three.helpSheet(c3, on), 'help 3')) >= 9); whole(three.sourcesSheet(c3, on), 'sources 3');
});

test('menu, report, the question before a new campaign, old numbers and the last page', async () => {
  const S = await import('../docs/js/ui/sheets.js'); const { reportSheet } = await import('../docs/js/ui/report.js'); const three = await import('../docs/js/ui/thirties/sheets.js'); const two = await import('../docs/js/ui/republic/sheets.js');
  const r = Last.lcg(3); const s1 = G1.newGame(c1, { party: 'dem', seed: 'pages' });
  while (s1.phase !== 'over') { if (s1.phase === 'event') War.playEvent(s1, c1, 'sensible', r); else if (s1.phase === 'act') { War.playActions(s1, c1, 'sensible', r); G1.endTurn(s1, c1); } else G1.closePaper(s1, c1); }
  const s2 = Peace.playCampaign(c2, { party: 'lzs', seed: 3 });
  const games = [[s1, c1, S.endingSheet(s1, c1, on)], [s2, c2, two.endingSheet(s2, c2, on)], ...['leader', 'saeima'].map((way) => { const s = Last.playCampaign(c3, { way, party: way === 'leader' ? 'lzs' : 'dem', seed: 2, bot: 'mixed' }); return [s, c3, three.endingSheet(s, c3, on)]; })];
  for (const [s, c, last] of games) {
    const where = `${c.chapter.id} ${s.way ?? ''}`;
    whole(last, `${where} last page`); assert.equal(last.all((x) => x.attributes.class === 'front-link').length, s.history.length, `${where}: every headline opens its number`);
    assert.ok(S.menuSheet(s, on).text.includes('Past numbers')); whole(reportSheet(s, c, on), `${where} report`);
    whole(S.againSheet(s, on, () => null), `${where} again`);
    for (const p of s.papers) { const n = whole(S.oldPaperSheet(s, c, on, p.no), `${where} number ${p.no}`); assert.ok(n.text.includes(p.lead.head)); for (const x of p.unsaid) assert.ok(n.text.includes(x.text)); }
  }
});

test('the armies can be drawn in every situation of a war', async () => {
  const { drawForces, versus } = await import('../docs/js/ui/signs.js'); const { forces1918 } = await import('../docs/js/engine/forces.js'); const { forces1934, ifTheyCame } = await import('../docs/js/engine/thirties/forces.js');
  const names = Object.fromEntries(Object.entries(c1.regions).map(([k, r]) => [k, r.name])); let plates = 0;
  const draw = (s, F, words) => { for (const small of [true, false]) { const g = new Node('g'); drawForces(g, s, F, { names, small, odds: (a, b) => `${Math.round(a * 100)}–${Math.round((b ?? a) * 100)}%`, open() {}, words, inside: [[1, 1]] });
    const front = g.all((x) => x.attributes['data-front']); assert.equal(front.length, F.fronts.length); plates += front.length;
    for (const x of g.all((y) => y.attributes['aria-label'])) assert.doesNotMatch(x.attributes['aria-label'], /undefined|NaN/, x.attributes['aria-label']);
    for (const x of g.all((y) => y.localName === 'path')) assert.ok(x.attributes.d && x.attributes.d !== 'undefined', 'a sign without a shape'); } };
  for (let seed = 1; seed <= 8; seed++) { const r = Last.lcg(seed); const s = G1.newGame(c1, { party: 'lzs', seed: `d-${seed}` });
    while (s.phase !== 'over') { if (s.phase === 'event') War.playEvent(s, c1, 'random', r); else if (s.phase === 'act') { War.playActions(s, c1, 'random', r); draw(s, forces1918(s, c1)); G1.endTurn(s, c1); } else G1.closePaper(s, c1); } }
  for (const way of ['leader', 'saeima']) for (let seed = 1; seed <= 6; seed++) Last.playCampaign(c3, { way, party: way === 'leader' ? 'lzs' : 'dem', seed, bot: 'guns', onStep: (s) => { if (s.phase === 'act') { draw(s, forces1934(s, c3), c3.words.ui.signs); versus(s, ifTheyCame(s, c3), { place: 'desk' }); } } });
  assert.ok(plates > 100, String(plates));
});
