// The figures of chapter 3, 1934–1940, and the paths its dispatches may read and change.
//
// The chapter is played in one of two ways, kept in s.way:
//   'leader'  you rule without a parliament, in the place of Kārlis Ulmanis
//   'saeima'  the parliament was saved in May 1934, and goes on
//
// Extra paths:  way          which of the two
//               mood.<pillar>   army, guard, farmers, officials, workers, minor. Without a parliament these are
//                            the six pillars of the regime. With one they stand for the blocs nearest to them,
//                            so that one dispatch can serve both ways.
//               bloc.<id>    a bloc of the Saeima. Nothing happens to it when there is no Saeima.
//               chair.<id>   what kind of person holds a ministry: argues, agrees or friend
//               project.<id>, works.<region>, line.<id>, seats, seats.<bloc>, in.<bloc>, strength: as in chapter 2
//               unity        worked out from the mood, the law and fairness
//               callup       0 nobody, 1 quietly, 2 everybody
//               war          is there fighting in Latvia? summer: is it the war of the summer of 1940?
//               season       winter, spring, summer or autumn; month.<1-12>: is that month part of this turn?
//               estonia      free, stood, alone, bases, fighting, peace or gone: see situation.js
//               terms        what can be had at the table in March 1940, 0 to 4; cancede: is there anything to give?
//               signed       is this the month in which a peace of one's own was signed?
//               had.<region> was it Latvian before the war? ceded: how many regions the peace has cost: see peace.js
//               first.<id>   does the minister of the first morning still hold this ministry?

import { makeLanguage, clamp, heldBy } from '../dsl.js';
import { parseMonth } from '../calendar.js';
import { estonia, monthsOf, season } from './situation.js';
import { before, canCede, ceded, terms } from './peace.js';

const P = [0, 100];
export const STATS = {
  money: [0, 30], farms: P, schools: P, towns: P, trade: P, people: P, recog: P, fair: P,
  men: P, arms: P, lines: P, army: P, law: P, candour: P, stake: P, trust: P, party: [1, 48],
};
/** What nobody dares to tell a leader exactly. */
export const HIDDEN = ['people', 'men', 'arms'];
export const PILLARS = ['army', 'guard', 'farmers', 'officials', 'workers', 'minor'];
/** Which blocs of the Saeima stand where a pillar would. */
export const STANDS_FOR = { guard: ['right'], farmers: ['farmers', 'small'], officials: ['centre'], workers: ['left'], minor: ['minor'] };

export const unity = (s) => 0.45 * s.stats.people + 0.3 * s.stats.law + 0.25 * s.stats.fair;
/** Men without guns are not an army, nor guns without men. */
export const strengthOf = (st) => Math.sqrt(st.men * st.arms);

function bend(s, id, value) {
  const b = s.blocs[id];
  if (!b) return;
  // Your own party does not have a mood towards you. It has members, or it does not.
  if (id === s.bloc) s.stats.party = clamp(s.stats.party + (value - b.mood) * 0.08, ...STATS.party);
  else b.mood = clamp(value, 0, 100);
}
function pillarMood(s, key) {
  if (s.pillars[key]) return s.pillars[key].mood;
  const ids = STANDS_FOR[key].filter((id) => s.blocs[id]);
  return ids.length ? ids.reduce((a, id) => a + s.blocs[id].mood, 0) / ids.length : 50;
}

/** Six years are long, and everything helps a little. So the last steps are the hardest: at 50 three fifths of a gain are left, at 80 a sixth. */
export const curve = (x, d) => (d > 0 ? d * clamp(((100 - x) / 70) ** 1.5, 0.05, 1) : d * clamp(0.4 + x / 80, 0.4, 1.2));

const lang = makeLanguage({
  stats: STATS, curve,
  paths: ['way', 'unity', 'callup', 'war', 'summer', 'season', 'month', 'estonia', 'signed', 'terms', 'cancede', 'ceded', 'had', 'first', 'chair', 'bloc', 'strength', 'seats', 'lost', 'mood', 'in', 'project', 'works', 'line'],
  soft: new Set(['farms', 'schools', 'towns', 'trade', 'people', 'recog', 'fair', 'men', 'arms', 'lines', 'law', 'candour', 'stake', 'trust']),
  read(s, path) {
    if (path === 'way') return s.way;
    if (path === 'unity') return unity(s);
    if (path === 'callup') return s.callup;
    if (path === 'war') return !!s.war;
    if (path === 'summer') return !!s.war?.summer;
    if (path === 'season') return season(s);
    if (path === 'estonia') return estonia(s);
    if (path === 'signed') return !!s.flags.peace && s.flags.peaceAt === s.t;
    if (path === 'terms') return terms(s);
    if (path === 'cancede') return canCede(s);
    if (path === 'ceded') return ceded(s).length;
    if (path === 'strength') return s.cabinet?.strength ?? 0;
    if (path === 'seats') return s.chamber ? cabinetShare(s) : 0;
    if (path === 'lost') return s.lost ?? '';
    const [head, key] = path.split('.');
    if (head === 'month') return monthsOf(s).includes(Number(key));
    if (head === 'had') return before(s).includes(key);
    if (head === 'first') return s.chairs?.[key]?.since === parseMonth('1934-05');
    if (head === 'mood') return pillarMood(s, key);
    if (head === 'bloc') return s.blocs[key]?.mood ?? 0;
    if (head === 'seats') return s.blocs[key]?.seats ?? 0;
    if (head === 'in') return !!s.cabinet?.in.includes(key);
    if (head === 'chair') return s.chairs?.[key]?.kind ?? '';
    if (head === 'project') return s.projects[key] ?? 0;
    if (head === 'works') return s.regions[key].works;
    if (head === 'line') return s.budget.lines[key];
    return undefined;
  },
  write(s, path, value) {
    const [head, key] = path.split('.');
    if (path === 'strength') { if (s.cabinet && s.office !== 'pm') s.cabinet.strength = clamp(value, 0, 100); }
    else if (path === 'callup') s.callup = clamp(value, 0, 2);
    else if (head === 'mood') {
      if (s.pillars[key]) s.pillars[key].mood = clamp(value, 0, 100);
      else { const d = value - pillarMood(s, key); for (const id of STANDS_FOR[key]) if (s.blocs[id]) bend(s, id, s.blocs[id].mood + d); }
    } else if (head === 'bloc') bend(s, key, value);
    else if (head === 'chair') { if (s.chairs?.[key]) s.chairs[key].kind = value; }
    else if (head === 'project') s.projects[key] = value;
    else if (head === 'works') s.regions[key].works = clamp(value, 0, 3);
    else if (head === 'region') s.regions[key].owner = value;
    else return false;
    return true;
  },
  shown: (path) => path.startsWith('mood.') || path.startsWith('bloc.') || path === 'strength' || path === 'callup',
  watch: (s) => ['callup', ...Object.keys(s.pillars).map((p) => `mood.${p}`), ...Object.keys(s.blocs).map((b) => `bloc.${b}`)],
});

export const { get, test, apply, chance, resolve, register, isRegistered, knows, foresee } = lang;
export { clamp, heldBy };

export const seatsOf = (s, ids) => ids.reduce((a, b) => a + s.blocs[b].seats, 0);
export const cabinetSeats = (s) => (s.cabinet ? seatsOf(s, s.cabinet.in) : 0);
export const cabinetShare = (s) => (cabinetSeats(s) / s.chamber.size) * 100;
export const majority = (s) => Math.floor(s.chamber.size / 2) + 1;

export function clampAll(s) {
  for (const [k, [lo, hi]] of Object.entries(STATS)) s.stats[k] = clamp(s.stats[k], lo, hi);
  // While nobody in office has been elected by anybody, the law can only pretend so far.
  if (s.way === 'leader' && !s.flags.saeima) s.stats.law = Math.min(s.stats.law, s.flags.councils ? 60 : 45);
  s.stats.army = strengthOf(s.stats);
}
