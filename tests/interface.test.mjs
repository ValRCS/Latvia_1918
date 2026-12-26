// What the player is told must be true: advice leads to something that can be done.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import { playEvent, playActions } from '../tools/bots.mjs';
import * as G from '../docs/js/engine/turn.js';
import { advice, TABS } from '../docs/js/ui/panels.js';

const c = readContent();
// A player who never thinks of looking abroad, like the first tester.
const inward = { ...c, actions: c.actions.filter((a) => !a.group.startsWith('country:')) };

/** Plays campaigns and hands over the state at the start of every decision phase, and after each decision. */
function* desks(count, style) {
  for (let i = 0; i < count; i++) {
    const party = ['lzs', 'dem', 'lsdsp'][i % 3];
    const s = G.newGame(c, { party, seed: `desk-${style}-${i}` });
    let x = i + 1; const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
    for (let guard = 0; s.phase !== 'over' && guard < 300; guard++) {
      if (s.phase === 'event') playEvent(s, c, style === 'random' ? style : 'sensible', r);
      else if (s.phase === 'act') { yield s; playActions(s, style === 'inward' ? inward : c, style === 'inward' ? 'sensible' : style, r); yield s; G.endTurn(s, c); }
      else G.closePaper(s, c);
    }
  }
}
const opens = (s, target) => {
  if (target === 'abroad') return Object.keys(c.countries).some((id) => opens(s, id));
  const place = c.regions[target];
  const group = place ? 'region' : c.countries[target] ? `country:${target}` : target;
  const list = G.listActions(s, c, group, place ? target : null);
  if (target === 'council' && s.office !== 'pm') list.push(...G.listActions(s, c, 'bench'));
  return list.some((x) => x.enabled);
};

test('every link an adviser offers leads somewhere that exists', () => {
  const tabs = TABS.map(([id]) => id);
  for (const style of ['sensible', 'random']) for (const s of desks(60, style)) for (const a of advice(s, c)) {
    assert.ok(a.text && a.who);
    for (const [text, target] of a.links) assert.ok(text && (tabs.includes(target) || c.regions[target] || c.countries[target]), `${a.who}: ${target}`);
  }
});

test('the quartermaster, supply and foreign ministers only point at things that can be done now', () => {
  let seen = 0;
  for (const style of ['inward', 'random']) for (const s of desks(60, style)) {
    for (const a of advice(s, c)) if (['Quartermaster', 'Supply Minister', 'Foreign Minister'].includes(a.who)) {
      for (const [text, target] of a.links) { seen++; assert.ok(opens(s, target), `${a.who} says “${text}” but ${target} has nothing to offer`); }
    }
  }
  assert.ok(seen > 200, `only ${seen} links seen`);
});

test('a player who never looks abroad is told about it on the second turn', () => {
  const s = G.newGame(c, { party: 'lzs', seed: 'quiet' });
  for (let guard = 0; s.turn < 2 || s.phase !== 'act'; guard++) {
    assert.ok(guard < 60);
    if (s.phase === 'event') playEvent(s, c, 'sensible', () => 0.3);
    else if (s.phase === 'act') G.endTurn(s, c);
    else G.closePaper(s, c);
  }
  assert.ok(advice(s, c).some((a) => a.links.some(([, t]) => t === 'abroad' || c.countries[t])));
});

test('every country says what it can offer', () => {
  for (const [id, k] of Object.entries(c.countries)) assert.ok(k.offers?.length > 10, id);
});

// ------------------------------------------------------------ keys, a newer version, a report, new signs

test('a number moves to an answer and decides nothing; Enter goes on only where there is nothing to decide', async () => {
  const { keys } = await import('../docs/js/ui/keys.js');
  const did = []; const answer = (n, disabled = false) => ({ disabled, focus: () => did.push(`focus ${n}`), click: () => did.push(`click ${n}`) });
  const d = { open: true, tagName: 'DIALOG', querySelectorAll: () => [answer(1), answer(2, true), answer(3)], querySelector: () => answer('on') };
  let on = false; const press = (key, more = {}) => { let stopped = false; keys({ sheet: () => d, goOn: () => on })({ key, target: d, preventDefault: () => { stopped = true; }, ...more }); return stopped; };
  assert.ok(press('3')); assert.deepEqual(did, ['focus 3']);
  assert.ok(!press('2'), 'what is not possible is passed over'); assert.ok(!press('7'));
  assert.ok(!press('Enter'), 'there is something to decide');
  on = true;
  assert.ok(!press('Enter', { repeat: true }), 'a key held down does not turn the pages');
  assert.ok(!press('1', { target: { tagName: 'TEXTAREA' } })); assert.ok(!press('1', { ctrlKey: true }));
  assert.ok(!press('Enter', { target: { tagName: 'BUTTON' } }), 'a button answers for itself');
  assert.ok(press('Enter')); assert.deepEqual(did, ['focus 3', 'click on']);
  d.open = false; assert.ok(!press('1'));
});

test('a newer version is recognised by its date, and nonsense is not', async () => {
  const { isNewer, readVersion } = await import('../docs/js/ui/newer.js'); const { BUILD, COMMITTED } = await import('../docs/js/engine/version.js');
  const here = readVersion((await import('node:fs')).readFileSync(new URL('../docs/js/engine/version.js', import.meta.url), 'utf8'));
  assert.deepEqual(here, { build: BUILD, committed: COMMITTED });
  assert.ok(!isNewer(here)); assert.ok(isNewer({ build: BUILD, committed: '2099-01-01T00:00Z' })); assert.ok(!isNewer({ build: '9', committed: '2020-01-01T00:00Z' }));
  assert.equal(readVersion('<!doctype html><title>404</title>'), null); assert.ok(!isNewer(null));
});

test('a report says where the player is, and not who', async () => {
  const { reportText } = await import('../docs/js/ui/report.js');
  let seen = 0;
  for (const s of desks(6, 'sensible')) {
    s.leader = 'Ž. Ķēniņš'; const t = reportText(s, c); seen++;
    assert.ok(!t.includes('Ķēniņš')); assert.match(t, /version \d+\.\d+\.\d+ of 20\d\d-/); assert.match(t, new RegExp(`turn ${s.turn}\\.`)); assert.ok(t.endsWith('What was odd:\n')); assert.doesNotMatch(t, /undefined|\[object/);
  }
  assert.ok(seen > 50);
});

test('a sign that has just come is marked until the next decision', async () => {
  const { freshIn } = await import('../docs/js/ui/signs.js');
  const s = { seed: 'x', turn: 3, log: [] }; const row = (n, t = 0) => [{ kind: 'rifle', side: 'LV', n }, ...(t ? [{ kind: 'trench', side: 'LV', n: t }] : []), { kind: 'rifle', side: 'LV', n: 2, unsure: true }];
  assert.deepEqual(freshIn(s, 'a', row(4)), {}, 'nothing is new when one first looks');
  s.log.push(1); assert.deepEqual(freshIn(s, 'a', row(6, 1)), { 'LV rifle': 2, 'LV trench': 1 });
  assert.deepEqual(freshIn(s, 'a', row(6, 1)), { 'LV rifle': 2, 'LV trench': 1 }, 'looking again changes nothing');
  s.log.push(1); assert.deepEqual(freshIn(s, 'a', row(5, 1)), {});
  s.turn = 4; assert.deepEqual(freshIn(s, 'a', row(9)), {}, 'a new turn begins with a clean page');
});
