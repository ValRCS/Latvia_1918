// Version 0.9.4: a table that one can leave, and an army that says what it is worth.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent, speakNode } from '../tools/content-node.mjs';
import { lcg, opening, step } from '../tools/bots-1934.mjs';
import * as G from '../docs/js/engine/thirties/turn.js';
import { armyWorth, comeChance } from '../docs/js/engine/thirties/sum.js';
import { winterChance } from '../docs/js/engine/thirties/front.js';
import { report, sight } from '../docs/js/engine/thirties/reports.js';
import { parseMonth as T } from '../docs/js/engine/calendar.js';
import { advice } from '../docs/js/ui/thirties/advice.js';
import { armyInFact, gaugeLine } from '../docs/js/ui/thirties/words.js';
import { priceOf } from '../docs/js/ui/prices.js';
import { story } from '../docs/js/ui/story.js';

const c = readContent('1934');
const plain = (x) => JSON.parse(JSON.stringify(x));
/** A campaign that has reached a dispatch. */
function until(id, { way = 'leader', seed = 1, bot = 'together', content = c, estonia = null } = {}) {
  const r = lcg(seed); const s = G.newGame(content, { from: opening(content, way), way, seed: `table-${seed}` });
  for (let n = 0; n < 900 && s.phase !== 'over'; n++) { if (s.phase === 'event' && s.queue[0] === id) { if (estonia) s.flags.estonia = estonia; return s; } step(s, content, bot, r); }
  return null;
}
const pick = (s, id, content = c) => G.decide(s, content, id);
const options = (s) => G.eventOptions(s, G.currentEvent(s, c), c);

test('bargaining never ends in a signature by itself, and one can say no in every round', () => {
  let pens = 0; let left = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const s = until('kremlin', { seed }); if (!s) continue;
    const before = s.flags.pretexts ?? 0; pick(s, 'bargain'); const r = lcg(seed);
    while (s.queue[0] === 'haggle') {
      assert.equal(s.flags.guests, undefined, 'nothing is signed while they talk');
      const out = structuredClone(s); pick(out, 'leave'); left++;
      assert.ok(out.war || out.flags.guests === 0, 'whoever gets up has said no'); assert.equal(out.flags.pretexts, before + 1); assert.ok(['october_war', 'october_quiet'].includes(out.queue[0]));
      const open = options(s).filter((o) => o.odds !== null || o.option.id === 'enough'); pick(s, open[Math.floor(r() * open.length)].option.id);
    }
    assert.equal(s.queue[0], 'pen'); assert.equal(s.flags.guests, undefined); pens++;
    const e = G.currentEvent(s, c); assert.ok(!/\{\w+\}/.test(e.text.join())); const { got, not } = s.extra.pen; assert.equal(/Won:/.test(e.text[0]), got.length > 0); assert.equal(/Refused:/.test(e.text[0]), not.length > 0);
    const no = structuredClone(s); pick(no, 'no'); assert.ok(no.war || no.flags.guests === 0); assert.equal(no.flags.pretexts, before + 1);
    const yes = structuredClone(s); pick(yes, 'sign'); assert.equal(yes.flags.guests, got.length >= 2 ? 1 : 2); assert.equal(yes.queue[0], 'signed'); assert.equal(yes.flags.pretexts ?? 0, before);
    assert.ok(!/undefined|\{\w+\}/.test(JSON.stringify(story(yes, c))));
  }
  assert.ok(pens >= 12 && left > pens, `${pens} pens, ${left} times up from the table`);
});

test('whoever signs while Estonia is standing beside him leaves it alone, and is told so before', () => {
  for (const way of ['leader', 'saeima']) {
    const s = until('kremlin', { way, estonia: 'stood', seed: 2 }); const friends = s.rel.estonia; pick(s, 'bargain'); pick(s, 'enough');
    const sign = options(s).find((o) => o.option.id === 'sign').option; assert.match(sign.label, /Tallinn/); assert.match(sign.hint, /end of the alliance/);
    pick(s, 'sign'); assert.equal(s.flags.estonia, 'alone'); assert.ok(s.rel.estonia < friends - 30);
    const other = until('kremlin', { way, estonia: 'signed', seed: 2 }); pick(other, 'bargain'); pick(other, 'enough'); pick(other, 'sign'); assert.equal(other.flags.estonia, 'signed');
  }
});

test('a campaign that keeps older rules is not told of a door that it does not have', () => {
  const r = plain(c.ruleset);
  r.events = r.events.filter((e) => !['pen', 'reservists'].includes(e.id));
  const h = r.events.find((e) => e.id === 'haggle'); delete h.variants; h.options = h.options.filter((o) => o.id !== 'leave'); h.options.find((o) => o.id === 'enough').effects = [['fn', 'signIt']];
  for (const id of ['kremlin', 'kremlinold']) { const e = r.events.find((x) => x.id === id); e.variants = e.variants.filter((v) => v.id !== 'open'); }
  for (const a of r.actions) if (a.variants) a.variants = a.variants.filter((v) => v.id !== 'enough');
  const old = readContent('1934', r); const s = until('kremlin', { content: old, seed: 3 });
  assert.ok(!/afterwards/.test(G.currentEvent(s, old).options.find((o) => o.id === 'bargain').hint));
  pick(s, 'bargain', old);
  for (let n = 0; s.queue[0] === 'haggle'; n++) { assert.ok(n < 4); const o = G.eventOptions(s, G.currentEvent(s, old), old); assert.ok(!o.some((x) => x.option.id === 'leave')); assert.match(o.find((x) => x.option.id === 'enough').option.label, /sign/); pick(s, o.find((x) => x.odds !== null).option.id, old); }
  assert.equal(s.queue[0], 'signed'); assert.ok(s.flags.guests > 0); assert.equal(s.flags.table, undefined);
  for (const id of ['guns', 'gb-guns']) assert.ok(!(old.actionById[id].variants ?? []).length, `${id}: wording without a rule`);
});

test('“Say no” says what would come and whether Rīga would hold, and the guess about the winter is a fair one', () => {
  const s = until('kremlin', { seed: 1 }); const no = options(s).find((o) => o.option.id === 'refuse');
  assert.equal(no.shows.id, 'october'); assert.equal(no.also.id, 'winter');
  for (const [x, f] of [[no.shows, comeChance], [no.also, winterChance]]) { const t = f({ ...s, rel: s.rel }, c); assert.ok(x.lo <= x.likely + 1e-9 && x.likely <= x.hi + 1e-9); assert.ok(x.lo <= t + 0.02 && x.hi >= t - 0.02, `${x.id}: ${t} in ${x.lo}–${x.hi}`); }
  assert.match(gaugeLine(c, { id: 'october', lo: 0.13, hi: 0.94, likely: 0.61 }), /13–94%, most likely about 60%/); assert.ok(!/likely/.test(gaugeLine(c, { id: 'october', lo: 0.13, hi: 0.2, likely: 0.16 })));
  // Better armed, better held; and it changes nothing in the campaign that is asked.
  const copy = plain(s); winterChance(s, c); assert.deepEqual(plain(s), copy);
  const at = (men) => winterChance({ ...s, stats: { ...s.stats, men, arms: men, army: men } }, c); assert.ok(at(90) > at(70) && at(70) > at(40));
  // Wars that were really fought.
  let said = 0; let held = 0; let wars = 0;
  for (const way of ['leader', 'saeima']) for (const bot of ['mixed', 'together', 'guns']) for (let seed = 1; seed <= 45; seed++) {
    const x = until('kremlin', { way, bot, seed }); if (!x) continue; const guess = winterChance(x, c); pick(x, 'refuse'); if (!x.war) continue;
    const r = lcg(seed); for (let n = 0; n < 200 && x.war && !x.flags.fallen && x.queue[0] !== 'peace'; n++) step(x, c, bot, r);
    wars++; said += guess; held += !x.flags.fallen;
  }
  assert.ok(wars > 80, String(wars)); assert.ok(Math.abs(said - held) / wars < 0.1, `said ${(said / wars).toFixed(2)}, held ${(held / wars).toFixed(2)} in ${wars} wars`);
});

test('the army says what it is worth, and somebody says what it lacks, before it is too late', () => {
  const s = until('munich', { seed: 3 }); s.phase = 'act'; s.queue = []; s.ap = 3; s.apTurn = s.turn;
  const with_ = (stats) => { const x = structuredClone(s); Object.assign(x.stats, stats); return x; };
  for (const [stats, lacks] of [[{ people: 30, law: 60, fair: 60 }, 'people'], [{ people: 70, law: 10, fair: 60 }, 'law'], [{ people: 70, law: 58, fair: 5 }, 'fair']]) {
    const x = with_(stats); const real = armyInFact(x, c); assert.equal(real.lacks, lacks); assert.ok(real.lo <= x.stats.army * armyWorth(x, c) + 1 && real.hi >= x.stats.army * armyWorth(x, c) - 1);
    assert.ok(advice(x, c).some((a) => a.id === `lacks_${lacks}` && !/\{/.test(a.text)), lacks);
  }
  const fine = with_({ people: 90, law: 60, fair: 80 }); assert.equal(armyInFact(fine, c).lacks, null); assert.ok(!advice(fine, c).some((a) => a.id.startsWith('lacks')));
  // The staff believes the middle of what it is told.
  const r = report(s, c, 'people'); assert.equal(sight(s, c, 'mid').stats.people, (r.lo + r.hi) / 2);
});

test('after October somebody asks about the reservists, and only if there are any', () => {
  let asked = 0;
  for (let seed = 1; seed <= 12; seed++) for (const bot of ['mixed', 'history']) {
    const s = until('reservists', { seed, bot }); if (!s) continue; asked++;
    assert.ok(s.callup > 0 && !s.war && s.t === T('1939-11')); assert.equal(options(s).some((o) => o.option.id === 'half'), s.callup === 2);
    const people = s.stats.people; pick(s, 'home'); assert.equal(s.callup, 0); assert.ok(s.stats.people > people);
  }
  assert.ok(asked > 3, String(asked));
});

test('whatever gives Moscow a pretext says so, and nothing else does', () => {
  const s = until('kremlin'); const told = (x) => priceOf(s, c, x).some((t) => /Moscow something to quote/.test(t)); let n = 0;
  const gives = (list) => (list ?? []).some((e) => e[0] === 'flag.pretexts' && e[1] > 0);
  for (const e of c.events) for (const o of e.options) { const y = gives(o.effects) || gives(o.win?.effects) || gives(o.lose?.effects); assert.equal(told(o), y, `${e.id}/${o.id}`); n += y; }
  for (const a of c.actions) if (!a.special) assert.equal(told(a), gives(a.effects) || gives(a.win?.effects) || gives(a.lose?.effects), a.id);
  assert.ok(n >= 6, String(n));
});

test('the three ways to buy guns are told apart, and full stores are mentioned', () => {
  for (const code of ['en', 'lv']) {
    speakNode(code); const own = readContent('1934', null, code); const s = until('munich', { content: own, seed: 3 }); const at = (id, arms) => G.dressed({ ...s, stats: { ...s.stats, arms } }, own.actionById[id]).desc;
    const all = ['guns', 'gb-guns', 'se-guns'].map((id) => at(id, 40)); assert.equal(new Set(all).size, 3);
    for (const id of ['guns', 'gb-guns', 'se-guns']) assert.ok(at(id, 85).startsWith(at(id, 40)) && at(id, 85).length > at(id, 40).length, `${code} ${id}`);
    // Germany's page has a sentence for each of three situations.
    const stake = own.words.ui.abroad.stake; assert.equal(new Set(Object.values(stake)).size, 3); if (code === 'lv') for (const x of Object.values(stake)) assert.ok(!/būt pavadas/.test(x));
  }
  speakNode('en');
});

test('the order to resist gives its reasons', () => {
  let seen = 0;
  for (let seed = 1; seed <= 30 && seen < 4; seed++) {
    const s = until('june16', { seed, bot: 'guns' }) ?? until('june16_s', { seed, bot: 'sensible' }); if (!s) continue; seen++;
    const { reasons } = options(s).find((o) => o.option.id === 'resist'); assert.equal(reasons.against.some((x) => /uests/.test(x)), s.flags.guests > 0); assert.equal(reasons.favour.includes('estonia'), s.flags.estonia === 'stood');
    for (const id of [...reasons.against, ...reasons.favour]) assert.ok(c.words.ui.june[id], id);
  }
  assert.ok(seen >= 2, String(seen));
});
