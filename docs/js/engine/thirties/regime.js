// Ruling without a parliament: six pillars, five ministers, and the visitor who comes when both have had enough.
import { PILLARS, clamp } from './lang.js';
import { rand } from '../rng.js';

export const CHAIRS = ['war', 'foreign', 'interior', 'finance', 'affairs'];
export const KINDS = ['argues', 'agrees', 'friend'];
export const chairsOf = (s, kind) => (s.chairs ? CHAIRS.filter((id) => s.chairs[id].kind === kind).length : 0);

/** Three ministers who agree with everything save a great deal of time. */
export const quick = (s, c) => s.way === 'leader' && chairsOf(s, 'agrees') >= c.rules.regime.quickFrom;

/** A name for a new minister that nobody in the cabinet has. */
function nameFor(s, c) {
  const taken = new Set([...CHAIRS.map((id) => s.chairs?.[id]?.name), ...(s.flags.dismissed ?? [])]);
  const free = c.scenario.names.map((x) => x.id).filter((n) => !taken.has(n));
  return (free.length ? free : c.scenario.names.map((x) => x.id))[Math.floor(rand(s) * (free.length || c.scenario.names.length))];
}
export function appoint(s, c, chair, kind) {
  const old = s.chairs[chair];
  (s.flags.dismissed ??= []).push(old.name);
  s.flags.dismissed = s.flags.dismissed.slice(-6);
  s.chairs[chair] = { kind, name: nameFor(s, c), since: s.t };
  return old;
}
export function firstCabinet(s, c) {
  s.chairs = Object.fromEntries(CHAIRS.map((id) => [id, { kind: 'agrees', name: null, since: s.t }]));
  for (const id of CHAIRS) s.chairs[id] = { kind: c.scenario.chairs[id].first, name: nameFor(s, c), since: s.t };
}

/** What half a year of this kind of government does to itself. */
export function driftRegime(s, c) {
  const R = c.rules.regime; const st = s.stats; const k = s.span / 6;
  st.candour += (R.candour.drift + CHAIRS.reduce((a, id) => a + R.candour[s.chairs[id].kind], 0) + (s.flags.saeima ? R.candour.saeima : 0)) * k;
  st.law += (s.flags.saeima ? R.law.saeima : R.law.drift) * k;
  for (const id of CHAIRS) {
    const [figure, gain] = c.scenario.chairs[id].field;
    st[figure] += gain * R.work[s.chairs[id].kind] * k;
  }
  // Whoever has had enough does not strike. He works slowly.
  for (const p of PILLARS) st[c.scenario.pillars[p].field] -= Math.max(0, R.drag.below - s.pillars[p].mood) * R.drag.each * k;
  const rest = { army: 50, guard: 50, farmers: 0.55 * st.farms + 22, officials: 54, workers: 0.45 * st.towns + 0.25 * st.law + 12, minor: 0.8 * st.fair + 8 };
  for (const p of PILLARS) { const x = s.pillars[p]; x.mood = clamp(x.mood + (rest[p] - x.mood) * R.moodDrift * k, 0, 100); }
}

/** What endangers a leader, as [id, share] for half a year. */
export function palaceParts(s, c) {
  const R = c.rules.palace; const m = (p) => s.pillars[p].mood;
  const rows = [['forever', R.always]];
  const add = (id, x) => { if (Math.abs(x) >= 0.004) rows.push([id, x]); };
  add('army', Math.max(0, R.army.below - m('army')) * R.army.each);
  add('guard', Math.max(0, R.guard.below - m('guard')) * R.guard.each);
  add('people', Math.max(0, R.people.below - s.stats.people) * R.people.each);
  const cold = PILLARS.filter((p) => m(p) < R.whispers.below).length;
  if (cold >= R.whispers.from) add('whispers', cold * R.whispers.each);
  if (s.flags.shame) add('shame', s.flags.shame * R.shame);
  if (s.flags.saeima) add('saeima', R.saeima + Math.max(0, 50 - s.stats.people) * R.saeimaMood);
  if (s.chairs.war.kind === 'friend') add('friend', -R.friend);
  if (chairsOf(s, 'friend') >= 3) add('friends', R.friends);
  return rows;
}
export function palaceRisk(s, c) {
  if (s.war || s.flags.fallen) return 0; // nobody changes the coachman in the middle of a river
  const p = clamp(palaceParts(s, c).reduce((a, r) => a + r[1], 0), 0, c.rules.palace.most);
  return 1 - Math.pow(1 - p, s.span / 6);
}
