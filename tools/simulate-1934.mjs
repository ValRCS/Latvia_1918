// Plays many campaigns of chapter 3 and prints how they end. Usage: node tools/simulate-1934.mjs [n] [detail]
import { readContent } from './content-node.mjs';
import { playCampaign, PLANS } from './bots-1934.mjs';

const c = readContent('1934');
const n = Number(process.argv[2] ?? 200);
const pct = (x) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`;
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const tally = (list) => { const t = {}; for (const x of list) t[x] = (t[x] ?? 0) + 1; return Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / list.length)}`).join(', '); };
const only = process.argv[4]?.split(',');
for (const way of ['leader', 'saeima']) for (const bot of ['random', 'history', ...Object.keys(PLANS)]) {
  if (only && !only.includes(bot)) continue;
  const all = [];
  for (let i = 1; i <= n; i++) all.push(playCampaign(c, { way, party: way === 'leader' ? 'lzs' : ['lzs', 'dem', 'lsdsp'][i % 3], seed: i, bot }));
  const scores = all.map((s) => s.over.score).sort((a, b) => a - b);
  console.log(`${way.padEnd(7)} ${bot.padEnd(9)} FREE ${pct(mean(all.map((s) => (s.over.free ? 1 : 0)))).padStart(5)}  score ${scores[n >> 1]} (${scores[Math.floor(n * 0.1)]}–${scores[Math.floor(n * 0.9)]})  ${tally(all.map((s) => s.over.latvia))}`);
  if (process.argv[3]) {
    console.log(`          you: ${tally(all.map((s) => s.over.you))} | conduct: ${tally(all.map((s) => s.over.conduct))} | Estonia ${tally(all.map((s) => s.flags.estonia ?? '–'))}`);
    const at = (t) => { const rows = all.map((s) => s.history.find((h) => h.t === t)).filter(Boolean); return rows.length ? ['money', 'people', 'law', 'fair', 'candour', 'men', 'arms', 'army', 'lines', 'stake', 'recog', 'farms', 'towns', 'trade', 'schools', 'trust', 'party'].map((k) => `${k} ${mean(rows.map((h) => h.stats[k])).toFixed(0)}`).join('  ') : '–'; };
    for (const [y, m] of [[1936, 7], [1938, 7], [1939, 7], [1939, 9], [1940, 5]]) console.log(`          ${y}-${m}: ${at(y * 12 + m - 1)}`);
    console.log(`          projects ${Object.keys(c.scenario.projects).map((id) => `${id} ${mean(all.map((s) => s.projects[id] ?? 0)).toFixed(1)}`).join('  ')}`);
  }
}
