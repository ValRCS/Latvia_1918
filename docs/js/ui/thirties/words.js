// How chapter 3 names its figures, and how it shows what nobody dares to say exactly.
import { HIDDEN, PILLARS } from '../../engine/thirties/lang.js';
import { report, sight, spread } from '../../engine/thirties/reports.js';
import { armyWorth, weakest } from '../../engine/thirties/sum.js';
import { h } from '../dom.js';
import { oddsWord, signed } from '../format.js';
import { percentSign, tr, words } from '../../engine/language.js';

/** t('gauges.risk', { p: '4%' }): a sentence of the interface. */
export const speaker = (c) => (key, map) => c.say(`ui.${key}`, map);
/** Lists and tables of sentences. */
export const list = (c, key) => key.split('.').reduce((x, k) => x[k], c.words.ui);

export const hiddenFigure = (s, path) => s.way === 'leader' && (HIDDEN.includes(path) || path === 'army' || PILLARS.some((p) => path === `mood.${p}`));

/** “37” or “31–58”. */
export const span = (lo, hi) => { const a = Math.floor(lo + 1e-9); const b = Math.ceil(hi - 1e-9); return b - a <= 1 ? String(Math.round((lo + hi) / 2)) : `${a}–${b}`; };
/** “37%” or “31–58%”. A chance is never rounded to certainty. */
export function chanceText(lo, hi = lo) {
  const pc = (x) => (x > 0 && x < 0.01 ? '<1' : x > 0.99 && x < 1 ? '>99' : String(Math.round(x * 100)));
  return percentSign(pc(lo) === pc(hi) ? pc(lo) : `${pc(lo)}–${hi > 0.99 && hi < 1 ? '99' : pc(hi)}`);
}
export const chanceWord = (lo, hi = lo) => (oddsWord(lo) === oddsWord(hi) ? oddsWord(lo) : tr('fromTo', { a: oddsWord(lo), b: oddsWord(hi).toLowerCase() }));
/** A line about something that a decision would change: “Moscow would come: 13–94%, most likely about 55%”. The guess is only there where the range says little. */
export function gaugeLine(c, x) {
  const t = speaker(c); const wide = x.likely !== undefined && x.hi - x.lo >= 0.15;
  return `${t(`shows.${x.id}`, { p: chanceText(x.lo, x.hi) })}${wide ? t('shows.likely', { p: chanceText(Math.min(0.95, Math.max(0.05, Math.round(x.likely * 20) / 20))) }) : ''}`;
}
/** All such lines of an answer or a button, and for the order to resist in June 1940 the reasons. */
export function gaugeLines(c, x) {
  const t = speaker(c); const why = (list) => list.map((id) => t(`june.${id}`)).join('; ');
  return [x.shows, x.also].filter(Boolean).map((g) => h('span', { class: 'odds shows' }, gaugeLine(c, g)))
    .concat(x.reasons ? ['against', 'favour'].filter((k) => x.reasons[k].length).map((k) => h('span', { class: 'odds reasons' }, t(`june.${k}`, { list: why(x.reasons[k]) }))) : []);
}
/** What the army is worth with the country behind it, as far as the reports agree: [lowest, highest], and what it lacks most, or null if it lacks little. */
export function armyInFact(s, c) {
  const [lo, hi] = spread(s, c, (v) => v.stats.army * armyWorth(v, c)); const v = sight(s, c, 'mid');
  return { lo, hi, text: span(lo, hi), lacks: armyWorth(v, c) < 0.85 ? weakest(v) : null };
}
export function figure(s, c, key) { const r = report(s, c, key); return r.exact ? String(Math.round(r.lo)) : span(r.lo, r.hi); }

export function moodWord(c, x) {
  const steps = list(c, 'mood');
  return steps[Object.keys(steps).map(Number).sort((a, b) => b - a).find((k) => x >= k)];
}
/** The mood of a pillar as reported: “cool to polite”. */
export function moodOfPillar(s, c, p) {
  const r = report(s, c, `mood.${p}`); const [a, b] = [moodWord(c, r.lo), moodWord(c, r.hi)];
  return a === b ? `${a} (${span(r.lo, r.hi)})` : `${tr('fromTo', { a, b })} (${span(r.lo, r.hi)})`;
}

/** A bar, or a band where the truth must be. */
export const band = (lo, hi, low = 32) => { const known = hi - lo < 1; return h('span', { class: 'mini band' }, h('i', { class: hi < low ? 'low' : '', style: { left: `${known ? 0 : lo}%`, width: `${known ? hi : hi - lo}%` } })); };

/** Turns a change list from the engine into short labels. What is hidden from a leader is given without a number. */
export function describe(deltas, s, c) {
  const names = list(c, 'names'); const S = c.scenario; const out = [];
  // When every other party moves by the same amount, one label says it better than seven.
  const blocs = (deltas ?? []).filter((d) => d.path.startsWith('bloc.') && Math.abs(d.to - d.from) >= 0.5).map((d) => d.to - d.from);
  if (blocs.length > 4 && Math.max(...blocs) - Math.min(...blocs) < 1.1) { out.push({ text: tr('peace.everyOther', { n: signed(blocs[0]) }), good: blocs[0] > 0 }); deltas = deltas.filter((d) => !d.path.startsWith('bloc.')); }
  const add = (path, name, diff, least = 0.5, d = 0) => {
    if (Math.abs(diff) < least) return;
    if (hiddenFigure(s, path)) out.push({ text: `${name}: ${tr(diff > 0 ? 'peace.better' : 'peace.worse')}`, good: diff > 0 }); else out.push({ text: `${name} ${signed(diff, d)}`, good: diff > 0 });
  };
  for (const d of deltas ?? []) {
    const diff = typeof d.to === 'number' ? d.to - d.from : 0; const [head, key] = d.path.split('.');
    if (d.path === 'army' || (d.path === 'candour' && s.way !== 'leader') || (d.path === 'trust' && s.way === 'leader') || (d.path === 'party' && s.way === 'leader')) continue; // follows from others, or belongs to the other way
    if (d.path === 'money') add('money', names.money, Math.round(diff * 10) / 10, 0.4, Math.abs(diff % 1) > 0.05 && Math.abs(diff % 1) < 0.95 ? 1 : 0);
    else if (d.path === 'party') add('party', names.party, diff, 0.25, 1);
    else if (d.path === 'callup') { if (diff) out.push({ text: `${names.callup}: ${words('peace.callup')[d.to]}`, good: diff > 0 }); } else if (d.path in names) add(d.path, names[d.path], diff);
    else if (head === 'mood') add(d.path, S.pillars[key].name.replace(/^./, (x) => x.toUpperCase()), diff);
    else if (head === 'bloc') { if (key !== s.bloc && key !== 'red') add(d.path, S.blocs[key].short, diff); } else if (head === 'rel') add(d.path, c.countries[key].name, diff, 1);
    else if (head === 'region') out.push({ text: tr(d.to === 'LV' ? 'peace.regained' : 'peace.lost', { region: c.regions[key].name }), good: d.to === 'LV' });
  }
  return out;
}
export function chips(deltas, s, c) {
  const all = describe(deltas, s, c);
  return all.length ? h('ul', { class: 'chips' }, all.map((d) => h('li', { class: d.good ? 'up' : 'down' }, d.text))) : null;
}
