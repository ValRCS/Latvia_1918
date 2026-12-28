// Who governs now: the page after somebody else has formed a cabinet, and what can be said about it before an election. Chapter 3 uses both.
import { h } from '../dom.js';
import { label } from '../../engine/calendar.js';
import { electionChance } from '../../engine/republic/parliament.js';
import { listing, tr } from '../../engine/language.js';
import { percent } from '../format.js';
import { hemicycle } from './chamber.js';

/** Is there a new government that the player has not been told of? */
export const unseen = (s) => !!s.change && !s.change.seen && s.office !== 'pm' && !['talks', 'paper', 'over'].includes(s.phase) && s.cabinet?.head === s.change.now.head;

/** Why it is not the player's cabinet. After an election: did a partner leave, or was there no majority? */
function reason(x) {
  if (x.why !== 'election' || x.was.office !== 'pm') return x.why;
  if (x.was.seats < x.need) return 'short';
  const gone = x.was.in.filter((id) => x.now.in.includes(id));
  return gone.includes(x.now.head) ? 'turned' : gone.length ? 'left' : 'passed';
}
export function changeSheet(s, c, on) {
  const x = s.change; const name = (id) => c.scenario.blocs[id].name; const out = x.was.office !== 'opposition';
  const others = x.now.in.filter((id) => id !== x.now.head);
  const seats = Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, b.seats]));
  const why = reason(x);
  return h('article', { class: 'telegram change-of-government', 'data-why': why },
    h('header', {}, h('span', {}, tr('peace.rigaCastle')), h('span', {}, label(s.t, s.span))),
    h('h2', { id: 'sheet-title' }, tr(out ? 'change.title' : 'change.titleAgain')),
    h('p', {}, tr(`change.why.${why}`, { n: x.was.seats, size: x.size, need: x.need, head: name(x.now.head), list: listing(x.was.in.filter((id) => x.now.in.includes(id)).map(name)) })),
    x.why === 'election' && out && x.p !== null && h('p', {}, tr('change.chance', { p: percent(x.p) })),
    h('section', { class: 'results' }, hemicycle(c, seats, { inside: x.now.in, centre: `${x.now.seats} / ${x.size}`, under: tr('peace.majorityIs', { majority: x.need }), own: s.bloc }),
      h('p', {}, h('strong', {}, tr('change.head', { head: name(x.now.head) })), ' ', others.length ? tr('change.with', { list: listing(others.map(name)), n: x.now.seats, size: x.size }) : tr('change.alone', { n: x.now.seats, size: x.size }))),
    out && h('p', {}, tr('change.out')), h('p', {}, tr('change.back')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', 'data-action': 'seen', onclick: on.seen }, tr(out ? 'change.bench' : 'change.seen'))));
}

/** On the dispatch of an election: how likely it is that the President sends for the player first. */
export function beforeElection(s, c) {
  const x = electionChance(s, c); const q = percent(Math.round(x.other * 20) / 20); // the vote will move it a little, so it is given in steps of five
  const alike = x.kept !== null && !x.cold.length && x.other > x.kept - 0.08; // a party so far ahead is sent for with a majority or without
  const text = x.kept === null || alike ? tr('change.before.plain', { q: alike ? percent(x.kept) : q }) : x.cold.length ? tr('change.before.cold', { q, list: listing(x.cold.map((id) => c.scenario.blocs[id].name)) }) : tr('change.before.kept', { p: percent(x.kept), q });
  return h('p', { class: 'chance-before' }, text);
}
