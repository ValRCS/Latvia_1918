// Two results, told separately: what became of Latvia, and what became of you. And how you behaved, which is a third thing.
import { clamp, test, unity } from './lang.js';
import { ceded } from './peace.js';
import { dress } from '../wording.js';
import { label } from '../calendar.js';

const part = (x, most, lo = 25, hi = 85) => Math.round(clamp((x - lo) / (hi - lo), 0, 1) * most);

/** held and again: with a war and a peace of one's own behind it, still free, or taken in the end. */
export function latviaFate(s) {
  const F = s.flags;
  if (F.peace && !F.summer && F.fallen === 'late') return 'again';
  if (F.peace && !F.summer && !F.fallen && !F.client) return 'held';
  return land(s);
}
/** What is left of the country, however it came to that. The score goes by this. */
function land(s) {
  const F = s.flags;
  if (F.fallen) return F.fallen;
  if (F.client) return 'client';
  if (F.guests) return 'guests';
  return Object.entries(s.from.regions).some(([r, had]) => had && s.regions[r].owner !== 'LV') ? 'smaller' : 'whole';
}
export const FREE = ['whole', 'smaller', 'guests', 'held'];
export function yourFate(s) { return s.flags.fate ?? (s.office === 'opposition' ? 'voted' : 'office'); }

/** Steadfast, dignified, silent, convenient or comfortable. */
export function conduct(s, c) {
  const R = c.rules.conduct; const f = yourFate(s); const h = s.flags.honour ?? 0;
  if (f === 'suitcase') return 'comfortable';
  if (f === 'desk') return 'convenient';
  return h >= R.steadfast ? 'steadfast' : h >= R.dignified ? 'dignified' : 'silent';
}

export function tally(s, c) {
  const R = c.rules.score; const st = s.stats; const F = s.flags;
  const fate = latviaFate(s);
  const P = c.scenario.projects;
  const done = Object.entries(P).filter(([id, p]) => p.counts !== false && (s.projects[id] ?? 0) >= p.steps).length;
  const works = Object.values(s.regions).filter((r) => r.works >= 3).length;
  const built = part(st.farms, 3) + part(st.schools, 3) + part(st.towns, 3) + part(st.trade, 2, 20, 70) + Math.min(4, Math.round(done * 0.8 + works * 0.5));
  const lives = clamp(20 - Math.round(Math.min(14, (F.dead ?? 0) * 0.75)) - (F.kept ? 3 : 0) - (F.shot ? 4 : 0) - (['quiet', 'protest', 'conquered', 'late', 'again'].includes(fate) ? 5 : 0), 0, 20);
  const law = Math.min(15, part(st.law, 7, 15, 75) + (F.protested ? 3 : 0) + (F.powers ? 2 : 0) + (F.gold === 'safe' ? 1 : 0) + (F.ships ? 1 : 0) + ((s.projects.suitcase ?? 0) >= 3 ? 1 : 0));
  const h = conduct(s, c);
  const truth = s.way === 'saeima' ? 3 + (F.told ? 2 : 0) : part(st.candour, 3, 20, 75) + (F.told ? 2 : 0);
  const rows = [
    ['independence', R.independence[land(s)] ?? (land(s) === 'conquered' ? R.weeks?.[F.weeks] : 0) ?? 0, 30], ['lives', lives, 20], ['law', law, 15], ['built', built, 15],
    ['conduct', { steadfast: 10, dignified: 7, silent: 3, convenient: 0, comfortable: 0 }[h], 10], ['fair', part(st.fair, 5, 20, 65), 5], ['truth', Math.min(5, truth), 5],
  ];
  return { rows, total: Math.min(100, rows.reduce((a, r) => a + r[1], 0)) };
}

/** One sentence on the war, if there was one. */
function warStory(s, c) {
  const F = s.flags; const say = (k, map) => c.say(`engine.war.${k}`, map);
  const names = (list) => [...list].reverse().map((r) => c.regions[r].name).join(` ${say('and')} `);
  if (F.summer && !F.peace) return say(`summer${F.weeks ?? 0}`);
  if (F.peace) { const gone = names(ceded(s)); return `${say(F.summer ? 'summerPeace' : 'peace')} ${say(gone ? (F.guests ? 'both' : 'land') : F.guests ? 'lease' : 'nothing', { region: gone })}`; }
  if (F.fallen === 'conquered' && F.june !== 'come') return say('lost', { when: label(s.history.at(-1).t, s.history.at(-1).span) });
  if (F.june === 'come' && F.fallen === 'conquered') return say('broken');
  if (F.june === 'come' && !F.fallen && s.done.june_held) return say('stood');
  return null;
}

export function finalReport(s, c) {
  const worded = (x) => dress(x, (v) => test(s, v.if));
  const E = c.endings;
  const latvia = latviaFate(s); const you = yourFate(s); const how = conduct(s, c);
  const { rows, total } = tally(s, c);
  const pair = worded(E.pairs[`${latvia}:${you}`]);
  const rank = [...E.ranks].reverse().find((r) => total >= r.min) ?? E.ranks[0];
  return {
    id: `${latvia}:${you}`, latvia, you, conduct: how, free: FREE.includes(latvia), lost: !FREE.includes(latvia), out: ['voted', 'door'].includes(s.flags.out),
    title: pair?.title ?? E.latvia[latvia].title, texts: [worded(E.latvia[latvia]).text, pair?.text ?? worded(E.you[you]).text], fate: E.you[you].title, how: E.conduct[how],
    score: total, rows, history: E.history, rank: { title: rank.title, text: rank.text }, war: warStory(s, c), unity: Math.round(unity(s)), dead: s.flags.dead ?? 0,
  };
}
