// Three automatic players: one follows history, one plays sensibly, one flails.
import * as G from '../docs/js/engine/turn.js';
import { test } from '../docs/js/engine/dsl.js';
import { chooseAction } from '../docs/js/engine/ai.js';

const lcg = (seed) => { let x = seed >>> 0 || 1; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; };

export function playEvent(s, c, bot, r) {
  const e = G.currentEvent(s, c);
  const open = e.options.filter((o) => test(s, o.if));
  if (!open.length) throw new Error(`No option available for ${e.id}`);
  let o;
  if (bot === 'random') o = open[Math.floor(r() * open.length)];
  else o = open.find((x) => x.historical) ?? open.find((x) => x.lean) ?? open[Math.floor(r() * open.length)];
  if (s.office === 'pm' || e.personal) return G.decide(s, c, o.id);
  const stance = bot === 'random' ? ['back', 'denounce', 'lobby'][Math.floor(r() * 3)] : 'back';
  return G.respond(s, c, stance, o.id);
}

export function playActions(s, c, bot, r) {
  let guard = 0;
  while (s.ap > 0 && s.phase === 'act' && guard++ < 12) {
    const options = G.allActions(s, c).filter((o) => o.enabled);
    if (!options.length) break;
    if (bot === 'random') { const o = options[Math.floor(r() * options.length)]; G.act(s, c, o.action.id, o.region); continue; }
    if (s.office !== 'pm') {
      const motion = options.find((o) => o.action.id === 'motion');
      if (motion && motion.odds > 0.5) { G.act(s, c, 'motion'); continue; }
      const id = ['bench-organise', 'bench-attack', 'bench-company', 'speech'].find((x) => options.some((o) => o.action.id === x));
      if (!id) break;
      G.act(s, c, id);
      continue;
    }
    const pickd = chooseAction(s, c, options.filter((o) => o.action.id !== 'resign'), bot === 'sensible' ? 0.5 : 2, r);
    if (!pickd) break;
    G.act(s, c, pickd.action.id, pickd.region);
  }
}

export function playCampaign(c, { party = 'lzs', seed = 1, bot = 'sensible', onTurn } = {}) {
  const r = lcg(seed * 7919 + 17);
  const s = G.newGame(c, { party, seed: `sim-${seed}` });
  let guard = 0;
  while (s.phase !== 'over') {
    if (guard++ > 400) throw new Error('Campaign does not end');
    if (s.phase === 'event') playEvent(s, c, bot, r);
    else if (s.phase === 'act') { playActions(s, c, bot, r); G.endTurn(s, c); onTurn?.(s); }
    else if (s.phase === 'paper') G.closePaper(s, c);
  }
  return s;
}
