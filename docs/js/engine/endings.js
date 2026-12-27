import { heldBy, clamp } from './dsl.js';
import { tr } from './language.js';

const VALUE = { riga: 16, kurzeme: 9, zemgale: 9, vidzeme: 9, latgale: 9 };

export function score(s) {
  const st = s.stats;
  const land = heldBy(s, 'LV').reduce((a, r) => a + VALUE[r], 0);
  const rows = [
    [tr('score.territoryHeld'), Math.round(land), 52],
    [tr('score.peaceTreatySigned'), Math.round((s.flags.treaty ? 12 : s.flags.armistice ? 4 : 0) * (land / 52)), 12],
    [tr('score.constitutionalAssemblyElected'), s.flags.elected ? 8 : 0, 8],
    [tr('score.standingAbroad'), Math.round(clamp(st.recog, 0, 100) * 0.07), 7],
    [tr('score.publicMood'), Math.round(clamp(st.people, 0, 100) * 0.07), 7],
    [tr('score.yourParty'), Math.round((s.office === 'pm' ? 6 : 0) + clamp(st.party / 60, 0, 1) * 8), 14],
  ];
  return { rows, total: rows.reduce((a, r) => a + r[1], 0) };
}

export function finalReport(s, c, kind) {
  const sc = score(s);
  let id = kind;
  if (kind === 'final') {
    const held = heldBy(s, 'LV').length;
    if (s.flags.treaty && held === 5) id = 'republic';
    else if (s.flags.treaty || s.flags.armistice) id = held >= 3 ? 'amputated' : 'rump';
    else id = held >= 3 ? 'unfinished' : 'rump';
  }
  const lost = ['soviet', 'exile', 'revolution', 'forgotten'].includes(id);
  const rank = [...c.endings.ranks].reverse().find((r) => sc.total >= r.min) ?? c.endings.ranks[0];
  return { id, lost, ...c.endings.kinds[id], score: sc.total, rows: sc.rows, rank: lost ? c.endings.lostRank : rank, history: c.endings.history, office: s.office };
}
