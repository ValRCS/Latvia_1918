// Writes the campaigns that tests/golden.test.mjs plays again at every test: ten of each chapter, with the rules they were
// played by. They stay as they are when content changes. Only a change of the engine itself needs new ones, together with a
// higher ENGINE in docs/js/engine/begun.js:  node tools/golden.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readContent } from './content-node.mjs';
import { ENGINE } from '../docs/js/engine/begun.js';
import { facts } from '../docs/js/engine/replay.js';
import { playCampaign as war } from './bots.mjs';
import { playCampaign as peace, history } from './bots-1920.mjs';
import { playCampaign as last, PLANS } from './bots-1934.mjs';

const PARTIES = ['lzs', 'dem', 'lsdsp'];
const plans = Object.keys(PLANS);
const play = {
  1918: (c, i) => war(c, { party: PARTIES[i % 3], bot: ['sensible', 'random'][i % 2], seed: 500 + i }),
  1920: (c, i) => peace(c, { party: PARTIES[i % 3], bot: ['sensible', 'random', 'history'][i % 3], seed: 500 + i, from: i % 4 ? null : history(c, PARTIES[i % 3], { regions: { ...c.start.regions, latgale: 'RED' } }) }),
  1934: (c, i) => last(c, { way: i % 2 ? 'leader' : 'saeima', party: i % 2 ? 'lzs' : PARTIES[i % 3], bot: i % 3 ? plans[i % plans.length] : 'random', seed: 500 + i }),
};
const out = { engine: ENGINE, rules: {}, campaigns: [] };
for (const id of ['1918', '1920', '1934']) {
  const c = readContent(id);
  out.rules[c.print] = c.ruleset;
  for (let i = 0; i < 10; i++) {
    const s = JSON.parse(JSON.stringify(play[id](c, i)));
    out.campaigns.push({ chapter: id, seed: s.seed, turn: s.turn, phase: s.phase, begun: s.begun, log: s.log, facts: facts(s) });
  }
}
mkdirSync(new URL('../tests/golden/', import.meta.url), { recursive: true });
const file = new URL(`../tests/golden/engine-${ENGINE}.json.gz`, import.meta.url);
writeFileSync(file, gzipSync(JSON.stringify(out), { level: 9 }));
console.log(`${out.campaigns.length} campaigns, engine ${ENGINE}`);
