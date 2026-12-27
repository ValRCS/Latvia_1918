// How the odds of chapter 1 come about, and where the army stands. The figures come from the same steps as the dice: see offenceParts() in engine/war.js.
import { h } from './dom.js';
import { HOSTILE, armyPower, holdParts, offenceParts, posts } from '../engine/war.js';
import { decimal, listing, tr } from '../engine/language.js';
import { men, percent } from './format.js';

/** Under this an adviser says that it may be too early. He never forbids it. */
export const EARLY = 0.35;
const one = (x) => decimal(x, 1);
const more = (x) => `${x < 0 ? '−' : '+'}${one(Math.abs(x))}`;
const line = (name, value, total) => [h('dt', total ? { class: 'sum' } : {}, name), h('dd', total ? { class: 'sum' } : {}, value)];
const tone = (p) => (p >= 0.65 ? 'good' : p >= 0.4 ? 'warn' : 'bad');

function fold(on, id, rows) {
  return h('details', { class: 'why-odds', open: !!on.open?.(id), ontoggle: (e) => on.toggled?.(id, e.target.open) }, h('summary', {}, tr('why.title')),
    h('p', { class: 'small' }, tr('why.unit')), rows.map((r) => h('dl', { class: 'ledger' }, r)));
}

/** Why an offensive has the odds it has. */
export function whyAttack(s, c, r, on) {
  const x = offenceParts(s, c, r);
  return fold(on, `attack-${r}`, [[
    line(tr('why.army'), one(x.army)), [...x.away].sort((a, b) => b.x - a.x).map((k) => line(tr('why.away', { region: c.regions[k.region].name }), more(-k.x))),
    x.steps.map((k) => line(tr(`why.${k.id}`, k.id === 'part' ? { p: percent(k.times) } : undefined), more(k.x))), x.others.map((k) => line(tr(`why.${k.side}`), more(k.x))), line(tr('why.ours'), one(x.ours), true)], [
    line(tr('why.there'), one(x.foe.there)), x.foe.reserves >= 0.05 && line(tr('why.reserves'), more(x.foe.reserves)), x.foe.trenches >= 0.05 && line(tr('why.theirTrenches'), more(x.foe.trenches)), line(tr('why.theirs'), one(x.theirs), true)]]);
}

/** Why a region of ours will probably hold, or not. */
export function whyHold(s, c, r, on) {
  const name = { army: 'why.posted', ground: r === 'riga' ? 'why.river' : 'why.forest' };
  return fold(on, `hold-${r}`, holdParts(s, c, r).flatMap((x) => [
    [x.steps.map((k, i) => line(tr(name[k.id] ?? `why.${k.id}`), i ? more(k.x) : one(k.x))), line(tr('why.ours'), one(x.ours), true)],
    [line(tr('why.coming', { side: c.sides[x.side].name }), one(x.theirs), true)]]));
}

/** What the commander says about an offensive with poor odds: why, and that it is not for him to decide. It does not say where help could come from. */
export function tooEarly(s, c, r) {
  const x = offenceParts(s, c, r);
  if (x.odds >= EARLY) return null;
  const elsewhere = x.away.filter((k) => k.x >= 0.15 * x.army); const without = s.stats.men - s.stats.arms;
  return [tr('why.early'), x.foe.times >= 1.4 && tr('why.needReserves'), elsewhere.length && tr('why.needFronts', { list: listing(elsewhere.map((k) => c.regions[k.region].name)) }),
    without >= 0.15 * s.stats.men && tr('why.needRifles', { n: men(without) }), !x.others.length && tr('why.needAlly'), tr('why.yours')].filter(Boolean).join(' ');
}

/** Each front with what stands there and its odds. The main front can be chosen here as well. */
export function whereItStands(s, c, on, link) {
  const rows = posts(s, c); const n = one(armyPower(s));
  if (!rows.length) return h('section', { class: 'posts' }, h('h3', {}, tr('why.posts')), h('p', { class: 'small' }, tr('why.idle', { n })));
  const may = (r) => s.regions[r].owner === 'LV' && s.plan.some((m) => m.target === r && HOSTILE.includes(m.side));
  return h('section', { class: 'posts' }, h('h3', {}, tr('why.posts')), h('p', { class: 'small' }, tr('why.postsText', { n })),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'unseen' }, tr('why.place'))), h('th', { scope: 'col' }, tr('why.strength')), h('th', { scope: 'col' }, tr('why.odds')))),
      h('tbody', {}, rows.map((k) => { const { name } = c.regions[k.region];
        return h('tr', { class: s.focus === k.region ? 'main' : '' }, h('th', { scope: 'row' }, link(k.kind === 'attack' ? tr('why.attack', { region: name }) : tr('war.against', { side: c.sides[k.side].name, region: name }), k.region),
          may(k.region) && h('button', { type: 'button', class: 'link make-main', 'aria-pressed': String(s.focus === k.region), 'data-action': `main:${k.region}`, onclick: () => on.focus(k.region) }, tr(s.focus === k.region ? 'why.main' : 'why.makeMain'))),
        h('td', {}, one(k.x), k.before && h('small', {}, tr('why.without', { x: one(k.before) }))), h('td', { class: tone(k.odds) }, percent(k.odds))); }))));
}
