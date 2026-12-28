// What a campaign of the player's own brought into the chapter it is in, for the page "What you bring with you".
// Nothing is worked out here a second time: the opening is made again, once from the player's result and once from
// history, by the same newGame() that began the campaign, and the two are compared. The seed is the campaign's own.
import { openingFrom } from './chapters.js';
import * as Republic from './republic/turn.js';
import * as Thirties from './thirties/turn.js';

/** Did this campaign begin from one of the player's own, under the rules it still has? Otherwise there is nothing to tell. */
export const broughtOver = (s, c) => ['1920', '1934'].includes(c?.chapter.id) && s?.begun?.from?.source === 'played' && s.begun.rules === c.print;

const LOST = (r) => Object.entries(r.regions).filter(([, x]) => (x.owner ?? x) === 'RED').map(([k]) => k);

/** why: one reason or several, 'middle' if time has only pulled the figure towards 50, 'same' if everybody begins with it.
 *  { from, mine, usual, rows: [{ key, was, why }], rel, notes: [{ id, ... }], left: [{ key, was }], lost } or null. mine and usual are the two openings. */
export function handover(s, c) {
  if (!broughtOver(s, c)) return null;
  const { from, way } = s.begun; const { seed } = s; const { party, leader } = from;
  const { office } = c.scenario.parties[party];
  if (c.chapter.id === '1920') {
    const mine = Republic.newGame(c, { from, seed }); const usual = Republic.newGame(c, { from: openingFrom(c.start, { party, leader, office }), seed });
    return { from, mine, usual, ...second(from, !!c.scenario.opening), rel: relations(from, mine, usual), lost: LOST(from) };
  }
  const history = way === 'leader' ? { ...c.start, leader } : { ...c.startSaeima, party, leader, office };
  const mine = Thirties.newGame(c, { from, way, seed }); const usual = Thirties.newGame(c, { from: history, way, seed });
  return { from, mine, usual, ...third(from, mine, way), rel: relations(from, mine, usual), lost: LOST(from) };
}

const relations = (from, mine, usual) => Object.keys(mine.rel).map((id) => ({ id, was: from.rel[id] ?? 0, now: mine.rel[id], usual: usual.rel[id] }));

/** From the war into the republic. was: the figure of chapter 1 that this one comes from, if there is one. more: do the rules count what a chapter 2 before 0.9.2 left behind? */
function second(r, more) {
  const st = r.stats; const late = Object.values(r.regions).filter((o) => !['LV', 'RED'].includes(o)).length;
  return {
    rows: [
      { key: 'money', was: ['treasury', st.treasury], why: r.inflation > 20 ? 'moneyPrinted' : 'money' },
      { key: 'army', was: ['men', st.men], why: more ? 'armyAll' : 'army' }, { key: 'people', was: ['people', st.people], why: 'middle' }, { key: 'recog', was: ['recog', st.recog], why: 'middle' },
      { key: 'party', was: r.seats ? ['seats', r.seats[r.party]] : null, why: 'party' },
      ...(more ? [{ key: 'trust', was: ['conf', st.conf], why: 'trust' }] : []),
      { key: 'farms', was: more ? ['food', st.food] : null, why: more ? ['food', late && 'farmsLate', r.promises.land && 'farms'].filter(Boolean) : late ? 'farmsLate' : r.promises.land ? 'farms' : 'same' }, { key: 'schools', was: null, why: r.promises.university ? 'schools' : 'same' },
      { key: 'trade', was: null, why: r.regions.kurzeme === 'RED' ? 'trade' : 'same' }, ...['towns', ...(more ? [] : ['trust']), 'fair'].map((key) => ({ key, was: null, why: 'same' })),
    ],
    // Only what the opening really makes use of: see settleOpening() in republic/start.js.
    notes: [{ id: r.treaty ? 'treaty' : 'noTreaty' }, r.promises.land && { id: 'land' }, r.promises.university && { id: 'university' }, r.promises.valkaCeded && { id: 'valka' },
      r.choices.coalition === 'broad' && { id: 'broad' }, r.choices.mutiny === 'guns' && { id: 'mutiny' }].filter(Boolean),
    left: more ? [] : ['arms', 'morale', 'food', 'conf'].map((key) => ({ key, was: st[key] })),
  };
}

/** From the republic into the thirties. */
function third(r, mine, way) {
  const st = r.stats; const row = (key, why = 'middle', was = key) => ({ key, was: was && [was, st[was]], why }); const leader = way === 'leader';
  return {
    rows: [row('money', 'coin'), row('men', 'armed', 'army'), row('arms', 'middle', 'army'), ...['farms', 'schools', 'towns', 'trade', 'people', 'recog', 'fair'].map((k) => row(k)),
      ...(leader ? [row('law', 'lawLeader', null), row('candour', 'candour', null)] : [row('law', 'lawSaeima', null), row('trust'), row('party', 'kept')])],
    notes: [r.projects.dam && { id: 'dam', n: mine.projects.dam }, mine.projects.staff && { id: 'staff' }, r.treaties.bases && { id: 'bases' }].filter(Boolean),
    left: leader ? [{ key: 'trust', was: st.trust }, { key: 'party', was: st.party }] : [],
  };
}
