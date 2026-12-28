// Elections, coalitions, and how cabinets come and go.

import { apply, cabinetSeats, clamp, heldBy, majority, seatsOf, test } from './lang.js';
import { rand, noise, pick } from '../rng.js';
import { parseMonth } from '../calendar.js';
import { listing, tr, words } from '../language.js';

const blocIds = (c) => c.scenario.order;
const B = (c, id) => c.scenario.blocs[id];
export const quarrel = (c, a, b) => B(c, a).never.includes(b) || B(c, b).never.includes(a);

/** Splits `size` seats in proportion to the weights, largest remainders first. */
export function share(weights, size) {
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  const exact = Object.entries(weights).map(([k, w]) => [k, (size * w) / sum]);
  const seats = Object.fromEntries(exact.map(([k, x]) => [k, Math.floor(x)]));
  let left = size - Object.values(seats).reduce((a, b) => a + b, 0);
  for (const [k] of [...exact].sort((a, b) => (b[1] % 1) - (a[1] % 1))) { if (left <= 0) break; seats[k] += 1; left -= 1; }
  return seats;
}

/** What the player's party would win if nothing had ever changed: the real result of the time. */
export function baseline(s, c, t = s.t) {
  const E = c.scenario.elections;
  const next = E.find((e) => parseMonth(e.t) >= t) ?? E.at(-1);
  return next.base[s.bloc];
}

/** A general election. Real results are the starting point; the state of the country moves them. */
export function holdElection(s, c, no) {
  const E = c.scenario.elections[no];
  const st = s.stats;
  const lost = (r) => s.regions[r].owner !== 'LV';
  const mood = (x, k) => 1 + (x - 50) / k;
  const swing = {
    left: mood(100 - st.towns, 320), red: mood(100 - st.towns, 90), farmers: mood(st.farms, 420), small: mood(100 - st.farms, 400),
    centre: mood(st.trade, 300), right: mood(100 - st.trust, 220) * (s.lost ? 1.15 : 1), latgale: mood(100 - (40 + 12 * Math.min(3, s.regions.latgale.works)), 500), minor: 1,
  };
  const weights = {};
  for (const id of blocIds(c)) {
    let w = E.base[id] * clamp(swing[id], 0.6, 1.7) * (1 + noise(s, 0.06));
    if (id !== s.bloc && s.cabinet?.in.includes(id)) w *= 1 + (st.people - 50) / 260;
    if (id === s.bloc) w = st.party * (1 + noise(s, 0.05));
    if (id === 'latgale' && lost('latgale')) w *= 0.08;
    if (id === 'minor' && lost('latgale')) w *= 0.75;
    if (id === 'farmers' && lost('vidzeme') && id !== s.bloc) w *= 0.75;
    weights[id] = Math.max(0, w);
  }
  const seats = share(weights, 100);
  if (seats[s.bloc] === 0) { const top = Object.keys(seats).sort((a, b) => seats[b] - seats[a])[0]; seats[top] -= 1; seats[s.bloc] = 1; }
  while (seats[s.bloc] > 46) { const to = Object.keys(seats).filter((k) => k !== s.bloc).sort((x, y) => seats[x] - seats[y]).at(-1); seats[s.bloc] -= 1; seats[to] += 1; }
  const before = Object.fromEntries(blocIds(c).map((id) => [id, Math.round((s.blocs[id].seats / s.chamber.size) * 100)]));
  for (const id of blocIds(c)) s.blocs[id].seats = seats[id];
  s.chamber = { no: no + 1, size: 100, t: s.t, turnout: Math.round(E.turnout + noise(s, 2)), before };
  s.stats.party = clamp(s.stats.party * 0.35 + seats[s.bloc] * 0.65, 1, 48);
  s.flags.lastSwing = seats[s.bloc] - before[s.bloc];
  return seats;
}

// ---------------------------------------------------------------- talks

export const ONE_PRICE = 45;
export const BOTH_PRICES = 25;

/** What each bloc would want for joining the player's cabinet. */
export function offers(s, c) {
  return blocIds(c).filter((id) => id !== s.bloc && s.blocs[id].seats > 0).map((id) => {
    const b = B(c, id);
    const strict = b.wary?.includes(s.bloc) ? 10 : 0;
    const mood = s.blocs[id].mood - strict;
    const kept = s.office === 'pm' && s.cabinet?.in.includes(id) ? s.cabinet.promises[id] : null;
    let will = mood >= ONE_PRICE ? 'one' : mood >= BOTH_PRICES ? 'both' : 'no';
    if (b.never.includes('*')) will = 'never';
    else if (quarrel(c, id, s.bloc)) will = 'never';
    else if (kept) will = 'in';
    return { id, seats: s.blocs[id].seats, will, prices: b.prices, kept };
  });
}

/** Pairs within the chosen list that refuse to sit together. */
export function quarrels(c, ids) {
  const out = [];
  ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => { if (quarrel(c, a, b)) out.push([a, b]); }));
  return out;
}

/** Fewest seats with which the President will let you try. */
export const floorSeats = (s) => Math.ceil(s.chamber.size * 0.4);

/** picks: { bloc: [price index, …] }. Returns the reason it cannot work, or null. */
export function whyNot(s, c, picks) {
  const ids = Object.keys(picks);
  const q = quarrels(c, ids);
  if (q.length) return tr('talks.andWillNotSit', { name: B(c, q[0][0]).name, name2: B(c, q[0][1]).name });
  const list = offers(s, c);
  for (const id of ids) {
    const o = list.find((x) => x.id === id);
    if (!o || o.will === 'no' || o.will === 'never') return tr('talks.willNotJoinYou', { name: B(c, id).name });
    if (o.will === 'in') continue;
    if (picks[id].length < (o.will === 'both' ? 2 : 1)) return tr(o.will === 'both' ? 'talks.wantBoth' : 'talks.priceFirst', { bloc: B(c, id).name });
  }
  if (seatsOf(s, [s.bloc, ...ids]) < floorSeats(s)) return tr('talks.thePresidentWantsTo', { floorSeats: floorSeats(s) });
  return null;
}

export function formCabinet(s, c, picks) {
  const no = whyNot(s, c, picks);
  if (no) throw new Error(no);
  const old = s.office === 'pm' ? s.cabinet : null;
  const promises = {};
  for (const [id, chosen] of Object.entries(picks)) {
    promises[id] = old?.promises[id] ?? chosen.map((i) => ({ ...B(c, id).prices[i], since: s.t, kept: null }));
    if (!old?.promises[id]) s.blocs[id].mood = clamp(s.blocs[id].mood + (chosen.some((i) => B(c, id).prices[i].type === 'ministry') ? 14 : 8), 0, 100);
  }
  // Those who were in and are now out remember it.
  for (const id of old?.in ?? []) if (id !== s.bloc && !(id in picks)) s.blocs[id].mood = clamp(s.blocs[id].mood - 18, 0, 100);
  const fresh = !old;
  s.cabinet = { head: s.bloc, you: 'head', in: [s.bloc, ...Object.keys(picks)], promises, since: old && s.talks?.why === 'reshuffle' ? Math.round((old.since + s.t) / 2) : s.t, strength: 0 };
  s.office = 'pm';
  s.out = 0;
  s.change = null;
  if (fresh) s.flags.timesIn = (s.flags.timesIn ?? 0) + 1;
  s.talks = null;
  return s.cabinet;
}

export const ministriesGiven = (s) => (s.office === 'pm' && s.cabinet ? Object.values(s.cabinet.promises).flat().filter((p) => p.type === 'ministry').length : 0);

/** Every workable coalition without a named head, for cabinets formed by others. */
function coalitions(s, c, exclude) {
  const ids = blocIds(c).filter((id) => s.blocs[id].seats > 0 && !B(c, id).never.includes('*') && !exclude.includes(id));
  const out = [];
  for (let m = 1; m < 1 << ids.length; m++) {
    const set = ids.filter((_, i) => m & (1 << i));
    if (quarrels(c, set).length) continue;
    const seats = seatsOf(s, set);
    const need = majority(s);
    const heads = set.filter((id) => B(c, id).leads);
    if (!heads.length || seats < need - 8) continue;
    const spare = set.some((id) => seats - s.blocs[id].seats >= need); // nobody invites more guests than chairs
    if (spare) continue;
    out.push({ set, seats, heads, short: Math.max(0, need - seats) });
  }
  return out;
}

/** Somebody else forms a cabinet. If they need the player's party, they ask. */
export function rivalForms(s, c, { asked = true, head = null } = {}) {
  const lead = c.scenario.leadWeight;
  const all = coalitions(s, c, asked ? [] : [s.bloc]).filter((x) => x.heads.some((h) => h !== s.bloc) && (!head || x.set.includes(head)));
  const list = all.length ? all : coalitions(s, c, []).filter((x) => x.heads.some((h) => h !== s.bloc));
  // Rivals prefer small cabinets with a majority, and usually manage without you if they can.
  const w = list.map((x) => 1 / (1 + x.short * 0.7 + (x.set.length - 2) * 0.35 + (x.set.includes(s.bloc) ? 0.4 : 0)));
  let r = rand(s) * w.reduce((a, b) => a + b, 0);
  let chosen = list.at(-1);
  for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) { chosen = list[i]; break; } }
  const heads = chosen.heads.filter((h) => h !== s.bloc);
  const h = head && heads.includes(head) ? head : weighted(s, heads.map((id) => [id, s.blocs[id].seats * (lead[id] ?? 1)]));
  if (chosen.set.includes(s.bloc) && asked) { s.talks = { kind: 'join', head: h, in: chosen.set, posts: posts(s, c, h) }; return null; }
  return seatRival(s, c, h, chosen.set.filter((id) => id !== s.bloc), null);
}
function weighted(s, pairs) {
  let r = rand(s) * pairs.reduce((a, x) => a + x[1], 0);
  for (const [id, w] of pairs) { r -= w; if (r <= 0) return id; }
  return pairs.at(-1)[0];
}
function posts(s, c, head) {
  const all = Object.keys(c.scenario.ministries);
  const taken = { farmers: 'agriculture', left: 'welfare', right: 'war', small: 'agriculture', centre: 'finance' }[head];
  const free = all.filter((m) => m !== taken);
  const first = pick(s, free);
  return [first, pick(s, free.filter((m) => m !== first))];
}

function seatRival(s, c, head, ids, ministry) {
  const seats = seatsOf(s, ids);
  s.cabinet = { head, in: ids, you: ministry ? 'minister' : null, ministry, promises: {}, since: s.t, strength: clamp(46 + (seats - majority(s)) * 0.9 + rand(s) * 22, 15, 90) };
  s.office = ministry ? 'minister' : 'opposition';
  s.talks = null;
  return s.cabinet;
}
export function acceptPost(s, c, ministry) {
  const t = s.talks;
  if (t?.kind !== 'join' || !t.posts.includes(ministry)) throw new Error('No such post is on offer');
  s.out = 0;
  s.change = null;
  return seatRival(s, c, t.head, t.in, ministry);
}
export function declinePost(s, c) {
  const t = s.talks;
  if (t?.kind !== 'join') throw new Error('Nobody has offered you anything');
  s.blocs[t.head].mood = clamp(s.blocs[t.head].mood - 4, 0, 100);
  const was = seating(s);
  const cabinet = seatRival(s, c, t.head, t.in.filter((id) => id !== s.bloc), null);
  tell(s, 'declined', was);
  s.change.seen = true; // whoever says no to a post has just been told whose cabinet it is
  return cabinet;
}

// ---------------------------------------------------------------- who governs now

/** The government as it stands, for the page that tells of the next one. */
const seating = (s) => ({ office: s.office, head: s.cabinet?.head ?? null, in: [...(s.cabinet?.in ?? [])] });
/**
 * Somebody else has formed a cabinet. The desk opens a page about it, and the newspaper names it: ui/republic/change.js and governs().
 * It is a note about the campaign and not a part of it, so a campaign plays the same with it and without. p: the chance the player had.
 */
function tell(s, why, was, p = null) {
  if (s.talks || !s.cabinet || s.office === 'pm') return;
  const seats = (ids) => seatsOf(s, ids);
  s.change = { turn: s.turn, log: s.log.length, why, was: { ...was, seats: seats(was.in) }, now: { head: s.cabinet.head, in: [...s.cabinet.in], seats: seats(s.cabinet.in) }, size: s.chamber.size, need: majority(s), p };
}
/** The story in the newspaper of the turn in which it happened. It comes on top of what the paper had chosen. */
export function governs(s, c) {
  const x = s.change;
  if (x?.turn !== s.turn || s.office === 'pm' || s.cabinet?.head !== x.now.head) return null;
  const head = B(c, x.now.head).name; const others = x.now.in.filter((id) => id !== x.now.head).map((id) => B(c, id).name);
  const said = words('change.press');
  return { kind: 'politics', head: tr('change.headline', { NAME: head.toUpperCase() }), body: `${others.length ? tr('change.with', { list: listing(others), n: x.now.seats, size: x.size }) : tr('change.alone', { n: x.now.seats, size: x.size })} ${said[s.turn % said.length]}` };
}

/** The chance that the President turns to the player when a cabinet has to be found. */
export function askChance(s, c, why) {
  const mine = s.blocs[s.bloc].seats;
  const largest = Object.values(s.blocs).every((b) => b.seats <= mine);
  let p = 0.2 + (largest ? 0.12 : 0) + (s.stats.party - baseline(s, c)) * 0.02 + (s.out ?? 0) * 0.12 + (s.stats.recog - 50) * 0.002;
  if (why === 'motion') p += 0.35;
  if (why === 'fallen') p -= 0.15;
  if (why === 'resigned') p += 0.12;
  if (why === 'election') p += s.office === 'pm' ? 0.4 : 0.08;
  return clamp(p, 0.1, 0.92);
}

/** Partners of the player's cabinet who would not stand by it after an election, under rules that ask for it. */
export const coldPartners = (s, c) => s.cabinet.in.filter((id) => id !== s.bloc && s.blocs[id].mood < (c.scenario.politics?.kept?.mood ?? 0));
/** What can be said before an election. kept: the chance of being asked first if the majority survives, or null where the rules do not know it. other: about what it is otherwise. */
export const electionChance = (s, c) => ({ kept: s.office === 'pm' ? c.scenario.politics?.kept?.chance ?? null : null, cold: s.office === 'pm' ? coldPartners(s, c) : [], other: askChance(s, c, 'election') });

/** A cabinet has to be found. Either the player is asked, or somebody else is. */
export function lookForCabinet(s, c, why) {
  const wasPm = s.office === 'pm'; const was = seating(s);
  // A cabinet that comes back with its majority, and with partners who still like it, is asked first.
  const kept = wasPm && why === 'election' && c.scenario.politics?.kept && cabinetSeats(s) >= majority(s) && !coldPartners(s, c).length;
  const p = kept ? c.scenario.politics.kept.chance : askChance(s, c, why);
  // After an election a cabinet stays at its desk until the next one is found.
  const stays = wasPm && why === 'election';
  if (!stays) { s.cabinet = null; s.office = 'opposition'; }
  if (rand(s) < p) { s.talks = { kind: 'lead', why }; return 'you'; }
  if (stays) s.flags.timesOut = (s.flags.timesOut ?? 0) + 1;
  s.cabinet = null;
  s.office = 'opposition';
  rivalForms(s, c, { asked: why !== 'fallen' });
  if (s.talks) s.talks.why = why;
  tell(s, why, was, p);
  return 'them';
}
export function declineLead(s, c) {
  if (s.talks?.kind !== 'lead') throw new Error('Nobody has asked you');
  if (s.talks.why === 'reshuffle') { s.talks = null; return; }
  const { why } = s.talks; const was = seating(s);
  s.office = 'opposition';
  s.cabinet = null;
  s.talks = null;
  if (why === 'last') { elderForms(s, c); return; }
  rivalForms(s, c, {});
  tell(s, 'declined', was);
}
/** The head of government goes of his own will. */
export function stepDown(s, c) {
  const was = seating(s);
  s.cabinet = null; s.office = 'opposition';
  rivalForms(s, c, { asked: false });
  tell(s, 'stepped', was);
}

/** March 1934: the Farmers’ Union forms a cabinet, and the player has a ministry in it. */
export function elderForms(s, c) {
  s.talks = null;
  rivalForms(s, c, { asked: false, head: s.bloc === 'farmers' ? null : 'farmers' });
  const ids = s.cabinet.in.includes('farmers') ? s.cabinet.in : ['farmers', ...s.cabinet.in];
  if (!ids.includes(s.bloc)) ids.push(s.bloc);
  Object.assign(s.cabinet, { in: ids.filter((id) => id === s.bloc || id === 'farmers' || !c.scenario.blocs[id].never.some((x) => x === s.bloc || x === 'farmers')), head: 'farmers', you: 'minister', ministry: 'education' });
  s.cabinet.strength = Math.max(s.cabinet.strength, 60);
  s.office = 'minister';
}

// ---------------------------------------------------------------- staying in office

/** From March 1934 nobody troubles to bring a cabinet down any more. Those who might have are busy. In chapter 3 the parties can agree on a truce. */
export const lastSpring = (s) => !!s.flags.truce || (s.chapter === '1920' && s.t >= parseMonth('1934-03'));

/** What endangers the player's cabinet, as [reason, share], for half a year. Negative shares help. */
export function riskParts(s, c) {
  const size = s.chamber.size;
  const over = ((cabinetSeats(s) - majority(s)) / size) * 100;
  const partners = s.cabinet.in.length - 1;
  const halfYears = (s.t - s.cabinet.since) / 6;
  const friends = blocIds(c).filter((id) => !s.cabinet.in.includes(id) && s.blocs[id].mood >= 58).reduce((a, id) => a + s.blocs[id].seats, 0) / size * 100;
  const E = c.scenario.economy;
  const rows = [[tr('talks.aHundredPeopleIn'), 0.035]];
  if (over < 0) rows.push([tr('talks.seatsShortOfA', { x: majority(s) - cabinetSeats(s) }), 0.09 + -over * 0.021]);
  else if (over < 4) rows.push([tr('talks.aMajorityThatFits'), 0.045 - over * 0.01]);
  if (partners > 1) rows.push([tr('talks.partnersEachWithA', { partners }), (partners - 1) * 0.02]);
  if (halfYears >= 3) rows.push([tr('talks.theSaeimaIsGetting'), Math.min((halfYears - 2) * 0.03, 0.2)]);
  if (s.stats.people < 48) rows.push([tr('talks.thePublicMood'), (48 - s.stats.people) * 0.006]);
  if (s.t >= parseMonth(E.slumpFrom) && s.t < parseMonth(E.slumpTo)) rows.push([tr('talks.theCrisis'), 0.045]);
  if (over < 0 && friends > 0) rows.push([tr('talks.friendsOutsideTheCabinet'), -Math.min(friends, 20) * 0.009]);
  for (const [text, x, cond] of c.scenario.risks ?? []) if (test(s, cond)) rows.push([text, x]);
  return rows;
}
/** The chance that the player's cabinet loses a vote of confidence this turn. */
export function risk(s, c) {
  if (lastSpring(s)) return 0;
  const p = clamp(riskParts(s, c).reduce((a, r) => a + r[1], 0), 0.01, 0.88);
  return 1 - Math.pow(1 - p, Math.max(0.3, s.span / 6));
}
/** The chance that a partner walks out this turn. */
export function walkChance(s, id) {
  const m = s.blocs[id].mood;
  return m >= 26 || lastSpring(s) ? 0 : clamp((26 - m) * 0.045 + 0.12, 0, 0.9) * Math.min(1, s.span / 6 + 0.2);
}
export function rivalRisk(s) {
  const p = clamp(0.6 - s.cabinet.strength * 0.0095, 0.05, 0.9);
  return 1 - Math.pow(1 - p, Math.max(0.3, s.span / 6));
}

/** Runs the politics of a turn and says what happened. */
export function runPolitics(s, c) {
  const events = [];
  if (lastSpring(s)) return events;
  if (s.office === 'pm') {
    for (const id of [...s.cabinet.in]) {
      if (id === s.bloc || rand(s) >= walkChance(s, id)) continue;
      s.cabinet.in = s.cabinet.in.filter((x) => x !== id);
      delete s.cabinet.promises[id];
      s.blocs[id].mood = 30;
      apply(s, [['trust', -2]], { c });
      events.push({ type: 'walkout', bloc: id });
    }
    if (rand(s) < risk(s, c)) {
      const mandate = s.t - s.cabinet.since;
      apply(s, [['trust', mandate < 12 ? -4 : -2], ['party', -0.8]], { c });
      s.flags.timesOut = (s.flags.timesOut ?? 0) + 1;
      events.push({ type: 'fallen' });
      s.fell = 'fallen';
    }
  } else if (s.cabinet) {
    s.cabinet.strength = clamp(s.cabinet.strength - (4 + rand(s) * 9) * (s.span / 6) + (s.stats.people - 50) * 0.08, 0, 100);
    if (rand(s) < rivalRisk(s)) {
      apply(s, [['trust', -2]], { c });
      events.push({ type: 'rivalfell', head: s.cabinet.head });
      s.fell = 'rival';
    }
  }
  if (s.office === 'opposition') s.out = (s.out ?? 0) + s.span / 6;
  return events;
}

/** Goodwill wears off, in both directions. Partners tire of governing. */
export function driftMoods(s, c) {
  const k = s.span / 6;
  for (const id of blocIds(c)) {
    if (id === s.bloc) continue;
    const b = s.blocs[id];
    const partner = s.office === 'pm' && s.cabinet.in.includes(id);
    b.mood = clamp(b.mood + ((partner ? 42 : 46) - b.mood) * 0.06 * k - (partner ? 2.6 * k : 0), 0, 100);
  }
}
export { heldBy };
