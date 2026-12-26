// Campaigns that were played long ago, with the rules they were played by, must come out the same for ever.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readContent } from '../tools/content-node.mjs';
import { ENGINE, printOf } from '../docs/js/engine/begun.js';
import { faults } from '../docs/js/engine/check.js';
import { facts, replay, whyNot } from '../docs/js/engine/replay.js';
import * as War from '../docs/js/engine/turn.js';
import * as Peace from '../docs/js/engine/republic/turn.js';
import * as warWords from '../docs/js/engine/dsl.js';
import * as peaceWords from '../docs/js/engine/republic/lang.js';
import * as lastWords from '../docs/js/engine/thirties/lang.js';
import '../docs/js/engine/thirties/turn.js';
import { step, lcg, history, playCampaign } from '../tools/bots-1920.mjs';
import { fileText, readText, ruleset, rulesUsed } from '../docs/js/ui/save.js';
import { story } from '../docs/js/ui/story.js';

const LANG = { 1918: warWords, 1920: peaceWords, 1934: lastWords };
const plain = (x) => JSON.parse(JSON.stringify(x));

test('old campaigns, played again under their own rules, come out as they did', () => {
  const file = new URL(`golden/engine-${ENGINE}.json.gz`, import.meta.url);
  assert.ok(existsSync(file), 'a new engine number needs new campaigns: node tools/golden.mjs');
  const kept = JSON.parse(gunzipSync(readFileSync(file)));
  const contents = {};
  const contentFor = (id) => (print) => contents[print] ??= readContent(id, kept.rules[print]);
  assert.equal(kept.campaigns.length, 30);
  for (const g of kept.campaigns) {
    assert.equal(printOf(kept.rules[g.begun.rules]), g.begun.rules);
    const x = replay(g, contentFor(g.chapter)); const now = facts(x);
    const at = g.facts.turns.findIndex((p, i) => p !== now.turns[i]);
    assert.ok(at < 0 && now.end === g.facts.end, `Chapter ${g.chapter}, seed ${g.seed}: ${at < 0 ? 'the end' : `turn ${at + 1}`} is different. If the engine was meant to change, raise ENGINE in begun.js and run node tools/golden.mjs. If not, this change breaks saved campaigns.`);
  }
});

test('the rules of every chapter are sound, and damaged ones are noticed', () => {
  for (const id of ['1918', '1920', '1934']) {
    const c = readContent(id);
    assert.deepEqual(faults(c, LANG[id]), [], id);
    assert.equal(readContent(id, plain(c.ruleset)).print, c.print, 'rules keep their print on the way through a file');
    const harm = (f) => { const r = plain(c.ruleset); f(r); try { return faults(readContent(id, r), LANG[id]).length > 0; } catch { return true; } };
    assert.ok(harm((r) => { r.events[0].options[0].effects = [['fn', 'format', 'c:']]; }), 'an unknown function');
    assert.ok(harm((r) => { r.events[1].if = ['weather.rain', '==', true]; }), 'an unknown figure');
    assert.ok(harm((r) => { r.events[1].if = ['date', '~', '1920-01']; }), 'an unknown operator');
    assert.ok(harm((r) => { r.events[2].window = null; }), 'a dispatch without a time');
    assert.ok(harm((r) => { r.events = {}; }), 'no dispatches');
  }
});

test('a campaign keeps its rules when the game changes, or takes up the new ones, and can be played again either way', () => {
  const old = readContent('1920');
  // Tomorrow’s game: one dispatch more, one gone, and cheaper bread.
  const r = plain(old.ruleset);
  r.events = r.events.filter((e) => e.id !== 'songs');
  r.events.find((e) => e.id === 'butter').options[0].effects = [['people', 9]];
  const next = readContent('1920', r);
  assert.notEqual(next.print, old.print);
  const contentFor = (p) => (p === old.print ? old : next);
  for (const change of [false, true]) {
    const dice = lcg(9); let s = Peace.newGame(old, { from: history(old, 'dem'), seed: 'keeps' });
    while (s.phase !== 'over') {
      const c = change && s.turn > 9 ? next : old;
      if (s.turn === 10 && s.rules !== c.print) { s = Peace.resume(plain(s), c); assert.equal(s.log.at(-1).do, 'rules'); }
      step(s, c, 'sensible', dice);
    }
    assert.deepEqual(plain(replay(plain(s), contentFor)), plain(s));
    assert.deepEqual(rulesUsed(s), change ? [old.print, next.print] : [old.print]);
    assert.equal(!!s.done.butter && s.rules, change ? next.print : old.print);
    assert.ok(story(s, change ? next : old).flatMap((x) => x.decisions).every(Boolean));
  }
});

test('a file is enough: with nothing else at hand the campaign in it can be played again', () => {
  const c = readContent('1920');
  const s = playCampaign(c, { party: 'lsdsp', seed: 31, bot: 'random' });
  const text = fileText(s, c);
  const rules = JSON.parse(text).rules;
  assert.deepEqual(Object.keys(rules), [c.print]);
  const { start, ...rest } = rules[c.print]; // the opening has the name of a leader
  assert.ok(start && !/ /.test(JSON.stringify(rest)), 'no sentence among the rules');
  assert.deepEqual(readText(text), plain(s));
  assert.deepEqual(plain(ruleset(c.print)), plain(c.ruleset));
  const dir = mkdtempSync(join(tmpdir(), 'latvia-')); const file = join(dir, 'campaign.json'); writeFileSync(file, text);
  const said = execFileSync(process.execPath, [fileURLToPath(new URL('../tools/replay.mjs', import.meta.url)), file], { encoding: 'utf8' });
  assert.match(said, /the same campaign, \d+ commands, 31 turns, word for word/);
});

test('campaigns from before 0.8 go on under the rules of the day, and say why they cannot be played again', () => {
  const c = readContent('1918');
  const s = plain(War.newGame(c, { party: 'lzs', seed: 'old' }));
  for (const k of ['begun', 'rules', 'engine']) delete s[k];
  War.resume(s, c);
  assert.equal(s.rules, c.print); assert.equal(s.log.length, 0);
  assert.match(whyNot(s), /before version 0\.8/);
});
