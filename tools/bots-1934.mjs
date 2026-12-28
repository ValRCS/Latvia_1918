// Automatic players for chapter 3. Each has an idea of what matters, sees what a person at the screen
// would see, and follows its idea with some noise. They are there to measure the odds, not to be clever.
import * as G from '../docs/js/engine/thirties/turn.js';
import { get, seatsOf, majority } from '../docs/js/engine/thirties/lang.js';
import { comeChance } from '../docs/js/engine/thirties/sum.js';
import { targets, winterChance } from '../docs/js/engine/thirties/front.js';
import { summerOdds } from '../docs/js/engine/thirties/summer.js';
import { ceiling, defaultBudget, income, LINES } from '../docs/js/engine/republic/economy.js';
import { bestCoalition, lcg } from './bots-1920.mjs';

export { lcg };
/** What a point of each figure is worth to whom. */
const COMMON = { people: 1, law: 0.55, fair: 0.4, men: 0.5, arms: 0.5, lines: 0.25, recog: 0.35, stake: 0.05, candour: 0.4, trust: 0.4, party: 1.5, money: 2.5, farms: 0.3, schools: 0.25, towns: 0.3, trade: 0.25, estonia: 0.15, finland: 0.1, russia: 0.05, abroad: 0.04, mood: 0.12, army: 0.2 };
export const PLANS = {
  sensible: COMMON,
  guns: { ...COMMON, men: 1.5, arms: 1.7, lines: 0.8, law: 0.1, fair: 0.05, recog: 0.05, people: 0.4, candour: 0.05, estonia: 0.05, finland: 0 },
  together: { ...COMMON, men: 1.0, arms: 1.25, lines: 0.35, law: 0.45, fair: 0.4, people: 1.0, recog: 0.15, estonia: 0.75, finland: 0.35, russia: 0, stake: -0.05 },
  nobody: { ...COMMON, law: 1.2, people: 1.2, fair: 0.8, men: 0.9, arms: 1.0, lines: 0.35, recog: 0.35, candour: 0.5, estonia: 0.15 },
  buyers: { ...COMMON, stake: 0.9, men: 0.9, arms: 0.9, law: 0.7, people: 1.0, recog: 0.1, trade: 0.4, careful: true },
  leashed: { ...COMMON, stake: 0.9, men: 0.9, arms: 0.9, law: 0.7, people: 1.0, recog: 0.1, trade: 0.4 }, // the same, without knowing when to stop
  mixed: { ...COMMON, law: 0.95, people: 1.15, fair: 0.65, men: 1.0, arms: 1.2, lines: 0.4, recog: 0.15, estonia: 0.6, finland: 0.25, stake: 0 },
};
const PROJECTS = { // how much more a plan wants a project than its effects say
  sensible: { constitution: 2, staff: 1, dam: 1, suitcase: 1, reform: 2 }, guns: { arsenal: 6, east: 6 },
  together: { staff: 14, north: 6, east: 4, arsenal: 4, reform: 2, constitution: 2 }, nobody: { constitution: 12, reform: 6, arsenal: 4, east: 4, suitcase: 3 },
  buyers: { arsenal: 3, east: 1, constitution: 3, dam: 2 }, leashed: { arsenal: 3, dam: 2 }, mixed: { staff: 12, constitution: 11, reform: 6, east: 4, arsenal: 4, north: 3 },
};
/** Where making oneself useful to Berlin turns into a leash. */
const ENOUGH = 60;
const soft = new Set(['farms', 'schools', 'towns', 'trade', 'people', 'recog', 'fair', 'men', 'arms', 'lines', 'law', 'candour', 'stake', 'trust']);

function worth(s, c, effects, w) {
  let v = 0;
  for (const e of effects ?? []) {
    if (e[0] === 'fn') { if (e[1] === 'order') v += e[2] * w.arms * (s.t < 12 * 1939 + 5 ? 0.85 : 0.35); if (e[1] === 'honour') v += e[2] * 0.4; if (e[1] === 'advance') v += 6; continue; }
    if (e[0] === '=') { if (e[1] === 'callup') v += (e[2] - s.callup) * 3 * w.men; continue; }
    const [path, d] = e;
    if (typeof d !== 'number') continue;
    const [head, key] = path.split('.');
    let k = 0;
    if (path in w && head !== 'army') k = w[path];
    if (path === 'stake' && w.careful && s.stats.stake + d > ENOUGH) k = -w.stake; // the advisers warn of it, and a person would listen
    else if (head === 'rel') k = key === 'estonia' ? w.estonia : key === 'finland' ? w.finland : key === 'russia' ? (s.flags.peace ? 0.07 : w.russia) : w.abroad;
    else if (head === 'mood' || head === 'bloc') k = path === 'mood.army' ? w.army : w.mood;
    else if (path === 'flag.pretexts') k = -1.2;
    else if (path === 'flag.dead') k = -3;
    else if (path === 'flag.signals') k = 2;
    else if (path === 'flag.given') k = -1.4;
    else if (path === 'flag.refused') k = -1.2;
    if (path === 'candour' && s.way !== 'leader') k = 0;
    if (path === 'trust' && s.way !== 'saeima') k = 0;
    const x = Number(get(s, path)) || 0;
    v += k * (d > 0 && (soft.has(path) || head === 'mood') ? d * Math.max(0.12, Math.min(1, (100 - x) / 50)) : d);
  }
  return v;
}
const value = (s, c, item, w, odds) => worth(s, c, item.effects, w) + (item.odds ? (odds ?? G.chance(s, item.odds)) * worth(s, c, item.win.effects, w) + (1 - (odds ?? G.chance(s, item.odds))) * worth(s, c, item.lose.effects, w) : 0) - (item.cost ?? 0) * w.money;

/** The answers in the hours that matter. */
function crisis(s, c, bot, id, open, r) {
  const has = (x) => open.find((o) => o.option.id === x)?.option;
  const first = (...ids) => ids.map(has).find(Boolean);
  const plan = ['together', 'mixed'].includes(bot); const fighter = plan || bot === 'guns';
  switch (id) {
    case 'redarmy': return bot === 'history' ? has('nothing') : fighter ? has('full') : bot === 'sensible' ? first(r() < 0.6 ? 'quiet' : 'nothing') : has('quiet');
    case 'tallinncalls': return plan ? has('come') : has('time');
    case 'tallinnread': return plan ? has('ring') : has('prepare');
    case 'estonia_signed': return has('learn');
    case 'estonia_stood': return has('stand');
    case 'kremlin': case 'kremlinold': {
      if (bot === 'guns') return has('refuse');
      const stood = s.flags.estonia === 'stood'; const p = comeChance(s, c, 'october');
      if (plan && stood) return has('refuse');
      if (bot !== 'sensible' && s.callup === 0 && has('consult')) return has('consult');
      // Whoever has read the page knows what would come of a refusal, and how little can be hoped for once they are inside.
      const through = 1 - p + p * winterChance(s, c) * 0.9;
      return through > (bot === 'sensible' ? 0.6 : 0.35) ? has('refuse') : has('bargain');
    }
    case 'haggle': return open.filter((o) => o.odds !== null).sort((a, b) => b.odds - a.odds)[0]?.option ?? has('enough');
    case 'pen': return has('sign'); // whoever went to the table meant to sign: the others have said no before
    case 'reservists': return bot === 'random' ? null : has('all');
    case 'peace': return first('lease', 'east', 'both');
    case 'may': return bot === 'history' ? has('trust') : fighter || bot === 'nobody' ? first('bells', 'horses') : bot === 'sensible' ? first(r() < 0.5 ? 'horses' : 'trust') : has('horses');
    case 'demob': return bot === 'random' ? null : bot === 'sensible' ? first(r() < 0.5 ? 'all' : 'half') : bot === 'history' ? has('all') : has('half');
    case 'june14': return has(fighter ? 'stand' : 'speak');
    case 'summer_first': return first('border');
    case 'summer_day7': return has('world');
    case 'summer_july': return has('shells');
    case 'summer_august': return has('last');
    case 'summer_end': return first('road', 'end');
    case 'summer_note': return first('lease', 'east', 'both');
    case 'june16': case 'june16_s': return bot !== 'sensible' && summerOdds(s, c).peace > (fighter ? 0.03 : 0.05) ? has('resist') : ['buyers', 'leashed'].includes(bot) && s.stats.stake >= 45 ? has('berlin') : first('speakno', 'protest');
    case 'monday': return bot === 'history' ? has('post') : s.flags.powers ? has('powers') : first('hiding');
    case 'berlin12': return bot === 'leashed' || (bot === 'buyers' && s.stats.stake < ENOUGH) ? has('butter') : has('world');
    case 'december_client': return has(r() < 0.5 ? 'no' : 'yes');
    case 'election40': return has('stand');
    case 'allparties': return has('lead');
    default: return null;
  }
}

export function playEvent(s, c, bot, r) {
  const e = G.currentEvent(s, c);
  const open = G.eventOptions(s, e, c).filter((x) => x.enabled);
  if (!open.length) throw new Error(`No option available for ${e.id}`);
  let o;
  const w = PLANS[bot] ?? COMMON;
  if (bot === 'random') o = open[Math.floor(r() * open.length)].option;
  else if (bot === 'history') o = open.map((x) => x.option).find((x) => x.historical) ?? open[Math.floor(r() * open.length)].option;
  else o = crisis(s, c, bot, e.id, open, r) ?? open.map((x) => [value(s, c, x.option, w, x.odds) + r() * (bot === 'sensible' ? 8 : 2.5), x.option]).sort((a, b) => b[0] - a[0])[0][1];
  if (G.mine(s, e)) return G.decide(s, c, o.id);
  return G.respond(s, c, bot === 'random' ? ['back', 'denounce', 'lobby'][Math.floor(r() * 3)] : r() < 0.6 ? 'lobby' : 'back', o.id);
}

export function playBudget(s, c, bot, r) {
  if (bot === 'random') {
    const lines = Object.fromEntries(LINES.map((k) => [k, 1]));
    let left = Math.min(ceiling(s, c), income(s, c).total) - 5;
    for (let i = 0; i < 40 && left > 0; i++) { const k = LINES[Math.floor(r() * 5)]; if (lines[k] < 6) { lines[k] += 1; left -= 1; } }
    if (left < 0) for (const k of LINES) if (left < 0 && lines[k]) { lines[k] -= 1; left += 1; }
    return G.budget(s, c, G.fit(lines, ceiling(s, c)));
  }
  const wants = {};
  for (const list of Object.values(s.cabinet.promises)) for (const p of list) if (p.type === 'line') wants[p.line] = 3;
  if (bot !== 'history' && bot !== 'sensible') wants.army = bot === 'guns' ? 6 : 4;
  if (bot === 'sensible' && s.t >= 12 * 1937) wants.army = 3;
  const lines = defaultBudget(s, c, wants);
  if (bot === 'guns') while (lines.army < 6) { const k = LINES.filter((x) => x !== 'army' && lines[x] > 1).sort((a, b) => lines[b] - lines[a])[0]; if (!k) break; lines[k] -= 1; lines.army += 1; }
  for (let save = s.stats.money < 5 ? 2 : 1; save > 0; save--) { const k = LINES.filter((x) => lines[x] > Math.max(1, wants[x] ?? 0)).sort((a, b) => s.stats[b] - s.stats[a])[0]; if (k) lines[k] -= 1; }
  return G.budget(s, c, G.fit(lines, ceiling(s, c)));
}

export function scoreAction(s, c, o, bot, r) {
  const a = o.action; const w = PLANS[bot] ?? COMMON;
  const boost = (PROJECTS[bot] ?? {})[o.target] ?? 0;
  if (a.id === 'project') {
    const p = c.scenario.projects[o.target]; const n = (s.projects[o.target] ?? 0) + 1;
    const v = worth(s, c, [...(p.each ?? []), ...(p.step?.[n] ?? [])], w) + worth(s, c, p.finish, w) * (n / p.steps) * (n >= p.steps ? 1 : 0.5) + boost - (p.cost ?? 0) * w.money;
    const promised = s.office === 'pm' && Object.values(s.cabinet.promises).flat().some((x) => x.project === o.target);
    return (v + (promised ? 5 : 0)) * (o.odds ?? 1) + (s.way === 'saeima' ? 1 : 0);
  }
  if (a.id === 'work') { const k = c.regions[o.target].work; const n = s.regions[o.target].works + 1; return worth(s, c, [...k.each, ...(n >= 3 ? k.finish : [])], w) + (n < 3 ? worth(s, c, k.finish, w) * 0.4 : 0) - w.money; }
  if (a.id === 'dinner') return s.pillars[o.target].mood < 38 ? 6 : 1.2;
  if (a.id === 'dine') { const m = s.blocs[o.target].mood; return s.office === 'pm' && s.cabinet.in.includes(o.target) ? (m < 34 ? 10 : m < 42 ? 6 : 0) : 0.8; }
  if (a.id === 'appoint') { const [chair, kind] = o.target.split(':'); return kind === 'argues' && s.stats.candour < 55 && s.chairs[chair].kind !== 'argues' ? 2.5 * w.candour / 0.4 : -5; }
  if (a.id === 'reshuffle') return seatsOf(s, s.cabinet.in) < majority(s) ? 13 : -5;
  if (a.id === 'motion') return o.odds > 0.4 ? 9 : 0;
  if (a.id === 'resign' || a.id === 'standdown') return -20;
  if (a.id === 'counter') return o.odds > 0.4 ? 9 : -2;
  if (a.id === 'quiet') return bot === 'history' || bot === 'sensible' ? -5 : 3;
  if (a.id === 'loud') return s.war ? 20 : -5;
  if (a.id === 'inspect') return 1;
  return value(s, c, a, w, o.odds);
}
export function playActions(s, c, bot, r) {
  if (s.war?.summer && bot !== 'random') { const [at] = targets(s, c); if (at && s.flags.mainFront !== at) G.setFocus(s, at); }
  let guard = 0;
  while (s.phase === 'act' && s.ap > 0 && guard++ < 14) {
    const options = G.allActions(s, c).filter((o) => o.enabled);
    if (!options.length) break;
    let o;
    if (bot === 'random') o = options[Math.floor(r() * options.length)];
    else {
      const noise = bot === 'history' ? 12 : bot === 'sensible' ? 9 : 3;
      let best = -Infinity;
      for (const x of options) { const v = scoreAction(s, c, x, bot === 'history' ? 'sensible' : bot, r) * (bot === 'history' ? 0.5 : 1) + r() * noise; if (v > best) { best = v; o = x; } }
    }
    G.act(s, c, o.action.id, o.target);
    if (s.phase === 'talks') playTalks(s, c, bot, r);
  }
}
function playTalks(s, c, bot, r) {
  if (s.talks.kind === 'join') return r() < (bot === 'random' ? 0.5 : 0.9) ? G.acceptPost(s, c, s.talks.posts[0]) : G.declinePost(s, c);
  const picks = bestCoalition(s, c, r, bot);
  return picks ? G.form(s, c, picks) : G.declineLead(s, c);
}
export function step(s, c, bot, r) {
  if (s.phase === 'talks') playTalks(s, c, bot, r);
  else if (s.phase === 'budget') playBudget(s, c, bot, r);
  else if (s.phase === 'event') playEvent(s, c, bot, r);
  else if (s.phase === 'act') { playActions(s, c, bot, r); if (s.phase === 'act') G.endTurn(s, c); } else if (s.phase === 'paper') G.closePaper(s, c);
}
export const opening = (c, way, party = 'lzs') => ({ ...(way === 'leader' ? c.start : c.startSaeima), party, leader: c.scenario.parties[party].defaultLeader, office: way === 'leader' ? 'pm' : c.scenario.parties[party].office });
export function playCampaign(c, { way = 'leader', party = 'lzs', seed = 1, bot = 'sensible', from = null, onStep } = {}) {
  const r = lcg(seed);
  const s = G.newGame(c, { from: from ?? opening(c, way, party), way, seed: `sim-${seed}` });
  for (let guard = 0; s.phase !== 'over'; guard++) { if (guard > 900) throw new Error('Campaign does not end'); step(s, c, bot, r); onStep?.(s); }
  return s;
}
