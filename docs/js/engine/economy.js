// Monthly upkeep of the state: money, bread, mood and confidence.

import { clamp, heldBy } from './dsl.js';
import { monthOf } from './calendar.js';

export function monthlyBalance(s, c, t = s.t) {
  const held = heldBy(s, 'LV');
  const R = c.regions;
  const E = c.scenario.economy;
  const tax = held.reduce((a, r) => a + R[r].income, 0) * (0.55 + s.stats.people / 120);
  const income = E.baseIncome + tax;
  const upkeep = E.baseCost + held.length * E.costPerRegion + s.stats.men * E.costPerThousand;
  const season = E.season[monthOf(t) - 1];
  const grown = held.reduce((a, r) => a + R[r].food, 0) * season;
  const eaten = held.reduce((a, r) => a + R[r].mouths, 0) + s.stats.men * 0.1;
  return { income, upkeep, net: income - upkeep, food: (grown - eaten) * 0.5 };
}

export function runMonth(s, c, t) {
  const st = s.stats;
  const b = monthlyBalance(s, c, t);
  const notes = {};
  const inflation = s.flags.inflation ?? 0;

  st.treasury += b.net - inflation * 0.12;
  if (st.treasury < 0) {
    notes.unpaid = true;
    st.treasury = 0;
    st.morale -= 6;
    st.conf -= 3;
    st.men *= 0.97;
  }

  st.food += heldBy(s, 'LV').length ? b.food : 0;
  if (st.food < 18) { notes.hungry = true; st.people -= 4; st.morale -= 3; }
  if (st.food < 6) { notes.famine = true; st.people -= 4; st.men *= 0.97; }

  st.people += (43 - st.people) * 0.09 - inflation * 0.12;
  st.morale += (50 - st.morale) * 0.1;
  st.recog += (20 - st.recog) * 0.02;
  st.party += (c.scenario.parties[s.party].baseline - st.party) * 0.03;
  st.conf += (st.people - 50) * 0.07 - 3.2 - Math.max(0, st.conf - 60) * 0.06;
  s.flags.inflation = Math.max(0, inflation * 0.93);

  if (s.stance === 'ally' && s.flags.goltzHere) s.flags.plot = clamp((s.flags.plot ?? 0) + 10, 0, 100);

  clampAll(s);
  return notes;
}

export function clampAll(s) {
  const st = s.stats;
  st.men = clamp(st.men, 0, 200);
  st.arms = clamp(st.arms, 0, 200);
  st.treasury = clamp(st.treasury, 0, 999);
  for (const k of ['morale', 'food', 'people', 'conf', 'party', 'recog']) st[k] = clamp(st[k], 0, 100);
}
