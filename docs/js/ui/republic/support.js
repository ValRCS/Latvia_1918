// Why the player's party rises and falls, line by line, from the same figures with which the engine moves it: partyParts() in engine/republic/economy.js.
import { h } from '../dom.js';
import { partyParts } from '../../engine/republic/economy.js';
import { baseline } from '../../engine/republic/parliament.js';
import { decimal, tr } from '../../engine/language.js';
import { percent, signed } from '../format.js';

const one = (x) => decimal(x, 1);
/** What the next half-year does to the party by itself. */
export const partyTrend = (s, c) => partyParts(s, c, baseline(s, c)).sum;

export function whySupport(s, c, on) {
  const x = partyParts(s, c, baseline(s, c)); const now = s.stats.party;
  const line = (name, value, total) => [h('dt', total ? { class: 'sum' } : {}, name), h('dd', total ? { class: 'sum' } : {}, value)];
  return h('details', { class: 'why-odds why-support', open: !!on.open?.('support'), ontoggle: (e) => on.toggled?.('support', e.target.open) }, h('summary', {}, tr('support.title')),
    h('dl', { class: 'ledger' }, line(tr('support.now'), one(now)), line(tr('support.habit', { base: one(x.base) }), signed(x.habit, 1)), line(tr('support.mood', { n: Math.round(s.stats.people) }), signed(x.record, 1)),
      line(tr(`support.${{ pm: 'wear', minister: 'ministry', opposition: 'fresh' }[s.office]}`), signed(x.wear, 1)), line(tr('support.next'), one(Math.max(1, Math.min(48, now + x.sum))), true)),
    h('p', { class: 'small' }, x.share ? tr('support.shared', { base: one(x.base), real: x.real, own: Math.round(x.own), share: percent(x.share), rest: percent(1 - x.share) }) : tr('support.real', { real: x.real })));
}
