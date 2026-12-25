// What a turn does to the country. The yearly budget itself, its lines and coins, is that of chapter 2.
import { LINES, lineEffect } from '../republic/economy.js';
import { clampAll, curve, strengthOf } from './lang.js';
import { monthKey, parseMonth } from '../calendar.js';

const T = parseMonth;
/** After September 1939 little of what has been ordered abroad arrives. */
export const seaClosed = (t) => t >= T('1939-09');

/** Guns ordered abroad. They come two turns later, or, if the world has gone to war in the meantime, mostly not. */
export function order(s, arms, from) { s.orders.push({ due: s.turn + 2, arms, from }); }
function deliveries(s, c) {
  const due = s.orders.filter((o) => o.due <= s.turn + 1);
  s.orders = s.orders.filter((o) => o.due > s.turn + 1);
  let came = 0; let lost = 0;
  for (const o of due) {
    const share = seaClosed(s.t) ? c.rules.army.late[o.from] ?? c.rules.army.late.default : 1;
    came += o.arms * share; lost += o.arms * (1 - share);
  }
  s.stats.arms += curve(s.stats.arms, came);
  return { came, lost };
}

export function runSeason(s, c) {
  const st = s.stats; const k = s.span / 6;
  const E = c.scenario.economy; const R = c.rules.season;
  const notes = {};
  for (const line of LINES) {
    if (line !== 'army') { st[line] += lineEffect(st[line], s.budget.lines[line]) * k; continue; }
    // Reservists forget, and guns grow old. The budget decides at what level that stops.
    for (const x of ['men', 'arms']) st[x] += (s.budget.lines.army * R.army.perCoin * (x === 'arms' && seaClosed(s.t) ? 0.5 : 1) - st[x] * R.army.wear) * k;
  }
  for (const [key, v] of Object.entries(E.trend[monthKey(s.t)] ?? {})) st[key] += v;
  Object.assign(notes, deliveries(s, c));
  if (st.money <= 0.05) notes.empty = true;

  const life = 0.28 * st.farms + 0.28 * st.towns + 0.24 * st.trade + 0.2 * st.schools;
  st.people += (life + R.contentment - st.people) * R.people * k;
  if (s.callup) { st.people -= R.callup[s.callup] * s.span; st.farms -= R.callup[s.callup] * 0.5 * s.span; st.men += 0.4 * s.span; }
  if (s.way === 'saeima') { st.trust += (48 - st.trust) * 0.05 * k; st.law += (R.lawWithSaeima - st.law) * 0.1 * k; }
  st.recog += (48 - st.recog) * 0.03 * k;
  st.fair += (45 - st.fair) * 0.02 * k;
  st.lines -= 0.4 * k; st.stake -= 0.8 * k;
  // Friends who are not visited become acquaintances.
  for (const id of Object.keys(s.rel)) s.rel[id] *= 1 - R.distance * k;
  st.army = strengthOf(st);
  clampAll(s);
  return notes;
}
