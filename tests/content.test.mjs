// The data files must only refer to things that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent, readData } from '../tools/content-node.mjs';
import { STATS, isRegistered } from '../docs/js/engine/dsl.js';
import '../docs/js/engine/special.js';
import { parseMonth, monthKey } from '../docs/js/engine/calendar.js';

const c = readContent();
const OWNERS = ['LV', 'RED', 'GER', 'WRA', 'EST'];
const FORCES = ['red', 'ger', 'est', 'wra'];
const flagsSet = new Set(['plot', 'gerFactor', 'inflation', 'fleetUntil', 'mySeats', 'elected', 'defBonus', 'offBonus']);

function checkPath(path, where) {
  if (path in STATS || ['office', 'seat', 'party.id', 'date', 'held', 'span', 'stance'].includes(path)) return;
  const [head, key] = path.split('.');
  if (head === 'rel') assert.ok(c.countries[key], `${where}: unknown country ${key}`);
  else if (head === 'region' || head === 'fort') assert.ok(c.regions[key] || path === 'fort', `${where}: unknown region ${key}`);
  else if (head === 'force') assert.ok(FORCES.includes(key), `${where}: unknown force ${key}`);
  else if (head === 'done' || head === 'since') assert.ok(c.eventById[key], `${where}: unknown event ${key}`);
  else assert.equal(head, 'flag', `${where}: unknown path ${path}`);
}
function checkCond(cond, where) {
  if (!cond) return;
  if (!Array.isArray(cond)) { (cond.any ?? cond.all ?? [cond.not]).forEach((x) => checkCond(x, where)); return; }
  if (typeof cond[0] !== 'string') { cond.forEach((x) => checkCond(x, where)); return; }
  checkPath(cond[0], where);
  assert.ok(['==', '!=', '>', '<', '>=', '<=', 'in'].includes(cond[1]), `${where}: operator ${cond[1]}`);
  if (cond[0].startsWith('region.')) for (const o of [cond[2]].flat()) assert.ok(OWNERS.includes(o), `${where}: owner ${o}`);
  if (cond[0].startsWith('flag.')) flagsRead.push([cond[0].slice(5), where]);
}
const flagsRead = [];
function checkEffects(list, where) {
  for (const e of list ?? []) {
    if (e[0] === 'fn') { assert.ok(isRegistered(e[1]), `${where}: function ${e[1]}`); continue; }
    const [path, value] = e[0] === '=' ? e.slice(1) : e;
    checkPath(path, where);
    assert.notEqual(value, undefined, `${where}: ${path} has no value`);
    if (path.startsWith('region.')) assert.ok(OWNERS.includes(value), `${where}: owner ${value}`);
    if (path === 'seat') assert.ok(c.seats[value], `${where}: seat ${value}`);
    if (path.startsWith('flag.')) flagsSet.add(path.slice(5));
  }
}
function checkOdds(odds, where) {
  if (!odds) return;
  assert.ok(odds.base >= 0 && odds.base <= 1, `${where}: base odds`);
  for (const [path] of odds.mods ?? []) { checkPath(path, where); if (path.startsWith('flag.')) flagsRead.push([path.slice(5), where]); }
}
function checkItem(x, where) {
  checkCond(x.if, where); checkCond(x.show, where);
  checkEffects(x.effects, where); checkOdds(x.odds, where);
  if (x.odds) { assert.ok(x.win?.result && x.lose?.result, `${where}: a gamble needs both results`); checkEffects(x.win.effects, where); checkEffects(x.lose.effects, where); }
  else if (!x.special) assert.ok(x.result, `${where}: no result text`);
}

test('events are well formed', () => {
  assert.equal(new Set(c.events.map((e) => e.id)).size, c.events.length, 'duplicate event ids');
  for (const e of c.events) {
    const [from, to] = e.window.map(parseMonth);
    assert.ok(from <= to && from >= parseMonth(c.scenario.start) && to <= parseMonth('1920-09'), `${e.id}: window`);
    assert.ok(e.title && e.text.length && e.options.length >= 2, `${e.id}: incomplete`);
    assert.ok(e.filler || e.archive || e.archive === null, `${e.id}: say what happened, or that the episode is invented`);
    assert.ok(e.options.some((o) => !o.if), `${e.id}: needs an option that is always open`);
    assert.equal(new Set(e.options.map((o) => o.id)).size, e.options.length, `${e.id}: duplicate options`);
    assert.ok(e.options.filter((o) => o.historical).length <= 1, `${e.id}: one history at most`);
    if (e.then) assert.ok(c.eventById[e.then], `${e.id}: follow-up`);
    checkCond(e.if, e.id);
    for (const o of e.options) { assert.ok(o.label && o.hint, `${e.id}/${o.id}: label or hint`); checkItem(o, `${e.id}/${o.id}`); }
  }
});

test('actions are well formed', () => {
  assert.equal(new Set(c.actions.map((a) => a.id)).size, c.actions.length, 'duplicate action ids');
  for (const a of c.actions) {
    assert.ok(a.label && a.desc, a.id);
    if (a.group.startsWith('country:')) assert.ok(c.countries[a.group.slice(8)], a.id);
    if (a.if) assert.ok(a.needs, `${a.id}: blocked actions must say why`);
    checkItem(a, a.id);
  }
});

test('every flag that is read is set somewhere', () => {
  for (const [flag, where] of flagsRead) assert.ok(flagsSet.has(flag) || flag.startsWith('did_'), `${where} reads flag.${flag}, which nothing sets`);
});

test('every month has its history, and the map has every place', () => {
  for (let t = parseMonth(c.scenario.start); t <= parseMonth(c.scenario.end); t++) {
    assert.ok(c.archive[monthKey(t)], `archive ${monthKey(t)}`);
    assert.ok(c.news.world[monthKey(t)], `world news ${monthKey(t)}`);
  }
  for (const r of Object.keys(c.regions)) {
    assert.ok(c.map.regions[r]?.length > 100, r);
    for (const n of c.regions[r].adjacent) assert.ok(c.regions[n].adjacent.includes(r), `${r} and ${n} disagree about being neighbours`);
  }
  for (const k of Object.keys(c.countries)) if (k !== 'britain') assert.ok(c.map.countries[k], k);
  c.news.local.forEach((x) => checkCond(x.if, x.head));
  c.news.voices.forEach((x) => checkCond(x.if, x.from));
});

test('rules and wording are kept apart in every chapter, and each has its half of everything', () => {
  for (const chapter of ['1918', '1920', '1934']) {
    // Nothing that a translator has to change is among the rules.
    const walk = (x, f) => { if (typeof x === 'string') assert.ok(!/[ \u0080-\uffff]/.test(x), `${chapter}/${f}: “${x}” is wording and belongs in data/lang`); else if (x && typeof x === 'object') Object.values(x).forEach((y) => walk(y, f)); };
    for (const f of ['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'endings']) walk(readData(`${chapter}/${f}.json`), f);
    for (const f of ['events', 'actions']) {
      const rules = readData(`${chapter}/${f}.json`); const words = new Map(readData(`lang/en/${chapter}/${f}.json`).map((x) => [x.id, x]));
      assert.deepEqual([...words.keys()].sort(), rules.map((x) => x.id).sort(), `${chapter}/${f}`);
      for (const r of rules) for (const part of ['options', 'variants']) {
        const said = new Set((words.get(r.id)[part] ?? []).map((x) => x.id)); const there = new Set((r[part] ?? []).map((x) => x.id));
        for (const id of said) assert.ok(there.has(id), `${chapter}/${r.id}: wording for ${part} “${id}”, which has no rule`);
        if (part === 'options') for (const id of there) assert.ok(said.has(id), `${chapter}/${r.id}: “${id}” has no wording`);
      }
    }
    // Small stories are remembered by their ids.
    const N = readContent(chapter).news; const seen = new Set();
    for (const list of ['local', 'voices', 'front', 'wartime', 'neighbours']) for (const x of N[list] ?? []) { assert.ok(x.id && !seen.has(x.id), `${chapter}: ${list} ${x.id ?? x.head}`); seen.add(x.id); assert.ok(x.head ?? x.text, `${chapter}: ${x.id} has no wording`); }
  }
});
