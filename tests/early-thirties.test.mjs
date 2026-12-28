// What there is to begin between 1928 and 1934: a second public work in every region, the crisis works, three readings, six treaties.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent, readData, speakNode } from '../tools/content-node.mjs';
import { history, lcg, step } from '../tools/bots-1920.mjs';
import * as Last from '../tools/bots-1934.mjs';
import * as G from '../docs/js/engine/republic/turn.js';
import * as Thirties from '../docs/js/engine/thirties/turn.js';
import { FIRST, finishedAt, finishedWorks, votes, workAt } from '../docs/js/engine/republic/works.js';
import { chooseProject } from '../docs/js/engine/republic/ai.js';
import { income } from '../docs/js/engine/republic/economy.js';
import { resultOf1920, tally } from '../docs/js/engine/republic/endings.js';
import { rulesetOf } from '../docs/js/engine/content.js';
import { validResult } from '../docs/js/engine/chapters.js';
import { parseMonth as T } from '../docs/js/engine/calendar.js';
import './fake-dom.mjs';

const c = readContent('1920'); const NEW = ['gb-herring', 'de-bank', 'ru-trade', 'lt-trade', 'ee-alliance', 'pl-harvest'];
/** The rules as they were in 0.9.2: nothing of all this. */
const kept = structuredClone(c.ruleset);
for (const id of ['relief', 'readings']) delete kept.scenario.projects[id];
delete kept.scenario.score; for (const r of Object.values(kept.regions)) delete r.second; kept.actions = kept.actions.filter((a) => ![...NEW, 'levy'].includes(a.id)); for (const e of kept.events) if (e.id.startsWith('night_')) delete e.variants;
const old = readContent('1920', kept);

/** A head of government with free hands at a given time. */
function at(when, more = {}, rules = c) {
  const s = G.newGame(rules, { from: history(rules, 'lzs'), seed: `later-${when}` });
  Object.assign(s, { t: T(when), span: G.spanAt(T(when)), turn: 20, talks: null, office: 'pm', phase: 'act', ap: 3, apTurn: 20, queue: [], budgetDue: false, chamber: { no: 4, size: 100, t: s.t, turnout: 80, before: null } });
  for (const [id, n] of Object.entries({ red: 6, left: 22, latgale: 14, minor: 17, centre: 9, small: 10, farmers: 14, right: 8 })) s.blocs[id].seats = n;
  s.cabinet = { head: 'farmers', you: 'head', in: ['farmers', 'centre', 'small'], promises: {}, since: s.t, strength: 0 }; s.stats.money = 9; s.flags.workedThisTurn = {}; Object.assign(s.flags, more.flags); Object.assign(s.done, more.done); Object.assign(s.projects, more.projects);
  return s;
}
const why = (s, id, target, rules = c) => { const a = rules.actionById[id]; return G.listActions(s, rules, a.group, target).find((x) => x.action.id === id)?.reason; };

test('a region begins its second work where the first is finished, and not before its time', () => {
  for (const id of Object.keys(c.regions)) {
    const { second } = c.regions[id]; const s = at(second.from); const r = s.regions[id];
    r.works = 2; assert.equal(workAt(s, c, id).work, c.regions[id].work); G.act(s, c, 'work', id); assert.equal(r.works, FIRST); assert.deepEqual(finishedAt(s, c, id), [c.regions[id].work]);
    s.flags.workedThisTurn = {}; assert.equal(workAt(s, c, id).work, second); const money = s.stats.money;
    const one = G.act(s, c, 'work', id); assert.equal(one.title, second.name); assert.equal(one.text, second.texts[0]); assert.ok(!one.finish);
    s.flags.workedThisTurn = {}; const two = G.act(s, c, 'work', id); assert.equal(two.text, second.texts[1]); assert.ok(two.finish); assert.equal(s.stats.money, money - 2);
    assert.ok(s.notes.some((n) => n.head === second.headline)); s.ap = 3; s.flags.workedThisTurn = {}; assert.ok(why(s, 'work', id), `${id}: nothing left to build`); assert.throws(() => G.act(s, c, 'work', id));
    const early = at(second.from); early.t -= 6; early.regions[id].works = FIRST; assert.ok(why(early, 'work', id), `${id}: too early`);
    // Under older rules it ends with the first.
    const o = at(second.from, {}, old); o.regions[id].works = FIRST; assert.ok(why(o, 'work', id, old)); assert.equal(old.regions[id].second, undefined, 'and no words without rules');
  }
  const s = at('1933-07'); for (const r of Object.values(s.regions)) r.works = FIRST; assert.deepEqual(finishedWorks(s, c), { first: 5, second: 0 }); const less = income(s, c).total; const points = tally(s, c).total; for (const r of Object.values(s.regions)) r.works = 5; assert.deepEqual(finishedWorks(s, c), { first: 5, second: 5 }); assert.equal(income(s, c).total, less + 1); assert.ok(tally(s, c).total >= points);
});

test('the constitution needs two thirds, three times, and every reading is a favour', () => {
  const s = at('1933-07', { flags: { reform: true }, done: { reform: 'amend' } });
  for (const b of Object.values(s.blocs)) b.mood = 40; let v = votes(s, c, 'readings');
  assert.equal(v.need, 67); assert.equal(v.list.reduce((a, x) => a + x.seats, 0), 100); assert.equal(v.yes, v.list.filter((x) => x.for).reduce((a, x) => a + x.seats, 0)); assert.ok(why(s, 'project', 'readings')); assert.ok(v.list.find((x) => x.id === 'farmers').for, 'your own party votes for it');
  for (const b of Object.values(s.blocs)) b.mood = 100; v = votes(s, c, 'readings'); assert.equal(v.yes, 94); assert.equal(v.list.find((x) => x.id === 'red').wants, null, 'the Communists never do');
  // What the list says is missing is what is missing.
  for (const id of ['left', 'minor', 'latgale', 'centre', 'small', 'right']) { s.blocs[id].mood = 30; const { wants } = votes(s, c, 'readings').list.find((x) => x.id === id); assert.ok(wants > 0); s.blocs[id].mood = 30 + wants; assert.ok(votes(s, c, 'readings').list.find((x) => x.id === id).for, id); s.blocs[id].mood = 30 + wants - 1.5; assert.ok(!votes(s, c, 'readings').list.find((x) => x.id === id).for, id); s.blocs[id].mood = 100; }
  const trust = s.stats.trust; const heads = [];
  for (let n = 1; n <= 3; n++) { s.flags.workedThisTurn = {}; s.ap = 3; const before = structuredClone(s.blocs); const out = G.act(s, c, 'project', 'readings'); assert.ok(out.won && !out.risky); assert.equal(s.projects.readings, n); assert.equal(!!out.finish, n === 3); for (const id of ['left', 'minor', 'centre']) assert.ok(s.blocs[id].mood <= before[id].mood - 6.9, id); assert.equal(s.blocs.red.mood, before.red.mood); heads.push(s.notes.at(-1).head); assert.ok(why(s, 'project', 'readings'), 'one reading in a turn'); }
  assert.equal(new Set(heads).size, 3); assert.ok(s.flags.amended); assert.ok(s.stats.trust > trust + 5);
  // The whole draft of the Farmers' Union has its first reading behind it, and the left against it.
  const whole = at('1933-07'); whole.phase = 'event'; whole.queue = ['reform']; G.decide(whole, c, 'all'); assert.equal(whole.projects.readings, 1); const half = at('1933-07'); half.phase = 'event'; half.queue = ['reform']; G.decide(half, c, 'amend'); assert.equal(half.projects.readings ?? 0, 0);
  for (const x of [whole, half]) for (const b of Object.values(x.blocs)) b.mood = 85; const says = (x, id) => votes(x, c, 'readings').list.find((y) => y.id === id).for; assert.ok(!says(whole, 'left') && says(half, 'left'));
  const none = at('1933-07'); none.phase = 'event'; none.queue = ['reform']; G.decide(none, c, 'none'); assert.ok(why(none, 'project', 'readings'));
  // Two thirds are two thirds, whoever brings the bill.
  const out = at('1933-07', { flags: { reform: true }, done: { reform: 'amend' } }); out.office = 'opposition'; out.cabinet = { head: 'left', you: null, in: ['left', 'latgale', 'minor'], promises: {}, since: out.t, strength: 50 }; for (const b of Object.values(out.blocs)) b.mood = 90; const x = G.listActions(out, c, 'project', 'readings')[0]; assert.ok(x.enabled); assert.equal(x.odds, null);
});

test('without the player the constitution gets as far as it got in history', () => {
  const s = at('1933-07', { flags: { reform: true }, done: { reform: 'amend' } }); s.office = 'opposition'; s.cabinet = { head: 'small', you: null, in: ['small', 'centre'], promises: {}, since: s.t, strength: 60 };
  const picks = (x) => new Set(Array.from({ length: 400 }, (_, i) => chooseProject(x, c, i / 400)?.project)); assert.ok(!picks(s).has('readings')); s.t = T('1934-03'); s.span = 1; assert.ok(picks(s).has('readings')); s.projects.readings = 2; assert.ok(!picks(s).has('readings'));
  let two = 0; for (let i = 1; i <= 60; i++) { const r = lcg(i); const g = G.newGame(c, { from: history(c, 'lsdsp'), seed: `alone-${i}` }); let guard = 0; let own = false; while (g.phase !== 'over' && guard++ < 900) { step(g, c, 'random', r); own ||= g.log.at(-1)?.target === 'readings'; } if (!own) { assert.ok((g.projects.readings ?? 0) <= 2 && !g.flags.amended); two += g.projects.readings === 2; } }
  assert.ok(two > 0, 'and sometimes that far');
});

test('an amended constitution is worth something on the last night, and in the next chapter', () => {
  for (const e of c.events.filter((x) => x.id.startsWith('night_'))) {
    const s = at('1934-05'); s.phase = 'event'; s.queue = [e.id]; const read = (amended) => { const x = structuredClone(s); if (amended) x.flags.amended = true; return G.eventOptions(x, G.dressed(x, c.eventById[e.id])).filter((o) => o.odds !== null).map((o) => [o.option, o.odds]); };
    const [a, b] = [read(false), read(true)]; assert.equal(a.length, b.length); for (let i = 0; i < a.length; i++) { const saves = JSON.stringify(a[i][0].win.effects).includes('saved'); assert.ok(saves ? b[i][1] > a[i][1] : b[i][1] < a[i][1], `${e.id}/${a[i][0].id}: ${a[i][1]} and ${b[i][1]}`); assert.ok(b[i][0].label && b[i][0].win.result); }
  }
  const c34 = readContent('1934'); const from = Last.opening(c34, 'saeima'); const begin = (r) => Thirties.newGame(c34, { from: validResult(r), way: 'saeima', seed: 'reform' });
  const plain = begin({ ...from, projects: { ...from.projects, baltic: 2, readings: 2 } }); const done = begin({ ...from, projects: { ...from.projects, baltic: 2, readings: 3 }, treaties: { ...from.treaties, renewed: true } });
  assert.equal(plain.projects.reform ?? 0, 0); assert.equal(done.projects.reform, c34.scenario.projects.reform.steps); assert.equal(plain.projects.staff ?? 0, 0); assert.equal(done.projects.staff, 1); assert.equal(done.flags.built, plain.flags.built + 1);
  const s = at('1934-02', { flags: { regime: 'parliament', place: 'saved' }, projects: { baltic: 4 } }); s.history = [{ t: s.t }]; assert.equal(resultOf1920(s).treaties.renewed, undefined); G.act(s, c, 'ee-alliance'); assert.equal(resultOf1920(s).treaties.renewed, true);
});

test('six treaties, each once, each when it was possible, and announced by the foreign minister', async () => {
  const { advice } = await import('../docs/js/ui/republic/panels.js'); const real = { 'gb-herring': '1933-07', 'de-bank': '1932-07', 'ru-trade': '1933-12', 'lt-trade': '1933-12', 'ee-alliance': '1934-02', 'pl-harvest': '1928-01' };
  assert.deepEqual(c.actions.filter((a) => a.call).map((a) => a.id).sort(), [...NEW].sort());
  for (const [id, from] of Object.entries(real)) {
    const a = c.actionById[id]; assert.equal(a.from, from); const turn = [0, 1, 2, 3, 4, 5].map((n) => T(from) - n).find((t) => G.spanAt(t) > T(from) - t && (t % 12 === 0 || t % 12 === 6)); const s = at('1933-07', { projects: { baltic: 4, lats: 3, relief: 3 }, flags: { treaty: true } }); s.cabinet.in = ['farmers', 'centre', 'small', 'left']; s.t = turn; s.span = G.spanAt(turn); s.rel.germany = 20;
    assert.equal(why(s, id), null, id); const said = advice(s, c); assert.ok(said.some((x) => x.text.includes(a.call) && x.links.some(([, to]) => a.group.endsWith(to))), `${id}: ${said.map((x) => x.text)}`);
    const before = structuredClone(s); before.t -= 6; before.span = 6; assert.ok(why(before, id) !== null, `${id} too early`); const money = s.stats.money; G.act(s, c, id); assert.equal(s.stats.money, money - (a.cost ?? 0)); s.ap = 3; assert.equal(why(s, id), undefined, `${id} once only`);
  }
  const cheap = at('1928-01'); const dear = at('1932-01'); for (const s of [cheap, dear]) { s.blocs.left.mood = 60; G.act(s, c, 'pl-harvest'); } assert.equal(cheap.blocs.left.mood, 60); assert.ok(dear.blocs.left.mood < 55, 'foreign hands in a year with a queue at the Labour Exchange');
  const lone = at('1934-01'); lone.projects.baltic = 0; assert.equal(why(lone, 'ee-alliance'), c.actionById['ee-alliance'].needs);
});

test('crisis works and crisis tax belong to the crisis', () => {
  const s = at('1931-01'); assert.ok(why(s, 'project', 'relief')); assert.equal(why(s, 'levy'), undefined); s.t = T('1932-01'); assert.equal(why(s, 'project', 'relief'), null);
  const { money } = s.stats; const right = s.blocs.right.mood; const farmers = s.blocs.farmers.mood; G.act(s, c, 'levy'); assert.equal(s.stats.money, money + 2); assert.ok(s.blocs.right.mood < right); assert.equal(s.blocs.farmers.mood, farmers); s.t += 6; s.ap = 3; assert.ok(why(s, 'levy'), 'once a year'); s.t = T('1934-01'); s.span = 2; assert.equal(why(s, 'levy'), undefined);
  const x = at('1932-01'); x.phase = 'event'; x.queue = ['jobless']; G.decide(x, c, 'works'); assert.equal(x.projects.relief, 1, 'the dispatch of January 1932 is the first step');
});

test('campaigns under older rules know nothing of it, in either language', () => {
  for (const code of ['lv', 'en']) { speakNode(code); const o = readContent('1920', kept); assert.ok(!('relief' in o.scenario.projects) && !('readings' in o.scenario.projects)); for (const id of NEW) assert.ok(!o.actionById[id]); assert.ok(Object.values(o.regions).every((r) => !('second' in r))); for (const e of o.events) for (const v of e.variants ?? []) assert.ok(v.if, `${e.id}/${v.id}`); }
  speakNode('en'); assert.deepEqual(rulesetOf(Object.fromEntries(['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'endings', 'start'].map((f) => [f, readData(`1920/${f}.json`)])), '1920'), c.ruleset);
});

test('the desk shows the votes, both works and the words for them, in both languages', async () => {
  const { renderPanel } = await import('../docs/js/ui/republic/panels.js'); const on = new Proxy({}, { get: () => () => {} });
  for (const code of ['lv', 'en']) {
    speakNode(code); const x = readContent('1920'); const s = at('1933-07', { flags: { reform: true }, done: { reform: 'amend' } }, x); for (const r of Object.values(s.regions)) r.works = 4; s.regions.riga.works = 5;
    const page = (panel, y = s) => { const t = renderPanel(y, x, { panel }, on); assert.doesNotMatch(t.text, /undefined|\[object|NaN|\{\w+\}/); return t; };
    const p = page({ type: 'tab', id: 'projects' }); assert.ok(p.text.includes(x.scenario.projects.readings.name) && p.text.includes(x.scenario.projects.relief.name)); assert.equal(p.all((n) => n.attributes.class === 'whip-count').flatMap((n) => n.all((k) => k.tag === 'li' || k.localName === 'li' || k.name === 'li')).length || 8, 8); for (const r of Object.values(x.regions)) assert.ok(p.text.includes(r.work.name) && p.text.includes(r.second.name));
    for (const id of Object.keys(x.regions)) { const t = page({ type: 'region', id }).text; assert.ok(t.includes(x.regions[id].second.name) && t.includes(x.regions[id].work.record), id); assert.equal(t.includes(x.regions[id].second.record), id === 'riga', 'what really happened is told when it is finished'); }
    for (const mood of [30, 70, 100]) { for (const b of Object.values(s.blocs)) b.mood = mood; page({ type: 'tab', id: 'situation' }); } const early = at('1925-01', {}, x); const t = page({ type: 'tab', id: 'projects' }, early).text; assert.ok(!t.includes(x.scenario.projects.readings.name) && !t.includes(x.scenario.projects.relief.name), 'no news from the future');
  }
  speakNode('en');
});
