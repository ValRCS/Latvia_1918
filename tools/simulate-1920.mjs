// Plays many campaigns of chapter 2 and prints how they go. Usage: node tools/simulate-1920.mjs [n]
import { readContent } from './content-node.mjs';
import { playCampaign, history } from './bots-1920.mjs';

const c = readContent('1920');
const n = Number(process.argv[2] ?? 200);
const pct = (x) => `${Math.round(x * 100)}%`;
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const lost = { regions: { kurzeme: 'LV', zemgale: 'LV', riga: 'LV', vidzeme: 'LV', latgale: 'RED' } };
const runs = [];
for (const party of ['lzs', 'dem', 'lsdsp']) for (const bot of ['sensible', 'history', 'random']) runs.push([party, bot, false]);
for (const bot of ['sensible', 'devoted']) runs.push(['lzs', bot, true]);
for (const [party, bot, short] of runs) {
  const all = [];
  for (let i = 1; i <= n; i++) all.push(playCampaign(c, { party, seed: i, bot, from: short ? history(c, party, lost) : null }));
  const scores = all.map((s) => s.over.score).sort((a, b) => a - b);
  const places = {}; for (const s of all) places[s.over.id] = (places[s.over.id] ?? 0) + 1;
  const h = all.flatMap((s) => s.history);
  console.log(`\n== ${party} / ${bot}${short ? ' / without Latgale' : ''}: median ${scores[n >> 1]} (${scores[Math.floor(n * 0.1)]}–${scores[Math.floor(n * 0.9)]}); head of government ${pct(mean(h.map((x) => x.office === 'pm' ? 1 : 0)))}, minister ${pct(mean(h.map((x) => x.office === 'minister' ? 1 : 0)))}; lost office ${mean(all.map((s) => s.flags.timesOut ?? 0)).toFixed(1)} times${short ? `; region back ${pct(mean(all.map((s) => s.flags.regained ? 1 : 0)))}` : ''}`);
  console.log('  ', Object.entries(places).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / n)}`).join(', '));
  if (process.argv[3]) {
    console.log('  ', Object.keys(all[0].stats).map((k) => `${k} ${mean(all.map((s) => s.stats[k])).toFixed(0)}`).join('  '), ' projects', mean(all.map((s) => Object.entries(s.projects).filter(([id, x]) => x >= c.scenario.projects[id].steps).length)).toFixed(1), 'works', mean(all.map((s) => Object.values(s.regions).filter((r) => r.works >= 3).length)).toFixed(1));
    const at = {}; for (const x of h) (at[x.t] ??= []).push(x.stats);
    for (const t of Object.keys(at).filter((_, i) => i % 4 === 0)) console.log('    ', `${Math.floor(t / 12)}-${(t % 12) + 1}`, ['money', 'farms', 'schools', 'army', 'towns', 'trade', 'people', 'trust', 'party'].map((k) => `${k} ${mean(at[t].map((x) => x[k])).toFixed(0)}`).join('  '));
  }
}
