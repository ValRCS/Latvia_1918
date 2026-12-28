// Chapter 3 must not contradict itself. Many campaigns are played, and whatever a player could read or do is
// held against the situation in which it is offered: war or peace, the season, and who holds which region.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import { opening, step, lcg } from '../tools/bots-1934.mjs';
import * as G from '../docs/js/engine/thirties/turn.js';
import { isGone, monthsOf, season, standing } from '../docs/js/engine/thirties/situation.js';
import { balance, comeChance, nextTest, parts, relations } from '../docs/js/engine/thirties/sum.js';
import { before, ceded, pieces, terms, toCede } from '../docs/js/engine/thirties/peace.js';
import { targets } from '../docs/js/engine/thirties/front.js';
import { finalReport } from '../docs/js/engine/thirties/endings.js';
import { apply } from '../docs/js/engine/thirties/lang.js';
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
  for (const way of ['leader', 'saeima']) for (const bot of ['mixed', 'sensible', 'random']) for (const want of [{}, REFUSE, { ...REFUSE, peace: 'east' }]) for (let seed = 1; seed <= n; seed++) {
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
    if (s.flags.peace) { after++; assert.equal(standing(s, 'russia'), s.flags.summer ? 'treatySummer' : 'treaty'); assert.ok(!open.some((x) => x.action.id === 'counter')); }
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
const EAST = ['latgale', 'vidzeme', 'kurzeme'];
const MAY = { peace: EAST, summer_note: EAST, peace_better: EAST, peace_worse: EAST, creditbank: ['latgale'], monday: ['vidzeme', 'kurzeme'], letter: ['vidzeme'], rollcall_no: [], home: ['kurzeme'], signed: ['kurzeme'], kremlin: ['kurzeme'], transit: ['kurzeme'] };

test('a region that has been lost is not spoken of as if it were at home', () => {
  let checked = 0; const wrong = new Set();
  many((s) => {
    const lost = Object.keys(PLACES).filter((r) => s.regions[r].owner !== 'LV');
    if (!lost.length || s.flags.fallen) return;
    const parties = Object.values(c.scenario.blocs).flatMap((b) => [b.name, b.the, b.short].filter(Boolean)); // a party keeps its name
    const hold = (all, where, may = []) => { const text = parties.reduce((t, name) => t.replaceAll(name, ''), all); for (const r of lost) if (!may.includes(r)) { checked++; if (PLACES[r].test(text)) wrong.add(`${where}, ${r} is lost: ${text.match(PLACES[r])}`); } };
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
    const check = (o, where) => { for (const x of o.odds ? [o.win, o.lose] : [o, ...(o.more ?? []).map((m) => ({ ...o, ...m }))]) if (o.print || (x.headline ?? o.headline)) assert.ok(!/\byou(r|rs|rself)?\b/i.test(x.body ?? o.body ?? x.result ?? o.result), `${chapter} ${where}: ${x.body ?? o.body ?? x.result ?? o.result}`); };
    for (const plain of content.events) for (const v of [null, ...(plain.variants ?? [])]) { const e = dress(plain, (x) => x === v); for (const o of e.options) check(o, `${e.id}/${o.id}${v ? ` (${v.id})` : ''}`); }
    for (const a of content.actions) if (!a.special) check(a, a.id);
  }
  const heads = new Set();
  const add = (e, o) => { for (const x of [o, o.win, o.lose, ...(o.more ?? [])]) if (x?.headline) heads.add(x.headline); };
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
    const s = play({ way, seed, bot: 'mixed', want: { ...REFUSE, peace: seed % 2 ? 'east' : 'lease' }, look: (x) => {
      if (!x.flags.peace || x.flags.summer) return;
      if (x.phase === 'event') { const e = G.currentEvent(x, c); dispatches.add(e.id); for (const o of G.eventOptions(x, e, c)) assert.notEqual(o.shows?.id, 'come', `${e.id} still speaks of June`); }
      if (x.phase === 'event' && x.t < T('1940-06')) assert.notEqual(G.currentEvent(x, c).id, 'may');
      if (x.t < T('1940-06') && x.phase === 'act') { desk = x.t; assert.equal(comeChance(x, c, 'june'), 0); assert.equal(nextTest(x), 'november'); assert.equal(objective(x, c)[0], 'After the war'); }
    } });
    if (!s.flags.peace || s.flags.summer) continue; // a peace of the summer has a test of its own, in summer.test.mjs
    peaces++;
    assert.ok(desk);
    assert.notEqual(s.flags.june, 'come');
    if (!s.over.out) for (const id of ['demob', ceded(s).length ? 'carts' : 'cartsback', 'note_trains', 'note_minister', ceded(s).length ? 'note_people' : 'note_prisoners', 'tradepact']) assert.ok(dispatches.has(id), `${id} is missing`);
    assert.ok(['held', 'again', 'client'].includes(s.over.latvia), s.over.latvia);
    assert.ok(/March 1940/.test(s.over.war), 'the last page speaks of the war');
    for (const id of ['thaw', 'may', 'question', 'june_note', 'june15', 'june16', 'june16_s']) assert.ok(!dispatches.has(id), id);
  }
  assert.ok(peaces >= 15, `only ${peaces}`);
});

test('the campaign that was reported: war in October, a part of the country lost, peace in March, and still there in July', () => {
  let found = 0;
  for (let seed = 1; seed <= 200 && found < 3; seed++) {
    const trade = []; const training = []; let line = null;
    const s = play({ seed, want: { ...REFUSE, peace: 'east' }, look: (x) => {
      if (x.phase === 'event' && x.queue[0] === 'peace') line = Object.keys(x.regions).filter((r) => x.regions[r].owner !== 'LV');
      if (x.phase !== 'act') return;
      for (const { action: a } of offered(x)) { if (x.war && a.id.startsWith('ru-')) trade.push(a.id); if (a.id === 'train') training.push([monthKey(x.t), a.label]); }
    } });
    if (!s.flags.peace || line?.length !== 2 || !line.includes('latgale')) continue;
    found++;
    assert.deepEqual(ceded(s), ['latgale'], 'only the east is lost');
    assert.deepEqual(trade, []);
    for (const [month, label] of training) if (['1939-12', '1940-01', '1940-03', '1939-01', '1938-01'].includes(month)) assert.ok(/winter|behind the front|Keep them/.test(label), `${month}: ${label}`);
    assert.ok(s.history.length > 24, 'July 1940 is reached');
    const file = JSON.stringify(story(s, c));
    assert.ok(file.includes('Say no') && !/undefined|\{\w+\}/.test(file), 'the record of it can be read');
    assert.ok(validate(JSON.parse(JSON.stringify(s))));
  }
  assert.ok(found >= 1);
});

/** A campaign that stands at the table in March 1940, with a winter of our choosing behind it. */
function table({ start = Object.keys(c.regions), held = start, flags = {}, way = 'leader', event = 'peace' }) {
  const s = G.newGame(c, { from: opening(c, way), way, seed: 'table' });
  Object.assign(s, { t: T('1940-03'), span: 1, turn: 21, phase: 'event', queue: [event], callup: 2, war: { since: T('1939-10'), months: 5, spirit: 0 } });
  for (const r of Object.keys(c.regions)) s.regions[r].owner = held.includes(r) ? 'LV' : 'RED';
  Object.assign(s.flags, { fought: true, estonia: 'signed', before: start, ...flags });
  return s;
}
const subsets = (list) => list.reduce((all, x) => [...all, ...all.map((y) => [...y, x])], [[]]);

test('whatever the winter was like, there is something to sign, and the border is one that could exist', () => {
  const ids = Object.keys(c.regions); let signed = 0; const seen = new Set();
  // Every Latvia that chapter 2 can hand on (Rīga and two more), and every way in which its regions could have been lost.
  for (const start of subsets(ids).filter((x) => x.includes('riga') && x.length >= 3)) for (const held of subsets(start).filter((x) => x.includes('riga'))) {
    for (const [event, flags] of [['peace', {}], ['peace', { signals: 2 }], ...[1, 2, 3].flatMap((winter) => [['peace_better', { winter, stoodAgain: true }], ['peace_worse', { winter, brokeAgain: true }]])]) {
      const s = table({ start, held, flags, event });
      const open = G.eventOptions(s, G.currentEvent(s, c), c).filter((o) => o.enabled && o.option.id !== 'on');
      assert.ok(open.length, `${event} ${terms(s)}: nothing to sign (${start} / ${held})`);
      for (const { option: { id } } of open) {
        const x = structuredClone(s);
        G.decide(x, c, id);
        const mine = ids.filter((r) => x.regions[r].owner === 'LV'); const gone = ceded(x);
        const where = `${event}/${id}: ${start} becomes ${mine}`;
        assert.ok(mine.includes('riga') && mine.length >= 2, where);
        assert.ok(pieces(c, mine) <= pieces(c, start), `in pieces: ${where}`);
        for (const r of gone) assert.ok(r === 'latgale' || (r === 'vidzeme' && x.regions.latgale.owner !== 'LV'), `Moscow is given land that does not touch it: ${where}`);
        for (const r of mine) assert.ok(start.includes(r), `land that was not there before: ${where}`);
        if (id === 'lease' || id === 'old') assert.deepEqual(gone, [], where);
        if (id === 'lease' || id === 'both') { assert.equal(x.flags.guests, 1); assert.ok(mine.includes('kurzeme'), where); }
        if (['old', 'east', 'yes'].includes(id)) assert.equal(x.flags.guests, 0);
        assert.equal(x.war, null); assert.equal(nextTest(x), 'november');
        // What the paper promises is what it says.
        const said = `${G.eventOptions(s, G.currentEvent(s, c), c).find((o) => o.option.id === id).option.label}`;
        for (const r of ['latgale', 'vidzeme']) if (said.includes(c.regions[r].name)) assert.ok(gone.includes(r), `“${said}” (${where})`);
        signed++; seen.add(`${event}/${id}`);
      }
    }
  }
  assert.ok(signed > 600 && seen.size >= 8, `${signed} treaties of ${[...seen]}`);
  // A better winter is never worth less.
  const all = Object.keys(c.regions);
  assert.equal(terms(table({ held: all })), 3); assert.equal(terms(table({ held: all.filter((r) => !['latgale', 'zemgale'].includes(r)) })), 2); assert.equal(terms(table({ held: ['riga', 'kurzeme'] })), 1);
  assert.deepEqual(toCede(table({}), c, 1), ['latgale']); assert.deepEqual(toCede(table({ start: all.filter((r) => r !== 'latgale') }), c, 1), ['vidzeme']);
});

test('the front follows the map', () => {
  const ids = Object.keys(c.regions);
  const at = (month, held, estonia) => { const s = table({ held, flags: { estonia } }); s.t = T(month); return targets(s, c); };
  assert.deepEqual(at('1939-11', ids, 'stood'), ['latgale'], 'with Estonia at your side there is one way in');
  assert.deepEqual(at('1939-11', ids, 'signed'), ['latgale', 'vidzeme'], 'with bases in Estonia there are two');
  assert.deepEqual(at('1939-11', ids.filter((r) => r !== 'latgale'), 'stood'), ['vidzeme', 'zemgale']);
  let turns = 0;
  many((s) => { if (!s.war) return; turns++; const lost = ids.filter((r) => s.regions[r].owner !== 'LV'); for (const r of targets(s, c)) assert.ok(r === 'latgale' || (r === 'vidzeme' && (s.war.summer ? s.flags.estonia !== 'stood' : s.flags.estonia === 'signed')) || (r === 'zemgale' && s.war.summer && s.war.stage >= (s.flags.lithuania === 'stood' ? 2 : 1)) || c.regions[r].adjacent.some((x) => lost.includes(x)), `${r} is attacked out of nowhere`); }, 4);
  assert.ok(turns > 50);
});

test('what is given and refused in the summer after the war is on Moscow’s page in autumn', () => {
  const s = table({ held: Object.keys(c.regions) });
  G.decide(s, c, 'lease');
  const row = (x, id) => parts(x, c, 'november').draws.find((d) => d[0] === id)?.[1] ?? 0;
  assert.ok(row(s, 'unfinished') > 0 && !row(s, 'given') && !row(s, 'refused'));
  for (const id of ['note_trains', 'note_minister', 'note_people', 'note_prisoners']) {
    const at = (o) => { const x = structuredClone(s); Object.assign(x, { t: T('1940-06'), queue: [id, 'nextdoor'], phase: 'event' }); G.decide(x, c, o); return x; };
    assert.ok(row(at('give'), 'given') > 0, id); assert.ok(row(at('refuse'), 'refused') > 0, id);
    assert.ok(G.eventOptions(at('give'), c.eventById[id], c).filter((o) => ['give', 'refuse'].includes(o.option.id)).every((o) => o.shows.id === 'november'), id);
  }
  // Without a war of one's own none of this is there.
  const quiet = play({ seed: 3, bot: 'sensible' });
  for (const id of ['unfinished', 'given', 'refused']) assert.equal(row(quiet, id), 0);
});

test('every way in which a war can have ended has its last page, and one sentence that says so', () => {
  const end = (flags, change = () => {}) => { const s = table({}); s.war = null; Object.assign(s, { t: T('1940-12') }); s.history.push({ t: T('1940-12'), span: 1, stats: {} }); Object.assign(s.flags, { passedJune: true, fate: 'office', ...flags }); change(s); return finalReport(s, c); };
  const east = (s) => { s.regions.latgale.owner = 'RED'; };
  const cases = [
    [end({ peace: true, guests: 1 }), 'held', 'The Treaty Held', /harbour/], [end({ peace: true, guests: 0 }, east), 'held', 'The Treaty Held', /It cost Latgale\.$/], [end({ peace: true, guests: 1 }, east), 'held', 'The Treaty Held', /Latgale, and a harbour/], [end({ peace: true, guests: 0 }), 'held', 'The Treaty Held', /no land/],
    [end({ peace: true, guests: 0, fate: 'voted' }, east), 'held', 'Thank You, and Goodbye', /Latgale/], [end({ peace: true, guests: 0, fallen: 'late', fate: 'hiding' }, east), 'again', 'The Second Time', /Latgale/],
    [end({ fallen: 'conquered', fate: 'hiding' }), 'conquered', 'They Fought', /lost in Rīga/], [end({ fallen: 'conquered', june: 'come', fate: 'hiding' }), 'conquered', 'They Fought', /four days/],
    [end({ june: 'come', guests: 0 }, (s) => { east(s); s.done.june_held = 'sign'; }), 'smaller', 'After the War, During the War', /seven days/],
  ];
  for (const [o, latvia, title, war] of cases) { assert.equal(o.latvia, latvia); assert.equal(o.title, title); assert.match(o.war, war); assert.ok(o.texts.every(Boolean)); }
  assert.equal(end({ fought: false, guests: 0 }).war, null);
  // The land decides the score, not the name of the ending.
  assert.equal(cases[0][0].rows[0][1], c.rules.score.independence.guests); assert.equal(cases[1][0].rows[0][1], c.rules.score.independence.smaller); assert.equal(cases[3][0].rows[0][1], c.rules.score.independence.whole); assert.equal(cases[5][0].rows[0][1], 0);
  for (const id of ['held', 'again']) for (const v of [null, ...(c.endings.latvia[id].variants ?? [])]) assert.ok(dress(c.endings.latvia[id], (x) => x === v).text);
});

test('relations with Moscow count after a war and a peace of one’s own, and only then', () => {
  const s = table({ held: Object.keys(c.regions) });
  s.rel.russia = -98;
  G.decide(s, c, 'lease');
  assert.equal(s.rel.russia, c.rules.sum.relations.afterTreaty, 'a treaty begins a new page');
  const at = (x, v, when) => comeChance({ ...x, rel: { ...x.rel, russia: v } }, c, when);
  const row = (x, v, side, id) => parts({ ...x, rel: { ...x.rel, russia: v } }, c, 'november')[side].find((r) => r[0] === id)?.[1] ?? 0;
  const sum = (v) => balance({ ...s, rel: { ...s.rel, russia: v } }, c, 'november');
  assert.ok(sum(-90) > sum(0) && sum(0) > sum(60), 'the colder, the more dangerous');
  assert.ok(row(s, -90, 'draws', 'cold') === 4 && row(s, 90, 'costs', 'warm') === 4 && !row(s, 90, 'draws', 'cold') && !row(s, -90, 'costs', 'warm'));
  assert.ok(relations({ ...s, rel: { russia: -30 } }, c) < 0);
  // Without a peace of one's own it is only talk, whatever the month.
  const quiet = G.newGame(c, { from: opening(c, 'leader'), way: 'leader', seed: 'x' });
  for (const when of ['october', 'june', 'november']) assert.equal(at(quiet, -100, when), at(quiet, 100, when), when);
  // A campaign saved by 0.6.0 after its peace is not punished for a war that is over.
  const old = structuredClone(s); old.rel.russia = -98; delete old.flags.reopened;
  assert.equal(G.resume(old, c).rel.russia, c.rules.sum.relations.afterTreaty);
  old.rel.russia = -60; assert.equal(G.resume(old, c).rel.russia, -60, 'only once');
});

test('the pages of the countries follow the calendar, and do not speak of what is over', () => {
  const seen = Object.fromEntries(Object.keys(c.countries).map((id) => [id, new Set()])); let pages = 0; const wrong = new Set();
  const over = [ // what a page may not say after a month, or before one
    ['germany', /opinions about sixty thousand/, null, '1939-09'], ['finland', /new eastern border/, '1940-03', null], ['finland', /long eastern border/, null, '1938-07'], ['lithuania', /Vilnius, with twenty thousand/, '1939-10', null], ['britain', /bacon by the shipload/, null, '1938-07'],
    ['estonia', /cardboard/, null, '1938-04'], ['russia', /offering to protect/, '1939-04', '1939-09'], ['russia', /both your neighbours/, '1940-07', null], ['sweden', /two sides/, '1940-04', null], ['poland', /guarantee/, '1939-04', null], ['germany', /Paris, Brussels/, '1940-07', null],
  ];
  many((s) => {
    if (s.phase !== 'act' || s.flags.fallen) return;
    for (const [id, plain] of Object.entries(c.countries)) {
      if (isGone(s, id)) continue;
      const k = G.dressed(s, plain); pages++;
      for (const f of ['about', 'offers', 'use', 'envoy', 'envoyWin', 'envoyLose']) assert.ok(k[f], `${id} ${f}`);
      seen[id].add(k.about);
      for (const [who, word, from, to] of over) if (who === id && word.test(k.about) && ((from && s.t < T(from)) || (to && s.t >= T(to)))) wrong.add(`${id} ${monthKey(s.t)}: ${k.about}`);
      const armed = /Soviet soldiers|garrison|lodgers/.test(`${k.about} ${k.offers}`);
      if (id === 'russia' && armed) assert.ok(s.flags.guests > 0, `lodgers who are not there, ${monthKey(s.t)}`);
      if (id === 'russia') assert.equal(/Since the peace/.test(k.use), !!s.flags.peace);
    }
  });
  assert.deepEqual([...wrong], []);
  assert.ok(pages > 5000);
  for (const [id, set] of Object.entries(seen)) assert.ok(set.size >= 3, `${id} has ${set.size} pages for six and a half years`);
});

test('in a war the newspaper writes about the war, and never the same thing twice', () => {
  const home = new Set(c.news.local.map((x) => x.head)); const quiet = new Set(c.news.wartime.map((x) => x.head)); const next = new Set(c.news.neighbours.map((x) => x.head)); let numbers = 0; let last = 0; let beside = 0; let signed = 0;
  for (const way of ['leader', 'saeima']) for (const bot of ['mixed', 'random', 'guns']) for (let seed = 1; seed <= 20; seed++) {
    let turn = 0; const before = [];
    play({ way, bot, seed, party: way === 'leader' ? 'lzs' : 'dem', want: { ...REFUSE, peace: 'east' }, look: (s) => {
      if (s.phase !== 'paper' || s.turn === turn) return;
      turn = s.turn;
      const all = [s.paper.lead, ...s.paper.items]; const heads = all.map((x) => x.head); const h = s.history.at(-1);
      assert.equal(new Set(heads).size, heads.length, `twice in one number: ${heads}`);
      const fighting = all.some((x) => x.kind === 'war');
      if (fighting && s.flags.fallen) { last++; assert.ok(all.every((x) => x.kind === 'war'), `the last number: ${heads}`); return; }
      if (fighting) {
        numbers++;
        assert.ok(all.length >= 4, `${monthKey(h.t)} has ${all.length} stories: ${heads}`);
        assert.ok(heads.every((x) => !home.has(x) || quiet.has(x)), `cows in a war: ${heads}`);
        assert.ok(!all.some((x) => /no visible use in peace/.test(x.body)));
        assert.equal(s.paper.tagline, c.news.warTagline);
        beside += heads.some((x) => next.has(x));
        const battles = all.filter((x) => x.kind === 'war').map((x) => x.body.replace(/\d+/g, ''));
        for (const b of battles) { assert.ok(!before.includes(b), `the same battle again: ${b}`); before.push(b); }
      } else if (s.flags.peaceAt === h.t) { signed++; assert.ok(heads.some((x) => next.has(x)), `nobody else has signed: ${heads}`); assert.ok(!heads.some((x) => home.has(x) && !quiet.has(x))); assert.ok(!/Thank God/.test(s.paper.voice?.text ?? '')); } else assert.equal(s.paper.tagline, undefined);
      if (monthKey(h.t) === '1940-06' && !s.flags.fallen) assert.ok(heads.some((x) => ['LITHUANIA AND ESTONIA OCCUPIED', 'KAUNAS HAS REFUSED', 'LITHUANIA OCCUPIED, ESTONIA FIGHTING'].includes(x)), String(heads));
    } });
  }
  assert.ok(numbers > 100 && last > 5 && signed > 10 && beside > numbers * 0.8, `${numbers} numbers, ${beside} with neighbours, ${last} last ones, ${signed} of peace`);
});

test('once there is a Saeima again, nothing speaks as if there were none', () => {
  const closed = /HYMN COMPETITION|SPONTANEOUS JOY|^SILENCE$|CENSOR ON HOLIDAY|LEADER RECEIVES DELEGATION|EVERYTHING IS IN ORDER|^UNITY$/; const voices = /only one will|nothing left to criticise|I have no opinion|Nobody would tell me anything|ask me every week whether/;
  const months = { closed: 0, open: 0 };
  for (const bot of ['nobody', 'mixed', 'random']) for (let seed = 1; seed <= 25; seed++) play({ bot, seed, look: (s) => {
    if (s.phase === 'event' && s.flags.saeima) { const e = G.currentEvent(s, c); assert.ok(!['e_joke', 'e_letterbox'].includes(e.id), e.id); if (e.id === 'refusal') assert.ok(!/birthday|second Castle|triumphal arch/.test(e.text.join(' ')), e.text[0]); }
    if (s.phase === 'act') months[s.flags.saeima ? 'open' : 'closed']++;
    if (s.phase === 'act' && s.flags.saeima) for (const { action: a } of offered(s)) if (a.id === 'parade') assert.ok(!/FIFTEENTH OF MAY/.test(a.headline) && !/everybody from themselves/.test(a.desc));
    if (s.phase !== 'paper' || !s.flags.saeima || s.notes.some((n) => /SAEIMA SITS AGAIN/.test(n.head ?? ''))) return;
    for (const x of [s.paper.lead, ...s.paper.items]) assert.ok(!closed.test(x.head), x.head);
    assert.ok(!voices.test(s.paper.voice?.text ?? ''), s.paper.voice?.text);
  } });
  assert.ok(months.open > 200 && months.closed > 200);
});

test('what is done again is told in other words', () => {
  const often = ['visit', 'plain', 'train', 'dig', 'guns', 'speech', 'wireless', 'ee-week', 'de-trade'];
  for (const id of often) assert.ok(c.actionById[id].more?.length, id);
  const s = play({ seed: 4, bot: 'nobody', look: () => {} }); assert.ok(s.over);
  const x = G.newGame(c, { from: opening(c, 'leader'), way: 'leader', seed: 'again' }); Object.assign(x, { phase: 'act', queue: [], t: T('1935-01'), span: 6 });
  const said = [];
  for (let i = 0; i <= c.actionById.visit.more.length; i++) { x.ap = 9; x.apTurn = x.turn; x.cool = {}; said.push(G.act(x, c, 'visit', 'riga').text); }
  assert.equal(new Set(said).size, said.length); assert.equal(said[0], c.actionById.visit.result);
  x.ap = 9; x.cool = {}; assert.equal(G.act(x, c, 'visit', 'riga').text, said[0], 'and then from the beginning');
});
