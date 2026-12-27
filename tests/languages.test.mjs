// Two languages, one game. Every sentence exists in both; every page can be shown in both; a campaign comes out the same in either, and can be
// told again in the other one at any moment, and back. Whether it reads well is for people to say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { common, readContent, readData, speakNode } from '../tools/content-node.mjs';
import * as War from '../tools/bots.mjs';
import * as Peace from '../tools/bots-1920.mjs';
import * as Last from '../tools/bots-1934.mjs';
import * as G1 from '../docs/js/engine/turn.js';
import { fill, formless, inCase, language, LANGUAGES, listing, percentSign, thousands } from '../docs/js/engine/language.js';
import { facts, replay, retell } from '../docs/js/engine/replay.js';
import { preferred } from '../docs/js/ui/tongue.js';
import { Node } from './fake-dom.mjs';
import { validate } from '../docs/js/ui/save.js';
import { keys } from '../docs/js/ui/keys.js';

const MANY = Number(process.env.MANY ?? 1); // MANY=20 node --test tests/languages.test.mjs plays 450 campaigns in each language
const folder = new URL('../docs/data/lang/', import.meta.url);
const files = (code, dir = '') => readdirSync(new URL(`${code}/${dir}`, folder), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(code, `${f.name}/`) : [dir + f.name])).sort();
const others = LANGUAGES.filter((x) => x !== 'en');
const blanks = (t) => [...new Set([...t.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort().join();
const speaking = language;
const inIt = (code, work) => { const before = language(); speakNode(code); try { return work(); } finally { speakNode(before); } };

/** What a language may have for itself: the endings of names, foreign towns, and how many forms a counted word has. */
const OWN = /^common\.json\.(forms|towns)|\.signs\.kinds\./;
/** Texts that are the same in every language: names, addresses, and what is not a sentence. */
const SAME = new Set(['id', 'code', 'image']); const LATVIAN = new Set(['native']);

for (const code of others) test(`${code}: every sentence is there, in the same place and with the same blanks`, () => {
  assert.deepEqual(files(code), files('en')); const wrong = [];
  const compare = (a, b, at, key) => {
    if (OWN.test(at)) return;
    if (Array.isArray(a)) { if (!Array.isArray(b) || a.length !== b.length) wrong.push(`${at}: ${a.length} things, and ${b?.length} in ${code}`); else a.forEach((x, i) => compare(x, b[i], `${at}.${x?.id ?? i}`, key)); return; }
    if (a && typeof a === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b ?? {})])) if (b?.[k] === undefined || (a[k] === undefined && !OWN.test(`${at}.${k}`))) { if (!OWN.test(`${at}.${k}`) && !(typeof a[k] === 'string' && !/\p{L}/u.test(a[k]))) wrong.push(`${at}.${k}: only in ${b?.[k] === undefined ? 'en' : code}`); } else compare(a[k], b[k], `${at}.${k}`, k); return; }
    if (typeof a !== 'string') { if (a !== b) wrong.push(`${at}: ${a} is not ${b}`); return; }
    if (SAME.has(key)) { if (a !== b) wrong.push(`${at}: a name that the game goes by was changed to ${b}`); return; }
    if (/\p{L}/u.test(a) && !b.trim()) wrong.push(`${at}: empty`);
    if (blanks(a) !== blanks(b)) wrong.push(`${at}: blanks ${blanks(a)} and ${blanks(b)}`);
    if (a === b && !LATVIAN.has(key) && !/^https?:/.test(a) && (a.match(/\p{Ll}{2,}/gu) ?? []).length > 3) wrong.push(`${at}: still English: ${a.slice(0, 60)}`);
  };
  for (const f of files('en')) compare(readData(`lang/en/${f}`), readData(`lang/${code}/${f}`), f);
  assert.deepEqual(wrong, []);
});

test('lv: quotation marks, spaces, counted words and names with endings', () => {
  const wrong = []; const forms = new Set(['gen', 'dat', 'acc', 'loc', 'near', 'to', 'low']);
  const look = (x, at) => {
    if (x && typeof x === 'object') { for (const [k, y] of Object.entries(x)) if (k !== 'code') look(y, `${at}.${k}`); return; }
    if (typeof x !== 'string' || /^https?:/.test(x)) return;
    if (/["“‘]/.test(x)) wrong.push(`${at}: quotation marks: ${x.slice(0, 70)}`);
    if ((x.match(/„/g) ?? []).length !== (x.match(/”/g) ?? []).length) wrong.push(`${at}: a quotation without an end: ${x.slice(0, 70)}`);
    if (/ {2}| [,.;:!?](\s|$)/.test(x)) wrong.push(`${at}: spaces: ${x.slice(0, 70)}`);
    if (/\d%/.test(x) || /\{\w+\}%/.test(x)) wrong.push(`${at}: a per cent sign without its space: ${x.slice(0, 70)}`);
    for (const [, list] of x.matchAll(/\{\w+:([^{}]*)\}/g)) if (list.split(',').length !== 3) wrong.push(`${at}: one, several and none: {${list}}`);
    for (const [, which] of x.matchAll(/\{\w+\.(\w+)/g)) if (!forms.has(which)) wrong.push(`${at}: no such case: ${which}`);
  };
  for (const f of files('lv')) look(readData(`lang/lv/${f}`), f);
  assert.deepEqual(wrong, []);
  inIt('lv', () => {
    assert.equal(inCase('Cēsis', 'loc'), 'Cēsīs'); assert.equal(inCase('CĒSIS', 'near'), 'PIE CĒSĪM'); assert.equal(inCase('1940. gada jūnijs', 'loc'), '1940. gada jūnijā');
    assert.equal(fill('{town.near} klusums. Kaujā {town.near} krita divi.', { town: 'Cēsis' }), 'Pie Cēsīm klusums. Kaujā pie Cēsīm krita divi.'); assert.equal(fill('Uz {a.to} un uz {b.to}', { a: 'Rīga', b: 'Cēsis' }), 'Uz Rīgu un uz Cēsīm'); assert.equal(fill('{year}. g. {month}', { year: 1919, month: 'maijs' }), '1919. g. maijs'); assert.equal(fill('Atsakās {name}, {chair.low}.', { name: 'Skudra', chair: 'Kara ministrs' }), 'Atsakās Skudra, kara ministrs.');
    assert.equal(fill('{n} {n:krēsls,krēsli,krēslu}', { n: 21 }), '21 krēsls'); assert.equal(fill('{n} {n:krēsls,krēsli,krēslu}', { n: 11 }), '11 krēslu'); assert.equal(fill('{n} {n:krēsls,krēsli,krēslu}', { n: 3 }), '3 krēsli');
    assert.equal(listing(['a', 'b', 'c']), 'a, b un c'); assert.equal(percentSign(62), '62\u00a0%'); assert.equal(thousands(12400), '12\u00a0400');
  });
});

const PARTIES = ['lzs', 'dem', 'lsdsp'];
const play = {
  1918: (c, i, onStep) => { const r = Last.lcg(i); const bot = ['sensible', 'random'][i % 2]; const s = G1.newGame(c, { party: PARTIES[i % 3], seed: `l-${i}` }); while (s.phase !== 'over') { onStep?.(s); if (s.phase === 'event') War.playEvent(s, c, bot, r); else if (s.phase === 'act') { War.playActions(s, c, bot, r); onStep?.(s); G1.endTurn(s, c); } else G1.closePaper(s, c); } return s; },
  1920: (c, i) => Peace.playCampaign(c, { party: PARTIES[i % 3], seed: i, bot: ['sensible', 'random'][i % 2] }),
  1934: (c, i, onStep) => Last.playCampaign(c, { way: ['leader', 'saeima'][i % 2], party: PARTIES[i % 3], seed: i, bot: ['mixed', 'random'][(i >> 1) % 2], onStep }),
};
/** How much is printed in every number, without the words. */
const layout = (s) => s.papers.map((p) => [p.no, Object.entries(p).map(([k, x]) => [k, Array.isArray(x) ? x.length : typeof x])]);

for (const code of others) test(`${code}: the same decisions lead to the same Latvia, and to newspapers of the same length`, () => {
  formless.clear();
  for (const [chapter, n] of [['1918', 10], ['1920', 6], ['1934', 6]]) {
    const en = readContent(chapter, null, 'en'); const own = inIt(code, () => readContent(chapter, null, code));
    for (let i = 1; i <= n * MANY; i++) {
      const a = play[chapter](en, i); const b = inIt(code, () => play[chapter](own, i)); const where = `${chapter}, campaign ${i}`;
      assert.deepEqual(facts(b), facts(a), where); assert.deepEqual(layout(b), layout(a), where); assert.notEqual(b.over.title, a.over.title, where);
    }
  }
  assert.deepEqual([...formless], [], 'names that are used in a case, but have no forms');
});

for (const code of others) test(`${code}: at any moment a campaign can be told again in the other language, and back`, (t) => {
  let moments = 0; const text = Object.fromEntries(['1918', '1920', '1934'].map((x) => [x, { en: readContent(x, null, 'en'), [code]: inIt(code, () => readContent(x, null, code)) }])); const snap = (s) => JSON.parse(JSON.stringify(s));
  const there = (chapter, s) => {
    const own = inIt(code, () => retell(snap(s), () => text[chapter][code])); assert.ok(own, `${chapter}, turn ${s.turn}, ${s.phase}`);
    const back = retell(snap(own.s), () => text[chapter].en); assert.ok(back);
    assert.deepEqual(JSON.parse(JSON.stringify(back.s)), JSON.parse(JSON.stringify(Object.assign(replay(snap(s), () => text[chapter].en), { build: s.build, begun: s.begun, ...(s.flags.metAbroad ? { flags: { ...back.s.flags } } : {}) })))); moments++;
  };
  for (let i = 1; i <= 2 * MANY; i++) {
    let k = 0; play[1918](text[1918].en, i, (s) => { if (k++ % 9 === 0) there('1918', s); });
    k = 0; play[1934](text[1934].en, i, (s) => { if (k++ % 25 === 0) there('1934', s); });
    there('1920', play[1920](text[1920].en, i));
  }
  assert.ok(moments >= 20, String(moments)); t.diagnostic(`${moments} moments`);
});

for (const code of others) test(`${code}: no page has kept an English line, and none has a hole in it`, async () => {
  globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
  const books = { 1918: (await import('../docs/js/ui/play-1918.js')).play, 1920: (await import('../docs/js/ui/republic/play.js')).play, 1934: (await import('../docs/js/ui/thirties/play.js')).play };
  const { menuSheet, oldPaperSheet, restartSheet, againSheet } = await import('../docs/js/ui/sheets.js'); const { reportSheet } = await import('../docs/js/ui/report.js'); const { broughtSheet } = await import('../docs/js/ui/brought.js');
  const tabs = { 1918: ['situation', 'army', 'abroad', 'home', 'council'], 1920: ['situation', 'parliament', 'projects', 'abroad', 'budget'], leader: ['situation', 'regime', 'projects', 'abroad', 'defence', 'budget'], saeima: ['situation', 'parliament', 'projects', 'abroad', 'defence', 'budget'] };
  const read = (x) => (x instanceof Node ? [...['aria-label', 'title', 'placeholder'].map((a) => x.attributes[a]).filter(Boolean), x.kids.filter((k) => !(k instanceof Node)).join(''), ...x.kids.flatMap(read)] : Array.isArray(x) ? x.flatMap(read) : []);
  const on = { saves: () => [], openDrive: () => null, open: () => false };
  /** Every line of every page of a campaign, in the language that is spoken. */
  const lines = (chapter, i) => {
    const c = readContent(chapter); const out = [];
    const show = (s, all) => {
      const view = { panel: { type: 'tab', id: 'situation' }, note: null, outcome: null, modal: null, confirmEnd: false }; const app = { s, c, view, on, commit() {}, render() {}, saving: { main: () => null, both: () => [] } };
      const book = books[chapter](app); app.on = { ...on, ...book.on }; const add = (x) => out.push(...read(x));
      add(book.header()); add(book.footer()); add(book.sheet()?.[1]);
      if (all && s.phase === 'act') for (const panel of [...tabs[s.way ?? chapter].map((id) => ({ type: 'tab', id })), ...Object.keys(c.regions).map((id) => ({ type: 'region', id })), ...Object.keys(c.countries).map((id) => ({ type: 'country', id }))]) { view.panel = panel; add(book.panel()); }
      return { book, add };
    };
    let k = 0; const s = play[chapter](c, i, (x) => show(x, k++ % 4 === 0)); const { book, add } = show(s, true);
    for (const x of [book.help(), book.sources(), menuSheet(s, on), reportSheet(s, c, on), restartSheet(on), againSheet(s, on, () => null), broughtSheet(s, c, on), ...s.papers.map((p) => oldPaperSheet(s, c, on, p.no))]) add(x);
    return [...out, book.title, book.blurb, book.foot];
  };
  const names = /^(Hermanis Matisons|Jānis Daliņš|Saeima|Republikas (Rīts|Diena)|LSDSP|OPERA|RAINIS|Helsinki)$|Latvija|\p{L}\. \p{Lu}\p{Ll}+|^\p{Lu}[\p{L}]+!?$/u; const left = new Set(); let seen = 0;
  for (const chapter of ['1918', '1920', '1934']) for (const i of [1, 2]) {
    const en = inIt('en', () => lines(chapter, i)); const own = inIt(code, () => lines(chapter, i)); assert.equal(own.length, en.length, `${chapter}, campaign ${i}`);
    own.forEach((t, j) => { seen++; if (/undefined|\[object|NaN|\{\w+\}/.test(t)) left.add(`a hole: ${t.slice(0, 120)}`); else if ((t === en[j] && /\p{L}{3}/u.test(t) && !names.test(t)) || /\b(the|and|of|with|you|your|has|have|was|were|from|this|that)\b/i.test(t)) left.add(t.slice(0, 120)); });
  }
  assert.ok(seen > 20000, String(seen)); assert.deepEqual([...left], []);
});

for (const code of others) test(`${code}: the picture to send has no English on it either`, async () => {
  const { draw } = await import('../docs/js/ui/keepsake.js'); const said = [];
  const pen = new Proxy({}, { get: (o, k) => (k === 'fillText' ? (t) => said.push(t) : k === 'measureText' ? () => ({ width: 10 }) : o[k] ?? (() => {})), set: (o, k, v) => { o[k] = v; return true; } });
  Node.prototype.getContext = () => pen; globalThis.Path2D ??= class {};
  const lines = async (language) => { said.length = 0; const before = speaking(); speakNode(language); try { const c = { ...readContent('1920'), map: readData('map.json') }; await draw(play[1920](c, 1), c); } finally { speakNode(before); } return [...said]; };
  const en = await lines('en'); const own = await lines(code); assert.ok(en.length >= 6);
  for (const t of own) assert.ok(!en.includes(t) || /^\d+$|^\p{L}\. \p{L}+$/u.test(t), t);
});

test('a campaign remembers in which language it was printed, and is still accepted with that mark', () => {
  for (const chapter of ['1918', '1920', '1934']) for (const i of [1, 2]) { const s = play[chapter](readContent(chapter), i); assert.ok(!('tongue' in s), `${chapter}: the engine has a field of that name`); assert.ok(validate(JSON.parse(JSON.stringify({ ...s, tongue: 'lv' }))), chapter); }
});

test('a campaign that was played in another browser can be told again, and one that was tampered with cannot', () => {
  const c = readContent('1934'); const s = JSON.parse(JSON.stringify(play[1934](c, 1))); const changed = (work) => { const x = structuredClone(s); work(x); return retell(x, () => c); };
  assert.ok(changed((x) => { for (const k of Object.keys(x.stats)) x.stats[k] *= 1 + 2e-16 * 4; x.stats.lines += 7e-15; })); // the last digits of a power differ from one browser to the next
  assert.equal(changed((x) => { x.stats.people += 1; }), null); assert.equal(changed((x) => { x.over.score += 1; }), null); assert.equal(changed((x) => { x.log.pop(); x.log.pop(); }), null);
});

test('which language is spoken first: the address, then what was chosen before, then the browser', () => {
  assert.equal(preferred('', null, ['lv-LV', 'en']), 'lv'); assert.equal(preferred('', null, ['en-GB', 'ru', 'lv']), 'lv'); assert.equal(preferred('', null, ['de', 'en']), 'en');
  assert.equal(preferred('', 'en', ['lv']), 'en'); assert.equal(preferred('?lang=lv', 'en', ['en']), 'lv'); assert.equal(preferred('?lang=xx', null, ['fr']), 'en'); assert.equal(preferred('?chapter=1934&lang=en', 'lv', ['lv']), 'en');
});

test('the key L changes the language, but not while somebody is writing', () => {
  let n = 0; const press = keys({ sheet: () => null, goOn: () => false, swap: () => { n++; } }); const e = (key, more) => ({ key, preventDefault() {}, target: { tagName: 'BODY' }, ...more });
  press(e('l')); press(e('L')); assert.equal(n, 2);
  press(e('l', { ctrlKey: true })); press(e('l', { repeat: true })); press(e('k')); press(e('l', { target: { tagName: 'TEXTAREA' } })); press(e('l', { target: { tagName: 'INPUT', type: 'text' } })); assert.equal(n, 2);
});
