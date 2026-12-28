// The score is counted on 14 May 1934, before the last choice, so that neither answer is the one that pays.
import { clamp, heldBy } from './lang.js';
import { monthKey } from '../calendar.js';
import { tr } from '../language.js';
import { finishedWorks } from './works.js';

const part = (x, most, lo = 25, hi = 88) => Math.round(clamp((x - lo) / (hi - lo), 0, 1) * most);

export function tally(s, c) {
  const st = s.stats;
  const P = c.scenario.projects;
  const done = Object.entries(P).filter(([id, p]) => (s.projects[id] ?? 0) >= p.steps).length;
  const works = finishedWorks(s, c); const W = c.scenario.score ?? { project: 1.15, first: 0.95, second: 0 };
  const held = heldBy(s, 'LV').length;
  const rows = [
    [tr('score.farms'), part(st.farms, 11), 11],
    [tr('score.schools'), part(st.schools, 11), 11],
    [tr('score.townsAndWork'), part(st.towns, 9, 20, 75), 9],
    [tr('score.tradeAndMoney'), part(st.trade, 6, 15, 70) + Math.round(clamp(st.money, 0, 6) * 0.5), 9],
    [tr('score.thingsBuiltAndFinished'), Math.min(16, Math.round(done * W.project + works.first * W.first + works.second * W.second)), 16],
    [tr('score.standingAbroad'), part(st.recog, 8), 8],
    [tr('score.minoritiesTreatedFairly'), part(st.fair, 8), 8],
    [tr('score.healthOfParliament'), part(st.trust, 11, 20, 80), 11],
    [tr('score.territory'), Math.round((held / 5) * 8) + (s.flags.regained ? 2 : 0), 10],
    [tr('score.yourParty'), Math.round(clamp(st.party / (c.scenario.elections[3].base[s.bloc] * 1.5), 0, 1) * 7), 7],
  ];
  return { rows, total: Math.min(100, rows.reduce((a, r) => a + r[1], 0)) };
}

export function finalReport(s, c, kind) {
  const sc = s.score ?? tally(s, c);
  const id = kind === 'final' ? s.flags.place : kind;
  const lost = kind !== 'final';
  const rank = [...c.endings.ranks].reverse().find((r) => sc.total >= r.min) ?? c.endings.ranks[0];
  return { id, lost, regime: s.flags.regime ?? null, ...c.endings.kinds[id], score: sc.total, rows: sc.rows, rank: lost ? c.endings.lostRank : rank, history: c.endings.history, office: s.office };
}

/** What chapter 3 will need to know. */
export function resultOf1920(s) {
  const round = (x) => Math.round(x * 10) / 10;
  return {
    kind: 'latvia-result', v: 1, chapter: '1920', source: 'played', campaign: s.seed, date: monthKey(s.history.at(-1).t),
    party: s.party, leader: s.leader, office: s.office, regime: s.flags.regime ?? null, place: s.flags.place ?? null,
    regions: Object.fromEntries(Object.entries(s.regions).map(([k, r]) => [k, { owner: r.owner, works: r.works }])),
    stats: Object.fromEntries(Object.entries(s.stats).map(([k, v]) => [k, round(v)])),
    rel: Object.fromEntries(Object.entries(s.rel).map(([k, v]) => [k, Math.round(v)])),
    seats: Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, b.seats])), moods: Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, Math.round(b.mood)])),
    projects: { ...s.projects }, choices: { ...s.done },
    treaties: { peace: !!s.flags.treaty, alliance: !!s.flags.alliance, soviet: !!s.flags.sovietTrade, pact: !!s.flags.pact, bases: !!s.flags.bases, parity: !!s.flags.parity, ...(s.flags['did_ee-alliance'] ? { renewed: true } : {}) },
    debt: s.flags.debt ?? 0, thunder: s.flags.thunder ?? 0, loyal: Math.round(s.flags.loyal ?? 0), regained: s.flags.regained ?? null,
    from: s.from, score: s.over?.score ?? null,
  };
}
