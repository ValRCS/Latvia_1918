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

/** saved: a campaign. contentFor(print): the content with those rules. told(x, out): hears what came of each command. Returns the campaign as it comes out. */
export function replay(saved, contentFor, told = () => {}) {
  const problem = whyNot(saved);
  if (problem) throw new Error(problem);
  const G = turnsOf(saved);
  const { rules, engine, offered, ...opening } = saved.begun;
  let c = contentFor(rules);
  const s = G.newGame(c, { ...structuredClone(opening), seed: saved.seed });
  for (const x of saved.log) {
    while (s.turn < x.turn || s.phase === 'paper') onward(G, s, c);
    if (x.do === 'rules') { c = contentFor(x.to); G.resume(s, c); } else told(x, command(G, s, c, x));
  }
  for (let guard = 0; s.turn < saved.turn || s.phase !== saved.phase; guard++) { if (guard > 60) throw new Error('The record does not lead to where the campaign is'); onward(G, s, c); }
  return s;
}

const short = (x) => hashSeed(JSON.stringify(x)).toString(36);
/** What happened in a campaign, without a word of how it was told: one print for each turn, and one for the end. */
export function facts(s) {
  const { rumours, metAbroad, ...flags } = s.flags; // headlines, and a note of the screen
  const { t, turn, phase, office, rng, stats, rel, regions, done, cool, blocs, pillars, projects, chairs, forces } = s;
  const promises = s.cabinet?.promises && Object.fromEntries(Object.entries(s.cabinet.promises).map(([id, list]) => [id, list.map(({ label, ...p }) => p)]));
  const cabinet = promises ? { ...s.cabinet, promises } : s.cabinet;
  return {
    turns: s.history.map((x) => short([x.t, x.office, x.motif, x.stats])),
    end: short({ t, turn, phase, office, rng, stats, rel, regions, done, cool, blocs, pillars, projects, chairs, forces, cabinet, flags, score: s.over?.score ?? null }),
  };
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
  if (JSON.stringify(facts(s)) !== JSON.stringify(facts(saved))) return null;
  if (saved.flags.metAbroad) s.flags.metAbroad = true;
  return { s: Object.assign(s, { build: saved.build, begun: saved.begun }), acted: last.acted, answered: last.answered };
}
