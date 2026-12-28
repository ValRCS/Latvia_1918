// The figures of the parliamentary republic, and the named effects its events may call.
//
// Extra paths:  mood.<bloc>  goodwill of a bloc towards the player (0–100)
//               seats.<bloc>, in.<bloc>   seats held; whether the bloc sits in the cabinet
//               project.<id>, works.<region>   steps finished
//               strength     how firmly somebody else's cabinet sits
//               seats        seats behind the cabinet, in per cent

import { makeLanguage, clamp, heldBy } from '../dsl.js';

export const STATS = {
  money: [0, 30], farms: [0, 100], schools: [0, 100], army: [0, 100], towns: [0, 100], trade: [0, 100],
  people: [0, 100], trust: [0, 100], recog: [0, 100], fair: [0, 100], party: [1, 48],
};

const lang = makeLanguage({
  stats: STATS,
  soft: new Set(['farms', 'schools', 'army', 'towns', 'trade', 'people', 'trust', 'recog', 'fair']),
  paths: ['strength', 'seats', 'lost', 'turns', 'mood', 'in', 'project', 'works', 'line'],
  read(s, path) {
    if (path === 'strength') return s.cabinet?.strength ?? 0;
    if (path === 'seats') return cabinetShare(s);
    if (path === 'lost') return s.lost ?? '';
    if (path === 'turns.out') return s.out ?? 0;
    const [head, key] = path.split('.');
    if (head === 'mood') return s.blocs[key].mood;
    if (head === 'seats') return s.blocs[key].seats;
    if (head === 'in') return !!s.cabinet?.in.includes(key);
    if (head === 'project') return s.projects[key] ?? 0;
    if (head === 'works') return s.regions[key].works;
    if (head === 'line') return s.budget.lines[key];
    return undefined;
  },
  write(s, path, value) {
    const [head, key] = path.split('.');
    if (path === 'strength') { if (s.cabinet && s.office !== 'pm') s.cabinet.strength = clamp(value, 0, 100); }
    else if (head === 'mood') {
      // Your own party does not have a mood towards you. It has members, or it does not.
      if (key === s.bloc) s.stats.party = clamp(s.stats.party + (value - s.blocs[key].mood) * 0.08, ...STATS.party);
      else s.blocs[key].mood = clamp(value, 0, 100);
    } else if (head === 'project') s.projects[key] = value;
    else if (head === 'works') s.regions[key].works = clamp(value, 0, 5);
    else if (head === 'region') s.regions[key].owner = value;
    else return false;
    return true;
  },
  shown: (path) => path.startsWith('mood.') || path === 'strength',
  watch: (s) => Object.keys(s.blocs).map((b) => `mood.${b}`),
});

export const { get, test, apply, chance, resolve, register, isRegistered, knows, foresee } = lang;
export { clamp, heldBy };

export const seatsOf = (s, ids) => ids.reduce((a, b) => a + s.blocs[b].seats, 0);
export const cabinetSeats = (s) => (s.cabinet ? seatsOf(s, s.cabinet.in) : 0);
export const cabinetShare = (s) => (cabinetSeats(s) / s.chamber.size) * 100;
export const majority = (s) => Math.floor(s.chamber.size / 2) + 1;
