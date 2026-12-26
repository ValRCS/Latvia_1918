// A campaign written to a file must come back whole, on any computer, and be readable by people.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import * as War from '../tools/bots.mjs';
import * as Peace from '../tools/bots-1920.mjs';
import * as Last from '../tools/bots-1934.mjs';
import * as G1 from '../docs/js/engine/turn.js';
import * as G2 from '../docs/js/engine/republic/turn.js';
import * as G3 from '../docs/js/engine/thirties/turn.js';
import { fileName, fileText, pretty, readText } from '../docs/js/ui/save.js';
import { story } from '../docs/js/ui/story.js';

const c1 = readContent('1918'); const c2 = readContent('1920'); const c3 = readContent('1934');
const PARTIES = ['lzs', 'dem', 'lsdsp'];
const RED = (c) => ({ regions: { ...c.start.regions, latgale: 'RED' } });

/** Plays a campaign and calls see(s) before every step. */
function play1(party, seed, bot, see) {
  const s = G1.newGame(c1, { party, seed: `file-${seed}`, leader: 'Ž. Ķēniņš' });
  const r = Peace.lcg(seed);
  while (s.phase !== 'over') {
    see?.(s);
    if (s.phase === 'event') War.playEvent(s, c1, bot, r);
    else if (s.phase === 'act') {
      if (seed % 2) G1.setFocus(s, 'riga');
      War.playActions(s, c1, bot, r); see?.(s);
      if (seed % 3 === 0) G1.cancelOffensive(s, c1);
      G1.endTurn(s, c1);
    } else G1.closePaper(s, c1);
  }
  see?.(s);
  return s;
}
const opening2 = (party, seed) => ({ from: Peace.history(c2, party, seed % 4 ? {} : RED(c2)), seed: `file-${seed}` });
function play2(party, seed, bot, see) {
  const s = G2.newGame(c2, opening2(party, seed));
  const r = Peace.lcg(seed);
  while (s.phase !== 'over') {
    see?.(s);
    if (bot === 'random' && s.talks?.kind === 'lead' && r() < 0.2) G2.declineLead(s, c2); else Peace.step(s, c2, bot, r);
  }
  see?.(s);
  return s;
}
const opening3 = (way, party, seed) => ({ from: Last.opening(c3, way, party), way, seed: `file-${seed}` });
function play3(way, party, seed, bot, see) {
  const s = G3.newGame(c3, opening3(way, party, seed));
  const r = Peace.lcg(seed);
  while (s.phase !== 'over') {
    see?.(s);
    if (bot === 'random' && s.talks?.kind === 'lead' && r() < 0.2) G3.declineLead(s, c3); else Last.step(s, c3, bot, r);
  }
  see?.(s);
  return s;
}
const WAYS = ['leader', 'saeima'];
const plain = (s) => JSON.parse(JSON.stringify(s));

test('a file holds the whole campaign, at every moment of the game', () => {
  const phases = new Set(); let widest = 0;
  const check = (c) => (s) => {
    phases.add(`${c.chapter.id} ${s.phase}`);
    const text = fileText(s, c);
    assert.deepEqual(readText(text), plain(s));
    widest = Math.max(widest, text.length);
  };
  for (const [i, party] of PARTIES.entries()) for (const bot of ['sensible', 'random']) { play1(party, i + 1, bot, check(c1)); play2(party, i + 1, bot, check(c2)); for (const way of WAYS) play3(way, party, i + 1, bot, check(c3)); }
  for (const p of ['1918 event', '1918 act', '1918 paper', '1918 over', '1920 talks', '1920 budget', '1920 event', '1920 act', '1920 paper', '1920 over', '1934 talks', '1934 budget', '1934 event', '1934 act', '1934 paper', '1934 over']) assert.ok(phases.has(p), p);
  assert.ok(widest < 260_000, `${widest} characters`); // about 100,000 of them are the rules
});

test('a campaign goes on from a file exactly as it would have without it', () => {
  for (const seed of [4, 9]) {
    const whole = play2('lzs', seed, 'sensible');
    let s = G2.newGame(c2, opening2('lzs', seed)); const r = Peace.lcg(seed);
    while (s.phase !== 'over') { Peace.step(s, c2, 'sensible', r); s = G2.resume(readText(fileText(s, c2)), c2); }
    assert.deepEqual(plain(s), plain(whole));
    for (const way of WAYS) {
      const last = play3(way, 'dem', seed, 'random');
      s = G3.newGame(c3, opening3(way, 'dem', seed)); const q = Peace.lcg(seed);
      while (s.phase !== 'over') { if (s.talks?.kind === 'lead' && q() < 0.2) G3.declineLead(s, c3); else Last.step(s, c3, 'random', q); s = G3.resume(readText(fileText(s, c3)), c3); }
      assert.deepEqual(plain(s), plain(last));
    }
  }
});

test('files written before version 0.3.1 can still be loaded', () => {
  for (const [s, c] of [[play1('dem', 5, 'sensible'), c1], [play2('dem', 5, 'sensible'), c2]]) {
    const old = plain(s);
    old.log = [['1920-09', 'speech'], ['1923-01', 'project', 6, 'land'], ['1919-03', 'fortify', 'riga']];
    assert.deepEqual(readText(JSON.stringify(old)), old);
    const told = story(old, c);
    assert.equal(told[0].turn, 'Before the game kept dates');
    assert.equal(told[0].decisions.length, Object.keys(old.done).length);
    delete old.log;
    assert.ok(fileText(old, c));
  }
});

test('nonsense is refused', () => {
  const good = JSON.parse(fileText(play2('lzs', 6, 'random'), c2));
  for (const text of ['', 'hello', '{}', '[]', 'null', JSON.stringify({ file: 'x', state: {} }), JSON.stringify({ ...good, state: { ...good.state, v: 99 } }), JSON.stringify({ ...good, state: { ...good.state, stats: null } })]) assert.equal(readText(text), null, text.slice(0, 40));
});

// ---------------------------------------------------------------- the record

/** Gives the recorded commands again, from the same opening. */
function replay(G, c, s, log) {
  for (const x of log) {
    for (let guard = 0; s.turn < x.turn || s.phase === 'paper'; guard++) { assert.ok(guard < 5, 'the record does not fit'); if (s.phase === 'paper') G.closePaper(s, c); else G.endTurn(s, c); }
    if (x.do === 'act') G.act(s, c, x.id, x.target ?? null);
    else if (x.do === 'decide') G.decide(s, c, x.option);
    else if (x.do === 'respond') G.respond(s, c, x.stance, x.wanted);
    else if (x.do === 'focus') G.setFocus(s, x.target);
    else if (x.do === 'cancel') G.cancelOffensive(s, c);
    else if (x.do === 'form') G.form(s, c, x.picks);
    else if (x.do === 'decline') G.declineLead(s, c);
    else if (x.do === 'accept') G.acceptPost(s, c, x.ministry);
    else if (x.do === 'refuse') G.declinePost(s, c);
    else if (x.do === 'budget') G.budget(s, c, x.lines);
    else assert.fail(x.do);
  }
  while (s.phase !== 'over') { if (s.phase === 'act') G.endTurn(s, c); else G.closePaper(s, c); }
  return s;
}

test('the record is complete: giving the same commands again plays the same campaign', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const party = PARTIES[seed % 3]; const bot = seed % 4 ? 'random' : 'sensible';
    const a = plain(play1(party, seed, 'random')); // the sensible player of chapter 1 borrows the game's own dice
    assert.deepEqual(plain(replay(G1, c1, G1.newGame(c1, { party, seed: `file-${seed}`, leader: 'Ž. Ķēniņš' }), a.log)), a);
    const b = plain(play2(party, seed, bot));
    assert.deepEqual(plain(replay(G2, c2, G2.newGame(c2, opening2(party, seed)), b.log)), b);
    const way = WAYS[seed % 2];
    const d = plain(play3(way, party, seed, bot));
    assert.deepEqual(plain(replay(G3, c3, G3.newGame(c3, opening3(way, party, seed)), d.log)), d);
    for (const x of [...a.log, ...b.log, ...d.log]) kinds.add(x.do);
  }
  for (const k of ['act', 'decide', 'respond', 'focus', 'form', 'decline', 'accept', 'refuse', 'budget']) assert.ok(kinds.has(k), k);
});

test('the story tells every turn and every decision in finished sentences', () => {
  for (let seed = 1; seed <= 16; seed++) {
    const party = PARTIES[seed % 3]; const bot = seed % 2 ? 'random' : 'sensible';
    for (const [s, c] of [[play1(party, seed, bot), c1], [play2(party, seed, bot), c2], [play3('leader', party, seed, bot), c3], [play3('saeima', party, seed, bot), c3]]) {
      const told = story(s, c);
      assert.equal(told.length, s.history.length);
      assert.equal(told.flatMap((x) => x.decisions).length, s.log.length);
      for (const x of told) for (const t of [x.turn, x.office, x.newspaper, ...x.decisions]) assert.ok(typeof t === 'string' && t && !/undefined|NaN|\[object|\{\w+\}|null/.test(t), t);
    }
  }
});

test('the file is made for people: short lines, plain letters, a telling name', () => {
  const s = play1('lzs', 7, 'sensible');
  const text = fileText(s, c1);
  assert.ok(text.includes('Ž. Ķēniņš') && text.includes('Rīga'));
  const lines = text.split('\n');
  assert.ok(lines.length > 200);
  assert.ok(lines.filter((x) => x.length > 160 && !/"(body|text|head|use|newspaper)"|^\s*"/.test(x)).length === 0);
  assert.match(fileName(s), /^latvia-chapter-1-finished-\d+-points\.json$/);
  for (const x of [{ a: undefined, b: [], c: {}, d: null, e: 'x\n"y"', f: [1, [2, { g: -0.1 }]] }, [], 'a', 3]) assert.deepEqual(JSON.parse(pretty(x)), JSON.parse(JSON.stringify(x)));
});

test('a campaign that waits on a dispatch we have since removed goes on without it', () => {
  for (const [G, c, begin] of [[G1, c1, () => G1.newGame(c1, { party: 'lzs', seed: 'gone' })], [G2, c2, () => { const s = G2.newGame(c2, { from: Peace.history(c2, 'lsdsp'), seed: 'gone' }); while (s.phase !== 'event') Peace.step(s, c2, 'sensible', Peace.lcg(1)); return s; }], [G3, c3, () => { const s = G3.newGame(c3, opening3('leader', 'lzs', 'gone')); while (s.phase !== 'event') Last.step(s, c3, 'sensible', Peace.lcg(1)); return s; }]]) {
    const s = begin();
    assert.equal(s.phase, 'event');
    const same = plain(s);
    assert.deepEqual(plain(G.resume(s, c)), same, 'a healthy campaign is left alone');
    s.queue[0] = 'renamed';
    G.resume(s, c);
    assert.ok(s.phase === 'act' || c.eventById[s.queue[0]], s.phase);
  }
});

test('a replaced campaign is set aside, and comes back whole', async () => {
  const kept = new Map(); const had = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  try {
    const Save = await import('../docs/js/ui/save.js');
    const states = []; play1('lzs', 4, 'sensible', (s) => states.push(JSON.stringify(s)));
    const first = JSON.parse(states[Math.floor(states.length / 2)]); const other = { ...JSON.parse(states[Math.floor(states.length / 3)]), seed: 'other' }; const done = JSON.parse(states.at(-1));
    assert.equal(Save.setAside('1918'), false, 'there is nothing to set aside');
    Save.store(JSON.parse(states[0]));
    assert.equal(Save.setAside('1918'), false, 'a campaign without a decision is nothing to keep');
    Save.store(first); assert.ok(Save.setAside('1918'));
    Save.store(other);
    assert.deepEqual(Save.before('1918'), first);
    assert.deepEqual(Save.bringBack('1918'), first);
    assert.deepEqual(Save.load('1918'), first);
    assert.deepEqual(Save.before('1918'), other, 'the two change places');
    Save.store(done);
    assert.equal(Save.setAside('1918'), false, 'a finished campaign does not push out an unfinished one');
    assert.deepEqual(Save.before('1918'), other);
    assert.equal(Save.before('1934'), null, 'each chapter has its own');
  } finally { if (had === undefined) delete globalThis.localStorage; else globalThis.localStorage = had; }
});
