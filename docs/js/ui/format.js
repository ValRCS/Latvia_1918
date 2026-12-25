// Words and numbers shown to the player.
export const signed = (n, d = 0) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(d)}`;

export function men(k) {
  const n = k * 1000;
  if (n < 1000) return String(Math.round(n / 10) * 10);
  return (Math.round(n / 100) * 100).toLocaleString('en-GB').replace(',', ' ');
}

export function oddsWord(p) {
  if (p >= 0.85) return 'Very likely';
  if (p >= 0.65) return 'Likely';
  if (p >= 0.45) return 'Even chance';
  if (p >= 0.25) return 'Doubtful';
  return 'Long shot';
}
export const percent = (p) => `${Math.round(p * 100)}%`;

export function moodWord(x) {
  if (x >= 80) return 'excellent';
  if (x >= 62) return 'good';
  if (x >= 42) return 'fair';
  if (x >= 25) return 'poor';
  return 'dire';
}
export function relWord(x) {
  if (x >= 60) return 'Close ally';
  if (x >= 30) return 'Friendly';
  if (x >= 10) return 'Cordial';
  if (x > -10) return 'Neutral';
  if (x > -35) return 'Cold';
  return 'Hostile';
}

export const STAT_NAMES = {
  men: 'Army', arms: 'Rifles', morale: 'Morale', treasury: 'Treasury', food: 'Food',
  people: 'Public mood', conf: 'Council confidence', party: 'Your party', recog: 'Standing abroad',
};

/** Turns a change list from the engine into short labels. */
export function describeDeltas(deltas, c) {
  const out = [];
  for (const d of deltas ?? []) {
    if (d.path in STAT_NAMES) {
      const diff = d.to - d.from;
      const name = STAT_NAMES[d.path];
      if (d.path === 'men') { if (Math.abs(diff) >= 0.01) out.push({ text: `${name} ${diff > 0 ? '+' : '−'}${men(Math.abs(diff))} men`, good: diff > 0 }); }
      else if (d.path === 'arms') { if (Math.abs(diff) >= 0.05) out.push({ text: `${name} ${diff > 0 ? '+' : '−'}${men(Math.abs(diff))}`, good: diff > 0 }); }
      else if (d.path === 'treasury') { if (Math.abs(diff) >= 0.1) out.push({ text: `${name} ${signed(diff, Math.abs(diff) < 10 && diff % 1 ? 1 : 0)} m`, good: diff > 0 }); }
      else if (Math.abs(diff) >= 0.5) out.push({ text: `${name} ${signed(diff)}`, good: diff > 0 });
    } else if (d.path.startsWith('rel.')) {
      const diff = d.to - d.from;
      if (Math.abs(diff) >= 1) out.push({ text: `${c.countries[d.path.slice(4)].name} ${signed(diff)}`, good: diff > 0 });
    } else if (d.path.startsWith('region.')) {
      out.push({ text: `${c.regions[d.path.slice(7)].name}: ${c.sides[d.to].short} control`, good: d.to === 'LV' });
    }
  }
  return out;
}
/** A moment on the player's own clock: 25 December 2026 at 20:34. */
export const moment = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
