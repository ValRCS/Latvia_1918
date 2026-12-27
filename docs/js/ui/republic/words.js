// How chapter 2 names its figures.
import { signed } from '../format.js';
import { count, listing, table, tr } from '../../engine/language.js';

export const NAMES = table('peace.names');
export const coins = (n) => count('coins', n);
export function moodOf(x) {
  return tr(`peace.moods.${x >= 70 ? 'devoted' : x >= 56 ? 'friendly' : x >= 44 ? 'polite' : x >= 34 ? 'cool' : x >= 24 ? 'restless' : 'leaving'}`);
}
export { listing };

/** Turns a change list from the engine into short labels. */
export function describe(deltas, c) {
  const out = [];
  // When every other party moves by the same amount, one label says it better than seven.
  const moods = (deltas ?? []).filter((d) => d.path.startsWith('mood.') && Math.abs(d.to - d.from) >= 0.5);
  const same = moods.length > 4 && new Set(moods.map((d) => Math.sign(d.to - d.from))).size === 1 && Math.max(...moods.map((d) => Math.abs(d.to - d.from))) < Math.min(...moods.map((d) => Math.abs(d.to - d.from))) + 1.1;
  if (same) { const d = moods[0].to - moods[0].from; out.push({ text: tr('peace.everyOther', { n: signed(d) }), good: d > 0 }); deltas = deltas.filter((x) => !moods.includes(x)); }
  for (const d of deltas ?? []) {
    const diff = typeof d.to === 'number' ? d.to - d.from : 0;
    if (d.path === 'money') { if (Math.abs(diff) >= 0.4) out.push({ text: `${NAMES.money} ${signed(Math.round(diff))}`, good: diff > 0 }); }
    else if (d.path === 'party') { if (Math.abs(diff) >= 0.25) out.push({ text: `${NAMES.party} ${signed(diff, 1)}`, good: diff > 0 }); }
    else if (d.path in NAMES) { if (Math.abs(diff) >= 0.5) out.push({ text: `${NAMES[d.path]} ${signed(diff)}`, good: diff > 0 }); }
    else if (d.path.startsWith('mood.')) { if (Math.abs(diff) >= 0.5) out.push({ text: `${c.scenario.blocs[d.path.slice(5)].short} ${signed(diff)}`, good: diff > 0 }); }
    else if (d.path.startsWith('rel.')) { if (Math.abs(diff) >= 1) out.push({ text: `${c.countries[d.path.slice(4)].name} ${signed(diff)}`, good: diff > 0 }); }
    else if (d.path.startsWith('region.')) out.push({ text: tr(d.to === 'LV' ? 'peace.regained' : 'peace.lost', { region: c.regions[d.path.slice(7)].name }), good: d.to === 'LV' });
  }
  return out;
}
