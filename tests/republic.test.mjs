// Chapter 2, 1920–1934: the content refers to things that exist, the rules hold in every campaign,
// and what the screen says is what the engine does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import { playCampaign, history, step, lcg } from '../tools/bots-1920.mjs';
import * as G from '../docs/js/engine/republic/turn.js';
import * as P from '../docs/js/engine/republic/parliament.js';
import { ceiling, income, lineEffect, LINES } from '../docs/js/engine/republic/economy.js';
import { STATS, apply, isRegistered, seatsOf } from '../docs/js/engine/republic/lang.js';
import { resultOf1920 } from '../docs/js/engine/republic/endings.js';
import { validate } from '../docs/js/engine/republic/validate.js';
import { monthKey, monthOf, parseMonth } from '../docs/js/engine/calendar.js';
import { advice, TABS } from '../docs/js/ui/republic/panels.js';
import { describe } from '../docs/js/ui/republic/words.js';

const c = readContent('1920');
const S = c.scenario;
const PARTIES = ['lzs', 'dem', 'lsdsp'];
const T = parseMonth;

// ---------------------------------------------------------------- content

const read = []; const written = new Set(['did', 'used', 'movedAt', 'workedThisTurn', 'lastAbroad', 'metAbroad', 'timesOut', 'timesIn', 'lastSwing', 'regime', 'place', 'regained', 'treaty', 'promised', 'loyal', 'thunder', 'valka']);
function checkPath(path, where) {
  if (path in STATS || ['office', 'party.id', 'date', 'held', 'span', 'strength', 'seats', 'lost', 'turns.out'].includes(path)) return;
  const [head, key] = path.split('.');
  const known = { rel: c.countries, region: c.regions, works: c.regions, mood: S.blocs, seats: S.blocs, in: S.blocs, project: S.projects, line: S.lines, done: c.eventById, since: c.eventById }[head];
  if (known) assert.ok(key in known || (head === 'mood' && key === '@bloc'), `${where}: unknown ${path}`);
  else assert.equal(head, 'flag', `${where}: unknown path ${path}`);
}
function checkCond(cond, where) {
  if (!cond) return;
  if (!Array.isArray(cond)) { (cond.any ?? cond.all ?? [cond.not]).forEach((x) => checkCond(x, where)); return; }
  if (typeof cond[0] !== 'string') { cond.forEach((x) => checkCond(x, where)); return; }
  checkPath(cond[0], where);
  assert.ok(['==', '!=', '>', '<', '>=', '<=', 'in'].includes(cond[1]), `${where}: operator ${cond[1]}`);
  if (cond[0].startsWith('flag.')) read.push([cond[0].slice(5), where]);
}
function checkEffects(list, where) {
  for (const e of list ?? []) {
    if (e[0] === 'fn') { assert.ok(isRegistered(e[1]), `${where}: function ${e[1]}`); continue; }
    const [path, value] = e[0] === '=' ? e.slice(1) : e;
    checkPath(path, where);
    assert.notEqual(value, undefined, `${where}: ${path} has no value`);
    if (path.startsWith('flag.')) written.add(path.slice(5));
  }
}
function checkItem(x, where) {
  checkCond(x.if, where); checkCond(x.show, where); checkEffects(x.effects, where);
  if (x.odds) {
    for (const [path] of x.odds.mods ?? []) { checkPath(path, where); if (path.startsWith('flag.')) read.push([path.slice(5), where]); }
    assert.ok(x.win?.result && x.lose?.result, `${where}: a gamble needs both results`);
    checkEffects(x.win.effects, where); checkEffects(x.lose.effects, where);
  } else if (!x.special) assert.ok(x.result, `${where}: no result text`);
}

test('events and actions only refer to things that exist', () => {
  assert.equal(new Set(c.events.map((e) => e.id)).size, c.events.length, 'duplicate event ids');
  for (const e of c.events) {
    const [from, to] = e.window.map(T);
    assert.ok(from <= to && from >= T('1920-09') && to <= T('1934-05'), `${e.id}: window`);
    assert.ok(e.title && e.text.length && e.options.length >= 2, `${e.id}: incomplete`);
    assert.ok(e.archive || e.archive === null, `${e.id}: say what happened, or that the episode is invented`);
    assert.equal(new Set(e.options.map((o) => o.id)).size, e.options.length, `${e.id}: duplicate options`);
    assert.ok(e.options.filter((o) => o.historical).length <= 1 || e.options.every((o) => !o.historical || o.show), `${e.id}: one history at most`);
    if (e.then) assert.ok(c.eventById[e.then], `${e.id}: follow-up`);
    if (e.ministry) assert.ok(S.ministries[e.ministry], `${e.id}: ministry`);
    checkCond(e.if, e.id);
    for (const o of e.options) { assert.ok(o.label && o.hint, `${e.id}/${o.id}: label or hint`); checkItem(o, `${e.id}/${o.id}`); }
  }
  assert.equal(new Set(c.actions.map((a) => a.id)).size, c.actions.length, 'duplicate action ids');
  for (const a of c.actions) {
    assert.ok(a.label && (a.desc || ['project', 'work'].includes(a.special)), a.id);
    if (a.group.startsWith('country:')) assert.ok(c.countries[a.group.slice(8)], a.id);
    if (a.if) assert.ok(a.needs, `${a.id}: blocked actions must say why`);
    checkItem(a, a.id);
  }
  for (const [id, p] of Object.entries(S.projects)) {
    assert.equal(p.texts.length, p.steps, id);
    assert.ok((p.record || p.record === null) && p.headline && p.body, id);
    for (const b of [...(p.likes ?? []), ...(p.dislikes ?? [])]) assert.ok(S.blocs[b], id);
    checkEffects(p.each, id); checkEffects(p.finish, id); checkCond(p.show, id); if (p.if) { assert.ok(p.needs, id); checkCond(p.if, id); }
    if (p.vote) { assert.equal(p.news.length, p.steps - 1, id); for (const x of p.vote.wants) { checkCond(x.if, id); for (const b of Object.keys(x.goodwill)) assert.ok(S.blocs[b], id); } }
  }
  for (const [id, r] of Object.entries(c.regions)) { assert.equal(r.work.texts.length, 3, id); assert.ok(r.work.record, id); checkEffects(r.work.each, id); checkEffects(r.work.finish, id); assert.equal(r.second.texts.length, r.second.steps, id); assert.ok(r.second.record && r.second.headline && r.second.body && r.second.name !== r.work.name, id); checkEffects(r.second.each, id); checkEffects(r.second.finish, id); }
  for (const [flag, where] of read) assert.ok(written.has(flag) || flag.startsWith('did_') || ['q', 'debt', 'lats'].includes(flag), `${where} reads flag.${flag}, which nothing sets`);
});

test('the real elections add up, and every bloc has a price or a refusal', () => {
  for (const e of S.elections) assert.equal(Object.values(e.base).reduce((a, b) => a + b, 0), 100, e.t);
  for (const id of S.order) {
    const b = S.blocs[id];
    if (b.never.includes('*')) continue;
    assert.equal(b.prices.length, 2, id);
    for (const p of b.prices) { assert.ok(p.label, id); if (p.type === 'line') assert.ok(LINES.includes(p.line)); else if (p.type === 'project') assert.ok(S.projects[p.project]); else assert.equal(p.type, 'ministry'); }
  }
});

test('every turn has its history', () => {
  for (let t = T('1920-09'), span = G.spanAt(t); t <= T('1934-05'); t += span, span = G.spanAt(t)) {
    const months = Array.from({ length: span }, (_, i) => monthKey(t + i));
    assert.ok(months.some((m) => c.archive[m]), `archive for ${months[0]}`);
    assert.ok(months.some((m) => c.news.world[m]), `world news for ${months[0]}`);
  }
});

test('the newspaper always has something for its front page', () => {
  for (const list of [c.news.front, c.news.local]) for (const x of list) { assert.ok(x.head && x.body); checkCond(x.if, x.head); }
  c.news.voices.forEach((x) => checkCond(x.if, x.from));
  const leads = [];
  for (let seed = 1; seed <= 12; seed++) for (const x of playCampaign(c, { seed, party: PARTIES[seed % 3] }).history) leads.push(x.head);
  const small = leads.filter((h) => c.news.local.some((x) => x.head === h)).length;
  assert.ok(small / leads.length < 0.04, `${small} of ${leads.length} front pages were small news`);
});

test('no real newspaper is named, and nothing is left unfinished in the text', () => {
  const all = JSON.stringify([c.events, c.news, c.archive, c.endings, c.actions, S, c.regions, c.countries]);
  for (const x of ['Jaunākās Ziņas', 'Latvis', 'Brīvā Zeme', 'Sociāldemokrāts', 'Rigasche', 'Segodnya', 'Сегодня', 'TODO', 'undefined', 'lorem']) assert.ok(!all.includes(x), x);
  // Placeholders are only filled in where the engine knows how.
  for (const e of c.events) if (!e.dynamic && !e.regional) assert.ok(!/\{[A-Za-z]+\}|@bloc/.test(JSON.stringify(e)), e.id);
});

// ---------------------------------------------------------------- campaigns

const NIGHTS = ['night_plan', 'night_pm', 'night_sd', 'night_min', 'night_opp', 'night_left'];
function watch(s) {
  for (const [k, [lo, hi]] of Object.entries(STATS)) assert.ok(Number.isFinite(s.stats[k]) && s.stats[k] >= lo && s.stats[k] <= hi, `${k} = ${s.stats[k]}`);
  for (const [k, b] of Object.entries(s.blocs)) assert.ok(b.mood >= 0 && b.mood <= 100 && Number.isInteger(b.seats) && b.seats >= 0, k);
  assert.equal(seatsOf(s, S.order), s.chamber.size, 'every seat belongs to somebody');
  assert.ok(s.ap >= 0 && s.ap <= 4, `ap ${s.ap}`);
  assert.ok(validate(JSON.parse(JSON.stringify(s))), `a save in phase ${s.phase} must load`);
  if (s.phase === 'act' || s.phase === 'event' || s.phase === 'budget') {
    assert.ok(s.cabinet, 'there is a cabinet whenever there is no talk of one');
    assert.equal(s.cabinet.in.includes(s.bloc), s.office !== 'opposition', `${s.office} in ${s.cabinet.in}`);
    assert.equal(s.cabinet.head === s.bloc && s.cabinet.you === 'head', s.office === 'pm');
    assert.equal(new Set(s.cabinet.in).size, s.cabinet.in.length);
  }
  if (s.phase === 'event') assert.ok(G.eventOptions(s, G.currentEvent(s, c)).some((o) => o.enabled), `${s.queue[0]}: nothing can be chosen`);
  if (s.phase === 'budget') { assert.equal(monthOf(s.t), 1); assert.equal(s.office, 'pm'); }
}

test('campaigns of every party and temper reach an end, and the rules hold all the way', () => {
  const seen = new Set(); const places = new Set();
  let n = 0;
  for (const party of PARTIES) for (const bot of ['sensible', 'history', 'random']) for (let seed = 1; seed <= 45; seed++) {
    const s = playCampaign(c, { party, bot, seed: seed * 31 + n, onStep: watch });
    n += 1;
    for (const id of Object.keys(s.done)) seen.add(id);
    const nights = NIGHTS.filter((id) => s.done[id]);
    if (s.over.lost) { assert.equal(nights.length, 0); continue; }
    places.add(s.over.id);
    assert.equal(nights.length, 1, `one night of 15 May, not ${nights}`);
    assert.equal(s.history.length, 31);
    for (const [id, k] of Object.entries(s.projects)) assert.ok(k <= S.projects[id].steps, `${id} went past its last step`);
    assert.ok(['mine', 'theirs', 'parliament'].includes(s.flags.regime));
    if (party === 'lsdsp') assert.notEqual(s.flags.regime, 'mine', 'a Social Democrat cannot lead the coup');
    if (s.done.night_min) assert.equal(s.cabinet.head, 'farmers', 'the dispatch names Ulmanis as head of the cabinet');
    const r = JSON.parse(JSON.stringify(resultOf1920(s)));
    assert.ok(r.kind && r.regime && r.date === '1934-05' && Object.values(r.seats).reduce((a, b) => a + b, 0) === 100);
  }
  const missing = c.events.filter((e) => !e.dynamic && !e.regional && e.id !== 'peace' && !seen.has(e.id)).map((e) => e.id);
  assert.deepEqual(missing, [], 'events that never come up');
  for (const id of ['leader', 'minister', 'adviser', 'outside', 'interned', 'abroad', 'saved']) assert.ok(places.has(id), `nobody ends as ${id}`);
});

test('the same seed and the same choices give the same campaign, also after saving and loading', () => {
  const a = playCampaign(c, { party: 'dem', seed: 77 });
  const r = lcg(77);
  let s = G.newGame(c, { from: history(c, 'dem'), seed: 'sim-77' });
  while (s.phase !== 'over') { step(s, c, 'sensible', r); s = validate(JSON.parse(JSON.stringify(s))); }
  assert.deepEqual(s, JSON.parse(JSON.stringify(a)));
});

test('damaged saves are refused', () => {
  const good = playCampaign(c, { seed: 5 });
  assert.ok(validate(good));
  for (const bad of [null, {}, { ...good, v: 9 }, { ...good, chapter: '1918' }, { ...good, phase: 'dance' }, { ...good, stats: {} }, { ...good, blocs: { left: { seats: 3 } } }, { ...good, regions: null }, { ...good, phase: 'talks', talks: null }]) assert.equal(validate(bad), null);
});

// ---------------------------------------------------------------- cabinets, promises, money

/** The first moment at which test(s) is true, in some campaign. */
function find(when, { party = 'lzs', bot = 'sensible', tries = 60 } = {}) {
  for (let seed = 1; seed <= tries; seed++) {
    const r = lcg(seed);
    const s = G.newGame(c, { from: history(c, party), seed: `find-${seed}` });
    for (let i = 0; s.phase !== 'over' && i < 900; i++) { if (when(s)) return s; step(s, c, bot, r); }
  }
  throw new Error('No such moment');
}

test('a cabinet needs willing partners who can bear each other, and enough seats', () => {
  // The first cabinet: nobody is in it already, so nobody comes along without a price.
  const s = find((x) => x.phase === 'talks' && x.talks.kind === 'lead' && P.floorSeats(x) === 40 && !['left', 'centre'].some((id) => x.cabinet?.in.includes(id)));
  assert.match(P.whyNot(s, c, {}), /at least 40 seats/);
  assert.match(P.whyNot(s, c, { left: [0, 1], right: [0, 1] }), /same room/);
  assert.ok(P.whyNot(s, c, { red: [0] }));
  for (const id of ['left', 'minor', 'centre', 'latgale']) s.blocs[id].mood = 60;
  assert.match(P.whyNot(s, c, { left: [] }), /agree on a price/);
  assert.equal(P.whyNot(s, c, { left: [0], centre: [0] }), null);
  s.blocs.centre.mood = 30;
  assert.match(P.whyNot(s, c, { left: [0], centre: [0] }), /both/);
  s.blocs.centre.mood = 10;
  assert.match(P.whyNot(s, c, { left: [0], centre: [0, 1] }), /will not join/);
  assert.throws(() => G.form(s, c, { left: [0], centre: [0] }));
});

test('broken promises about money cost friends, kept ones make them', () => {
  const at = () => { const s = find((x) => x.phase === 'budget' && Object.values(x.cabinet.promises).flat().some((p) => p.type === 'line')); return structuredClone(s); };
  const s = at();
  const [bloc, list] = Object.entries(s.cabinet.promises).find(([, l]) => l.some((p) => p.type === 'line'));
  const p = list.find((x) => x.type === 'line');
  const before = s.blocs[bloc].mood; const trust = s.stats.trust;
  G.budget(s, c, { farms: 1, schools: 1, army: 1, towns: 1, trade: 1 });
  assert.ok(s.blocs[bloc].mood < before - 10 && s.stats.trust < trust);
  const k = at();
  const lines = { farms: 0, schools: 0, army: 0, towns: 0, trade: 0, [p.line]: p.min };
  G.budget(k, c, lines);
  assert.ok(k.blocs[bloc].mood > before + 4);
  assert.deepEqual(k.budget.lines, lines);
});

test('nobody can spend coins that do not exist', () => {
  const s = structuredClone(find((x) => x.phase === 'budget'));
  const most = ceiling(s, c);
  assert.ok(most >= income(s, c).total);
  assert.throws(() => G.budget(s, c, { farms: 6, schools: 6, army: 6, towns: 6, trade: 6 }));
  assert.throws(() => G.budget(s, c, { farms: -1, schools: 1, army: 1, towns: 1, trade: 1 }));
  assert.throws(() => G.budget(s, c, { farms: 1.5, schools: 1, army: 1, towns: 1, trade: 1 }));
});

test('the arrows in the budget tell the truth: more coins never make a line fall', () => {
  for (let x = 0; x <= 100; x += 10) for (let coins = 0; coins < 6; coins++) assert.ok(lineEffect(x, coins + 1) > lineEffect(x, coins));
  assert.ok(Math.abs(lineEffect(50, 2)) < 0.6, 'an average figure stands still on two coins');
});

test('two national bills a half-year, and each project once', () => {
  const s = structuredClone(find((x) => x.phase === 'act' && x.office === 'pm' && x.ap === 3 && G.allActions(x, c).filter((a) => a.action.id === 'project' && a.enabled).length > 3));
  s.stats.money = 20;
  const can = () => G.allActions(s, c).filter((x) => x.action.id === 'project' && x.enabled).map((x) => x.target);
  const [a, b] = can();
  G.act(s, c, 'project', a);
  assert.ok(!can().includes(a));
  G.act(s, c, 'project', b);
  assert.deepEqual(can(), []);
  assert.throws(() => G.act(s, c, 'project', a));
});

test('the risk shown is the sum of the reasons shown, and nobody falls in the last spring', () => {
  const s = structuredClone(find((x) => x.phase === 'act' && x.office === 'pm' && x.span === 6));
  const sum = P.riskParts(s, c).reduce((a, [, v]) => a + v, 0);
  assert.ok(Math.abs(P.risk(s, c) - Math.min(0.88, Math.max(0.01, sum))) < 1e-9);
  for (let seed = 1; seed <= 60; seed++) {
    let office = null;
    playCampaign(c, { party: PARTIES[seed % 3], seed, bot: seed % 2 ? 'random' : 'sensible', onStep: (x) => { if (x.phase === 'paper' && x.t >= T('1934-04') && x.t <= T('1934-05') && office) assert.equal(x.fell, null); if (x.phase === 'act') office = x.office; } });
  }
});

test('odds on the screen are the odds that are rolled', () => {
  const base = find((x) => x.phase === 'act' && x.office === 'opposition' && G.listActions(x, c, 'parliament').some((a) => a.action.id === 'motion' && a.enabled));
  const shown = G.listActions(base, c, 'parliament').find((a) => a.action.id === 'motion').odds;
  let won = 0; const N = 3000;
  for (let i = 0; i < N; i++) { const s = structuredClone(base); s.rng = (i * 2654435761) >>> 0; if (G.act(s, c, 'motion').won) won += 1; }
  assert.ok(Math.abs(won / N - shown) < 0.035, `${won / N} against ${shown}`);
});

// ---------------------------------------------------------------- what is carried over

const opening = (more, party = 'lzs', seed = 3) => G.newGame(c, { from: history(c, party, more), seed: `open-${seed}` });
const RED = (...ids) => ({ regions: { ...c.start.regions, ...Object.fromEntries(ids.map((x) => [x, 'RED'])) } });

test('a Latvia without a region stays without it, and pays for it', () => {
  const whole = opening({}); const less = opening(RED('latgale'));
  assert.equal(whole.lost, null);
  assert.equal(less.lost, 'latgale');
  assert.ok(less.blocs.latgale.seats < whole.blocs.latgale.seats / 3);
  assert.equal(seatsOf(less, S.order), 150);
  assert.ok(income(less, c).total <= income(whole, c).total);
  for (const pair of [['latgale', 'vidzeme'], ['vidzeme', 'zemgale'], ['kurzeme', 'latgale']]) {
    for (let seed = 1; seed <= 6; seed++) playCampaign(c, { party: PARTIES[seed % 3], seed, bot: 'random', from: history(c, PARTIES[seed % 3], RED(...pair)), onStep: watch });
  }
});

test('regions held by anybody but Soviet Russia have come home by September 1920', () => {
  const s = opening({ regions: { ...c.start.regions, kurzeme: 'WRA', vidzeme: 'EST', zemgale: 'GER' } });
  assert.deepEqual(Object.values(s.regions).map((r) => r.owner), Array(5).fill('LV'));
  assert.ok(s.stats.farms < opening({}).stats.farms, 'but they were late');
});

test('the four occasions come only to those who have lost something, and seldom succeed', () => {
  const quest = c.events.filter((e) => e.regional).map((e) => e.id);
  assert.equal(quest.length, 4);
  for (let seed = 1; seed <= 25; seed++) for (const id of Object.keys(playCampaign(c, { seed, bot: 'random' }).done)) assert.ok(!quest.includes(id));
  const rate = (bot, n) => { let back = 0; for (let seed = 1; seed <= n; seed++) if (playCampaign(c, { seed, bot, from: history(c, 'lzs', RED('latgale')) }).flags.regained) back += 1; return back / n; };
  assert.ok(rate('sensible', 260) < 0.09, 'an ordinary campaign');
  const devoted = rate('devoted', 260);
  assert.ok(devoted > 0.04 && devoted < 0.2, `a devoted campaign: ${devoted}`);
});

test('without a peace treaty the first dispatch is about the treaty, and the campaign goes on', () => {
  for (let seed = 1; seed <= 8; seed++) { const s = playCampaign(c, { seed, party: PARTIES[seed % 3], from: history(c, PARTIES[seed % 3], { treaty: false }), onStep: watch }); assert.ok(s.done.peace, 'the treaty has a dispatch of its own'); assert.ok(s.over); }
});

// ---------------------------------------------------------------- the last night

const springs = [];
for (const party of PARTIES) for (let seed = 1; seed <= 40; seed++) {
  const r = lcg(seed + 500);
  const s = G.newGame(c, { from: history(c, party), seed: `spring-${seed}` });
  while (s.phase !== 'over' && !(s.phase === 'event' && NIGHTS.includes(s.queue[0]))) step(s, c, seed % 3 ? 'sensible' : 'random', r);
  if (s.phase === 'event') springs.push(s);
}

test('parliament can be saved from every seat, at poor odds, and the score does not depend on the choice', () => {
  const kinds = new Set();
  for (const s of springs) {
    const e = G.currentEvent(s, c);
    kinds.add(e.id);
    const saving = G.eventOptions(s, e).filter((o) => JSON.stringify(o.option.win?.effects ?? '').includes('"saved"'));
    assert.ok(saving.length, `${e.id}: no way to try`);
    for (const o of saving) assert.ok(o.odds >= 0.03 && o.odds <= (s.flags.amended ? 0.43 : 0.36), `${e.id}: ${o.odds}` /* a parliament that has just mended itself is harder to close */);
    const scores = new Set(G.eventOptions(s, e).filter((o) => o.enabled).map((o) => {
      const x = structuredClone(s); const r = lcg(1);
      G.decide(x, c, o.option.id);
      while (x.phase !== 'over') { if (x.phase === 'act') G.endTurn(x, c); else step(x, c, 'sensible', r); }
      return x.over.score;
    }));
    assert.equal(scores.size, 1, `${e.id}: ${[...scores]}`);
  }
  for (const id of NIGHTS) assert.ok(kinds.has(id), `${id} never seen`);
});

test('only a head of government who agreed to it can lead the coup, and never a Social Democrat', () => {
  for (const s of springs) {
    const e = G.currentEvent(s, c);
    const lead = e.options.some((o) => JSON.stringify([o.effects, o.win?.effects]).includes('"mine"'));
    if (lead) { assert.equal(s.office, 'pm'); assert.notEqual(s.party, 'lsdsp'); assert.equal(s.flags.plan, 'yours'); }
  }
  assert.ok(springs.some((s) => s.party === 'dem' && s.queue[0] === 'night_plan'), 'the Democratic Centre can stand in his place too');
});

// ---------------------------------------------------------------- what the player is told

test('advice leads to something that can be done, and every sentence is finished', () => {
  const tabs = TABS.map(([id]) => id);
  for (let seed = 1; seed <= 24; seed++) {
    playCampaign(c, { party: PARTIES[seed % 3], seed: seed + 900, bot: seed % 4 ? 'sensible' : 'random', from: history(c, PARTIES[seed % 3], seed % 5 ? {} : RED('latgale')), onStep: (s) => {
      if (s.phase !== 'act') return;
      for (const a of advice(s, c)) {
        assert.ok(a.who && a.text && !/undefined|NaN|null|\[object/.test(a.text), a.text);
        for (const [text, target] of a.links) {
          assert.ok(tabs.includes(target) || c.regions[target] || c.countries[target], `${text}: ${target}`);
          if (c.regions[target]) assert.ok(G.listActions(s, c, 'region', target).some((x) => x.enabled), text);
          if (c.countries[target]) assert.ok(G.listActions(s, c, `country:${target}`).some((x) => x.enabled), text);
          if (target === 'abroad') assert.ok(Object.keys(c.countries).some((id) => G.listActions(s, c, `country:${id}`).some((x) => x.enabled)), text);
          if (target === 'projects' && /Push|Go to Projects/.test(text) && /promised|currency/.test(a.text)) assert.ok(G.listActions(s, c, 'project', /currency/.test(a.text) ? 'lats' : Object.keys(S.projects).find((id) => a.text.includes(S.projects[id].name))).some((x) => x.enabled), a.text);
        }
      }
    } });
  }
});

test('changes shown after a decision match what happened', () => {
  const s = structuredClone(find((x) => x.phase === 'act' && x.office === 'pm' && x.ap > 0));
  const before = { ...s.stats };
  const o = G.allActions(s, c).find((x) => x.enabled && x.action.id === 'members');
  const out = G.act(s, c, o.action.id, o.target);
  for (const d of out.deltas) if (d.path in STATS) { assert.equal(d.from, before[d.path]); assert.equal(d.to, s.stats[d.path]); }
  assert.ok(describe(out.deltas, c).every((x) => x.text && !/undefined|NaN/.test(x.text)));
  const all = S.order.filter((b) => b !== 'red').map((b) => ({ path: `mood.${b}`, from: 50, to: 47 }));
  assert.deepEqual(describe(all, c), [{ text: 'Every other party −3', good: false }]);
});

test('a treaty that comes with a dispatch is finished once, and pays once', () => {
  const at = (n) => { const s = playTo('1927-01'); s.projects.moscow = n; s.flags.sovietTrade = false; s.marks = []; s.stats.trade = 40; s.stats.towns = 40; s.rel.russia = 0; return s; };
  const sign = (s, id) => { const o = c.eventById.sovtrade.options.find((x) => x.id === id); return apply(s, o.effects, { c }); };
  for (const n of [0, 1, 2]) {
    const s = at(n); sign(s, 'sign');
    assert.equal(s.projects.moscow, 3); assert.equal(s.flags.sovietTrade, true); assert.deepEqual(s.marks, ['star']);
    assert.ok(s.stats.trade > 47 && s.stats.trade <= 49 + 0.01, `trade ${s.stats.trade}`);
  }
  for (const [n, want] of [[0, 2], [1, 2], [2, 2]]) { const s = at(n); sign(s, 'small'); assert.equal(s.projects.moscow, want, 'a third of a treaty is not the whole of it'); assert.ok(!s.flags.sovietTrade); }
  const old = playTo('1927-01'); old.projects.moscow = 5;
  assert.equal(G.resume(old, c).projects.moscow, 3, 'a campaign from before 0.7.1 is put right when it is opened');
});
/** A sensible campaign, stopped at a given month with nothing left on the desk. */
function playTo(month) {
  const r = lcg(5); const s = G.newGame(c, { from: history(c, 'lzs'), seed: 'stop' });
  while (s.t < T(month) || s.phase !== 'act') step(s, c, 'sensible', r);
  return s;
}
