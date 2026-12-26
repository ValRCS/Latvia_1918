// Chapter 3 must not contradict itself. Many campaigns are played, and whatever a player could read or do is
// held against the situation in which it is offered: war or peace, the season, and who holds which region.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import { opening, step, lcg } from '../tools/bots-1934.mjs';
import * as G from '../docs/js/engine/thirties/turn.js';
import { monthsOf, season, standing } from '../docs/js/engine/thirties/situation.js';
import { comeChance, nextTest } from '../docs/js/engine/thirties/sum.js';
import { validate } from '../docs/js/engine/thirties/validate.js';
import { advice, objective } from '../docs/js/ui/thirties/advice.js';
import { story } from '../docs/js/ui/story.js';
import { dress } from '../docs/js/engine/wording.js';
import { monthKey, parseMonth as T } from '../docs/js/engine/calendar.js';

const c = readContent('1934');
const REFUSE = { kremlin: 'refuse', kremlinold: 'refuse' };

/** Plays a campaign and shows every state to look(s). `want` names the answers that are given whenever they are possible. */
function play({ way = 'leader', party = 'lzs', bot = 'mixed', seed = 1, want = {}, from = null, look = () => {} }) {
  const r = lcg(seed);
  const s = G.newGame(c, { from: from ?? opening(c, way, party), way, seed: `logic-${seed}` });
  for (let n = 0; s.phase !== 'over'; n++) {
    assert.ok(n < 900, 'the campaign does not end');
    look(s);
    const e = s.phase === 'event' && G.currentEvent(s, c);
    const x = e && G.mine(s, e) && G.eventOptions(s, e, c).find((o) => o.option.id === want[e.id] && o.enabled);
    if (x) G.decide(s, c, x.option.id); else step(s, c, bot, r);
  }
  look(s);
  return s;
}
/** Campaigns of every kind: with and without a war, with and without Latgale, in both ways. */
const lostLatgale = (way) => ({ ...opening(c, way), regions: { ...c.start.regions, latgale: { owner: 'RED', works: 0 } } });
function many(look, n = 9) {
  for (const way of ['leader', 'saeima']) for (const bot of ['mixed', 'sensible', 'random']) for (const want of [{}, REFUSE, { ...REFUSE, peace: 'keep' }]) for (let seed = 1; seed <= n; seed++) {
    play({ way, bot, want, seed, party: way === 'leader' ? 'lzs' : ['lzs', 'dem', 'lsdsp'][seed % 3], look });
    if (seed <= n / 2) play({ way, bot, want, seed: seed + 100, from: lostLatgale(way), look });
  }
}
const offered = (s) => (s.phase === 'act' ? G.allActions(s, c).filter((x) => x.enabled) : []);
const words = (x) => [x.label, x.desc, x.hint, x.result, x.headline, x.body, x.win?.result, x.win?.headline, x.win?.body, x.lose?.result, x.lose?.headline, x.lose?.body].filter(Boolean).join('\n');
/** When the newspaper is on the table the calendar has moved on already. It is about the turn before. */
const printed = (s) => ({ ...s, ...(({ t, span }) => ({ t, span }))(s.history.at(-1)) });
const LOCAL = new Map([...c.news.local, ...c.news.front].map((x) => [x.head, x]));

test('every decision says whether it can be taken in a war', () => {
  for (const a of c.actions) assert.ok([true, false, 'only'].includes(a.war), `${a.id} does not say`);
});

test('in a war nobody trades with the enemy, holds a festival or is sent home, and everybody is called up', () => {
  let war = 0; let after = 0;
  many((s) => {
    if (s.phase !== 'act') return;
    const open = offered(s);
    for (const { action: a, target } of open) {
      if (!s.war) { assert.notEqual(a.war, 'only', `${a.id} without a war`); continue; }
      assert.ok(a.war || c.scenario.projects[target]?.war, `${a.id} in a war`);
      assert.ok(!a.group.startsWith('country:russia'), a.id);
    }
    if (s.war) { war++; assert.equal(s.callup, 2); assert.equal(standing(s, 'russia'), 'war'); }
    if (s.flags.peace) { after++; assert.equal(standing(s, 'russia'), 'treaty'); assert.ok(!open.some((x) => x.action.id === 'counter')); }
  });
  assert.ok(war > 150 && after > 60, `only ${war} turns of war and ${after} after one`);
});

test('nothing is offered or printed out of season', () => {
  const only = [
    [/\bsummer\b|haymaking|hay to get in|\bbathing\b|strawberr/i, [6, 7, 8]], [/\bwinter exercises|first snow|skiers|skating/i, [11, 12, 1, 2, 3]], [/harvest festival|mushrooms|school has begun/i, [8, 9, 10]],
    [/midsummer/i, [6]], [/fifteenth of may/i, [5]], [/eighteenth of november/i, [11]], [/\bstork late|swallows/i, [4, 5]], [/christmas/i, [12]], [/easter/i, [4]], [/autumn manoeuvres|potatoes are still/i, [9, 10, 11]], [/spring exercises|sowing/i, [3, 4, 5]],
  ];
  const seen = new Set(); const wrong = new Set();
  const hold = (s, text, where) => { const now = monthsOf(s); for (const [word, months] of only) if (word.test(text)) { seen.add(String(word)); if (!months.some((m) => now.includes(m))) wrong.add(`${where} in ${monthKey(s.t)}: ${text.match(word)[0]}`); } };
  many((s) => {
    // What a decision is called, and what comes of it. Its description may speak of other times.
    for (const { action: a } of offered(s)) if (!['project', 'work', 'pl-hands', 'dinner', 'dine'].includes(a.id)) hold(s, [a.label, a.id === 'standdown' ? a.desc : '', a.headline ?? ''].join('\n'), a.id);
    if (s.phase === 'paper') for (const x of [s.paper.lead, ...s.paper.items]) if (LOCAL.has(x.head)) hold(printed(s), `${x.head}\n${x.body}`, 'newspaper');
    if (s.phase === 'event') { const e = G.currentEvent(s, c); if (e.filler) hold(s, `${e.title}\n${e.date}`, e.id); }
  });
  assert.deepEqual([...wrong], []);
  assert.ok(seen.size >= 9, `only ${[...seen]}`);
  assert.equal(season({ t: T('1940-01'), span: 2 }), 'winter'); assert.equal(season({ t: T('1936-01'), span: 6 }), 'summer'); assert.equal(season({ t: T('1939-10'), span: 1 }), 'autumn'); assert.equal(season({ t: T('1940-04'), span: 1 }), 'spring');
});

const PLACES = {
  latgale: /Latgale|Daugavpils|Rēzekne|Zilupe|Balvi|Krustpils|Masļenki/, vidzeme: /Vidzeme|Cēsis|Valka|Smiltene|Madona|Gulbene|Sigulda|Alūksne|Ērgļi/,
  zemgale: /Zemgale|Jelgava|Bauska|Tukums|Dobele/, kurzeme: /Kurzeme|Liepāja|Ventspils|Kuldīga|Alsunga|Suiti|Kolka/,
};
/** Places that may be named although they are lost: people come from there, one can hide there, and the past stays where it was. */
const MAY = { peace: ['latgale', 'kurzeme'], creditbank: ['latgale'], monday: ['vidzeme', 'kurzeme'], letter: ['vidzeme'], rollcall_no: [], home: ['kurzeme'], signed: ['kurzeme'], kremlin: ['kurzeme'], transit: ['kurzeme'] };

test('a region that has been lost is not spoken of as if it were at home', () => {
  let checked = 0; const wrong = new Set();
  many((s) => {
    const lost = Object.keys(PLACES).filter((r) => s.regions[r].owner !== 'LV');
    if (!lost.length || s.flags.fallen) return;
    const hold = (text, where, may = []) => { for (const r of lost) if (!may.includes(r)) { checked++; if (PLACES[r].test(text)) wrong.add(`${where}, ${r} is lost: ${text.match(PLACES[r])}`); } };
    if (s.phase === 'event') {
      const e = G.currentEvent(s, c); if (s.t < T('1939-09') && !e.filler) return; // before the war only Latgale can be missing, and the big dispatches are history
      hold([e.title, e.place, ...e.text, ...(e.voices ?? []).flat(), ...G.eventOptions(s, e, c).map((o) => words(o.option))].join('\n'), e.id, MAY[e.id]);
    }
    for (const { action: a, target } of offered(s)) if (!['project', 'work', 'counter'].includes(a.id) && !c.regions[target]) hold(words(a), a.id);
    if (s.phase === 'paper') for (const x of [s.paper.lead, ...s.paper.items]) if (LOCAL.has(x.head)) hold(`${x.head}\n${x.body}`, 'newspaper');
    if (s.phase === 'act') for (const a of advice(s, c)) if (!['front', 'fronts', 'reserve'].includes(a.id)) hold(a.text, `advice ${a.id}`);
  });
  assert.deepEqual([...wrong], []);
  assert.ok(checked > 5000, `only ${checked}`);
});

test('the newspaper prints what is public, and the empty reserve once a year', () => {
  for (const [chapter, content] of [['1934', c], ['1920', readContent('1920')]]) {
    // Whatever is printed is read by everybody, and does not call the reader “you”.
    const check = (o, where) => { for (const x of o.odds ? [o.win, o.lose] : [o]) if (o.print || (x.headline ?? o.headline)) assert.ok(!/\byou(r|rs|rself)?\b/i.test(x.body ?? o.body ?? x.result ?? o.result), `${chapter} ${where}: ${x.body ?? o.body ?? x.result ?? o.result}`); };
    for (const plain of content.events) for (const v of [null, ...(plain.variants ?? [])]) { const e = dress(plain, (x) => x === v); for (const o of e.options) check(o, `${e.id}/${o.id}${v ? ` (${v.id})` : ''}`); }
    for (const a of content.actions) if (!a.special) check(a, a.id);
  }
  const heads = new Set();
  const add = (e, o) => { for (const x of [o, o.win, o.lose]) if (x?.headline) heads.add(x.headline); };
  for (const e of c.events) { for (const o of e.options) add(e, o); for (const v of e.variants ?? []) for (const o of v.options ?? []) if (o.headline) heads.add(o.headline); }
  many((s) => {
    for (const n of s.notes) if (n.kind === 'event') assert.ok(heads.has(n.head) || c.events.some((e) => e.title.toUpperCase() === n.head && e.options.some((o) => o.print && o.result === n.body)) || /\d/.test(n.head + n.body), `printed: ${n.head}: ${n.body}`);
  }, 4);
  for (let seed = 1; seed <= 12; seed++) {
    let last = -99; let turn = 0;
    play({ seed, bot: 'random', look: (s) => { if (s.phase !== 'paper' || turn === s.turn) return; turn = s.turn; const t = s.history.at(-1).t; if ([s.paper.lead, ...s.paper.items].some((x) => c.news.empty.some((y) => y.head === x.head))) { assert.ok(t - last >= 12, `again after ${t - last} months`); last = t; } } });
  }
});

test('after a war and a peace of one’s own nobody comes in June, and nobody says that there was no war', () => {
  let peaces = 0;
  for (const way of ['leader', 'saeima']) for (let seed = 1; seed <= 40; seed++) {
    let desk = null; const dispatches = new Set();
    const s = play({ way, seed, bot: 'mixed', want: { ...REFUSE, peace: seed % 2 ? 'keep' : 'lease' }, look: (x) => {
      if (!x.flags.peace) return;
      if (x.phase === 'event') { const e = G.currentEvent(x, c); dispatches.add(e.id); for (const o of G.eventOptions(x, e, c)) assert.notEqual(o.shows?.id, 'come', `${e.id} still speaks of June`); }
      if (x.t < T('1940-06') && x.phase === 'act') { desk = x.t; assert.equal(comeChance(x, c, 'june'), 0); assert.equal(nextTest(x), 'november'); assert.equal(objective(x, c)[0], 'After the war'); }
    } });
    if (!s.flags.peace) continue;
    peaces++;
    assert.ok(desk);
    assert.notEqual(s.flags.june, 'come');
    for (const id of ['thaw', 'june15', 'june16', 'june16_s']) assert.ok(!dispatches.has(id), id);
    assert.ok(!['quiet', 'protest', 'conquered'].includes(s.over.latvia), s.over.latvia);
  }
  assert.ok(peaces >= 15, `only ${peaces}`);
});

test('the campaign that was reported: war in October, a part of the country lost, peace in March, and still there in July', () => {
  let found = 0;
  for (let seed = 1; seed <= 200 && found < 3; seed++) {
    const trade = []; const training = [];
    const s = play({ seed, want: { ...REFUSE, peace: 'keep' }, look: (x) => {
      if (x.phase !== 'act') return;
      for (const { action: a } of offered(x)) { if (x.war && a.id.startsWith('ru-')) trade.push(a.id); if (a.id === 'train') training.push([monthKey(x.t), a.label]); }
    } });
    if (!s.flags.peace || ['latgale', 'zemgale'].some((r) => s.regions[r].owner === 'LV')) continue;
    found++;
    assert.deepEqual(trade, []);
    for (const [month, label] of training) if (['1939-12', '1940-01', '1940-03', '1939-01', '1938-01'].includes(month)) assert.ok(/winter|behind the front|Keep them/.test(label), `${month}: ${label}`);
    assert.ok(s.history.length > 24, 'July 1940 is reached');
    const file = JSON.stringify(story(s, c));
    assert.ok(file.includes('Say no') && !/undefined|\{\w+\}/.test(file), 'the record of it can be read');
    assert.ok(validate(JSON.parse(JSON.stringify(s))));
  }
  assert.ok(found >= 1);
});
