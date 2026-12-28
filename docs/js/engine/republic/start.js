// Turns a result (the player's own chapter 1, or the historical one) into the opening of chapter 2.
import { clamp } from './lang.js';
import { noise } from '../rng.js';
import { baseline, rivalForms, share } from './parliament.js';

export function settleOpening(s, c, r) {
  const S = c.scenario;
  const st = r.stats;
  const near = (x, k = 0.5) => 50 + (x - 50) * k;

  // Everyone but Soviet Russia has gone home by now: the Allies saw the last Germans out, and a
  // British colonel drew the line with Estonia. What the Red Army holds, it keeps for the present.
  for (const id of Object.keys(c.regions)) s.regions[id] = { owner: r.regions[id] === 'RED' ? 'RED' : 'LV', works: 0 };
  const late = Object.values(r.regions).filter((o) => !['LV', 'RED'].includes(o)).length;
  s.lost = ['latgale', 'vidzeme', 'zemgale', 'kurzeme'].find((x) => s.regions[x].owner !== 'LV') ?? null;

  s.stats = {
    money: clamp(Math.round(st.treasury / 13), 1, 7) - (r.inflation > 20 ? 1 : 0),
    farms: 42 + (r.promises.land ? 3 : 0) - late * 4, schools: 40 + (r.promises.university ? 6 : 0),
    army: clamp(near(st.men * 1.6, 0.6), 35, 65), towns: 38, trade: 42 - (r.regions.kurzeme === 'RED' ? 6 : 0),
    people: clamp(near(st.people, 0.6), 35, 68), trust: 54, recog: clamp(near(st.recog, 0.45), 32, 68), fair: 50, party: 10,
  };
  // Since 0.9.2 more of chapter 1 counts. It is measured from the historical ending of the war, so that an opening from history stays as it is.
  const O = S.opening;
  if (O) {
    const more = (key, x) => (x - O[key][0]) * O[key][1];
    s.stats.trust += clamp(more('conf', st.conf), -10, 10);
    s.stats.farms += clamp(more('food', st.food), -5, 5);
    s.stats.army = clamp(s.stats.army + more('armed', Math.min(1, st.arms / Math.max(st.men, 0.1))) + more('morale', st.morale), 30, 68);
  }
  for (const id of Object.keys(c.countries)) s.rel[id] = Math.round((r.rel[id] ?? 0) * 0.55);
  s.rel.russia = Math.round(clamp(s.rel.russia, -45, 5));
  s.flags = { treaty: !!r.treaty, promised: r.choices.citizenship === 'promise', loyal: 10, thunder: 0, valka: !!r.promises.valkaCeded };

  // The assembly of 1920, regrouped.
  const A = S.assembly;
  const old = r.seats ?? { lsdsp: 57, lzs: 26, latgale: 17, dem: 12, minorities: 14, others: 24 };
  const w = { red: 0, left: old.lsdsp, latgale: old.latgale, minor: old.minorities, centre: old.dem, small: old.others * A.split.small, farmers: old.lzs, right: old.others * A.split.right };
  if (s.regions.latgale.owner !== 'LV') w.latgale *= 0.15;
  const seats = share(w, A.size);
  for (const id of S.order) s.blocs[id] = { seats: seats[id], mood: clamp(46 + noise(s, 5), 30, 62) };
  s.chamber = { no: 0, size: A.size, t: s.t, turnout: null, before: null };

  const bend = (id, d) => { s.blocs[id].mood = clamp(s.blocs[id].mood + d, 0, 100); };
  if (r.promises.land) { bend('small', 6); bend('left', 3); }
  if (r.promises.valkaCeded) { bend('right', -8); s.rel.estonia += 6; }
  if (r.choices.mutiny === 'guns') bend('left', -5);
  if (r.choices.coalition === 'broad') { bend('left', 3); bend('minor', 5); }
  if (S.parties[r.party].bloc === 'centre') for (const id of S.order) bend(id, 6);
  if (S.parties[r.party].bloc === 'left') for (const id of ['farmers', 'small', 'centre', 'latgale', 'minor']) bend(id, 2);
  s.blocs[s.bloc].mood = 100;
  s.blocs.red.mood = 0;

  // A party that did well in the war starts a little above its usual size, but not for ever.
  const base = baseline(s, c);
  // Where a region is lost the assembly is smaller, but the party has not grown for it: under the rules of today its own share counts.
  const mine = O ? w[s.bloc] : seats[s.bloc];
  s.stats.party = clamp(base + ((mine / A.size) * 100 - base) * 0.6, 3, 44);

  s.office = 'opposition';
  if (r.office === 'pm') { s.office = 'opposition'; s.talks = { kind: 'lead', why: 'start' }; } else rivalForms(s, c, { asked: s.bloc === 'centre', head: s.bloc === 'farmers' ? null : 'farmers' });
  if (s.talks) s.talks.why = 'start';
}
