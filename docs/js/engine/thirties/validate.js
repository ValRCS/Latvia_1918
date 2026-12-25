// Accept only a chapter 3 save that this version can continue.
import { PILLARS, STATS } from './lang.js';
import { CHAIRS, KINDS } from './regime.js';

const BLOCS = ['red', 'left', 'latgale', 'minor', 'centre', 'small', 'farmers', 'right'];
const REGIONS = ['kurzeme', 'zemgale', 'riga', 'vidzeme', 'latgale'];
const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export function validate(s) {
  if (!isObject(s) || s.v !== 1 || s.chapter !== '1934' || !['leader', 'saeima'].includes(s.way)) return null;
  if (!['t', 'span', 'turn', 'ap', 'rng', 'callup'].every((k) => Number.isFinite(s[k]))) return null;
  if (!['talks', 'budget', 'event', 'act', 'paper', 'over'].includes(s.phase)) return null;
  if (!['pm', 'minister', 'opposition'].includes(s.office) || !['lzs', 'dem', 'lsdsp'].includes(s.party)) return null;
  for (const k of ['stats', 'rel', 'regions', 'pillars', 'blocs', 'projects', 'budget', 'flags', 'done', 'cool', 'leanings', 'extra', 'told', 'from']) if (!isObject(s[k])) return null;
  for (const k of ['queue', 'notes', 'history', 'log', 'marks', 'orders', 'inspected']) if (!Array.isArray(s[k])) return null;
  if (!Object.keys(STATS).every((k) => Number.isFinite(s.stats[k]))) return null;
  if (!REGIONS.every((r) => typeof s.regions[r]?.owner === 'string' && Number.isFinite(s.regions[r]?.works))) return null;
  if (s.way === 'leader') {
    if (s.phase === 'talks') return null; // nobody to talk to
    if (!PILLARS.every((p) => Number.isFinite(s.pillars[p]?.mood))) return null;
    if (!isObject(s.chairs) || !CHAIRS.every((id) => KINDS.includes(s.chairs[id]?.kind) && typeof s.chairs[id]?.name === 'string')) return null;
  } else {
    if (!isObject(s.chamber) || !BLOCS.every((b) => Number.isFinite(s.blocs[b]?.seats) && Number.isFinite(s.blocs[b]?.mood))) return null;
    if (!Number.isFinite(s.pillars.army?.mood)) return null;
    if (s.phase === 'talks' ? !isObject(s.talks) : s.phase !== 'over' && !isObject(s.cabinet)) return null;
  }
  return s;
}
