// March 1940: what can be signed. The line that the armies hold is where the bargaining starts, not the border.
// Moscow's part always touches the Soviet Union, and a peace never leaves Latvia in more pieces than it was in before.

const ALL = ['kurzeme', 'zemgale', 'riga', 'vidzeme', 'latgale'];
/** What Moscow would ask for first, second. */
const WANTED = ['latgale', 'vidzeme'];

/** The regions that were Latvian on the day before the war. A campaign saved before 0.6.0 did not write them down. */
export const before = (s) => s.flags.before ?? ALL.filter((r) => (s.from.regions[r] ?? true));
/** The regions that were given up in the peace. */
export const ceded = (s) => (s.flags.peace ? before(s).filter((r) => s.regions[r].owner !== 'LV') : []);
/** Is there anything in the east to give? */
export const canCede = (s) => WANTED.some((r) => before(s).includes(r));

/** How the winter went. 3: all or nearly all held. 2: two regions lost. 1: only Rīga is left, or Rīga and one other. */
function winter(s) {
  const had = before(s); const held = had.filter((r) => s.regions[r].owner === 'LV').length;
  return held <= 2 ? 1 : had.length - held >= 2 ? 2 : 3;
}
/** What can be had at the table, 0 to 4: the winter, and one step up or all the way down if one has fought on in the thaw. */
export function terms(s) {
  const F = s.flags;
  if (F.brokeAgain) return 0;
  return Math.min(4, (F.winter ?? winter(s)) + (F.stoodAgain ? 1 : 0));
}

/** In how many pieces a set of regions lies on the map. */
export function pieces(c, regions) {
  const left = new Set(regions); let n = 0;
  while (left.size) {
    n++;
    const reach = [[...left][0]];
    while (reach.length) { const r = reach.pop(); if (left.delete(r)) reach.push(...c.regions[r].adjacent.filter((x) => left.has(x))); }
  }
  return n;
}
/** The regions that go to Moscow if it is to have n of them. */
export function toCede(s, c, n) {
  let mine = before(s); const out = [];
  for (const r of WANTED) {
    const rest = mine.filter((x) => x !== r);
    if (out.length < n && mine.includes(r) && rest.length >= 2 && pieces(c, rest) <= pieces(c, mine)) { out.push(r); mine = rest; }
  }
  return out;
}

/** A treaty begins a new page: nobody is worse than cold to a country with which he has just signed. From here on relations with Moscow count. */
export function reopen(s, c) { s.rel.russia = Math.max(s.rel.russia, c.rules.sum.relations.afterTreaty); s.flags.reopened = true; }

/** land: how many regions are given up. lease: do they get Liepāja for thirty years? */
const DEALS = { old: [0, false], lease: [0, true], east: [1, false], both: [1, true], worse: [2, false], worst: [2, true] };
export function endWar(s, c, deal) {
  const [land, lease] = DEALS[deal]; const F = s.flags;
  F.before = before(s);
  const gone = toCede(s, c, land);
  for (const r of F.before) s.regions[r].owner = gone.includes(r) ? 'RED' : 'LV';
  F.guests = lease ? 1 : 0;
  F.peace = true;
  F.peaceAt = s.t;
  reopen(s, c);
  F.mainFront = null;
  s.marks.push(land || lease ? 'cross' : 'zigzag');
  s.war = null;
  s.lost = Object.keys(s.regions).find((r) => s.regions[r].owner !== 'LV') ?? null;
}
