// Automatic players for chapter 2: one sensible, one that follows history, one careless, one who gives everything for a lost region.
import * as G from '../docs/js/engine/republic/turn.js';
import * as P from '../docs/js/engine/republic/parliament.js';
import { ceiling, defaultBudget, income, LINES } from '../docs/js/engine/republic/economy.js';
import { openingFrom } from '../docs/js/engine/chapters.js';
import { test, seatsOf, majority } from '../docs/js/engine/republic/lang.js';
import { votes } from '../docs/js/engine/republic/works.js';

export const lcg = (seed) => { let x = (Number(seed) * 7919 + 17) >>> 0 || 1; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; };
export const history = (c, party, more = {}) => openingFrom({ ...c.start, ...more }, { party, office: c.scenario.parties[party].office, leader: c.scenario.parties[party].defaultLeader });

/** The best coalition on offer: a majority, few partners, promises that can be kept. */
export function bestCoalition(s, c, r, bot) {
  const list = P.offers(s, c).filter((o) => ['one', 'both', 'in'].includes(o.will));
  let best = null;
  for (let m = 0; m < 1 << list.length; m++) {
    const set = list.filter((_, i) => m & (1 << i));
    const picks = {};
    for (const o of set) picks[o.id] = o.will === 'both' ? [0, 1] : o.will === 'in' ? [] : [bot === 'random' ? Math.floor(r() * 2) : 0];
    if (P.whyNot(s, c, picks)) continue;
    // Never promise the same coins three times over: use the second price if the lines add up to too much.
    const wanted = () => new Set(set.flatMap((o) => picks[o.id].map((i) => o.prices[i])).filter((p) => p.type === 'line').map((p) => p.line));
    if (bot !== 'random' && wanted().size > 1) for (const o of set) if (o.will === 'one' && o.prices[picks[o.id][0]].type === 'line' && wanted().size > 1 && o.prices[1].type !== 'line') picks[o.id] = [1];
    const seats = seatsOf(s, [s.bloc, ...Object.keys(picks)]);
    const over = seats - majority(s);
    const v = (over >= 0 ? 30 + Math.min(over, 6) : over * 1.6) - set.length * 3 + set.reduce((a, o) => a + (s.blocs[o.id].mood - 45) * 0.08, 0) - (bot === 'random' ? 0 : wanted().size * 2.5) + r() * (bot === 'random' ? 25 : 3);
    if (!best || v > best.v) best = { v, picks };
  }
  return best?.picks ?? null;
}

export function playTalks(s, c, bot, r) {
  if (s.talks.kind === 'join') return r() < (bot === 'random' ? 0.5 : 0.85) ? G.acceptPost(s, c, s.talks.posts[0]) : G.declinePost(s, c);
  const picks = bestCoalition(s, c, r, bot);
  if (!picks) return G.declineLead(s, c);
  return G.form(s, c, picks);
}
export function playBudget(s, c, bot, r) {
  if (bot === 'random') {
    const lines = Object.fromEntries(LINES.map((k) => [k, 1]));
    let left = Math.min(ceiling(s, c), income(s, c).total) - 5;
    for (let i = 0; i < 40 && left > 0; i++) { const k = LINES[Math.floor(r() * 5)]; if (lines[k] < 6) { lines[k] += 1; left -= 1; } }
    if (left < 0) for (const k of LINES) if (left < 0 && lines[k]) { lines[k] -= 1; left += 1; }
    return G.budget(s, c, lines);
  }
  const wants = {};
  for (const list of Object.values(s.cabinet.promises)) for (const p of list) if (p.type === 'line') wants[p.line] = 3;
  const lines = defaultBudget(s, c, wants);
  // Keep something back for public works and bad years.
  for (let save = s.stats.money < 4 ? 2 : 1; save > 0; save--) { const k = LINES.filter((x) => lines[x] > Math.max(1, wants[x] ?? 0)).sort((a, b) => s.stats[b] - s.stats[a])[0]; if (k) lines[k] -= 1; }
  while (LINES.reduce((a, k) => a + lines[k], 0) > ceiling(s, c)) { const k = [...LINES].sort((a, b) => lines[b] - lines[a])[0]; lines[k] -= 1; }
  return G.budget(s, c, lines);
}
export function playEvent(s, c, bot, r) {
  const e = G.currentEvent(s, c);
  const open = G.eventOptions(s, e).filter((x) => x.enabled).map((x) => x.option);
  if (!open.length) throw new Error(`No option available for ${e.id}`);
  let o;
  const quest = { q1: 'press', q2: 'case', q3: 'ask', q4: 'sign' }[e.id];
  if (bot === 'random') o = open[Math.floor(r() * open.length)];
  else if (bot === 'devoted' && quest) o = open.find((x) => x.id === quest) ?? open[0];
  else if (e.id === 'ultimatum') o = open.find((x) => x.id === 'give') ?? open.find((x) => x.id === 'word');
  else if (e.id === 'ulmanis') o = open.find((x) => x.id === 'lead') ?? open.find((x) => x.id === 'in') ?? open[0];
  else if (bot === 'history') o = open.find((x) => x.historical) ?? open.find((x) => x.lean) ?? open[Math.floor(r() * open.length)];
  else { const w = open.map((x) => (x.historical ? 3 : 1) + (x.lean ?? 0) * 0.5); let x = r() * w.reduce((a, b) => a + b, 0); o = open.at(-1); for (let i = 0; i < open.length; i++) { x -= w[i]; if (x <= 0) { o = open[i]; break; } } }
  if (G.mine(s, e)) return G.decide(s, c, o.id);
  const stance = bot === 'random' ? ['back', 'denounce', 'lobby'][Math.floor(r() * 3)] : s.office === 'minister' ? 'back' : s.cabinet.strength < 40 ? 'denounce' : 'back';
  return G.respond(s, c, stance, o.id);
}

export function scoreAction(s, c, o) {
  const st = s.stats; const a = o.action;
  // One dinner may bring the votes that a change of the constitution still lacks.
  if (a.id === 'dinner' && s.flags.reform && c.scenario.projects.readings && (s.projects.readings ?? 0) < 3) { const v = votes(s, c, 'readings'); const x = v.list.find((y) => y.id === o.target); if (v.yes < v.need && x.wants > 0 && x.wants <= 13 && v.yes + x.seats >= v.need) return 8; }
  if (s.office === 'pm') {
    const share = seatsOf(s, s.cabinet.in);
    if (a.id === 'reshuffle') return share < majority(s) ? 13 : 0;
    if (a.id === 'dinner') { const m = s.blocs[o.target].mood; return s.cabinet.in.includes(o.target) ? (m < 34 ? 10 : m < 40 ? 6 : 0) : 0; }
    if (a.id === 'decree' || a.id === 'resign') return 0;
  }
  if (a.id === 'project') {
    const p = c.scenario.projects[o.target];
    const promised = s.office === 'pm' && Object.values(s.cabinet.promises).flat().some((x) => x.project === o.target);
    const near = (s.projects[o.target] ?? 0) / p.steps;
    const foes = (p.dislikes ?? []).filter((b) => s.cabinet?.in.includes(b)).length;
    return (promised ? 9 : 4.5) + near * 3 - foes * 1.5 + (o.target === 'lats' ? 4 : 0) + (o.target === 'dam' ? (st.money > 4 ? 1 : -4) : 0) - (o.target === 'language' ? 2.5 : 0) - ((p.cost ?? 0) && st.money < 2 ? 2 : 0) - (s.office === 'pm' ? 0 : (1 - (o.odds ?? 1)) * 4);
  }
  if (a.id === 'work') return st.money >= 3 ? 5 + s.regions[o.target].works : 1;
  if (a.id === 'motion') return o.odds > 0.45 ? 12 : 0;
  if (a.id === 'tour') return 6;
  if (a.id === 'members') return 3.4;
  if (a.id === 'dinner') return s.blocs[o.target].mood < 55 && s.blocs[o.target].seats > 8 && !c.scenario.blocs[o.target].never.includes(s.bloc) ? 5 : 1;
  if (a.id === 'speech') return st.people < 45 ? 5 : 2;
  if (a.id === 'defend') return st.trust < 45 ? 6 : 2.5;
  if (a.id === 'guard') return 1.5;
  if (a.id === 'gb-loan') return st.money < 1 ? 5 : 0;
  if (a.id === 'repay') return st.money > 5 ? 5 : 0;
  if (a.id === 'visit') return 2.6;
  if (['gb-butter', 'de-treaty', 'se-phones', 'fi-notes'].includes(a.id)) return st.money > 2 || !a.cost ? 6 : 1;
  if (a.call) return a.group === 'country:poland' && s.t >= 1931 * 12 ? 1 : a.cost && st.money < 2 ? 3 : 5.5;
  if (a.id === 'levy') return st.money < 2 ? 5.5 : 1;
  if (a.id === 'ee-customs') return 4;
  if (a.id.endsWith('-envoy')) return 1.6;
  return 1.2;
}
export function playActions(s, c, bot, r) {
  let guard = 0;
  while (s.phase === 'act' && s.ap > 0 && guard++ < 14) {
    const options = G.allActions(s, c).filter((o) => o.enabled);
    if (!options.length) break;
    let o;
    if (bot === 'random') o = options[Math.floor(r() * options.length)];
    else { let best = -1; for (const x of options) { const v = scoreAction(s, c, x) + r() * 2; if (v > best) { best = v; o = x; } } }
    G.act(s, c, o.action.id, o.target);
    if (s.phase === 'talks') playTalks(s, c, bot, r);
  }
}
export function step(s, c, bot, r) {
  if (s.phase === 'talks') playTalks(s, c, bot, r);
  else if (s.phase === 'budget') playBudget(s, c, bot, r);
  else if (s.phase === 'event') playEvent(s, c, bot, r);
  else if (s.phase === 'act') { playActions(s, c, bot, r); if (s.phase === 'act') G.endTurn(s, c); } else if (s.phase === 'paper') G.closePaper(s, c);
}
export function playCampaign(c, { party = 'lzs', seed = 1, bot = 'sensible', from = null, onStep } = {}) {
  const r = lcg(seed);
  const s = G.newGame(c, { from: from ?? history(c, party), seed: `sim-${seed}` });
  for (let guard = 0; s.phase !== 'over'; guard++) { if (guard > 900) throw new Error('Campaign does not end'); step(s, c, bot, r); onStep?.(s); }
  return s;
}
export { test };
