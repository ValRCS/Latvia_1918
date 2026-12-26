// What the newspaper is not told, what it makes of it, and the bound volume of old numbers.
//
// A decision without a headline is private. The paper may have a public version of it: something seen, a denial, a rumour.
// It stands as `public` in the option (or in what came of it, if it was a gamble): { head, body }, or { regime: …, free: … } where it matters who reads over the
// editor's shoulder, or a list if the same thing can happen more than once. `quiet` marks what may be printed in a war.

import { ownDice, pick } from './rng.js';

/** Which of the texts this press would print, if any. */
function versions(o, press) {
  const all = Array.isArray(o.public) ? o.public : o.public ? [o.public] : [];
  return all.map((x) => (x.head ? x : x[press])).filter(Boolean);
}

/** A decision that nobody but the people in the room has heard of. */
export function keepPrivate(s, e, o, out, press = 'free') {
  (s.kept ??= []).push({ title: e.title, label: o.label, text: out.text });
  const said = s.flags.rumours ?? [];
  const how = out.risky ? (out.won ? o.win : o.lose) : null; // what came of a gamble may have a version of its own
  const x = versions(how?.public ? how : o, press).find((v) => !said.includes(v.head));
  if (x) s.notes.push({ w: 0, kind: 'public', of: s.kept.length - 1, ...x });
}

/** The one public version that this number carries, or null. Never more than one, never as the leading article. */
export function onePublic(s, { war = false, last = false } = {}) {
  if (last) return null;
  const all = s.notes.filter((n) => n.kind === 'public' && (!war || n.quiet));
  if (!all.length) return null;
  const x = all.reduce((a, b) => ((b.first ?? 0) > (a.first ?? 0) ? b : a));
  (s.flags.rumours ??= []).push(x.head);
  if (s.kept?.[x.of]) s.kept[x.of].paper = x.head;
  return { head: x.head, body: x.body, kind: 'public' };
}
export const isOpen = (n) => n.kind !== 'public';
/** The smaller stories, with the public version among them. */
export function among(items, most, secret) {
  const rest = items.slice(0, secret ? most - 1 : most).map(({ head, body, kind }) => ({ head, body, kind }));
  if (secret) rest.splice(Math.min(2, rest.length), 0, secret);
  return rest;
}

/** Puts the number that has just been printed into the volume, without the table of figures, and with what it did not know. */
export function bind(s) {
  const { before, after, told, held, year, month, ...page } = s.paper;
  (s.papers ??= []).push({ ...page, unsaid: s.kept ?? [] });
  delete s.kept;
}

/**
 * What is on the back page whatever has happened: an advertisement, and the next part of the novel. Has dice of its own.
 * No advertisement comes twice before all that would suit have been printed. The novel has one part for every number (`s1`, `s2`, …), and stops when it stops.
 */
export function backPage(s, N, test) {
  const suit = (N.ads ?? []).filter((x) => test(s, x.if));
  let fresh = suit.filter((x) => !(s.flags.ads ?? []).includes(x.id));
  if (!fresh.length && suit.length) { s.flags.ads = []; fresh = suit; }
  const ad = fresh.length ? pick(ownDice(s, 'ads'), fresh) : null;
  if (ad) (s.flags.ads ??= []).push(ad.id);
  const part = (N.serial ?? []).find((x) => x.id === `s${s.turn}`);
  return { ...(ad ? { ad: { head: ad.head, body: ad.body } } : {}), ...(part ? { serial: { head: N.serialTitle, part: s.turn, body: part.text, more: N.serial.at(-1) !== part } } : {}) };
}
