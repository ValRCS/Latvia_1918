// Plays a campaign again from what it began with and the commands it recorded.
// Nothing of the saved state is used, so a campaign that comes out the same is complete and honest.
import * as War from './turn.js';
import * as Peace from './republic/turn.js';
import * as Last from './thirties/turn.js';
import { hashSeed } from './rng.js';
import { ENGINE } from './begun.js';

const TURNS = { 1918: War, 1920: Peace, 1934: Last };
export const turnsOf = (s) => TURNS[s.chapter ?? '1918'];

/** Why a campaign cannot be played again, or null. */
export function whyNot(s) {
  if (!s.begun) return 'It was begun before version 0.8.0, which first wrote down how a campaign begins.';
  if (s.begun.engine !== ENGINE) return `It was begun with engine ${s.begun.engine}, and this is engine ${ENGINE}.`;
  if (s.log.some((x) => x.do === 'engine')) return 'It went on in another engine than the one it was begun with.';
  return null;
}

/** One command of the record. */
export function command(G, s, c, x) {
  switch (x.do) {
    case 'act': return G.act(s, c, x.id, x.target ?? null);
    case 'decide': return G.decide(s, c, x.option);
    case 'respond': return G.respond(s, c, x.stance, x.wanted);
    case 'focus': return G.setFocus(s, x.target);
    case 'cancel': return G.cancelOffensive(s, c);
    case 'form': return G.form(s, c, x.picks);
    case 'decline': return G.declineLead(s, c);
    case 'accept': return G.acceptPost(s, c, x.ministry);
    case 'refuse': return G.declinePost(s, c);
    case 'budget': return G.budget(s, c, x.lines);
    default: throw new Error(`Unknown command: ${x.do}`);
  }
}

/** What happens between commands: the end of a turn, and folding the newspaper. */
const onward = (G, s, c) => { if (s.phase === 'paper') G.closePaper(s, c); else if (s.phase === 'act') G.endTurn(s, c); else throw new Error(`The record does not fit: turn ${s.turn}, ${s.phase}`); };

/** saved: a campaign. contentFor(print): the content with those rules. told(x, out, s, c): hears what came of each command, and may look at the campaign as it is then. Returns the campaign as it comes out. */
export function replay(saved, contentFor, told = () => {}) {
  const problem = whyNot(saved);
  if (problem) throw new Error(problem);
  const G = turnsOf(saved);
  const { rules, engine, offered, ...opening } = saved.begun;
  let c = contentFor(rules);
  const s = G.newGame(c, { ...structuredClone(opening), seed: saved.seed });
  for (const x of saved.log) {
    while (s.turn < x.turn || s.phase === 'paper') onward(G, s, c);
    if (x.do === 'rules') { c = contentFor(x.to); G.resume(s, c); } else told(x, command(G, s, c, x), s, c);
  }
  for (let guard = 0; s.turn < saved.turn || s.phase !== saved.phase; guard++) { if (guard > 60) throw new Error('The record does not lead to where the campaign is'); onward(G, s, c); }
  return s;
}

/** What a campaign comes to, without a word of how it was told. */
function bare(s) {
  const { rumours, metAbroad, ...flags } = s.flags; // headlines, and a note of the screen
  const { t, turn, phase, office, rng, stats, rel, regions, done, cool, blocs, pillars, projects, chairs, forces } = s;
  const promises = s.cabinet?.promises && Object.fromEntries(Object.entries(s.cabinet.promises).map(([id, list]) => [id, list.map(({ label, ...p }) => p)]));
  const cabinet = promises ? { ...s.cabinet, promises } : s.cabinet;
  return {
    turns: s.history.map((x) => [x.t, x.office, x.motif, x.stats]),
    end: { t, turn, phase, office, rng, stats, rel, regions, done, cool, blocs, pillars, projects, chairs, forces, cabinet, flags, score: s.over?.score ?? null },
  };
}
const short = (x) => hashSeed(JSON.stringify(x)).toString(36);
/** The same in short: one print for each turn, and one for the end. */
export const facts = (s) => { const { turns, end } = bare(s); return { turns: turns.map(short), end: short(end) }; };

/**
 * Whether two campaigns came to the same. Browsers do not agree on the sixteenth digit of a power, and a campaign may have been played
 * on a telephone and be opened on a desk, or be older than the last update of its browser. So a hair's breadth does not count.
 */
const alike = (a, b, hair) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= hair
  : a && b && typeof a === 'object' && typeof b === 'object' ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => k in b && alike(a[k], b[k], hair)) : a === b);
export function same(one, other) {
  const [a, b] = [one, other].map((s) => JSON.parse(JSON.stringify(bare(s))));
  return alike(a.end, b.end, 1e-6) && alike(a.turns, b.turns, 0.11); // the figures of the past are kept rounded, and may have been rounded the other way
}

/**
 * The same campaign in other words. A campaign is full of finished sentences: newspapers, headlines, results. In another language it is played
 * again in silence, and comes out the same in every figure. contentFor(print): the content with those rules, in the language wanted.
 * Returns { s, acted, answered }: the campaign, and what came of the last decision and of the last answer to a dispatch.
 * Returns null if it cannot be told again: then it goes on as it is, and what was printed stays as it was printed.
 */
export function retell(saved, contentFor) {
  if (whyNot(saved)) return null;
  const last = {}; let s;
  try { s = replay(saved, contentFor, (x, out) => { last[x.do === 'act' ? 'acted' : ['decide', 'respond'].includes(x.do) ? 'answered' : 'other'] = { x, out }; }); } catch { return null; }
  if (!same(s, saved)) return null;
  if (saved.flags.metAbroad) s.flags.metAbroad = true;
  // The page about a new government is opened once. A campaign from before 0.9.2 has none.
  if (!('change' in saved)) delete s.change; else if (!saved.change) s.change = saved.change; else if (saved.change.seen && s.change?.log === saved.change.log) s.change.seen = true;
  return { s: Object.assign(s, { build: saved.build, begun: saved.begun }), acted: last.acted, answered: last.answered };
}
