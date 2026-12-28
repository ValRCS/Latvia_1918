// Named effects of chapter 3, called from the dispatches as ["fn", "name", ...].
import { apply, clamp, register, unity } from './lang.js';
import { balance, comeChance, estoniaChance, leashChance } from './sum.js';
import { fight, juneChance, oneRoll, rigaLost } from './front.js';
import { kaunasChance } from './summer.js';
import { order } from './economy.js';
import { appoint } from './regime.js';
import { before, ceded, endWar, terms } from './peace.js';
import { rand } from '../rng.js';
import { parseMonth } from '../calendar.js';
import { holdElection, lookForCabinet } from '../republic/parliament.js';

/** Puts a dispatch directly after the present one. */
const after = (s, ...ids) => s.queue.splice(1, 0, ...ids);
const only = (s, ...ids) => { s.queue = [s.queue[0], ...ids]; };
const oneDecimal = (x) => Math.round(x * 10) / 10;
const losses = (s, n) => { s.flags.dead = oneDecimal((s.flags.dead ?? 0) + n); };

register('order', (s, ctx, arms, from) => order(s, arms, from));
register('inspect', (s) => { s.inspected = ['men', 'arms']; });
/** What the player did when it cost something, or when it paid. Only the last page speaks of it. */
register('honour', (s, ctx, n) => { s.flags.honour = (s.flags.honour ?? 0) + n; });
register('atLeastQuiet', (s) => { s.callup = Math.max(1, s.callup); });
register('replace', (s, ctx, chair, kind) => { if (s.chairs) appoint(s, ctx.c, chair, kind); });
/** One step of a project that comes about through a dispatch, and costs nothing. */
register('advance', (s, ctx, id) => {
  const p = ctx.c.scenario.projects[id]; const n = (s.projects[id] ?? 0) + 1;
  if (n > p.steps) return;
  s.projects[id] = n;
  (s.flags.movedAt ??= {})[id] = s.t;
  apply(s, [...(p.each ?? []), ...(p.step?.[n] ?? []), ...(n === p.steps ? p.finish : [])], ctx);
});

// ------------------------------------------------------------ autumn 1939

register('estoniaAnswers', (s, ctx) => {
  const stood = rand(s) < estoniaChance(s, ctx.c);
  s.flags.estonia = stood ? 'stood' : 'signed';
  after(s, stood ? 'estonia_stood' : 'estonia_signed');
});
/** The bases are granted, on whatever terms have been won. */
function sign(s) {
  const few = (s.flags.terms ?? 0) >= 2;
  s.flags.guests = few ? 1 : 2;
  s.flags.shame = few ? 1 : 2;
  s.marks.push('cross');
}
register('sign', sign);
const signIt = (s) => { sign(s); after(s, 'signed'); };
register('signIt', signIt);
/** The last page before the signature: what has been won, what has not, and the choice between signing and not. */
function toPen(s) {
  const { got, not } = s.flags.table ?? { got: [], not: [] };
  s.extra.pen = { few: (s.flags.terms ?? 0) >= 2, got, not };
  after(s, 'pen');
}
register('toPen', toPen);
/** Back to the same question, a few days later. */
register('again', (s, ctx, id) => after(s, id));
register('haggle', (s) => { s.flags.nerve = 2; s.flags.terms = 0; s.extra.haggle = { round: 1 }; after(s, 'haggle'); });
function onward(s, c, what, won) {
  s.flags[`asked_${what}`] = true;
  const pen = 'pen' in c.eventById; // before 0.9.4 the bargaining ended in a signature by itself
  if (pen) { const { got, not } = s.flags.table ?? { got: [], not: [] }; s.flags.table = won ? { got: [...got, what], not } : { got, not: [...not, what] }; }
  if (s.flags.terms >= 3 || s.flags.nerve <= 0 || s.extra.haggle.round >= 3) { (pen ? toPen : signIt)(s); return; }
  s.extra.haggle = { round: s.extra.haggle.round + 1 };
  after(s, 'haggle');
}
register('gained', (s, ctx, what) => { s.flags.terms += 1; onward(s, ctx.c, what, true); });
register('rebuffed', (s, ctx, what) => { s.flags.nerve -= 1; onward(s, ctx.c, what, false); });
/** “No.” Either they come, or they find that it can wait. */
register('refuse', (s, ctx) => {
  if (rand(s) < comeChance(s, ctx.c, 'october')) {
    s.war = { since: s.t, months: 0, spirit: 4 };
    s.flags.fought = true;
    s.flags.before = before(s);
    s.callup = 2; // a war calls everybody up by itself
    after(s, 'october_war');
  } else { s.flags.guests = 0; s.marks.push('zigzag'); after(s, 'october_quiet'); }
});

// ------------------------------------------------------------ the winter war

register('spirit', (s, ctx, n) => { if (s.war) s.war.spirit = (s.war.spirit ?? 0) + n; });
/** March 1940: old, lease, east, both, worse or worst. See peace.js. */
register('peace', (s, ctx, deal) => endWar(s, ctx.c, deal));
/** One more attack, in the thaw. */
export const thawChance = (s, c) => clamp(oneRoll(s, c) * 1.2, 0.03, 0.7);
register('fightOn', (s, ctx) => {
  s.flags.winter = terms(s);
  if (rand(s) < thawChance(s, ctx.c)) { s.flags.stoodAgain = true; losses(s, 1.2); after(s, 'peace_better'); return; }
  const next = ['latgale', 'vidzeme', 'zemgale', 'riga'].find((r) => s.regions[r].owner === 'LV');
  s.regions[next].owner = 'RED';
  s.flags.brokeAgain = true;
  losses(s, 2.5);
  if (next === 'riga') { s.flags.fallen = 'conquered'; s.war = null; only(s, 'riga_falls', 'monday'); } else after(s, 'peace_worse');
});

// ------------------------------------------------------------ June 1940

const parliament = (s) => s.way === 'saeima' || !!s.flags.saeima;
register('juneDraw', (s, ctx) => {
  s.flags.june = rand(s) < comeChance(s, ctx.c, 'june') ? 'come' : 'stay';
  s.flags.passedJune = true;
  // After a peace of one's own there are three notes instead of an ultimatum, as Finland had.
  if (s.flags.peace) { only(s, 'june15_quiet', 'note_trains', 'note_minister', ceded(s).length ? 'note_people' : 'note_prisoners'); return; }
  // A plan with Kaunas is worth a night in which somebody there wants to use it.
  const kaunas = ctx.c.rules.summer && s.flags.june === 'come' && (s.projects.kaunas ?? 0) >= 2;
  if (kaunas) s.flags.lithuania = rand(s) < kaunasChance(s, ctx.c) ? 'stood' : 'signed';
  only(s, ...(s.flags.june === 'come' ? ['june15', ...(kaunas ? ['kaunas_night'] : []), parliament(s) ? 'june16_s' : 'june16'] : ['june15_quiet', 'june_note']));
});
/** The state is lost. What is left is to decide where to stand. */
register('fall', (s, ctx, how) => { s.flags.fallen = how; s.war = null; only(s, 'monday'); });
register('stand', (s, ctx) => {
  s.flags.fought = true;
  const S = ctx.c.rules.summer;
  if (S) {
    s.war = { since: s.t, months: 0, spirit: S.spirit, summer: true, stage: 0 };
    s.flags.summer = true; s.flags.before = before(s); s.callup = 2; s.flags.mainFront = null;
    only(s, 'summer_first');
    return;
  }
  losses(s, 3 + rand(s) * 4);
  if (rand(s) < juneChance(s, ctx.c)) { s.marks.push('zigzag'); only(s, 'june_held'); }
  else { s.flags.fallen = 'conquered'; losses(s, 2 + rand(s) * 4); only(s, 'june_broken', 'monday'); }
});
/** The first week, fought while the dispatches are still on the desk. The newspaper tells of it at the end of the month. */
register('firstBlow', (s, ctx) => {
  s.war.week = fight(s, ctx.c);
  if (!rigaLost(s)) { only(s, 'summer_day7'); return; }
  s.flags.fallen = 'conquered'; s.flags.weeks = 0; s.war = null; losses(s, 2 + rand(s) * 3); only(s, 'june_broken', 'monday');
});
/** Nobody has come with a pencil until October. */
register('lastDays', (s) => { s.regions.riga.owner = 'RED'; s.flags.fallen = 'conquered'; s.flags.weeks = 4; s.war = null; losses(s, 2); only(s, 'monday'); });
/** In reality Berlin told its legations to say nothing. Only a customer that it would really miss gets an answer. */
export const berlinChance = (s, c) => (s.stats.stake >= c.rules.leash.answersFrom ? c.rules.leash.answers * (c.rules.leash.inside?.[s.flags.guests ?? 0] ?? 1) : 0);
register('askBerlin', (s, ctx) => {
  if (rand(s) < berlinChance(s, ctx.c)) { s.flags.june = 'stay'; s.stats.stake = clamp(s.stats.stake + 10, 0, 100); only(s, 'june_berlin'); } else { s.flags.fallen = 'quiet'; only(s, 'berlin_silent', 'monday'); }
});

/**
 * The house votes on the ultimatum, bloc by bloc. A bloc is likelier to refuse in a lawful and united
 * country, and if the player's advice is to refuse. The Communist-led lists do as Moscow says.
 */
export function house(s, advice) {
  const p = clamp(0.1 + s.stats.law * 0.005 + unity(s) * 0.004 + (advice === 'no' ? 0.14 : -0.22), 0.05, 0.95);
  if (!s.chamber) return [30, 25, 20, 15, 10].map((seats) => ({ bloc: null, seats, no: p })); // the new Saeima has no old names
  return Object.entries(s.blocs).filter(([, b]) => b.seats).map(([bloc, b]) => ({ bloc, seats: b.seats, no: bloc === 'red' ? 0 : bloc === s.bloc ? (advice === 'no' ? 1 : 0) : clamp(p + (b.mood - 50) * (advice === 'no' ? 0.003 : -0.003), 0.03, 0.97) }));
}
/** The exact chance that a majority refuses. */
export function refusalChance(s, advice) {
  let ways = new Map([[0, 1]]);
  const list = house(s, advice); const size = list.reduce((a, b) => a + b.seats, 0);
  for (const b of list) { const next = new Map(); for (const [n, q] of ways) { for (const [m, r] of [[n + b.seats, q * b.no], [n, q * (1 - b.no)]]) if (r) next.set(m, (next.get(m) ?? 0) + r); } ways = next; }
  return [...ways].reduce((a, [n, q]) => a + (n * 2 > size ? q : 0), 0);
}
register('rollcall', (s, ctx, advice) => {
  const roll = house(s, advice).map((b) => ({ ...b, no: rand(s) < b.no ? b.seats : 0 }));
  const size = roll.reduce((a, b) => a + b.seats, 0);
  const refused = roll.reduce((a, b) => a + b.no, 0) * 2 > size;
  // A few people vote against their own party. It never changes the result.
  for (const b of roll) {
    if (b.bloc === 'red') continue;
    const total = roll.reduce((a, x) => a + x.no, 0);
    const spare = refused ? total - Math.floor(size / 2) - 1 : Math.floor(size / 2) - total;
    const few = Math.min(Math.round(rand(s) * b.seats * 0.22), b.no ? (refused ? Math.max(0, spare) : 99) : (refused ? 99 : Math.max(0, spare)));
    b.no += b.no ? -few : few;
  }
  const no = roll.reduce((a, b) => a + b.no, 0);
  const id = refused ? 'rollcall_no' : 'rollcall_yes';
  s.extra[id] = { no, yes: size - no };
  s.flags.roll = roll.map((b) => [b.bloc, b.seats, b.no]);
  only(s, id);
});
register('fate', (s, ctx, id) => {
  s.flags.fate = id;
  only(s, ...(s.t === parseMonth('1940-06') && ['post', 'desk', 'hiding', 'army'].includes(id) ? ['july40'] : []), 'letter');
});

// ------------------------------------------------------------ November 1940

register('novemberDraw', (s, ctx) => {
  s.flags.november = rand(s) < leashChance(s, ctx.c) ? 'client' : rand(s) < comeChance(s, ctx.c, 'november') ? 'late' : 'free';
});
/** To come through November one must be nobody's client, and too much trouble for the other. */
export const throughNovember = (s, c) => (1 - leashChance(s, c)) * (1 - comeChance(s, c, 'november'));
register('client', (s) => { s.flags.client = true; });
register('shakeOff', (s, ctx) => { s.flags.november = rand(s) < ctx.c.rules.leash.unnoticed ? 'free' : 'late'; after(s, s.flags.november === 'late' ? 'late40' : 'shaken'); });

// ------------------------------------------------------------ the Saeima

/** What the player said to the voters. */
register('campaign', (s, ctx, line) => {
  const st = s.stats;
  if (line === 'record') st.party += s.office === 'opposition' ? (50 - st.people) * 0.05 : (st.people - 50) * 0.09;
  if (line === 'promise') { st.party += 1.8; for (const [id, b] of Object.entries(s.blocs)) if (id !== s.bloc) b.mood = clamp(b.mood - 3, 0, 100); }
  if (line === 'clean') st.party += (st.trust - 45) * 0.05 - 0.3;
  if (line === 'alarm') st.party += (Math.sqrt(st.men * st.arms) - 42) * 0.06;
});
register('election', (s, ctx, no) => { s.flags.truce = false; holdElection(s, ctx.c, no); lookForCabinet(s, ctx.c, 'election'); });
/** September 1939: everybody in one cabinet, and nobody brings it down. */
register('allParties', (s, ctx, how) => {
  const S = ctx.c.scenario;
  const all = S.order.filter((id) => id !== 'red' && s.blocs[id].seats > 0);
  const promises = s.office === 'pm' ? s.cabinet.promises : {};
  s.talks = null;
  s.out = 0;
  if (how === 'lead') {
    s.cabinet = { head: s.bloc, you: 'head', in: [s.bloc, ...all.filter((x) => x !== s.bloc)], promises, since: s.t, strength: 0 };
    s.office = 'pm';
  } else {
    const head = s.cabinet?.head && s.cabinet.head !== s.bloc ? s.cabinet.head : all.filter((id) => id !== s.bloc && S.blocs[id].leads).sort((a, b) => s.blocs[b].seats - s.blocs[a].seats)[0];
    s.cabinet = { head, you: 'minister', ministry: s.office === 'minister' ? s.cabinet.ministry : 'foreign', in: all, promises: {}, since: s.t, strength: 80 };
    s.office = 'minister';
  }
  s.flags.truce = true;
});
/** A leader who let people vote, and was voted out. */
register('votedOut', (s) => { s.flags.out = 'voted'; });
register('oneVoice', (s) => { s.flags.party = true; });
export { balance };
