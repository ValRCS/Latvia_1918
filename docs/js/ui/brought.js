// "What you bring with you": what became of the player's last campaign at the start of this one.
import { h } from './dom.js';
import { broughtOver, handover } from '../engine/handover.js';
import { listing, tr } from '../engine/language.js';
import { men, signed, STAT_NAMES } from './format.js';
import { NAMES } from './republic/words.js';
import { figure, list } from './thirties/words.js';

const small = (t) => t[0].toLowerCase() + t.slice(1);
const whole = (x) => String(Math.round(x));
/** The link on the desk, as long as the campaign can still tell where it came from. */
export const broughtLink = (s, c, on) => broughtOver(s, c) && h('p', { class: 'small brought-link' }, h('button', { type: 'button', class: 'link', 'data-action': 'brought', onclick: () => on.modal('brought') }, tr('brought.link')));

export function broughtSheet(s, c, on) {
  const x = handover(s, c); if (!x) return null;
  const war = c.chapter.id === '1920'; const names = war ? NAMES : list(c, 'names'); const before = war ? STAT_NAMES : NAMES;
  // What nobody dares to tell a leader is not told here either.
  const shown = (o, key) => (key === 'money' ? String(Math.floor(o.stats.money)) : war ? whole(o.stats[key]) : figure(o, c, key));
  const was = (row) => {
    if (!row.was) return '–';
    const [key, v] = row.was;
    return { treasury: () => tr('war.roubles', { n: v.toFixed(0) }), men: () => tr('brought.men', { n: men(v) }), money: () => String(Math.floor(v)), seats: () => tr('brought.seats', { n: v, all: 150 }) }[war || key === 'money' ? key : '']?.() ?? whole(v);
  };
  const same = x.rows.filter((r) => r.why === 'same');
  const head = (first) => h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'unseen' }, first)), ['then', 'now', 'usual'].map((k) => h('th', { scope: 'col' }, tr(`brought.${k}`)))));
  const notes = [...x.notes.map((n) => tr(`brought.notes.${n.id}`, n)), x.lost.length && tr('brought.notes.lost', { list: listing(x.lost.map((r) => c.regions[r].name)) })].filter(Boolean);
  const left = ({ key, was: v }) => `${small(before[key])} ${key === 'arms' ? men(v) : whole(v)}`;
  return h('article', { class: 'doc brought' }, h('h1', { id: 'sheet-title' }, tr('brought.title')),
    h('p', {}, tr('brought.intro'), ' ', tr('brought.units')),
    h('table', { class: 'change' }, head(tr('brought.what')), h('tbody', {}, x.rows.filter((r) => r.why !== 'same').map((r) => h('tr', { 'data-row': r.key },
      h('th', { scope: 'row' }, names[r.key], r.why !== 'middle' && h('small', {}, [r.why].flat().map((w) => tr(`brought.why.${w}`)).join(' '))), h('td', {}, was(r)), h('td', { class: 'here' }, shown(x.mine, r.key)), h('td', {}, shown(x.usual, r.key)))))),
    same.length > 0 && h('p', {}, tr('brought.same', { list: listing(same.map((r) => `${small(names[r.key])} ${shown(x.mine, r.key)}`)) })),
    h('h2', {}, tr('brought.relations')), h('p', {}, tr('brought.relationsText')),
    h('table', { class: 'change' }, head(tr('brought.country')), h('tbody', {}, x.rel.map((r) => h('tr', { 'data-row': r.id }, h('th', { scope: 'row' }, c.countries[r.id].name), h('td', {}, signed(r.was)), h('td', { class: 'here' }, signed(r.now)), h('td', {}, signed(r.usual)))))),
    notes.length > 0 && [h('h2', {}, tr('brought.also')), h('ul', {}, notes.map((n) => h('li', {}, n)))],
    x.left.length > 0 && [h('h2', {}, tr('brought.left')), h('p', {}, tr('brought.leftText', { list: listing(x.left.map(left)) }))],
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, tr('brought.close'))));
}
