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
