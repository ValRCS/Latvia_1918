// What the player is told to look at: the aim of these months, and what the people around the desk say.
import * as G from '../../engine/thirties/turn.js';
import * as P from '../../engine/republic/parliament.js';
import { cabinetSeats, majority } from '../../engine/thirties/lang.js';
import { report, spread } from '../../engine/thirties/reports.js';
import { palaceRisk } from '../../engine/thirties/regime.js';
import { holdChance, targets } from '../../engine/thirties/front.js';
import { comeChance } from '../../engine/thirties/sum.js';
import { unity } from '../../engine/thirties/lang.js';
import { monthOf, parseMonth as T } from '../../engine/calendar.js';
import { armyInFact, chanceText, figure, list } from './words.js';
import { sumIsOpen } from './sum.js';
import { count, fill, listing } from '../../engine/language.js';

export function objective(s, c) {
  const all = list(c, 'objective');
  // In a month of decision the aim changes only when the decision has fallen.
  const t = s.phase === 'event' && [T('1939-10'), T('1940-06')].includes(s.t) ? s.t - 1 : s.t;
  const x = s.flags.fallen ? all.find((o) => o.fallen) : s.war ? all.find((o) => (s.war.summer ? o.summer : o.war))
    : all.find((o) => o.to && t <= T(o.to) && (!o.peace || (s.flags.peace && t >= T('1940-03')))) ?? all.at(-1);
  return x[s.way];
}
const cap = (t) => t[0].toUpperCase() + t.slice(1);
export const doable = (s, c, group, id, target = null) => s.phase === 'act' && G.listActions(s, c, group, target).some((x) => x.action.id === id && x.enabled);
const canStep = (s, c, id) => doable(s, c, 'project', 'project', id);

/** What the advisers say, most urgent first: { w, who, text, links: [[text, target]] }. */
export function advice(s, c) {
  const st = s.stats; const S = c.scenario; const F = s.flags; const out = []; const A = list(c, 'advice');
  /** targets: where the links of this advice lead; null leaves one out. */
  const add = (w, id, map = {}, ...to) => { const [who, first, ...links] = A[id]; const texts = [first, ...(A.more[id] ?? [])]; const text = texts[s.turn % texts.length]; out.push({ w, id, who, text: cap(fill(text, map)), links: links.map((l, i) => [fill(l, map), to[i]]).filter(([, x]) => x) }); };
  const leader = s.way === 'leader'; const pm = s.office === 'pm';
  const low = (k) => report(s, c, k).hi;

  const attacked = s.war ? targets(s, c).map((r) => `${c.regions[r].name} (${chanceText(...spread(s, c, (v) => holdChance(v, c, r)))})`) : [];
  if (attacked.length) add(95, attacked.length > 1 ? 'fronts' : 'front', { regions: listing(attacked) }, 'defence');
  if (leader) {
    const p = palaceRisk(s, c);
    if (F.kept) add(82, 'camp');
    if (p > 0.06) add(90, 'door', { p: chanceText(p) }, 'regime');
    const cold = Object.keys(s.pillars).filter((k) => low(`mood.${k}`) < 40 && doable(s, c, 'pillar', 'dinner', k)).sort((a, b) => low(`mood.${a}`) - low(`mood.${b}`))[0];
    if (cold) add(cold === 'army' ? 80 : 60, 'pillar', { who: S.pillars[cold].name }, 'regime');
    if (st.candour < 38) add(66, 'candour', {}, 'regime');
    if (canStep(s, c, 'constitution')) add(s.t < T('1938-01') ? 58 : 72, 'constitution', {}, 'projects');
  } else {
    if (pm && s.cabinet && !P.lastSpring(s)) {
      const p = P.risk(s, c); const short = majority(s) - cabinetSeats(s);
      if (short > 0) add(92, 'majority', { n: count('seats', short) }, 'parliament'); else if (p > 0.22) add(78, 'risk', { p: chanceText(p) }, 'parliament');
      const cold = s.cabinet.in.filter((id) => id !== s.bloc && s.blocs[id].mood < 36 && doable(s, c, 'bloc', 'dine', id)).sort((a, b) => s.blocs[a].mood - s.blocs[b].mood)[0];
      if (cold) add(88, 'cold', { who: S.blocs[cold].name }, 'parliament');
      for (const [id, l] of Object.entries(s.cabinet.promises)) for (const q of l) if (q.type === 'project' && (F.movedAt?.[q.project] ?? -99) < s.t - (monthOf(s.t) === 7 ? 6 : 0) && canStep(s, c, q.project)) add(monthOf(s.t) === 7 ? 84 : 54, 'promised', { who: S.blocs[id].name, project: S.projects[q.project].name }, 'projects');
    }
    if (s.office === 'opposition' && s.cabinet && doable(s, c, 'parliament', 'motion')) add(76, 'motion', { p: chanceText(G.motionChance(s)), q: chanceText(P.askChance(s, c, 'motion')) }, 'parliament');
    if (st.trust < 34 && doable(s, c, 'parliament', 'defend')) add(64, 'trust', {}, 'parliament');
  }
  if (sumIsOpen(s)) { const [a, b] = spread(s, c, (v) => comeChance(v, c)); add(b > 0.5 ? 70 : 40, 'sum', { p: chanceText(a, b) }, 'defence'); }
  if (s.t >= T('1939-09') && !s.callup && !s.war && !s.flags.peace && s.t < T('1940-06') && (doable(s, c, 'defence', 'quiet') || doable(s, c, 'defence', 'loud'))) add(s.t >= T('1940-04') ? 86 : 52, 'callup', {}, 'defence');
  if (canStep(s, c, 'staff') && s.t < T('1939-09')) add(s.projects.staff ? 48 : 62, s.projects.staff ? 'staffon' : 'staff', {}, 'projects');
  const fix = G.listActions(s, c, 'defence').some((x) => x.enabled) ? 'defence' : null;
  if (st.arms < st.men - 14 && s.t >= T('1936-07')) add(63, 'arms', {}, fix); else if (st.men < st.arms - 14 && s.t >= T('1936-07')) add(63, 'men', {}, fix); else if (doable(s, c, 'defence', 'guns') && s.t >= T('1937-07') && s.t < T('1939-09')) add(56, 'guns', {}, 'defence');
  if (!(s.projects.east ?? 0) && canStep(s, c, 'east') && s.t >= T('1936-01')) add(57, 'west', {}, 'projects'); else if (canStep(s, c, 'east') && st.lines < 25 && s.t >= T('1938-07')) add(50, 'east', {}, 'projects');
  if (unity(s) < 45 && s.t >= T('1938-07')) add(67, 'unity', {}, 'defence');
  // Guns are worth what the country behind them is worth. Said early enough to do something about it, with what is missing most.
  const real = s.t >= T('1938-01') && s.t < T('1940-07') && !s.war && !s.flags.peace ? armyInFact(s, c) : null;
  if (real?.lacks) add(71, `lacks_${real.lacks}`, { x: figure(s, c, 'army'), y: real.text }, real.lacks === 'law' ? (canStep(s, c, 'constitution') || canStep(s, c, 'reform') ? 'projects' : null) : real.lacks === 'people' ? 'budget' : 'defence');
  if (canStep(s, c, 'suitcase') && s.t >= T('1939-09')) add(49, 'suitcase', {}, 'projects');
  if (st.stake > 55) add(68, 'stake', { x: Math.round(st.stake) }, 'germany');
  const next = Object.keys(c.regions).find((id) => doable(s, c, 'region', 'work', id));
  if (st.money >= 4 && next && s.t < T('1939-09')) add(46, 'reserve', { n: Math.floor(st.money), region: c.regions[next].name }, next, 'defence');
  if (st.money < 1 && !s.war) add(47, 'empty', {}, 'budget');
  if (st.towns < 32) add(59, 'towns', {}, 'budget'); else if (st.farms < 32) add(59, 'farms', {}, 'budget');
  if (!out.length) out.push({ w: 1, id: 'calm', who: A.secretary, text: s.war ? A.quiet : A.calm[s.turn % A.calm.length], links: [] });
  return out.sort((a, b) => b.w - a.w).slice(0, 3);
}
