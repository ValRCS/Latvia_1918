// How much of a campaign is new the second time? Prints, for every chapter: dispatches in a campaign and in a turn, how many of them come again in the next campaign,
// the same for the small stories of the newspaper, and how many numbers have no voice from elsewhere.
//   node tools/repeats.mjs [campaigns]
import { fileURLToPath } from 'node:url';
import { readContent } from './content-node.mjs';
import * as War from './bots.mjs';
import * as Peace from './bots-1920.mjs';
import * as Last from './bots-1934.mjs';

const PARTIES = ['lzs', 'dem', 'lsdsp'];
/** The two campaigns of a pair are played by the same person: the same party, the same way. */
const WAYS = {
  1918: (c, i) => War.playCampaign(c, { party: PARTIES[(i >> 1) % 3], seed: i + 1, bot: 'sensible' }),
  1920: (c, i) => Peace.playCampaign(c, { party: PARTIES[(i >> 1) % 3], seed: i + 1, bot: 'sensible' }),
  1934: (c, i) => Last.playCampaign(c, { way: i & 2 ? 'saeima' : 'leader', party: i & 2 ? PARTIES[(i >> 2) % 3] : 'lzs', seed: i + 1, bot: 'mixed' }),
};
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
/** The share of the first campaign's list that is in the second one's too. */
const again = (sets) => mean(sets.flatMap((a, i) => (i % 2 || !a.size ? [] : [[...a].filter((x) => sets[i + 1].has(x)).length / a.size])));

export function repeats(chapter, campaigns = 60) {
  const c = readContent(chapter);
  const events = []; const stories = []; const turns = []; const perTurn = []; let numbers = 0; let silent = 0;
  const local = new Set(c.news.local.map((x) => x.head));
  for (let i = 0; i < campaigns; i++) {
    const s = WAYS[chapter](c, i);
    const met = s.log.filter((l) => l.do === 'decide' || l.do === 'respond').map((l) => l.event);
    events.push(new Set(met)); turns.push(s.history.length); perTurn.push(met.length / s.history.length);
    stories.push(new Set(s.papers.flatMap((p) => [p.lead, ...p.items]).map((x) => x.head).filter((h) => local.has(h))));
    for (const p of s.papers) if (!p.bare) { numbers++; if (!p.voice) silent++; }
  }
  return { chapter, written: c.events.length, seen: mean(events.map((x) => x.size)), turns: mean(turns), perTurn: mean(perTurn), again: again(events), stories: mean(stories.map((x) => x.size)), storiesAgain: again(stories), silent: silent / numbers };
}
const pc = (x) => `${Math.round(100 * x)}%`;
export const inWords = (r) => `Chapter ${r.chapter}: ${r.seen.toFixed(0)} of ${r.written} dispatches in a campaign, ${r.perTurn.toFixed(2)} a turn, ${pc(r.again)} of them again in the next one; ${r.stories.toFixed(0)} small stories, ${pc(r.storiesAgain)} again; ${pc(r.silent)} of the numbers without a voice from elsewhere`;

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const chapter of Object.keys(WAYS)) console.log(inWords(repeats(chapter, Number(process.argv[2] ?? 200))));
