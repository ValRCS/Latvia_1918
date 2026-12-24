import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readContent } from '../tools/content-node.mjs';
import { playCampaign, playEvent, playActions } from '../tools/bots.mjs';
import * as G from '../docs/js/engine/turn.js';
import { STATS, heldBy, soften, test as cond } from '../docs/js/engine/dsl.js';
import { winChance, armyPower, holdOdds, offensiveOdds } from '../docs/js/engine/war.js';
import { label, monthsToQuarterEnd, parseMonth, monthKey } from '../docs/js/engine/calendar.js';
import { validate } from '../docs/js/ui/save.js';

const c = readContent();
const half = () => 0.5;
const skipEvents = (s) => { while (s.phase === 'event') playEvent(s, c, 'history', half); };

function invariant(s) {
  for (const [k, [lo, hi]] of Object.entries(STATS)) assert.ok(Number.isFinite(s.stats[k]) && s.stats[k] >= lo && s.stats[k] <= hi, `${k}=${s.stats[k]}`);
  for (const v of Object.values(s.rel)) assert.ok(v >= -100 && v <= 100);
  for (const v of Object.values(s.forces)) assert.ok(Number.isFinite(v) && v >= 0);
  for (const r of Object.values(s.regions)) assert.ok(['LV', 'RED', 'GER', 'WRA', 'EST'].includes(r.owner));
  assert.ok(s.paper.lead.head && s.paper.lead.body && s.paper.archive.length);
  assert.ok(!/undefined|NaN|\{\w+\}/.test(JSON.stringify([s.paper, s.over])), 'unfilled text in the newspaper');
}

test('600 careless campaigns all finish without breaking anything', () => {
  const ends = new Set();
  for (const party of ['lzs', 'dem', 'lsdsp']) for (let seed = 1; seed <= 200; seed++) {
    const s = playCampaign(c, { party, seed, bot: 'random', onTurn: invariant });
    assert.ok(s.over.title && s.over.rank.title && s.over.score >= 0 && s.over.score <= 100);
    ends.add(s.over.id);
  }
  assert.ok(ends.size >= 4, `only ${[...ends]}`);
});

test('the balance holds: sense beats luck, and nothing is certain', () => {
  const share = (bot) => { let n = 0; for (let seed = 1; seed <= 150; seed++) n += playCampaign(c, { seed, bot }).over.id === 'republic' ? 1 : 0; return n / 150; };
  const good = share('sensible'); const careless = share('random');
  assert.ok(good > 0.75 && good < 1, `sensible play wins ${good}`);
  assert.ok(careless < 0.6 && careless > 0.05, `random play wins ${careless}`);
});

test('following history roughly reproduces the front line of 1919', () => {
  const at = {};
  for (let seed = 1; seed <= 120; seed++) for (const h of playCampaign(c, { seed, bot: 'history' }).history) for (const [r, o] of Object.entries(h.owners)) { const k = `${monthKey(h.t)} ${r} ${o}`; at[k] = (at[k] ?? 0) + 1 / 120; }
  for (const [k, least] of [['1918-12 latgale RED', 0.95], ['1919-01 riga RED', 0.95], ['1919-02 kurzeme LV', 0.9], ['1919-04 kurzeme GER', 0.7], ['1919-05 riga GER', 0.6], ['1919-05 vidzeme LV', 0.6], ['1919-07 riga LV', 0.8], ['1919-10 zemgale WRA', 0.8], ['1919-10 riga LV', 0.8], ['1920-01 latgale LV', 0.6]]) assert.ok((at[k] ?? 0) >= least, `${k}: ${(at[k] ?? 0).toFixed(2)}`);
});

test('the same seed gives the same campaign', () => {
  const a = playCampaign(c, { seed: 42 }); const b = playCampaign(c, { seed: 42 });
  assert.deepEqual(a, b);
});

test('a campaign saved and reloaded at every step goes on identically', () => {
  let s = G.newGame(c, { seed: 'save' }); let copy = G.newGame(c, { seed: 'save' }); let n = 0;
  while (s.phase !== 'over' && n++ < 300) {
    copy = validate(JSON.parse(JSON.stringify(copy)));
    assert.ok(copy, `save rejected in phase ${s.phase}`);
    for (const x of [s, copy]) { if (x.phase === 'event') playEvent(x, c, 'sensible', half); else if (x.phase === 'act') { playActions(x, c, 'sensible', half); G.endTurn(x, c); } else G.closePaper(x, c); }
    assert.deepEqual(copy, JSON.parse(JSON.stringify(s)));
  }
  assert.equal(s.phase, 'over');
});

test('damaged or foreign saves are refused', () => {
  const s = G.newGame(c, { seed: 'x' });
  for (const bad of [null, 3, 'x', [], {}, { ...s, v: 99 }, { ...s, phase: 'lunch' }, { ...s, stats: { ...s.stats, men: 'many' } }, { ...s, regions: {} }, { ...s, party: 'pirates' }, { ...s, t: null }]) assert.equal(validate(bad), null);
  assert.ok(validate(JSON.parse(JSON.stringify(s))));
});

test('turns are monthly in a crisis and quarterly in peace', () => {
  assert.equal(monthsToQuarterEnd(parseMonth('1920-02')), 2);
  assert.equal(monthsToQuarterEnd(parseMonth('1920-04')), 3);
  assert.equal(label(parseMonth('1920-04'), 3), 'April–June 1920');
  const s = G.newGame(c, { seed: 'calm' }); skipEvents(s);
  assert.equal(G.inCrisis(s), true);
  s.flags.armistice = true;
  for (const r of Object.keys(s.regions)) s.regions[r].owner = 'LV';
  s.stance = 'gone'; s.forces.wra = 0; s.t = parseMonth('1920-03'); s.plan = [];
  assert.equal(G.inCrisis(s), false);
  G.endTurn(s, c);
  assert.equal(s.span, 3);
  s.regions.zemgale.owner = 'WRA';
  assert.equal(G.inCrisis(s), true);
});

test('losing the council’s confidence puts you in opposition, and a motion can bring you back', () => {
  let fell = 0; let back = 0;
  for (let i = 0; i < 40; i++) {
    const s = G.newGame(c, { seed: `fall${i}` }); skipEvents(s);
    s.stats.conf = 3; s.stats.people = 20; G.endTurn(s, c);
    if (s.office !== 'opposition') continue;
    fell++;
    assert.ok(s.cabinetName);
    G.closePaper(s, c); skipEvents(s);
    assert.equal(s.ap, 2);
    assert.throws(() => G.act(s, c, 'volunteers'), /head of government/);
    s.stats.conf = 5; s.cool.motion = 0;
    G.act(s, c, 'motion');
    if (s.office === 'pm') back++;
  }
  assert.ok(fell > 25, `fell ${fell}`); assert.ok(back > fell * 0.5, `back ${back} of ${fell}`);
});

test('a party out of office can only react to the cabinet’s decisions', () => {
  const s = G.newGame(c, { party: 'lsdsp', seed: 'opp' });
  assert.equal(s.office, 'opposition');
  playEvent(s, c, 'history', half); // the speech is personal
  assert.equal(s.phase, 'act');
  G.endTurn(s, c); G.closePaper(s, c);
  assert.equal(G.currentEvent(s, c).id, 'landeswehr');
  assert.throws(() => G.decide(s, c, 'accept'), /cabinet decides/);
  const out = G.respond(s, c, 'denounce');
  assert.ok(out.deltas.some((d) => d.path === 'conf' && d.to < d.from) || s.stats.conf < 60);
});

test('decisions cost what they say and cannot be repeated for free', () => {
  const s = G.newGame(c, { seed: 'cost' }); skipEvents(s);
  const { treasury } = s.stats; const men = s.stats.men;
  G.act(s, c, 'volunteers');
  assert.equal(s.ap, 2); assert.equal(s.stats.treasury, treasury - 1); assert.ok(s.stats.men > men);
  assert.throws(() => G.act(s, c, 'volunteers'), /Again from/);
  assert.throws(() => G.act(s, c, 'conscription'), /Not before/);
  s.stats.treasury = 0;
  assert.throws(() => G.act(s, c, 'drill'), /./);
  s.ap = 0;
  assert.throws(() => G.act(s, c, 'council'), /No decisions left/);
});

test('an offensive can be called off, once, for its decision', () => {
  const s = G.newGame(c, { seed: 'off' }); skipEvents(s);
  s.regions.zemgale.owner = 'RED'; s.stats.men = 5; s.stats.arms = 5; s.stats.treasury = 20;
  G.act(s, c, 'offensive', 'zemgale');
  assert.equal(s.ap, 2); assert.equal(s.orders.offensive, 'zemgale');
  assert.equal(G.cancelOffensive(s, c), true); assert.equal(s.ap, 3); assert.equal(s.stats.treasury, 20); assert.equal(G.cancelOffensive(s, c), false);
});

test('odds behave: more force, trenches and a main front all help', () => {
  assert.ok(winChance(10, 5) > winChance(5, 5) && winChance(5, 5) === 0.5 && winChance(5, 10) < 0.5);
  const s = G.newGame(c, { seed: 'odds' }); skipEvents(s);
  Object.assign(s.stats, { men: 6, arms: 6, morale: 50 });
  s.regions.kurzeme.owner = 'LV'; s.regions.zemgale.owner = 'RED'; s.regions.vidzeme.owner = 'RED'; s.stance = 'ally';
  s.plan = [{ side: 'RED', target: 'riga', power: 7, share: 0.4 }, { side: 'RED', target: 'kurzeme', power: 7, share: 0.4 }];
  const base = holdOdds(s, c, 'riga');
  s.regions.riga.fort = 2; assert.ok(holdOdds(s, c, 'riga') > base); s.regions.riga.fort = 0;
  s.focus = 'riga'; assert.ok(holdOdds(s, c, 'riga') > base);
  s.plan = [];
  const p = offensiveOdds(s, c, 'zemgale'); s.stats.men = 12; s.stats.arms = 12; assert.ok(offensiveOdds(s, c, 'zemgale') > p);
  s.stats.arms = 2; assert.ok(armyPower(s) < 8);
  assert.ok(soften(90, 10) < soften(50, 10));
});

test('the assembly always has 150 seats and never a one-party majority', () => {
  let seen = 0;
  for (let seed = 1; seed <= 240; seed++) { const s = playCampaign(c, { seed, party: ['lzs', 'dem', 'lsdsp'][seed % 3], bot: seed % 2 ? 'random' : 'sensible' }); if (!s.election) continue; seen++; assert.equal(Object.values(s.election.seats).reduce((a, b) => a + b, 0), 150); assert.ok(Object.values(s.election.seats).every((n) => n >= 0 && n < 76)); }
  assert.ok(seen > 10);
});

test('conditions read lists, groups and negation', () => {
  const s = G.newGame(c, { seed: 'c' });
  assert.ok(cond(s, [['region.riga', '==', 'LV'], { any: [['held', '>', 3], ['date', '==', '1918-11']] }]));
  assert.ok(cond(s, [{ not: ['region.riga', '==', 'RED'] }]));
  assert.equal(heldBy(s, 'LV').length, 1);
});

test('a saved campaign works in a fresh browser session', () => {
  // A new process stands in for a reloaded page: nothing may depend on newGame having run there.
  const s = G.newGame(c, { seed: 'reload' }); skipEvents(s);
  const code = `import * as G from './docs/js/engine/turn.js'; import { readContent } from './tools/content-node.mjs';
    const c = readContent(); const s = JSON.parse(process.argv[1]); const men = s.stats.men;
    G.act(s, c, 'volunteers'); G.endTurn(s, c); G.closePaper(s, c); process.stdout.write(String(s.stats.men > men && s.turn === 2));`;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', code, JSON.stringify(s)], { cwd: fileURLToPath(new URL('..', import.meta.url)) });
  assert.equal(String(out), 'true');
});

test('the odds on screen are the odds of the dice', () => {
  // Collect displayed odds and actual outcomes over many campaigns, then compare them band by band.
  const bands = Array.from({ length: 5 }, () => ({ n: 0, said: 0, came: 0 }));
  const count = (p, happened) => { const b = bands[Math.min(4, Math.floor(p * 5))]; b.n++; b.said += p; b.came += happened ? 1 : 0; };
  for (const party of ['lzs', 'dem']) for (let seed = 1; seed <= 260; seed++) {
    const r = ((x) => () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; })(seed * 31);
    const s = G.newGame(c, { party, seed: `odds-${seed}` });
    for (let n = 0; s.phase !== 'over' && n < 400; n++) {
      if (s.phase === 'event') playEvent(s, c, 'random', r);
      else if (s.phase === 'paper') G.closePaper(s, c);
      else {
        playActions(s, c, 'random', r);
        const mine = s.office === 'pm';
        const holds = mine ? G.threats(s, c) : [];
        const goal = mine ? s.orders.offensive : null;
        const p = goal ? offensiveOdds(s, c, goal) : 0;
        // A region that is lost first cannot also be compared for the offensive launched beside it.
        G.endTurn(s, c);
        const after = s.history.at(-1).owners;
        for (const t of holds) count(t.hold, after[t.region] === 'LV');
        if (goal) count(p, after[goal] === 'LV' || (after[goal] === 'GER' && p > 0));
      }
    }
  }
  for (const b of bands) if (b.n > 60) assert.ok(Math.abs(b.said / b.n - b.came / b.n) < 0.12, `said ${(b.said / b.n).toFixed(2)}, came ${(b.came / b.n).toFixed(2)} over ${b.n}`);
  assert.ok(bands.reduce((a, b) => a + b.n, 0) > 1000);
});
