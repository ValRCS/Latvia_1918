// Turns a result (the player's own chapter 2, or history) into the opening of chapter 3.
import { PILLARS, clamp } from './lang.js';
import { firstCabinet } from './regime.js';
import { rivalForms } from '../republic/parliament.js';

/** Which way a finished chapter 2 leads, or null if it leads nowhere. */
export const wayOf = (r) => ({ mine: 'leader', theirs: 'leader', parliament: 'saeima' }[r?.regime] ?? null);
/** Does the player's own politician go on, or does somebody new take the chair? */
export const samePerson = (r) => (wayOf(r) === 'leader' ? r.place === 'leader' : r.place === 'saved');

/** What chapter 2 has been able to finish since 0.9.3, and in how many steps. */
const LATER = [['readings', 3], ['relief', 3]];

export function settleOpening(s, c, r) {
  const S = c.scenario; const O = c.rules.opening; const st = r.stats;
  const near = (x, k) => 50 + (x - 50) * k;
  for (const id of Object.keys(c.regions)) s.regions[id] = { owner: r.regions[id].owner === 'LV' ? 'LV' : 'RED', works: 0 };
  s.lost = ['latgale', 'vidzeme', 'zemgale', 'kurzeme'].find((x) => s.regions[x].owner !== 'LV') ?? null;
  const built = Object.values(r.regions).reduce((a, x) => a + (x.works >= 3 ? 1 : 0) + (x.works >= 5 ? 1 : 0), 0) + LATER.filter(([id, steps]) => r.projects[id] >= steps).length;

  const leader = s.way === 'leader';
  s.stats = {
    money: clamp(Math.round(st.money), 0, 8) + 1,
    farms: near(st.farms, 0.8), schools: near(st.schools, 0.8), towns: near(st.towns, 0.8), trade: near(st.trade, 0.7),
    people: near(st.people, 0.6) + (leader ? 2 : 0), recog: near(st.recog, 0.5) - (leader ? 4 : 0), fair: near(st.fair, 0.8) - (leader ? 4 : 0),
    men: clamp(st.army * O.men, 18, 50), arms: clamp(st.army * O.arms, 14, 44), lines: O.lines, army: 0,
    law: leader ? O.law.leader : clamp(near(st.trust, 0.6) + 4, 45, 70), candour: leader ? O.candour + clamp((st.trust - 50) * 0.15, -5, 5) : 100,
    stake: O.stake, trust: leader ? 0 : clamp(near(st.trust, 0.7) + 5, 35, 75), party: st.party,
  };
  for (const id of Object.keys(c.countries)) s.rel[id] = Math.round((r.rel[id] ?? 0) * O.friendships);
  s.rel.russia = Math.round(clamp(s.rel.russia, -20, 15));
  s.rel.finland += leader ? 0 : O.finlandLikesParliaments;
  s.rel.sweden += leader ? 0 : 8;

  // What was finished before 1934 does not have to be finished again.
  s.projects.dam = Math.min(r.projects.dam ?? 0, S.projects.dam.steps);
  if ((r.projects.baltic ?? 0) >= 4 || r.treaties.renewed) s.projects.staff = 1;
  if (!leader && (r.projects.readings ?? 0) >= 3) s.projects.reform = S.projects.reform.steps; // the constitution has been amended already
  s.flags = { built: built + Object.entries(r.projects).filter(([id, n]) => S.finishedBefore[id] && n >= S.finishedBefore[id]).length, dead: 0, honour: 0, debt: r.debt ?? 0, parity: !!r.treaties.parity, monument: r.choices?.monument !== 'wait' };
  if (r.treaties.bases) s.flags.oldBases = true;

  const m = r.moods; const avg = (...ids) => ids.reduce((a, id) => a + (m[id] ?? 45), 0) / ids.length;
  const mood = { army: 46 + clamp(r.loyal ?? 10, -20, 40) * 0.3, guard: 54, farmers: avg('farmers', 'small'), officials: avg('centre', 'latgale'), workers: avg('left') - 14, minor: avg('minor') - 6 };
  if (leader) {
    for (const p of PILLARS) s.pillars[p] = { mood: clamp(near(mood[p], 0.8), 22, 72) };
    firstCabinet(s, c);
    s.cabinet = { head: null, you: 'head', in: [], promises: {}, since: s.t, strength: 100 };
    s.office = 'pm';
    return;
  }
  // The officers who lost in May are still officers.
  s.pillars.army = { mood: 38 };
  for (const id of S.order) s.blocs[id] = { seats: r.seats[id], mood: id === s.bloc ? 100 : id === 'red' ? 0 : clamp(near(m[id] ?? 45, 0.7) + (id === 'right' ? -4 : 3), 18, 70) };
  s.chamber = { no: 4, size: 100, t: s.t, turnout: null, before: null };
  s.office = 'opposition';
  if (r.office === 'pm') s.talks = { kind: 'lead', why: 'morning' }; else { rivalForms(s, c, {}); if (s.talks) s.talks.why = 'morning'; }
}
