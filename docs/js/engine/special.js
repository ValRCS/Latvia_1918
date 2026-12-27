// Named effects that need a calculation. Called from JSON as ["fn", "name", ...args].
// ctx.c is the game content; the engine passes it with every call and keeps none of it between calls.

import { register, heldBy, clamp, soften } from './dsl.js';
import { parseMonth } from './calendar.js';
import { between, noise } from './rng.js';
import { tr } from './language.js';

const rivals = (party) => tr(party === 'lzs' ? 'turn.aDemocraticRadicalCabinet' : 'turn.theFarmersUnionCabinet');

/** Volunteers: more territory and more goodwill mean more men. */
register('recruit', (s, ctx, scale = 1) => {
  const land = heldBy(s, 'LV').reduce((a, r) => a + ctx.c.regions[r].recruits, 0);
  const men = (0.3 + 0.24 * land) * (0.5 + s.stats.people / 100) * scale;
  s.stats.men += men;
  s.stats.morale += soften(s.stats.morale, 2);
});

/** Conscription: a class called up in every region held. */
register('conscript', (s, ctx) => {
  const land = heldBy(s, 'LV').reduce((a, r) => a + ctx.c.regions[r].recruits, 0);
  // Before the summer of 1919 there are no offices, lists or barracks to do it properly.
  const machinery = s.t >= parseMonth('1919-07') ? 1.45 : 0.4;
  s.stats.men += machinery * land * (0.75 + s.stats.people / 200);
});

/** Treasury notes: quick money, weaker each time. */
register('print', (s) => {
  const used = s.flags.inflation ?? 0;
  s.stats.treasury += Math.max(5, 15 - used * 0.45);
  s.flags.inflation = used + 9;
});

register('fleet', (s, ctx, months) => { s.flags.fleetUntil = Math.max(s.flags.fleetUntil ?? 0, s.t + months - 1); });
register('order', (s, ctx, region) => { s.orders.offensive = region; s.flags.ordered = true; });

/** Lose a region without a battle, moving the seat of government if necessary. */
register('abandon', (s, ctx, region, to) => { s.regions[region] = { owner: to, fort: 0 }; });

// Von der Goltz holds the front; the coast behind it is administered by the government.
register('claimCoast', (s) => { if (s.regions.kurzeme.owner === 'GER') s.regions.kurzeme = { owner: 'LV', fort: 0 }; });

/** The April coup: the coast falls to the Germans and the cabinet goes to sea. */
register('exile', (s) => {
  for (const r of ['kurzeme', 'zemgale', 'riga']) if (s.regions[r].owner === 'LV') s.regions[r] = { owner: 'GER', fort: 0 };
  s.seat = 'saratov';
  s.stance = 'hostile';
  s.flags.exiled = true;
  s.flags.exileMonths = 0;
});

/** Government comes ashore; everything the Germans gave up is Latvian again. */
register('return', (s) => {
  for (const r of ['kurzeme', 'riga', 'vidzeme']) if (['GER', 'EST'].includes(s.regions[r].owner)) s.regions[r] = { owner: 'LV', fort: 0 };
  s.stance = 'truce';
  s.seat = s.regions.riga.owner === 'LV' ? 'riga' : 'liepaja';
  s.flags.exiled = false;
});

register('gerLeave', (s) => {
  for (const r of Object.keys(s.regions)) if (s.regions[r].owner === 'GER') s.regions[r] = { owner: 'LV', fort: 0 };
  s.stance = 'gone';
  s.forces.ger = 0;
});

/** Bermondt inherits the Germans who never went home. */
register('bermondt', (s, ctx, factor = 1) => {
  s.forces.wra = 41 * factor;
  for (const r of Object.keys(s.regions)) if (s.regions[r].owner === 'GER') s.regions[r] = { owner: 'WRA', fort: 0 };
  s.stance = 'gone';
  s.forces.ger = 0;
});

register('leaveOffice', (s) => {
  if (s.office !== 'pm') return;
  s.office = 'opposition';
  s.stats.conf = 52;
  s.flags.outSince = s.t;
  s.flags.timesOut = (s.flags.timesOut ?? 0) + 1;
  s.cabinetName = rivals(s.party);
});

register('takeOffice', (s) => {
  if (s.office === 'pm') return;
  s.office = 'pm';
  s.stats.conf = Math.max(54, s.stats.conf);
  s.flags.timesIn = (s.flags.timesIn ?? 0) + 1;
  s.cabinetName = null;
});

/** The Constitutional Assembly: 150 seats. The real result is the baseline. */
register('election', (s, ctx) => {
  const P = ctx.c.scenario.parties;
  const base = { ...ctx.c.scenario.election.baseline };
  const strength = { lzs: 1, lsdsp: 1, dem: 1, latgale: 1, minorities: 1, others: 1 };
  let mine = Math.pow(Math.max(s.stats.party, 1) / P[s.party].baseline, 0.95);
  if (s.office === 'pm') mine *= 1 + (s.stats.people - 50) / 220;
  // With 25 lists and proportional seats, nobody governs alone.
  strength[s.party] = clamp(mine, 0.25, s.party === 'lsdsp' ? 1.35 : 2.4);
  if (s.regions.latgale.owner !== 'LV') strength.latgale = 0.15;
  const weights = {};
  for (const k of Object.keys(base)) weights[k] = base[k] * strength[k] * (1 + noise(s, 0.05));
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  const exact = Object.entries(weights).map(([k, w]) => [k, (150 * w) / sum]);
  const seats = Object.fromEntries(exact.map(([k, x]) => [k, Math.floor(x)]));
  let left = 150 - Object.values(seats).reduce((a, b) => a + b, 0);
  for (const [k] of exact.sort((a, b) => (b[1] % 1) - (a[1] % 1))) { if (left <= 0) break; seats[k] += 1; left -= 1; }
  // Without Latgale's voters the rest weigh more; still keep the largest party short of 76.
  while (seats[s.party] > 72) {
    const to = Object.keys(seats).filter((k) => k !== s.party).sort((x, y) => seats[x] / base[x] - seats[y] / base[y])[0];
    seats[s.party] -= 1;
    seats[to] += 1;
  }
  s.election = { seats, t: s.t, turnout: Math.round(between(s, 81, 88)) };
  s.flags.elected = true;
  s.flags.mySeats = seats[s.party];
  s.flags.largest = Object.entries(seats).filter(([k]) => ['lzs', 'lsdsp', 'dem'].includes(k)).sort((a, b) => b[1] - a[1])[0][0] === s.party;
  s.stats.recog = clamp(s.stats.recog + 10, 0, 100);
});

register('gamble', (s, ctx, path, lo, hi) => { const [h, k] = path.split('.'); (k ? s[h === 'force' ? 'forces' : h] : s.stats)[k ?? h] += between(s, lo, hi); });
