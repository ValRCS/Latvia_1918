// The price of a decision, in words: on every answer to a dispatch and on every button that takes something.
import { h } from './dom.js';
import { losses } from '../engine/losses.js';
import { count, decimal, tr } from '../engine/language.js';
import { men } from './format.js';
import { hiddenFigure, list } from './thirties/words.js';

const plain = (x) => decimal(x, x % 1 ? 1 : 0);
function thing(s, c, key, x) {
  if (key === 'money') return tr('price.coins', { coins: x % 1 ? tr('counts.coins', { n: x }) : count('coins', x) });
  if (key === 'treasury') return tr('war.roubles', { n: plain(x) });
  if (key === 'food') return tr('price.index', { name: tr('war.names.food').toLowerCase(), n: plain(x) });
  if (c.chapter.id === '1918') return tr(`price.${key}`, { n: men(x) });
  const name = list(c, 'names')[key].toLowerCase();
  return hiddenFigure(s, key) ? name : tr('price.index', { name, n: String(Math.max(1, Math.round(x))) }); // nobody tells a leader the exact figure
}
/** ['Costs 2 coins from the reserve.', 'May cost 500 men.'] or fewer sentences. */
export function priceOf(s, c, item) {
  const all = losses(s, c, item); const say = (l, part) => l.map((x) => thing(s, c, x.key, x[part])).join(', ');
  const sure = all.filter((x) => x.sure > 0); const worse = all.filter((x) => x.worst > x.sure);
  const quoted = (list) => (list ?? []).some(([path, x]) => path === 'flag.pretexts' && x > 0); // one more thing that Moscow can quote: see its sum
  const pretext = quoted(item.effects) || (quoted(item.win?.effects) && quoted(item.lose?.effects)) ? 'price.pretext' : quoted(item.win?.effects) || quoted(item.lose?.effects) ? 'price.mayPretext' : null;
  return [sure.length && tr('price.costs', { list: say(sure, 'sure') }), worse.length && tr(worse.some((x) => x.sure > 0) ? 'price.worst' : 'price.may', { list: say(worse, 'worst') }), pretext && tr(pretext)].filter(Boolean);
}
export function price(s, c, item) { const p = priceOf(s, c, item); return p.length > 0 && h('span', { class: 'price' }, p.join(' ')); }
/** A button says what it costs in money in its corner. This is the rest. */
export const priceOfAction = (s, c, a) => price(s, c, { ...a, cost: 0 });
