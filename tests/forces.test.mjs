// The armies as signs: the rows have to explain the odds under them, and to be shown only when there is something in the field.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContent } from '../tools/content-node.mjs';
import * as War from '../tools/bots.mjs';
import * as Last from '../tools/bots-1934.mjs';
import * as G1 from '../docs/js/engine/turn.js';
import { countOf, forces1918, shareOut } from '../docs/js/engine/forces.js';
import { AT_THE_BORDER, forces1934, ifTheyCame } from '../docs/js/engine/thirties/forces.js';
import { defence, holdChance, targets } from '../docs/js/engine/thirties/front.js';

const c1 = readContent('1918'); const c3 = readContent('1934');
const KINDS = ['rifle', 'tank', 'trench', 'train', 'ship', 'river', 'forest'];
const TROOPS = ['rifle', 'tank'];
const troops = (row) => countOf(row.filter((x) => TROOPS.includes(x.kind)));
const helps = (row) => row.some((x) => !TROOPS.includes(x.kind));
function proper(row, where) {
  assert.ok(row.length, `${where}: an empty row`);
  for (const x of row) { assert.ok(KINDS.includes(x.kind), `${where}: ${x.kind}`); assert.ok(Number.isInteger(x.n) && x.n > 0, `${where}: ${JSON.stringify(x)}`); }
}

test('signs are shared out so that the row is as long as the whole', () => {
  const part = (kind, x) => ({ kind, side: 'LV', x });
  assert.equal(countOf(shareOut([part('rifle', 48), part('trench', 11), part('rifle', 14)], 7)), 7);
  assert.equal(countOf(shareOut([part('rifle', 1), part('trench', 1), part('ship', 1)], 1)), 1);
  assert.deepEqual(shareOut([part('rifle', 5), part('trench', -3)], 2), [{ kind: 'rifle', side: 'LV', n: 2 }]);
});

test('1918–1920: on every front the longer row, or somebody who helps, explains the odds', () => {
  let fronts = 0; let odd = 0; let two = 0; let rest = 0; const parties = Object.keys(c1.scenario.parties);
  for (const bot of ['sensible', 'history']) for (let seed = 1; seed <= 60; seed++) {
    const r = Last.lcg(seed); const s = G1.newGame(c1, { party: parties[seed % parties.length], seed: `signs-${seed}` });
    while (s.phase !== 'over') {
      if (s.phase === 'event') War.playEvent(s, c1, bot, r);
      else if (s.phase === 'paper') G1.closePaper(s, c1);
      else {
        War.playActions(s, c1, bot, r);
        const before = JSON.stringify(s); const F = forces1918(s, c1);
        assert.equal(JSON.stringify(s), before, 'looking changes nothing');
        for (const x of F.garrisons) { proper(x.row, x.region); assert.notEqual(s.regions[x.region].owner, 'LV'); }
        assert.equal(F.garrisons.length, Object.values(s.regions).filter((x) => x.owner !== 'LV').length);
        if (F.resting) { rest++; proper(F.resting.row, 'resting'); assert.equal(F.fronts.length, 0); }
        if (F.fronts.length > 1) two++;
        assert.equal(new Set(F.fronts.map((f) => f.region)).size, F.fronts.length, 'one plate for a region');
        for (const f of F.fronts) {
          proper(f.them, f.region); proper(f.us, f.region); fronts++;
          const [us, them] = [troops(f.us), troops(f.them)]; const p = f.odds[0];
          if (p >= 0.6 ? us < them && !helps(f.us) : p <= 0.4 && us > them) odd++;
        }
        G1.endTurn(s, c1);
      }
    }
  }
  assert.ok(fronts > 1000 && two > 100 && rest > 20, `${fronts} ${two} ${rest}`);
  assert.ok(odd / fronts < 0.005, `${odd} of ${fronts} fronts are not explained by their rows`);
});

test('1934–1940: rows and odds agree, and the truth lies between the two lengths', () => {
  const { worth } = c3.rules.war.signs; let fronts = 0; let field = 0; let unsure = 0; let quiet = 0; const inside = new Set();
  for (const way of ['leader', 'saeima']) for (const bot of ['guns', 'mixed', 'sensible', 'together']) for (let seed = 1; seed <= 14; seed++) {
    Last.playCampaign(c3, { way, party: way === 'leader' ? 'lzs' : 'dem', seed, bot, onStep: (s) => {
      if (s.phase !== 'act') return;
      const F = forces1934(s, c3); const where = `${way} ${bot} ${seed} ${s.t}`;
      if (!s.war && s.t < AT_THE_BORDER && !s.callup) { quiet++; assert.deepEqual([F.fronts, F.ours, F.theirs, F.inside], [[], null, null, null], where); }
      if (s.war) assert.deepEqual(F.fronts.map((f) => f.region), targets(s, c3), where);
      for (const row of [F.ours, F.theirs, F.inside]) if (row) proper(row, where);
      if (F.ours) field++;
      if (F.inside) inside.add(s.flags.guests);
      const near = ifTheyCame(s, c3); const real = Math.round(defence(s, c3) / worth); const lo = countOf(near.us); const hi = lo + near.us.reduce((a, x) => a + (x.unsure ? x.n : 0), 0);
      assert.ok(lo <= Math.max(1, real) && real <= hi, `${where}: ${lo}–${hi}, in truth ${real}`);
      if (hi > lo) { unsure++; assert.equal(way, 'leader', 'a Saeima is told everything'); }
      for (const f of F.fronts) {
        fronts++; proper(f.them, where); proper(f.us, where);
        const them = countOf(f.them); const least = countOf(f.us); const most = least + f.us.reduce((a, x) => a + (x.unsure ? x.n : 0), 0); const p = holdChance(s, c3, f.region);
        if (least > them) assert.ok(p > 0.5, `${where}: more signs, but ${p}`);
        if (most < them) assert.ok(p < 0.5, `${where}: fewer signs, but ${p}`);
        assert.ok(f.odds[0] <= p + 1e-9 && p <= f.odds[1] + 1e-9);
      }
    } });
  }
  assert.ok(fronts > 60 && field > 200 && unsure > 200 && quiet > 200, `${fronts} ${field} ${unsure} ${quiet}`);
});
