// Named effects for chapter 2. Called from JSON as ["fn", "name", ...args].
import { register, clamp } from './lang.js';
import { holdElection, rivalForms, lookForCabinet, elderForms } from './parliament.js';

/** What the player said to the voters. */
register('campaign', (s, ctx, line) => {
  const st = s.stats;
  if (line === 'record') st.party += s.office === 'opposition' ? (50 - st.people) * 0.05 : (st.people - 50) * 0.09;
  if (line === 'promise') { st.party += 1.8; for (const [id, b] of Object.entries(s.blocs)) if (id !== s.bloc) b.mood = clamp(b.mood - 3, 0, 100); }
  if (line === 'clean') st.party += (st.trust - 45) * 0.05 - 0.3;
});
register('election', (s, ctx, no) => { holdElection(s, ctx.c, no); lookForCabinet(s, ctx.c, 'election'); });
register('extraDecision', (s) => { s.ap += 1; });

/** The region that was lost comes home, by paper. */
register('regain', (s) => {
  if (!s.lost) return;
  s.regions[s.lost].owner = 'LV';
  s.flags.regained = s.lost;
  s.lost = Object.keys(s.regions).find((r) => s.regions[r].owner !== 'LV') ?? null;
});

/** 17 March 1934: the Farmers' Union forms the last cabinet of the Saeima. */
register('lastCabinet', (s, ctx, how) => {
  if (how === 'lead') { s.cabinet = null; s.office = 'opposition'; s.talks = { kind: 'lead', why: 'last' }; return; }
  s.cabinet = null;
  s.talks = null;
  s.office = 'opposition';
  if (how === 'join') { elderForms(s, ctx.c); return; }
  rivalForms(s, ctx.c, { asked: false, head: 'farmers' });
  if (!s.cabinet.in.includes('farmers')) s.cabinet.in.unshift('farmers');
  s.cabinet.head = 'farmers';
  s.cabinet.strength = Math.max(s.cabinet.strength, 60);
});

/** How the night of 15 May ended: who holds the state, and where the player is standing. */
register('after', (s, ctx, regime, place) => { s.flags.regime = regime; s.flags.place = place; });
