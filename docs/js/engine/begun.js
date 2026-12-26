// What a campaign began with, and the rules it is played by. With the seed and the record of commands
// (log.js) this is enough to play it again, on any later version: see replay.js.
import { hashSeed } from './rng.js';
import { record } from './log.js';

/**
 * Raise this number when the same rules and the same commands would lead to another campaign than before.
 * tests/golden.test.mjs says when that has happened. New content does not need it: content is in the rules.
 */
export const ENGINE = 1;

/** A short name for a set of rules, the same on every computer. */
export function printOf(ruleset) { const text = JSON.stringify(ruleset); return `${hashSeed(text).toString(36)}-${text.length.toString(36)}`; }

/** For a new campaign: opening holds whatever newGame() was given, apart from the seed. */
export const begun = (c, opening) => ({ rules: c.print, engine: ENGINE, begun: { rules: c.print, engine: ENGINE, ...opening } });

/** Notes that a campaign goes on under other rules, or in another engine, than until now. */
export function goOn(s, c) {
  const known = !!s.begun && !s.over;
  if (s.rules !== c.print) { if (known) record(s, 'rules', { to: c.print }); s.rules = c.print; }
  if (s.engine !== ENGINE) { if (known) record(s, 'engine', { to: ENGINE }); s.engine = ENGINE; }
  return s;
}
