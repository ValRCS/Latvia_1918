// Plays many campaigns and prints how they end. Usage: node tools/simulate.mjs [n]
import { readContent } from './content-node.mjs';
import { playCampaign } from './bots.mjs';

const c = readContent();
const n = Number(process.argv[2] ?? 300);
const pct = (x) => `${Math.round(x * 100)}%`;
for (const party of ['lzs', 'dem', 'lsdsp']) for (const bot of ['sensible', 'history', 'random']) {
  const ends = {}; const tot = []; const ev = {}; const month = {}; let turns = 0; let outs = 0; let pm = 0;
  const own = {};
  for (let i = 1; i <= n; i++) {
    const s = playCampaign(c, { party, seed: i, bot });
    ends[s.over.id] = (ends[s.over.id] ?? 0) + 1; tot.push(s.over.score); turns += s.turn - 1;
    outs += s.flags.timesOut ? 1 : 0; pm += s.office === 'pm' ? 1 : 0;
    for (const [k, v] of Object.entries(s.done)) (ev[k] ??= {})[v] = (ev[k][v] ?? 0) + 1;
    for (const h of s.history) { const k = h.t; (month[k] ??= { n: 0, men: 0, arms: 0, tr: 0, food: 0, ppl: 0, conf: 0, party: 0, mor: 0, rec: 0 }); const m = month[k]; m.n++; m.men += h.stats.men; m.arms += h.stats.arms; m.tr += h.stats.treasury; m.food += h.stats.food; m.ppl += h.stats.people; m.conf += h.stats.conf; m.party += h.stats.party; m.mor += h.stats.morale; m.rec += h.stats.recog;
      for (const [rg, o] of Object.entries(h.owners)) { const q = ((own[k] ??= {})[rg] ??= {}); q[o] = (q[o] ?? 0) + 1; } }
  }
  tot.sort((a, b) => a - b);
  console.log(`\n== ${party} / ${bot}: median ${tot[n >> 1]}, p10 ${tot[Math.floor(n * 0.1)]}, p90 ${tot[Math.floor(n * 0.9)]}; turns ${(turns / n).toFixed(1)}; lost office ${pct(outs / n)}; ends in office ${pct(pm / n)}`);
  console.log('  ', Object.entries(ends).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / n)}`).join(', '));
  if (process.argv[3] === party && (process.argv[4] ?? 'sensible') === bot) {
    for (const [k, m] of Object.entries(month)) console.log(`${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, '0')} n${String(m.n).padEnd(4)}`, ['men', 'arms', 'mor', 'tr', 'food', 'ppl', 'conf', 'party', 'rec'].map((x) => `${x} ${(m[x] / m.n).toFixed(1)}`).join('  '), ' ', Object.entries(own[k]).map(([rg, q]) => `${rg.slice(0, 3)}:${Object.entries(q).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([o, x]) => `${o}${Math.round((x / m.n) * 100)}`).join('/')}`).join(' '));
    for (const [k, v] of Object.entries(ev)) console.log('  ', k, JSON.stringify(v));
  }
}
