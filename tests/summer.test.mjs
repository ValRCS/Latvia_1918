// Version 0.9.5: the war of the summer of 1940, a plan with Kaunas, and what it means to have them inside already.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import { lcg, opening, step } from '../tools/bots-1934.mjs';
import * as G from '../docs/js/engine/thirties/turn.js';
import { comeChance } from '../docs/js/engine/thirties/sum.js';
import { targets } from '../docs/js/engine/thirties/front.js';
import { kaunasChance, settleChance, summerHold, summerOdds } from '../docs/js/engine/thirties/summer.js';
import { estonia, isGone, standing } from '../docs/js/engine/thirties/situation.js';
import { ceded } from '../docs/js/engine/thirties/peace.js';
import { parseMonth as T } from '../docs/js/engine/calendar.js';
import { objective } from '../docs/js/ui/thirties/advice.js';

const c = readContent('1934');
const plain = (x) => JSON.parse(JSON.stringify(x));
const ALL = ['kurzeme', 'latgale', 'riga', 'vidzeme', 'zemgale'];
/** The evening of 16 June 1940, with this army, these friends and these guests. */
function june({ way = 'leader', army = 80, people = 65, guests = 0, est = 'stood', kaunas = null, seed = 1, content = c } = {}) {
  let s; // now and then a leader is shown the door before 1938: then the next campaign
  for (let k = 0; !s || s.phase === 'over'; k++) {
    const r = lcg(seed + k * 1000); s = G.newGame(content, { from: opening(content, way), way, seed: `june-${seed + k * 1000}` });
    for (let n = 0; n < 900 && s.phase !== 'over' && !(s.phase === 'event' && s.t === T('1938-01')); n++) step(s, content, 'nobody', r);
  }
  Object.assign(s.stats, { men: army, arms: army, army, people, lines: 80, recog: 70, law: 60, fair: 60 });
  Object.assign(s, { t: T('1940-06'), span: 1, phase: 'event', queue: [way === 'leader' && !s.flags.saeima ? 'june16' : 'june16_s'], war: null, callup: 2, office: 'pm' });
  Object.assign(s.flags, { guests, estonia: est, june: 'come', passedJune: true, peace: undefined, fallen: undefined }); if (kaunas) s.flags.lithuania = kaunas;
  for (const id of ALL) s.regions[id].owner = 'LV';
  return s;
}
const resist = (s, first = 'border', content = c) => { G.decide(s, content, 'resist'); G.decide(s, content, first); return s; };
/** From the order to the end of the war. `note` is the answer to the pencil. */
function fightOut(s, note, look = () => {}) {
  const r = lcg(7);
  for (let n = 0; n < 200 && s.war && !s.flags.fallen; n++) { look(s); if (s.phase === 'event' && s.queue[0] === 'summer_note') { const o = G.eventOptions(s, G.currentEvent(s, c), c).filter((x) => x.enabled).map((x) => x.option.id); G.decide(s, c, o.includes(note) ? note : o[0]); } else step(s, c, 'mixed', r); }
  return s;
}
const share = (n, f) => { let k = 0; for (let seed = 1; seed <= n; seed++) k += f(seed); return k / n; };

test('an order to resist begins a war that goes on until Rīga falls or somebody signs', () => {
  const seen = { week: 0, later: 0, autumn: 0, peace: 0 };
  for (const way of ['leader', 'saeima']) for (const army of [60, 80, 95]) for (let seed = 1; seed <= 25; seed++) {
    const s = resist(june({ way, army, seed })); const stages = [];
    if (s.flags.fallen) { assert.deepEqual([s.queue[0], s.flags.weeks, s.war], ['june_broken', 0, null]); seen.week++; continue; }
    assert.equal(s.queue[0], 'summer_day7'); assert.equal(objective(s, c)[0], 'Hold Rīga until autumn'); assert.equal(standing(s, 'russia'), 'war');
    fightOut(s, seed % 2 ? 'lease' : 'on', (x) => { if (x.phase === 'act') { stages.push(x.war.stage); assert.equal(x.callup, 2); assert.ok(targets(x, c).every((id) => x.regions[id].owner === 'LV')); } });
    assert.deepEqual(stages, [...stages].sort()); assert.ok(s.t <= T('1940-11'));
    if (s.flags.peace) {
      seen.peace++; assert.equal(standing(s, 'russia'), 'treatySummer');
      assert.ok(s.flags.guests > 0 || ceded(s).length > 0, 'it never leaves Latvia whole and without guests'); assert.ok(isGone(s, 'estonia') || s.phase === 'event');
    } else { assert.equal(s.flags.fallen, 'conquered'); assert.ok(s.flags.weeks >= 1); seen[s.flags.weeks === 4 ? 'autumn' : 'later']++; }
  }
  for (const [k, n] of Object.entries(seen)) assert.ok(n > 1, `${k}: ${n}`);
});

test('the chances on the page are the chances in the war', () => {
  let said = [0, 0]; let was = [0, 0]; const n = 160;
  for (let seed = 1; seed <= n; seed++) {
    const s = june({ army: 82, seed }); const copy = plain(s); const o = summerOdds(s, c); assert.deepEqual(plain(s), copy, 'nothing changes in the campaign that is asked');
    const e = G.eventOptions(s, G.currentEvent(s, c), c).find((x) => x.option.id === 'resist'); assert.equal(e.shows.id, 'june'); assert.equal(e.also.id, 'summer');
    said = [said[0] + o.week, said[1] + o.peace]; resist(s); was[0] += !s.flags.fallen; fightOut(s, 'lease'); was[1] += !!s.flags.peace;
  }
  for (const [i, name] of [[0, 'a week'], [1, 'a peace']]) assert.ok(Math.abs(said[i] - was[i]) / n < 0.12, `${name}: said ${(said[i] / n).toFixed(2)}, was ${(was[i] / n).toFixed(2)}`);
});

test('an army is worth more than before, nothing is safe, and whoever has let them in has hardly a hope', () => {
  const at = (x) => summerOdds(june(x), c);
  assert.ok(at({ army: 95 }).peace > at({ army: 80 }).peace && at({ army: 80 }).peace > at({ army: 60 }).peace);
  assert.ok(at({ est: 'stood' }).peace > at({ est: 'signed' }).peace); assert.ok(at({ kaunas: 'stood' }).peace > at({}).peace);
  assert.ok(at({ army: 95, people: 65 }).peace < 0.4, 'no safe road'); assert.ok(at({ army: 95, people: 65 }).peace > 0.15, 'but a road');
  for (const army of [60, 80, 95]) {
    assert.ok(at({ army, guests: 2, est: 'signed' }).peace < 0.002, 'twenty-five thousand inside are the end');
    const few = at({ army, guests: 1, est: 'signed' }).peace; assert.ok(few < 0.05 && few < at({ army, est: 'signed' }).peace);
  }
  const few = at({ army: 95, guests: 1, est: 'signed' }).peace; assert.ok(few > 0.002, `a tiny chance is a chance: ${few}`);
  const s = june({ army: 80 }); assert.ok(comeChance({ ...s, flags: { ...s.flags, guests: 0 } }, c, 'june') < comeChance({ ...s, flags: { ...s.flags, guests: 1 } }, c, 'june'));
});

test('who fights beside you closes a side of the map', () => {
  const at = (x, stage) => { const s = june(x); s.war = { since: s.t, months: 0, spirit: 6, summer: true, stage }; s.t = T(stage < 2 ? '1940-06' : '1940-07'); s.phase = 'act'; return s; };
  assert.deepEqual(targets(at({}, 0), c), ['latgale'], 'Estonia holds the north, and nobody is in Lithuania yet');
  assert.deepEqual(targets(at({ est: 'signed' }, 0), c), ['latgale', 'vidzeme']);
  assert.deepEqual(targets(at({}, 1), c), ['latgale', 'zemgale']); assert.deepEqual(targets(at({ kaunas: 'stood' }, 1), c), ['latgale']); assert.deepEqual(targets(at({ kaunas: 'stood' }, 2), c), ['latgale', 'zemgale']);
  const s = at({ kaunas: 'stood' }, 1); assert.equal(estonia(s), 'fighting'); assert.equal(standing(s, 'lithuania'), 'fighting'); assert.ok(!isGone(s, 'lithuania')); s.t = T('1940-07'); assert.ok(isGone(s, 'lithuania') && !isGone(s, 'estonia')); s.war = null; assert.ok(isGone(s, 'estonia'));
  assert.ok(settleChance(at({}, 2), c) > settleChance(at({}, 1), c)); assert.equal(settleChance(at({}, 0), c), 0); assert.ok(settleChance(at({ guests: 2 }, 2), c) < settleChance(at({ guests: 1 }, 2), c));
  const north = at({}, 2); const friends = structuredClone(north); Object.assign(friends.rel, { finland: 80, sweden: 80 }); friends.projects.north = 3; assert.ok(settleChance(friends, c) > settleChance(north, c), 'the north carries the note');
  assert.ok(summerHold(at({ guests: 2 }, 1), c, 'riga') < summerHold(at({}, 1), c, 'riga'));
});

test('a plan with Kaunas is worth one night', () => {
  const s = june(); s.projects.kaunas = 2; const at = (rel) => kaunasChance({ ...s, rel: { ...s.rel, lithuania: rel } }, c); assert.ok(at(80) > at(20) && at(100) <= 0.7);
  const nights = share(80, (seed) => { const x = june({ seed }); Object.assign(x.projects, { kaunas: 2 }); x.rel.lithuania = 60; x.flags.guests = 2; x.stats.law = 5; x.queue = ['june14']; x.flags.june = undefined; G.decide(x, c, 'stand'); if (x.flags.june !== 'come') return 0; assert.ok(['stood', 'signed'].includes(x.flags.lithuania)); G.decide(x, c, 'names'); assert.equal(x.queue[0], 'kaunas_night'); const e = G.currentEvent(x, c); assert.equal(/Lithuania refused/.test(e.text.join()), x.flags.lithuania === 'stood'); return x.flags.lithuania === 'stood'; });
  assert.ok(nights > 0.2 && nights < 0.75, String(nights));
  const none = june(); none.queue = ['june14']; G.decide(none, c, 'stand'); assert.ok(!none.queue.includes('kaunas_night')); assert.equal(none.flags.lithuania, undefined);
});

test('a peace of the summer has an ending of its own, and weeks that were held are counted', () => {
  let peace = 0; let late = 0; const weeks = {};
  for (let seed = 1; seed <= 60; seed++) {
    const s = resist(june({ army: 92, seed })); fightOut(s, ['lease', 'east', 'both'][seed % 3]); const r = lcg(seed);
    for (let n = 0; n < 300 && s.phase !== 'over'; n++) { if (s.phase === 'event') { const e = G.currentEvent(s, c); assert.ok(!['june15_quiet', 'note_trains', 'note_minister', 'may', 'tradepact'].includes(e.id), e.id); assert.ok(!/last winter|in February|March 1940|nine months of peace/.test(e.text.join(' ')), `${e.id}: ${e.text}`); } step(s, c, 'mixed', r); }
    assert.equal(s.phase, 'over'); assert.ok(!/\{|undefined/.test(s.over.war), s.over.war); assert.match(s.over.war, /June 1940/);
    if (s.flags.peace) { peace++; late += s.over.latvia === 'late'; assert.ok(['guests', 'smaller', 'late', 'client'].includes(s.over.latvia), s.over.latvia); } else { assert.equal(s.over.latvia, 'conquered'); (weeks[s.flags.weeks] ??= []).push(s.over.score); }
  }
  assert.ok(peace > 8, String(peace)); assert.ok(Object.keys(weeks).length >= 3, Object.keys(weeks).join());
});

test('a campaign that keeps older rules has the June that it had', () => {
  const r = plain(c.ruleset); delete r.rules.summer; const gone = r.events.filter((e) => /^summer_|^kaunas_night$/.test(e.id)).map((e) => e.id); assert.equal(gone.length, 7);
  r.events = r.events.filter((e) => !gone.includes(e.id)); for (const id of ['june16', 'june16_s']) { const e = r.events.find((x) => x.id === id); e.variants = (e.variants ?? []).filter((v) => v.id !== 'summer'); delete e.options.find((o) => o.id === 'resist').also; }
  const old = readContent('1934', r); const after = new Set();
  for (let seed = 1; seed <= 40; seed++) { const s = june({ army: 90, seed, content: old }); assert.ok(!/how long it takes/.test(G.currentEvent(s, old).options.find((o) => o.id === 'resist').hint)); G.decide(s, old, 'resist'); after.add(s.queue[0]); assert.ok(!s.war); }
  assert.deepEqual([...after].sort(), ['june_broken', 'june_held']);
});
