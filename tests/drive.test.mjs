// Saving to Google Drive, against a stand-in for Google (tools/fake-google.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readContent, readData } from '../tools/content-node.mjs';
import * as War from '../tools/bots.mjs';
import * as Peace from '../tools/bots-1920.mjs';
import * as Last from '../tools/bots-1934.mjs';
import { FakeGoogle } from '../tools/fake-google.mjs';
import * as G1 from '../docs/js/engine/turn.js';
import * as G2 from '../docs/js/engine/republic/turn.js';
import { BUILD, COMMITTED } from '../docs/js/engine/version.js';
import { DriveError, clip, makeDrive, validClient } from '../docs/js/ui/drive.js';
import { campaignId, card, fileText, goesOnFrom, readText, trail } from '../docs/js/ui/save.js';

const c1 = readContent('1918'); const c2 = readContent('1920');
const copy = (s) => JSON.parse(JSON.stringify(s));
const SET = { clientId: '1-a.apps.googleusercontent.com', folder: 'Latvia 1918–1940' };

/** One browser: it remembers its account, and the player does what is in acts, then signs in as “me”. */
function browser(world, { acts = [], me = 'me@example.lv' } = {}) {
  let email = null;
  const memory = { get: () => email, set: (x) => { email = x; } };
  return { drive: makeDrive(SET, { google: async () => world.oauth2({ next: () => acts.shift() ?? me }), fetch: world.fetch, memory, now: () => world.now }), memory, acts };
}
const windows = (world) => world.log.filter((x) => x.window).length;
const over = (s) => (a) => a.turn === String(s.turn) && a.over === String(s.over ? 1 : 0) && goesOnFrom(s, a.campaign, a.trail);
const put = (b, s, c) => b.drive.put({ ...card(s, c), text: fileText(s, c), over: over(s) });
const code = (x) => (e) => e instanceof DriveError && e.code === x;

/** A chapter 2 campaign stopped at the first decision phase of the given turn. */
function atTurn(turn, seed = 'drive', leader = 'Ž. Ķēniņš') {
  const s = G2.newGame(c2, { from: { ...Peace.history(c2, 'lzs'), leader }, seed });
  const r = Peace.lcg(3);
  while (s.turn < turn || s.phase !== 'act') Peace.step(s, c2, 'sensible', r);
  return s;
}

test('a campaign saved on one computer is found and opened on another', async () => {
  const world = new FakeGoogle();
  const a = browser(world); const b = browser(world);
  const s = atTurn(3);
  await a.drive.signIn();
  await put(a, s, c2);
  await b.drive.signIn();
  const { files, folder } = await b.drive.list();
  assert.equal(files.length, 1);
  assert.match(folder, /^https:\/\/drive\.google\.com\/drive\/folders\/file\d+$/);
  assert.equal(files[0].about.who, 'Ž. Ķēniņš, LZS');
  assert.match(files[0].name, /^Latvia 1920–1934, Ž\. Ķēniņš, 1921-07, turn 3\.json$/);
  assert.deepEqual(readText(await b.drive.read(files[0])), copy(s));
  assert.equal(b.drive.account(), 'me@example.lv');
});

test('one folder is made, and everything goes into it', async () => {
  const world = new FakeGoogle(); const a = browser(world); await a.drive.signIn();
  for (let turn = 1; turn <= 6; turn++) await put(a, atTurn(turn), c2);
  const folders = world.files.filter((f) => f.mimeType.endsWith('folder'));
  assert.equal(folders.length, 1);
  assert.equal(folders[0].name, SET.folder);
  assert.ok(world.files.every((f) => f === folders[0] || f.parents[0] === folders[0].id));
  const { files } = await a.drive.list(); // more than one page
  assert.deepEqual(files.map((f) => Number(f.about.turn)), [6, 5, 4, 3, 2, 1]);
  folders[0].trashed = true; world.files.forEach((f) => { f.trashed = true; });
  assert.deepEqual(await a.drive.list(), { folder: null, files: [] });
  await put(a, atTurn(2), c2);
  assert.equal((await a.drive.list()).files.length, 1, 'a deleted folder is made again');
});

test('the player may rename the folder and move it into another one', async () => {
  const world = new FakeGoogle(); const a = browser(world); await a.drive.signIn(); await put(a, atTurn(1), c2);
  const folder = world.files.find((f) => f.mimeType.endsWith('folder'));
  folder.name = 'Spēles'; folder.parents = ['a folder the game cannot see'];
  const b = browser(world); await b.drive.signIn(); await put(b, atTurn(2), c2);
  assert.equal(world.files.filter((f) => f.mimeType.endsWith('folder')).length, 1);
  assert.equal(world.files.at(-1).parents[0], folder.id);
  assert.equal((await b.drive.list()).files.length, 2);
});

test('the same turn is written over, but never another line of play', async () => {
  const world = new FakeGoogle(); const a = browser(world); await a.drive.signIn();
  const s = atTurn(4); const fork = copy(s);
  assert.equal((await put(a, s, c2)).replaced, false);
  assert.equal((await put(a, s, c2)).replaced, true, 'saved twice');
  G2.act(s, c2, 'ee-envoy');
  assert.equal((await put(a, s, c2)).replaced, true, 'one decision later in the same turn');
  G2.act(fork, c2, 'fi-envoy');
  assert.equal((await put(a, fork, c2)).replaced, false, 'another decision in its place is another campaign');
  assert.equal((await put(a, atTurn(4, 'other seed'), c2)).replaced, false);
  assert.equal((await put(a, atTurn(5), c2)).replaced, false, 'a new turn');
  assert.equal((await a.drive.list()).files.length, 4);
});

test('Google is asked once, and again only when the hour is over', async () => {
  const world = new FakeGoogle(); const a = browser(world);
  await a.drive.signIn(); await a.drive.signIn(); await a.drive.list();
  assert.equal(windows(world), 1);
  assert.deepEqual(world.log.find((x) => x.window).window, { prompt: '' });
  world.now += 3_600_000;
  await a.drive.signIn(); await a.drive.list();
  assert.equal(windows(world), 2);
  assert.deepEqual(world.log.filter((x) => x.window)[1].window, { prompt: '', login_hint: 'me@example.lv' }, 'without asking which account');
});

test('another account sees nothing of the first, and can be chosen', async () => {
  const world = new FakeGoogle(); const a = browser(world); await a.drive.signIn(); await put(a, atTurn(2), c2);
  a.acts.push('friend@example.lv');
  await a.drive.signIn({ choose: true });
  assert.equal(world.log.filter((x) => x.window).at(-1).window.prompt, 'select_account');
  assert.equal(a.drive.account(), 'friend@example.lv');
  assert.equal((await a.drive.list()).files.length, 0);
  a.drive.forget();
  assert.equal(a.drive.account(), null);
  await assert.rejects(a.drive.list(), code('again'));
});

test('whatever goes wrong at sign-in has a name, and can be tried again', async () => {
  const world = new FakeGoogle(); const a = browser(world, { acts: ['popup_failed_to_open', 'popup_closed', 'access_denied'] });
  for (const x of ['popup', 'closed', 'denied']) await assert.rejects(a.drive.signIn(), code(x));
  await a.drive.signIn();
  a.drive.forget(); a.acts.push('wait');
  const left = assert.rejects(a.drive.signIn(), code('superseded'));
  await new Promise((r) => { setTimeout(r); });
  await a.drive.signIn(); await left;
});

test('whatever goes wrong at Drive has a name', async () => {
  const world = new FakeGoogle(); const a = browser(world); await a.drive.signIn();
  for (const [fault, x] of [[[403, 'accessNotConfigured'], 'disabled'], [[403, 'storageQuotaExceeded'], 'full'], [[403, 'userRateLimitExceeded'], 'busy'], [[429, 'rateLimitExceeded'], 'busy'], [[503, 'backendError'], 'busy'], [[404, 'notFound'], 'gone'], [[403, 'domainPolicy'], 'policy'], [[400, 'invalid'], 'other']]) {
    world.fault = fault;
    await assert.rejects(a.drive.list(), code(x), x);
  }
  world.tokens.clear();
  await assert.rejects(a.drive.list(), code('again'));
  await a.drive.signIn(); await a.drive.list();
  const cut = makeDrive(SET, { google: async () => world.oauth2({ next: () => 'me@example.lv' }), fetch: async () => { throw new TypeError('Failed to fetch'); }, memory: { get: () => 'me', set() {} }, now: () => world.now });
  await cut.signIn();
  await assert.rejects(cut.list(), code('offline'));
});

test('names of any length and letters fit what Drive allows', async () => {
  assert.equal(clip('ķīļš', 5), 'ķī'); assert.equal(clip('🎻🎻', 5), '🎻');
  const world = new FakeGoogle(); const a = browser(world); await a.drive.signIn();
  for (const leader of ['Ž'.repeat(40), '🎻'.repeat(20), 'a/b\\c:"d"?*<x>|', '--part\r\n{}']) {
    const s = atTurn(1, leader, leader);
    assert.doesNotMatch(card(s, c2).name, /[\\/:*?"<>|]/);
    await put(a, s, c2);
    assert.deepEqual(readText(await a.drive.read((await a.drive.list()).files[0])), copy(s));
  }
});

test('chapter 3 is saved and found like the others, unfinished and finished, both ways', async () => {
  const c3 = readContent('1934');
  for (const way of ['leader', 'saeima']) {
    const world = new FakeGoogle(); const a = browser(world); await a.drive.signIn();
    let half = null;
    const s = Last.playCampaign(c3, { way, seed: 4, bot: 'mixed', onStep: (x) => { if (x.turn === 9 && !half) half = copy(x); } });
    for (const x of [half, s]) {
      const k = card(x, c3);
      for (const text of [k.name, k.description, ...Object.values(k.about)]) assert.doesNotMatch(String(text), /undefined|null|NaN|\{\w+\}/, String(text));
      assert.doesNotMatch(k.name, /[\\/:*?"<>|]/);
      await put(a, x, c3);
      const files = (await a.drive.list()).files;
      const texts = await Promise.all(files.map((f) => a.drive.read(f)));
      assert.ok(texts.some((text) => JSON.stringify(readText(text)) === JSON.stringify(copy(x))));
    }
  }
});

test('the trail tells whether a campaign goes on from another, in both chapters', () => {
  const r = Peace.lcg(5);
  const s = G1.newGame(c1, { party: 'lzs', seed: 'trail' });
  const marks = [];
  while (s.phase !== 'over') {
    marks.push([campaignId(s), trail(s)]);
    if (s.phase === 'event') War.playEvent(s, c1, 'random', r); else if (s.phase === 'act') { War.playActions(s, c1, 'random', r); G1.endTurn(s, c1); } else G1.closePaper(s, c1);
  }
  assert.ok(marks.every((m) => goesOnFrom(s, ...m)));
  const early = G1.newGame(c1, { party: 'lzs', seed: 'trail' });
  assert.equal(goesOnFrom(early, campaignId(s), trail(s)), false, 'not from its own future');
  assert.equal(goesOnFrom(G1.newGame(c1, { party: 'lzs', seed: 'else' }), ...marks[0]), false);
  assert.notEqual(campaignId(atTurn(1, 'trail')), campaignId(s), 'chapters are kept apart');
  const old = copy(s); delete old.log;
  assert.ok(card(old, c1).about.trail, 'campaigns from before the record');
});

test('the settings hold a client ID or nothing, and never a secret', () => {
  const set = readData('drive.json');
  assert.ok(set.clientId === '' || validClient(set.clientId.trim()), 'clientId in docs/data/drive.json');
  assert.ok(set.folder);
  assert.doesNotMatch(JSON.stringify(set), /GOCSPX|client_secret/);
  for (const bad of [undefined, null, '', 'abc', 'GOCSPX-abc', 'https://1-a.apps.googleusercontent.com']) assert.equal(validClient(bad), false);
});

test('the version on the first screen is the version of the project', () => {
  assert.equal(BUILD, JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version, 'run npm run stamp');
  assert.ok(Date.parse(COMMITTED) > Date.parse('2026-12-25') && Date.parse(COMMITTED) < Date.now() + 86_400_000);
});
