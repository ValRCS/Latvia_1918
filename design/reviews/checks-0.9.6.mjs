// Evidence for the December 2026 review. Run on 0.9.6 in a new Node process.
// Uses the project's minimal DOM and in-memory storage only. No browser data.
import '../../tests/fake-dom.mjs';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { readContent } from '../../tools/content-node.mjs';
import * as War from '../../docs/js/engine/turn.js';
import { playActions, playEvent } from '../../tools/bots.mjs';
import { forces1918, countOf } from '../../docs/js/engine/forces.js';
import { lcg, playCampaign as second } from '../../tools/bots-1920.mjs';
import { playCampaign as third } from '../../tools/bots-1934.mjs';
import { play as parliament } from '../../docs/js/ui/republic/play.js';
import { play as thirties } from '../../docs/js/ui/thirties/play.js';
import { effect } from '../../docs/js/ui/thirties/panels.js';
import { runSeason } from '../../docs/js/engine/thirties/economy.js';
import { same } from '../../docs/js/engine/replay.js';
import { filesFor } from '../../docs/js/engine/content.js';
import * as Save from '../../docs/js/ui/save.js';

const b = readContent('1920'), c = readContent('1934');
function sample(play, content) {
  const states = {};
  play(content, { way: 'leader', party: 'lzs', seed: 1, bot: 'sensible',
    onStep(s) {
      if (['budget', 'act'].includes(s.phase)) states[s.phase] ??= structuredClone(s);
    } });
  assert.ok(states.budget && states.act);
  return states;
}
const early = sample(second,b), late = sample(third,c);
function show(play, c, s, view) {
  // Same reset of the shared view as main.js. No click handlers needed.
  Object.assign(view, { panel: { type:'tab', id:'situation' }, note:null, outcome:null,
    modal:null, confirmEnd:false, picks:null, lines:null });
  const app = { c, s, view, on:{} };
  const book = play(app);
  app.on = book.on;
  const [key, sheet] = book.sheet();
  assert.ok(key.startsWith('budget-'), key);
  return { year: Math.floor(s.t/12), values: sheet.all(n => n.localName === 'b').map(n => n.text),
    button: sheet.all(n => n.attributes['data-budget'] != null).at(-1)?.text };
}
const view = {};
console.log('First open chapter 3', show(thirties,c,late.budget,view));
console.log('Then chapter 2', show(parliament,b,early.budget,view));
console.log('Same chapter 2 with fresh view', show(parliament,b,early.budget,{}));

const s = structuredClone(late.budget);
Object.assign(s, { t:1940*12, span:2, orders:[], callup:0 });
Object.assign(s.stats, { men:78, arms:78, army:78 });
s.budget.lines.army = 6;
const shown = effect(s,c,'army',6);
runSeason(s,c);
console.log('Army, synthetic winter', { shown, men:s.stats.men, arms:s.stats.arms,
  actual:s.stats.army-78, perSixMonths:(s.stats.army-78)*6/s.span });
const changed = structuredClone(late.act);
changed.ap += 1;
console.log('Changing AP only', { before: late.act.ap, after: changed.ap, same: same(late.act,changed) });

const items = new Map();
let denied = '';
Object.defineProperty(globalThis,'localStorage',{ configurable:true, value:{
  getItem(k) { return items.get(k) ?? null; },
  setItem(k,v) { if (k === denied) throw Error('Simulated storage failure'); items.set(k,v); },
  removeItem(k) { items.delete(k); },
} });
assert.ok(Save.store(early.act) && Save.begun(Save.load('1920')));
denied = 'latvia1920.before';
const backedUp = Save.setAside('1920',early.act);
Save.clear('1920'); // main.js common.newGame's order of operations
console.log('Restart write failure', { backedUp, current:!!Save.load('1920'), previous:!!Save.before('1920') });

// A second independent failure, after writing the predecessor successfully.
denied = '';
assert.ok(Save.store(early.act) && Save.setAside('1920',early.budget));
assert.notEqual(early.act.phase, early.budget.phase);
denied = 'latvia1920.save';
console.log('Restore write failure', { inMemory: Save.bringBack('1920')?.phase,
  current:Save.load('1920')?.phase, previous:Save.before('1920')?.phase });

// A truncated, otherwise readable budget save.
const damaged = structuredClone(early.budget);
delete damaged.budget.lines;
const accepted = Save.readText(JSON.stringify(damaged));
console.log('Missing lines', {accepted:!!accepted});
function resumeHeader(state) {
  const app = { c:b, s:state, view:{}, on:{}, saving:{main:()=>document.createElement('button')} };
  const book = parliament(app);
  app.s = book.resume(state);
  return book.header();
}
assert.ok(resumeHeader(structuredClone(early.budget)).length);
if (accepted) {
  try { resumeHeader(accepted); }
  catch (err) { console.log('Resuming damaged state and building header',err.message); }
}

for (const id of ['1918','1920','1934']) {
  const paths = new Set();
  for (const lang of ['en','lv']) {
    paths.add('lang/'+lang+'/common.json');
    for (const [,path] of filesFor(id,lang)) paths.add(path);
    const bytes = [...paths].reduce((n,path) => n + statSync(new URL('../../docs/data/'+path,import.meta.url)).size,0);
    console.log(id,lang,{ files:paths.size, bytes });
  }
}

// Same chapter 1 loop as bots.mjs, sampling just before each endTurn.
// The chapter 2 helper seeds its generator in the same way as chapter 1.
const a = readContent('1918');
let fronts = 0, tied = 0, definite = 0, outside = 0, example;
for (const party of ['lzs','dem','lsdsp']) for (let i=1; i<=50; i++) {
  const r = lcg(i);
  const state = War.newGame(a,{party,seed:'sim-'+i});
  for (let guard=0; state.phase !== 'over'; guard++) {
    assert.ok(guard<400);
    if (state.phase === 'event') playEvent(state,a,'sensible',r);
    else if (state.phase === 'paper') War.closePaper(state,a);
    else {
      assert.equal(state.phase,'act');
      playActions(state,a,'sensible',r);
      for (const f of forces1918(state,a).fronts) {
        fronts++;
        if (countOf(f.us) !== countOf(f.them)) continue;
        tied++;
        if ([...f.us,...f.them].some(x => x.unsure)) continue;
        definite++;
        if (f.odds[0] < 0.35 || f.odds[0] > 0.65) {
          outside++;
          example ??= { party, seed:state.seed, turn:state.turn, ...f };
        }
      }
      War.endTurn(state,a);
    }
  }
}
console.log('Chapter 1 fronts', { fronts,tied,definite,outside,example:JSON.stringify(example) });
