// The record of a campaign: every command the player gave, in the order given.
// Together with the seed and the opening position it is enough to play the campaign again,
// which tests/saves.test.mjs does. It holds ids and numbers only; ui/story.js puts it into words.
import { monthKey } from './calendar.js';

export function record(s, what, details = {}) {
  (s.log ??= []).push({ t: monthKey(s.t), turn: s.turn, do: what, ...details });
}
/** Whether a gamble came off, for the record. Nothing if there was no gamble. */
export const outcome = (out) => (out.risky ? { won: out.won } : {});
