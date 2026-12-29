// Reproduce the additional samples in the December 2026 review on version 0.9.6.
// No writes or dependencies. The regular balance and repeats tools are separate.
import assert from 'node:assert/strict';
import { readContent } from '../../tools/content-node.mjs';
import * as war from '../../tools/bots.mjs';
import * as republic from '../../tools/bots-1920.mjs';
import * as late from '../../tools/bots-1934.mjs';
import { continuation, resultOf, validResult } from '../../docs/js/engine/chapters.js';
import { resultOf1920 } from '../../docs/js/engine/republic/endings.js';
import { wayOf, samePerson } from '../../docs/js/engine/thirties/start.js';
import { openingOf } from '../../docs/js/ui/thirties/sheets.js';
import { sight } from '../../docs/js/engine/thirties/reports.js';
import { currentEvent } from '../../docs/js/engine/thirties/turn.js';
import { replay, same } from '../../docs/js/engine/replay.js';
import { fileText } from '../../docs/js/ui/save.js';

const [a,b,c] = ['1918','1920','1934'].map(id => readContent(id));
const count = (o,k) => { o[k] = (o[k] ?? 0) + 1; };
const median = xs => [...xs].sort((a,b) => a-b)[Math.floor(xs.length / 2)];
const check = (s, content) => assert.ok(same(s, replay(s, () => content)), s.seed);

function linked(party) {
  const x = { party, starts: 50, republic: 0, last: 0, samePerson: 0, routes: {}, free: 0, endings: {} };
  const costs = [], actions = {}, events = new Map(), scores = [];
  for (let i=1; i<=x.starts; i++) {
    const first = war.playCampaign(a, { party, seed: i, bot: 'sensible' });
    check(first, a);
    if (!continuation(first, a).ok) continue;
    x.republic++;
    const second = republic.playCampaign(b, { seed: 1000+i, from: validResult(resultOf(first, a)), bot: 'sensible' });
    check(second, b);
    scores.push(second.over.score);
    for (const l of second.log) {
      if (l.do === 'act') count(actions, l.id);
      if (l.do === 'decide' || l.do === 'respond') {
        if (!events.has(l.event)) events.set(l.event, new Set());
        events.get(l.event).add(l.option ?? l.wanted);
      }
    }
    const result = resultOf1920(second);
    if (!wayOf(result)) continue;
    assert.ok(validResult(result));
    const starting = openingOf(c, [result], { from: result.campaign, leader: '', party });
    count(x.routes, starting.way);
    x.last++;
    if (samePerson(result)) x.samePerson++;
    const final = late.playCampaign(c, { ...starting, seed: 2000+i, bot: 'mixed' });
    check(final, c);
    count(x.endings, final.over.latvia);
    if (final.over.free) x.free++;
    costs.push(Buffer.byteLength(fileText(final,c)));
  }
  console.log(JSON.stringify({ ...x, secondMedian: median(scores), secondActions: actions,
    distinctSecondEvents: events.size, observedSingleResponse: [...events.values()].filter(s=>s.size===1).length,
    finalFileBytesMedian: median(costs) }));
}

// Hold each visited decision fixed. Two disposable copies make the choice under
// true values and staff midpoints. The actual campaign always uses the stock bot.
function information(bot) {
  const base = { way:'leader', party:'lzs', bot };
  const x = { ...base, starts:100, free:0, seen:{}, changed:{}, transitions:{}, affected:0 };
  for (let seed=1; seed<=x.starts; seed++) {
    let changed = false;
    const final = late.playCampaign(c, { ...base, seed, onStep: s => {
      if (s.phase !== 'event') return;
      const id = currentEvent(s,c).id;
      if (!['kremlin','kremlinold','june16'].includes(id)) return;
      const answer = v => {
        const copy = structuredClone(v);
        late.playEvent(copy,c,bot,()=>{ throw Error('Expected deterministic choice'); });
        return copy.log.at(-1).option;
      };
      const actual = answer(s), estimate = answer(sight(s,c,'mid'));
      assert.ok(actual && estimate);
      count(x.seen,id);
      if (actual !== estimate) {
        changed = true;
        count(x.changed,id);
        count(x.transitions,id+' '+actual+' -> '+estimate);
      }
    }});
    if (changed) x.affected++;
    if (final.over.free) x.free++;
  }
  console.log(JSON.stringify(x));
}
const mode = process.argv[2] ?? 'all';
if (!['all','linked','information'].includes(mode)) throw Error('Expected linked, information or all');
if (mode !== 'information') for (const p of ['lzs','dem','lsdsp']) linked(p);
if (mode !== 'linked') for (const bot of ['sensible','mixed']) information(bot);
