// Chapter 3, 1934–1940: the content, the rules, what the player is told, and the odds that were promised.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import { playCampaign, step, lcg, opening, PLANS } from '../tools/bots-1934.mjs';
import { playCampaign as playChapter2 } from '../tools/bots-1920.mjs';
import * as G from '../docs/js/engine/thirties/turn.js';
import { STATS, PILLARS, HIDDEN, isRegistered, get, seatsOf, unity } from '../docs/js/engine/thirties/lang.js';
import { report, spread } from '../docs/js/engine/thirties/reports.js';
import { balance, comeChance, estoniaChance, parts, totals } from '../docs/js/engine/thirties/sum.js';
import { driftRegime, palaceParts, palaceRisk } from '../docs/js/engine/thirties/regime.js';
import { holdChance, targets } from '../docs/js/engine/thirties/front.js';
import { refusalChance, house } from '../docs/js/engine/thirties/special.js';
import { tally } from '../docs/js/engine/thirties/endings.js';
import { validate } from '../docs/js/engine/thirties/validate.js';
import { wayOf } from '../docs/js/engine/thirties/start.js';
import { resultOf1920 } from '../docs/js/engine/republic/endings.js';
import { overlay } from '../docs/js/engine/wording.js';
import { monthKey, parseMonth as T } from '../docs/js/engine/calendar.js';

const c = readContent('1934');
const S = c.scenario;
const WAYS = ['leader', 'saeima'];
const PARTIES = ['lzs', 'dem', 'lsdsp'];
const BOTS = ['random', 'history', ...Object.keys(PLANS)];

// ---------------------------------------------------------------- content

const read = [];
const written = new Set(['guests', 'shame', 'terms', 'nerve', 'fought', 'fallen', 'peace', 'june', 'passedJune', 'november', 'client', 'out', 'fate', 'dead', 'honour', 'built', 'debt', 'parity', 'monument', 'oldBases', 'truce', 'party', 'asked_men', 'asked_places', 'asked_gates', 'roll', 'mainFront', 'signals', 'winter']);
function checkPath(path, where) {
  if (path in STATS || ['office', 'party.id', 'date', 'held', 'span', 'strength', 'seats', 'lost', 'way', 'unity', 'callup', 'war', 'season', 'estonia', 'terms', 'cancede', 'ceded', 'signed'].includes(path)) return;
  const [head, key] = path.split('.');
  if (head === 'month') { assert.ok(Number(key) >= 1 && Number(key) <= 12, `${where}: ${path}`); return; }
  const known = { rel: c.countries, region: c.regions, works: c.regions, had: c.regions, bloc: S.blocs, seats: S.blocs, in: S.blocs, mood: S.pillars, chair: S.chairs, first: S.chairs, project: S.projects, line: S.lines, done: c.eventById }[head];
  if (known) assert.ok(key in known || (head === 'bloc' && key === '@bloc'), `${where}: unknown ${path}`);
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
    if (e[0] === 'fn') { assert.ok(isRegistered(e[1]), `${where}: function ${e[1]}`); if (['advance'].includes(e[1])) assert.ok(S.projects[e[2]], where); if (e[1] === 'again') assert.ok(c.eventById[e[2]], where); continue; }
    const [path, value] = e[0] === '=' ? e.slice(1) : e;
    checkPath(path, where);
    assert.notEqual(value, undefined, `${where}: ${path} has no value`);
    if (path.startsWith('flag.')) written.add(path.slice(5));
  }
}
function checkItem(x, where) {
  checkCond(x.if, where); checkCond(x.show, where); checkEffects(x.effects, where);
  if (x.shows) assert.ok(G.GAUGE_IDS.includes(x.shows), `${where}: shows ${x.shows}`);
  if (x.if) assert.ok(x.needs || x.special, `${where}: a closed door needs a reason`);
  if (x.odds) {
    for (const [path] of x.odds.mods ?? []) { checkPath(path, where); if (path.startsWith('flag.')) read.push([path.slice(5), where]); }
    assert.ok(x.win?.result && x.lose?.result, `${where}: a gamble needs both results`);
    checkEffects(x.win.effects, where); checkEffects(x.lose.effects, where);
  } else if (!x.special) assert.ok(x.result, `${where}: no result text`);
}

/** Variants: each has a condition and a name, and only words options that are there. */
function checkVariants(x, where) {
  assert.equal(new Set((x.variants ?? []).map((v) => v.id)).size, (x.variants ?? []).length, `${where}: duplicate variants`);
  for (const v of x.variants ?? []) {
    assert.ok(v.id && v.if, `${where}: a variant needs a name and a condition`);
    checkCond(v.if, `${where}/${v.id}`); checkEffects(v.effects, `${where}/${v.id}`);
    for (const o of v.options ?? []) {
      assert.ok(x.options.some((k) => k.id === o.id), `${where}/${v.id}: no option ${o.id}`);
      checkEffects(o.effects, `${where}/${v.id}/${o.id}`);
      if (o.shows) assert.ok(G.GAUGE_IDS.includes(o.shows), `${where}/${v.id}: shows ${o.shows}`);
    }
  }
}

test('dispatches, decisions and projects only refer to things that exist', () => {
  assert.equal(new Set(c.events.map((e) => e.id)).size, c.events.length, 'duplicate event ids');
  for (const e of c.events) {
    const [from, to] = e.window.map(T);
    assert.ok(from <= to && from >= T(S.start) && to <= T(S.end), `${e.id}: window`);
    assert.ok(e.title && e.text.length && e.options.length, `${e.id}: incomplete`);
    assert.ok(e.called || e.options.length >= 2, `${e.id}: one option is no choice`);
    assert.ok(e.filler || e.dynamic || e.archive, `${e.id}: documented events need an archive note`);
    assert.equal(new Set(e.options.map((o) => o.id)).size, e.options.length, `${e.id}: duplicate options`);
    assert.ok(e.options.some((o) => !o.if && !o.cost && !o.show) || e.options.filter((o) => o.show).length >= 2, `${e.id}: needs an option that is always open`);
    assert.ok(e.options.filter((o) => o.historical).length <= 1, `${e.id}: one history at most`);
    checkCond(e.if, e.id); checkVariants(e, e.id);
    for (const o of e.options) { assert.ok(o.label && o.hint, `${e.id}/${o.id}: label or hint`); checkItem(o, `${e.id}/${o.id}`); }
  }
  assert.equal(new Set(c.actions.map((a) => a.id)).size, c.actions.length, 'duplicate action ids');
  for (const [id, k] of Object.entries(c.countries)) { checkVariants(k, id); checkCond(k.envoyIf, id); }
  for (const [id, x] of [...Object.entries(c.endings.latvia), ...Object.entries(c.endings.you), ...Object.entries(c.endings.pairs)]) checkVariants(x, id);
  for (const a of c.actions) { checkVariants(a, a.id); assert.ok(a.label, a.id); if (a.group.startsWith('country:')) assert.ok(c.countries[a.group.slice(8)], a.id); checkItem(a, a.id); }
  for (const [id, p] of Object.entries(S.projects)) {
    assert.equal(p.texts.length, p.steps, id);
    for (const x of [p.each, p.finish, ...Object.values(p.step ?? {})]) checkEffects(x, id);
    for (const [n, cond] of Object.entries(p.stepIf ?? {})) { checkCond(cond, id); assert.ok(p.stepNeeds[n], `${id} ${n}: no reason`); }
    for (const b of [...(p.likes ?? []), ...(p.dislikes ?? [])]) assert.ok(S.blocs[b], id);
  }
  for (const r of Object.values(c.regions)) { assert.equal(r.work.texts.length, 3); checkEffects(r.work.each, r.name); checkEffects(r.work.finish, r.name); }
  for (const id of Object.keys(S.finishedBefore)) assert.ok(id in readContent('1920').scenario.projects, `chapter 2 has no project ${id}`);
  for (const row of [...S.risks, ...S.economy.rows]) { assert.equal(typeof row[0], 'string'); checkCond(row[2], row[0]); }
  for (const list of [c.news.front, c.news.local, c.news.voices]) for (const x of list) checkCond(x.if, x.head ?? x.from);
  for (const [flag, where] of read) assert.ok(written.has(flag) || flag.startsWith('did_'), `${where} reads flag.${flag}, which nothing sets`);
});

test('elections add up, and every bloc that can govern has a price', () => {
  for (const e of S.elections) assert.equal(Object.values(e.base).reduce((a, b) => a + b, 0), 100, e.t);
  for (const [id, b] of Object.entries(S.blocs)) assert.ok(b.never.includes('*') || b.prices.length === 2, id);
});

test('every turn has its history, and every ending its words', () => {
  let turns = 0;
  for (let t = T(S.start), span = G.spanAt(t); t <= T(S.end); t += span, span = G.spanAt(t)) {
    const months = Array.from({ length: span }, (_, i) => monthKey(t + i));
    assert.ok(months.some((m) => c.archive[m]), `archive for ${months[0]}`);
    assert.ok(months.some((m) => c.news.world[m]), `world news for ${months[0]}`);
    turns += 1;
  }
  assert.equal(turns, G.TURNS);
  for (const pair of Object.keys(c.endings.pairs)) { const [a, b] = pair.split(':'); assert.ok(c.endings.latvia[a] && c.endings.you[b], pair); }
});

test('rules and wording are kept apart, and fit together', () => {
  // Nothing that a translator has to change is among the rules.
  const strings = [];
  const walk = (x) => { if (typeof x === 'string') strings.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
  for (const f of ['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'endings']) walk(readRules(f));
  for (const x of strings) assert.ok(!/ /.test(x), `“${x}” is wording and belongs in data/lang`);
  assert.deepEqual(overlay([{ id: 'a', n: 1 }, { id: 'b', n: 2 }], [{ id: 'b', text: 'x' }]), [{ id: 'a', n: 1 }, { id: 'b', n: 2, text: 'x' }]);
  assert.deepEqual(overlay([[null, 3]], { 0: { 0: 'x' } }), [['x', 3]]);
  assert.throws(() => c.say('engine.nothing'));
});
import { readData } from '../tools/content-node.mjs';
const readRules = (f) => readData(`1934/${f}.json`);

test('no real newspaper is named, nobody is addressed as a man, and no blank is left open', () => {
  const all = JSON.stringify([c.events, c.news, c.archive, c.endings, c.actions, S, c.regions, c.countries]);
  for (const x of ['Jaunākās Ziņas', 'Latvis', 'Brīvā Zeme', 'Sociāldemokrāts', 'Rigasche', 'Segodnya', 'Сегодня', 'TODO', 'undefined', 'lorem', ' sir.', ' sir,']) assert.ok(!all.includes(x), x);
  for (const e of c.events) if (!e.dynamic) assert.ok(!/\{[A-Za-z]+\}|@bloc|@chair/.test(JSON.stringify(e)), e.id);
});

test('in June 1940 nobody makes jokes: one page, one story', () => {
  for (const way of WAYS) for (let seed = 1; seed <= 12; seed++) {
    const s = playCampaign(c, { way, seed, bot: 'history' });
    if (s.over.latvia !== 'quiet' || s.over.out) continue;
    const last = s.paper;
    assert.ok(last.bare); assert.equal(last.voice, null);
    assert.ok(last.items.every((x) => x.kind !== 'local'), last.items.map((x) => x.head).join());
  }
});

// ---------------------------------------------------------------- campaigns

function watch(s) {
  for (const [k, [lo, hi]] of Object.entries(STATS)) assert.ok(Number.isFinite(s.stats[k]) && s.stats[k] >= lo && s.stats[k] <= hi, `${k} = ${s.stats[k]}`);
  assert.ok(s.ap >= 0 && s.ap <= 5, `ap ${s.ap}`);
  assert.ok(validate(JSON.parse(JSON.stringify(s))), `a save in phase ${s.phase} must load`);
  if (s.way === 'leader') {
    if (!s.flags.saeima) assert.ok(s.stats.law <= 60, 'the law can only pretend so far');
    for (const p of PILLARS) assert.ok(s.pillars[p].mood >= 0 && s.pillars[p].mood <= 100);
    // Whatever is reported, the truth is inside it.
    for (const k of [...HIDDEN, 'army', ...PILLARS.map((p) => `mood.${p}`)]) {
      const r = report(s, c, k); const x = k.startsWith('mood.') ? s.pillars[k.slice(5)].mood : s.stats[k];
      assert.ok(r.lo <= x + 1e-9 && r.hi >= x - 1e-9, `${k}: ${x} is not in ${r.lo}–${r.hi}`);
    }
    const [lo, hi] = spread(s, c, (v) => comeChance(v, c));
    const x = comeChance(s, c);
    assert.ok(lo <= x + 1e-9 && hi >= x - 1e-9, 'Moscow’s chance is inside the range shown');
  } else {
    for (const [k, b] of Object.entries(s.blocs)) assert.ok(b.mood >= 0 && b.mood <= 100 && Number.isInteger(b.seats) && b.seats >= 0, k);
    assert.equal(seatsOf(s, S.order), s.chamber.size, 'every seat belongs to somebody');
    if (['act', 'event', 'budget'].includes(s.phase)) {
      assert.ok(s.cabinet, 'there is a cabinet whenever there is no talk of one');
      assert.equal(s.cabinet.in.includes(s.bloc), s.office !== 'opposition', `${s.office} in ${s.cabinet.in}`);
    }
  }
  if (s.phase === 'event') {
    const e = G.currentEvent(s, c);
    const options = G.eventOptions(s, e, c);
    assert.ok(options.some((o) => o.enabled), `${s.queue[0]}: nothing can be chosen`);
    for (const o of options) {
      if (o.range) assert.ok(o.range[0] <= o.odds + 1e-9 && o.range[1] >= o.odds - 1e-9, `${e.id}/${o.option.id}: ${o.odds} is not in ${o.range}`);
      if (o.shows) assert.ok(o.shows.lo >= 0 && o.shows.hi <= 1 && o.shows.lo <= o.shows.hi, `${e.id}/${o.option.id}`);
    }
  }
}

const all = [];
test('campaigns of every way, party and temper reach an end, and the rules hold all the way', () => {
  const seen = new Set(); const latvia = new Set(); const you = new Set(); const conduct = new Set();
  let n = 0;
  for (const way of WAYS) for (const bot of BOTS) for (let seed = 1; seed <= 40; seed++) {
    const s = playCampaign(c, { way, party: way === 'leader' ? 'lzs' : PARTIES[seed % 3], bot, seed: seed * 17 + n, onStep: seed % 5 ? undefined : watch });
    n += 1;
    for (const id of Object.keys(s.done)) seen.add(id);
    for (const x of ['refusal', 'ultimatum', 'haggle', 'rollcall_no', 'rollcall_yes']) if (s.log.some((l) => l.event === x)) seen.add(x);
    latvia.add(s.over.latvia); you.add(s.over.you); conduct.add(s.over.conduct);
    assert.ok(s.over.score >= 0 && s.over.score <= 100 && s.over.title && s.over.texts.every(Boolean) && s.over.how && s.over.fate);
    assert.ok(s.history.length <= G.TURNS);
    if (s.over.free && !s.over.out) assert.equal(s.history.length, G.TURNS, 'a Latvia that is there plays until New Year’s Eve');
    // The belt tells the same story as the newspaper: a loss is not woven as a quiet turn.
    if (s.flags.fallen && !s.over.out) assert.equal(s.history.at(-1).motif, 'cross', `the state fell (${s.flags.fallen}), and the belt says ${s.history.at(-1).motif}`);
    if (s.flags.guests && s.flags.shame) assert.ok(s.history.some((x) => x.motif === 'cross'), 'the bases are not on the belt');
    all.push({ way, bot, free: s.over.free, latvia: s.over.latvia });
  }
  const never = c.events.filter((e) => !['kremlinold', 'peace_better', 'peace_worse', 'june_held', 'june_berlin', 'shaken'].includes(e.id) && !seen.has(e.id)).map((e) => e.id);
  assert.deepEqual(never, [], 'dispatches that never come up');
  // “Smaller” needs an army that holds in June 1940. That happens once in a few hundred campaigns: see thirties-logic.test.mjs.
  for (const id of Object.keys(c.endings.latvia)) if (id !== 'smaller') assert.ok(latvia.has(id), `Latvia never ends as ${id}`);
  for (const id of Object.keys(c.endings.you)) assert.ok(you.has(id), `nobody ends as ${id}`);
  for (const id of Object.keys(c.endings.conduct)) assert.ok(conduct.has(id), `nobody is ever ${id}`);
});

test('independence is out of reach by drifting, hard without a plan, and realistic with one', () => {
  const share = (way, ...bots) => { const x = all.filter((r) => r.way === way && bots.includes(r.bot)); return x.filter((r) => r.free).length / x.length; };
  for (const way of WAYS) {
    assert.ok(share(way, 'random') <= 0.05, `${way} random ${share(way, 'random')}`);
    assert.ok(share(way, 'history') <= 0.05, `${way} history ${share(way, 'history')}`);
    assert.ok(share(way, 'sensible') <= 0.3, `${way} sensible ${share(way, 'sensible')}`);
    assert.ok(share(way, 'guns') <= 0.2, `${way}: guns alone must not be enough (${share(way, 'guns')})`);
    const best = Math.max(share(way, 'together'), share(way, 'nobody'), share(way, 'mixed'));
    assert.ok(best >= 0.25 && best <= 0.72, `${way}: the best strategy reaches ${best}`);
    assert.ok(best >= share(way, 'sensible') + 0.1, `${way}: a plan must be worth having`);
  }
});

test('the same seed and the same choices give the same campaign, also after saving and loading', () => {
  for (const way of WAYS) {
    const a = playCampaign(c, { way, party: 'dem', seed: 77, bot: 'mixed' });
    const r = lcg(77);
    let s = G.newGame(c, { from: opening(c, way, 'dem'), way, seed: 'sim-77' });
    while (s.phase !== 'over') { step(s, c, 'mixed', r); s = validate(JSON.parse(JSON.stringify(s))); }
    assert.deepEqual(s, JSON.parse(JSON.stringify(a)));
  }
});

test('damaged saves are refused', () => {
  for (const way of WAYS) {
    const good = playCampaign(c, { way, seed: 5 });
    assert.ok(validate(good));
    for (const bad of [null, {}, { ...good, v: 9 }, { ...good, chapter: '1920' }, { ...good, way: 'king' }, { ...good, phase: 'dance' }, { ...good, stats: {} }, { ...good, regions: null }, { ...good, pillars: {} }, { ...good, phase: 'talks', talks: null, chamber: null }]) assert.equal(validate(bad), null);
  }
});

// ---------------------------------------------------------------- what is shown is what is rolled

/** The first moment at which want(s) is true, in some campaign. */
function find(want, more = {}) {
  for (let seed = 1; seed < 400; seed++) {
    let got = null;
    playCampaign(c, { seed, ...more, onStep: (s) => { if (!got && want(s)) got = structuredClone(s); } });
    if (got) return got;
  }
  throw new Error('never happened');
}
const often = (n, f) => { let k = 0; for (let i = 0; i < n; i++) if (f(i)) k += 1; return k / n; };
const near = (x, p, n, what) => assert.ok(Math.abs(x - p) < 4 * Math.sqrt((p * (1 - p)) / n) + 0.004, `${what}: shown ${p.toFixed(3)}, rolled ${x.toFixed(3)}`);
const reseed = (s, i) => { const x = structuredClone(s); x.rng = (i * 2654435761 + 12345) >>> 0; return x; };

test('the chances that decide the chapter are rolled as they are shown', () => {
  const n = 1200;
  const tallinn = find((s) => s.queue[0] === 'tallinncalls', { bot: 'together' });
  const come = G.eventOptions(tallinn, G.currentEvent(tallinn, c), c).find((o) => o.option.id === 'come');
  near(often(n, (i) => { const x = reseed(tallinn, i); G.decide(x, c, 'come'); return x.flags.estonia === 'stood'; }), exact(tallinn, come.option), n, 'Estonia');
  const june = find((s) => s.queue[0] === 'june14' && !s.flags.peace, { bot: 'mixed' });
  const wait = G.eventOptions(june, G.currentEvent(june, c), c).find((o) => o.option.id === 'speak');
  near(often(n, (i) => { const x = reseed(june, i); G.decide(x, c, 'speak'); return x.flags.june === 'come'; }), exact(june, wait.option), n, 'June 1940');
  const nov = find((s) => s.queue[0] === 'berlin12', { bot: 'buyers' });
  near(often(n, (i) => { const x = reseed(nov, i); G.decide(x, c, 'butter'); return x.flags.november === 'free'; }), exact(nov, c.eventById.berlin12.options[0]), n, 'November 1940');
});
/** What the engine itself reckons, without the fog of reports. */
function exact(s, option) { const x = structuredClone(s); x.told = {}; const g = G.after({ ...x, way: 'saeima' }, c, option); return g.lo; }

test('the vote in the Saeima has the odds that were announced', () => {
  const s = find((x) => x.queue[0] === 'june16_s', { way: 'saeima', bot: 'nobody' });
  for (const [id, advice] of [['speakno', 'no'], ['speakyes', 'yes']]) {
    const y = structuredClone(s); // the advice itself changes nothing but the conscience
    const p = refusalChance(y, advice); const n = 1200;
    near(often(n, (i) => { const x = reseed(s, i); G.decide(x, c, id); return x.queue[0] === 'rollcall_no'; }), p, n, id);
    const x = reseed(s, 3); G.decide(x, c, id);
    const [bloc] = x.flags.roll.find(([b]) => b === 'red') ?? [];
    if (bloc) assert.equal(x.flags.roll.find(([b]) => b === 'red')[2], 0, 'the Communist-led lists do not refuse Moscow');
    assert.equal(x.extra[x.queue[0]].no + x.extra[x.queue[0]].yes, 100);
  }
  assert.ok(house(s, 'no').every((b) => b.no >= 0 && b.no <= 1));
});

test('Moscow’s sum is the sum of the lines on the page', () => {
  for (const way of WAYS) playCampaign(c, { way, seed: 9, bot: 'mixed', onStep: (s) => {
    for (const when of ['october', 'june', 'november']) {
      const p = parts(s, c, when); const [a, b] = totals(s, c, when);
      assert.ok(Math.abs(p.draws.reduce((x, r) => x + r[1], 0) - a) < 1e-9 && Math.abs(p.costs.reduce((x, r) => x + r[1], 0) - b) < 1e-9);
      assert.ok(Math.abs(balance(s, c, when) - (a - b)) < 1e-9);
      for (const [id] of [...p.draws, ...p.costs]) assert.ok(c.say(`ui.sum.${id.replace('.', '_')}`), id);
    }
  } });
});

test('what protects can be seen to protect', () => {
  const s = find((x) => x.phase === 'act' && x.t === T('1940-05') && !x.flags.peace, { bot: 'mixed' });
  const p = (f) => { const x = structuredClone(s); f(x); return comeChance(x, c, 'june'); };
  const now = p(() => {});
  assert.ok(p((x) => { x.stats.men -= 15; x.stats.arms -= 15; x.stats.army -= 15; }) > now, 'a weaker army');
  assert.ok(p((x) => { x.stats.people -= 20; }) > now, 'a country that has stopped caring');
  assert.ok(p((x) => { x.flags.guests = 2; }) >= p((x) => { x.flags.guests = 1; }) && p((x) => { x.flags.guests = 1; }) > p((x) => { x.flags.guests = 0; }), 'guests');
  assert.ok(p((x) => { x.callup = 0; }) > p((x) => { x.callup = 2; }), 'nobody called up');
  assert.ok(p((x) => { x.projects.east = 0; x.stats.lines = 60; }) > p((x) => { x.projects.east = 3; x.stats.lines = 60; }), 'plans that face west');
  assert.ok(estoniaChance({ ...s, projects: { ...s.projects, staff: 4 } }, c) > estoniaChance({ ...s, projects: { ...s.projects, staff: 0 } }, c));
  assert.ok(unity(s) > 0);
});

test('the reasons for losing the chair are all of the risk, and the palace is quiet in a war', () => {
  playCampaign(c, { seed: 21, bot: 'random', onStep: (s) => {
    const rows = palaceParts(s, c);
    if (s.war || s.flags.fallen) { assert.equal(palaceRisk(s, c), 0); return; }
    const p = Math.min(c.rules.palace.most, Math.max(0, rows.reduce((a, r) => a + r[1], 0)));
    assert.ok(Math.abs(palaceRisk(s, c) - (1 - (1 - p) ** (s.span / 6))) < 1e-12);
    for (const [id] of rows) assert.ok(c.say(`ui.palace.${id}`), id);
  } });
});

test('a pillar that has gone cool costs something: at work, on the call-up, and at the door', () => {
  const s = G.newGame(c, { from: opening(c, 'leader'), way: 'leader', seed: 'cool' });
  const cool = (ids) => { const x = JSON.parse(JSON.stringify(s)); for (const p of PILLARS) x.pillars[p].mood = ids.includes(p) ? 25 : 60; return x; };
  const draws = (x) => parts(x, c, 'june').draws.find(([id]) => id === 'sulk')?.[1] ?? 0;
  assert.equal(draws(cool([])), 0);
  for (const p of PILLARS) {
    const warm = cool([]); const cold = cool([p]); const field = S.pillars[p].field;
    assert.ok(draws(cold) > 1, p);
    driftRegime(warm, c); driftRegime(cold, c);
    assert.ok(cold.stats[field] < warm.stats[field], `${p}: ${field}`);
    assert.ok(c.words.ui.regime.drag[p], p);
  }
  const row = (x) => palaceParts(x, c).find(([id]) => id === 'whispers');
  assert.equal(row(cool(['farmers'])), undefined);
  assert.ok(row(cool(['farmers', 'workers'])));
});

test('a war is fought where it is announced, and Rīga falls last but one', () => {
  let battles = 0;
  for (let seed = 1; seed <= 60; seed++) playCampaign(c, { seed, way: WAYS[seed % 2], bot: 'guns', onStep: (s) => {
    if (!s.war || s.phase !== 'act') return;
    for (const r of targets(s, c)) { battles += 1; assert.equal(s.regions[r].owner, 'LV'); const p = holdChance(s, c, r); assert.ok(p >= 0.03 && p <= 0.95); }
    if (s.regions.riga.owner !== 'LV') assert.fail('a war goes on without Rīga');
  } });
  assert.ok(battles > 50);
});

// ---------------------------------------------------------------- beginning

test('chapter 3 can go on from chapter 2, whoever is in the chair', () => {
  const c2 = readContent('1920'); const ways = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const r = JSON.parse(JSON.stringify(resultOf1920(playChapter2(c2, { party: PARTIES[seed % 3], seed: seed + 300, bot: seed % 4 ? 'sensible' : 'random' }))));
    const way = wayOf(r);
    if (!way) continue;
    ways.add(way);
    const s = G.newGame(c, { from: way === 'leader' && r.party === 'lsdsp' ? { ...r, party: 'lzs' } : r, way, seed });
    watch(s);
    assert.ok(s.stats.army >= 14 && s.stats.army <= 50, `army ${s.stats.army}`);
    assert.ok(s.rel.russia <= 15);
    if (way === 'saeima') assert.equal(Object.values(s.blocs).reduce((a, b) => a + b.seats, 0), 100);
  }
  assert.deepEqual([...ways].sort(), ['leader', 'saeima']);
});

test('bases that were granted in 1932 are still there in 1939, and a lost region stays lost', () => {
  const from = { ...opening(c, 'leader'), treaties: { ...c.start.treaties, bases: true }, regions: { ...c.start.regions, latgale: { owner: 'RED', works: 0 } } };
  const seen = new Set();
  for (let seed = 1; seed <= 6; seed++) {
    const s = playCampaign(c, { from, seed, bot: 'mixed', onStep: (x) => { if (x.queue?.[0]) seen.add(x.queue[0]); } });
    assert.equal(s.from.regions.latgale, false);
    if (s.over.free && !s.over.out && !s.flags.guests && s.regions.riga.owner === 'LV') assert.ok(['whole', 'smaller'].includes(s.over.latvia));
  }
  assert.ok(seen.has('kremlinold') && !seen.has('kremlin'));
});

test('the score is counted openly', () => {
  for (const way of WAYS) for (let seed = 1; seed <= 6; seed++) {
    const s = playCampaign(c, { way, seed, bot: BOTS[seed] });
    const t = tally(s, c);
    assert.equal(t.rows.reduce((a, r) => a + r[2], 0), 100);
    for (const [id, x, most] of t.rows) { assert.ok(x >= 0 && x <= most, `${id} ${x} of ${most}`); assert.ok(c.say(`ui.score.${id}`), id); }
    assert.equal(s.over.score, Math.min(100, t.rows.reduce((a, r) => a + r[1], 0)));
  }
});
export { get };
