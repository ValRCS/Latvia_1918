// Words and numbers shown to the player.
import { decimal, percentSign, table, thousands, tr } from '../engine/language.js';

export const signed = (n, d = 0) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${decimal(Math.abs(n), d)}`;

export function men(k) {
  const n = k * 1000;
  if (n < 1000) return String(Math.round(n / 10) * 10);
  return thousands(Math.round(n / 100) * 100);
}

export function oddsWord(p) {
  return tr(`odds.${p >= 0.85 ? 'sure' : p >= 0.65 ? 'likely' : p >= 0.45 ? 'even' : p >= 0.25 ? 'doubtful' : 'long'}`);
}
export const percent = (p) => percentSign(Math.round(p * 100));

export function moodWord(x) {
  return tr(`mood.${x >= 80 ? 'excellent' : x >= 62 ? 'good' : x >= 42 ? 'fair' : x >= 25 ? 'poor' : 'dire'}`);
}
export function relWord(x) {
  return tr(`relations.${x >= 60 ? 'ally' : x >= 30 ? 'friendly' : x >= 10 ? 'cordial' : x > -10 ? 'neutral' : x > -35 ? 'cold' : 'hostile'}`);
}

export const STAT_NAMES = table('war.names');

/** Turns a change list from the engine into short labels. */
export function describeDeltas(deltas, c) {
  const out = [];
  for (const d of deltas ?? []) {
    if (d.path in STAT_NAMES) {
      const diff = d.to - d.from;
      const name = STAT_NAMES[d.path];
      if (d.path === 'men') { if (Math.abs(diff) >= 0.01) out.push({ text: tr('war.menChange', { name, n: `${diff > 0 ? '+' : '−'}${men(Math.abs(diff))}` }), good: diff > 0 }); }
      else if (d.path === 'arms') { if (Math.abs(diff) >= 0.05) out.push({ text: `${name} ${diff > 0 ? '+' : '−'}${men(Math.abs(diff))}`, good: diff > 0 }); }
      else if (d.path === 'treasury') { if (Math.abs(diff) >= 0.1) out.push({ text: tr('war.moneyChange', { name, n: signed(diff, Math.abs(diff) < 10 && diff % 1 ? 1 : 0) }), good: diff > 0 }); }
      else if (Math.abs(diff) >= 0.5) out.push({ text: `${name} ${signed(diff)}`, good: diff > 0 });
    } else if (d.path.startsWith('rel.')) {
      const diff = d.to - d.from;
      if (Math.abs(diff) >= 1) out.push({ text: `${c.countries[d.path.slice(4)].name} ${signed(diff)}`, good: diff > 0 });
    } else if (d.path.startsWith('region.')) {
      out.push({ text: tr('war.control', { region: c.regions[d.path.slice(7)].name, side: c.sides[d.to].short }), good: d.to === 'LV' });
    }
  }
  return out;
}
/** A moment on the player's own clock: 25 December 2026 at 20:34. */
export const moment = (iso) => new Date(iso).toLocaleString(tr('locale'), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
