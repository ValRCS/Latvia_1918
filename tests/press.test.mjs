// Private stories, their public versions, and the bound volume of old numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import * as War from '../tools/bots.mjs';
import * as Peace from '../tools/bots-1920.mjs';
import * as Last from '../tools/bots-1934.mjs';
import * as G1 from '../docs/js/engine/turn.js';
import * as G2 from '../docs/js/engine/republic/turn.js';

const c1 = readContent('1918'); const c2 = readContent('1920'); const c3 = readContent('1934');
const texts = (o) => [o.public, o.win?.public, o.lose?.public].flat().filter(Boolean).flatMap((x) => (x.head ? [x] : [x.regime, x.free].filter(Boolean)));
/** Every option with a public version: { where, o, texts }. */
const versions = (c) => c.events.flatMap((e) => [...e.options, ...(e.variants ?? []).flatMap((v) => (v.options ?? []).filter(Boolean))].filter((o) => texts(o).length).map((o) => ({ where: `${c.chapter.id} ${e.id}/${o.id}`, o, texts: texts(o) })));
const words = (t) => t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);

test('public versions: enough of them, and only where there is no open news', () => {
  assert.ok(versions(c2).length >= 20 && versions(c3).length >= 55, `${versions(c2).length} and ${versions(c3).length}`);
  for (const { where, o, texts: all } of [...versions(c1), ...versions(c2), ...versions(c3)]) {
    assert.ok(!o.headline && !o.print, `${where} is news already`);
    for (const x of all) assert.ok(x.head && x.body && x.head === x.head.toUpperCase() && x.body.length < 330, `${where}: ${x.head}`);
  }
});

test('the paper never says “you”, and does not repeat what was said in the room', () => {
  for (const { where, o, texts: all } of [...versions(c1), ...versions(c2), ...versions(c3)]) {
    const secret = [o.result, o.win?.result, o.lose?.result, o.label, ...(o.more ?? []).map((m) => m.result)].filter(Boolean).map((t) => ` ${words(t).join(' ')} `);
    for (const x of all) {
      assert.doesNotMatch(x.body.replace(/“[^”]*”/g, ''), /\byou(r|rs)?\b/i, `${where}: ${x.body}`);
      const w = words(`${x.head}. ${x.body}`);
      for (let i = 0; i + 6 <= w.length; i++) { const run = ` ${w.slice(i, i + 6).join(' ')} `; assert.ok(!secret.some((t) => t.includes(run)), `${where} repeats “${run.trim()}”`); }
    }
  }
});

/** What every number has to obey, and what the volume keeps of it. */
function reader() {
  const seen = { numbers: 0, public: 0, heads: new Set(), last: 0, unsaid: 0 };
  return { seen, look(s, c, press) {
    if (s.phase !== 'paper' || s.paper.no === seen.last) return;
    seen.last = s.paper.no; seen.numbers++;
    const p = s.papers.at(-1);
    assert.equal(p.no, s.paper.no); assert.equal(s.papers.length, s.history.length, 'every number is bound');
    assert.equal(p.before, undefined, 'without the table of figures');
    assert.deepEqual([p.lead, p.items, p.world, p.archive], [s.paper.lead, s.paper.items, s.paper.world, s.paper.archive]);
    assert.equal(p.lead.head, s.history.at(-1).head);
    assert.notEqual(p.lead.kind, 'public', 'never the leading article');
    for (const x of [p.lead, ...p.items]) assert.doesNotMatch(`${x.head} ${x.body}`.replace(/“[^”]*”|THANK YOU/g, ''), /\byou(r|rs|rself)?\b/i, `a newspaper does not speak to the player: ${x.head}. ${x.body}`);
    const open = p.items.filter((x) => x.kind === 'public');
    assert.ok(open.length <= 1, 'one in a number at most');
    assert.ok(p.items.length <= 6); // five, and one more when there is a new government
    const made = p.unsaid.filter((x) => x.paper);
    assert.deepEqual(made.map((x) => x.paper), open.map((x) => x.head), 'the volume says what was made of what');
    for (const x of p.unsaid) { seen.unsaid++; assert.ok(x.title && x.label && x.text, JSON.stringify(x)); assert.doesNotMatch(`${x.title}${x.label}${x.text}`, /\{\w+\}/, 'every blank is filled in'); }
    for (const x of open) {
      seen.public++; assert.ok(!seen.heads.has(x.head), `${x.head} twice in one campaign`); seen.heads.add(x.head);
      press?.(x, p);
    }
  } };
}

test('one public version in a number at most, never first, never twice, and none when the state has fallen', () => {
  const kinds = { regime: new Set(), free: new Set(), quiet: new Set() };
  for (const v of versions(c3)) for (const x of [v.o.public, v.o.win?.public, v.o.lose?.public].flat().filter(Boolean)) { if (!x.head) { kinds.regime.add(x.regime?.head); kinds.free.add(x.free?.head); } if (x.quiet) kinds.quiet.add(x.head); }
  let numbers = 0; let found = 0; let unsaid = 0; let games = 0;
  for (const way of ['leader', 'saeima']) for (const bot of ['mixed', 'together', 'random', 'history', 'guns']) for (let seed = 1; seed <= 12; seed++) {
    const r = reader(); games++; let before = way === 'saeima'; // a Saeima that is called back in this turn changes the newspaper from the next one on
    Last.playCampaign(c3, { way, party: way === 'leader' ? 'lzs' : ['dem', 'lsdsp'][seed % 2], seed, bot, onStep: (s) => r.look(s, c3, (x, p) => {
      assert.ok(!p.bare, 'nothing of the kind on the last day');
      if (p.tagline) assert.ok(kinds.quiet.has(x.head), `${x.head} in the middle of a war`);
      const free = s.way === 'saeima' || !!s.flags.saeima;
      if (free === before) assert.ok(!(free ? kinds.regime : kinds.free).has(x.head), `${x.head} from the wrong kind of newspaper`);
    }) || (s.phase === 'paper' && (before = s.way === 'saeima' || !!s.flags.saeima)) });
    numbers += r.seen.numbers; found += r.seen.public; unsaid += r.seen.unsaid;
  }
  assert.ok(found / games > 6 && found / games < 14, `${(found / games).toFixed(1)} in a campaign`);
  assert.ok(unsaid > found * 1.5);
});

test('chapters 1 and 2 bind their newspapers too', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const one = reader(); const rnd = Last.lcg(seed); const s = G1.newGame(c1, { party: ['lzs', 'dem', 'lsdsp'][seed % 3], seed: `v-${seed}` });
    while (s.phase !== 'over') {
      one.look(s, c1);
      if (s.phase === 'event') War.playEvent(s, c1, 'sensible', rnd); else if (s.phase === 'act') { War.playActions(s, c1, 'sensible', rnd); G1.endTurn(s, c1); } else G1.closePaper(s, c1);
    }
    const two = reader(); const r2 = Last.lcg(seed); const p = G2.newGame(c2, { from: Peace.history(c2, ['lzs', 'dem', 'lsdsp'][seed % 3]), seed: `v-${seed}` });
    while (p.phase !== 'over') { two.look(p, c2); Peace.step(p, c2, 'sensible', r2); }
    assert.ok(two.seen.numbers > 20);
  }
});

test('a campaign from before the volume goes on, and binds from now on', () => {
  let half = null;
  Last.playCampaign(c3, { way: 'leader', party: 'lzs', seed: 6, bot: 'mixed', onStep: (s) => { if (!half && s.turn === 9 && s.phase === 'act') { half = JSON.parse(JSON.stringify(s)); delete half.papers; delete half.kept; delete half.flags.rumours; } } });
  const r = Last.lcg(6);
  while (half.phase !== 'over') Last.step(half, c3, 'mixed', r);
  assert.equal(half.papers[0].no, 9);
  assert.equal(half.papers.length, half.history.length - 8);
});
