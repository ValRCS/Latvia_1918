// Accept only a chapter 2 save that this version can continue.
import { STATS } from './lang.js';

const BLOCS = ['red', 'left', 'latgale', 'minor', 'centre', 'small', 'farmers', 'right'];
const REGIONS = ['kurzeme', 'zemgale', 'riga', 'vidzeme', 'latgale'];
const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export function validate(s) {
  if (!isObject(s) || s.v !== 1 || s.chapter !== '1920') return null;
  if (!['t', 'span', 'turn', 'ap', 'rng'].every((k) => Number.isFinite(s[k]))) return null;
  if (!['talks', 'budget', 'event', 'act', 'paper', 'over'].includes(s.phase)) return null;
  if (!['pm', 'minister', 'opposition'].includes(s.office) || !['lzs', 'dem', 'lsdsp'].includes(s.party) || !BLOCS.includes(s.bloc)) return null;
  for (const k of ['stats', 'rel', 'regions', 'blocs', 'chamber', 'projects', 'budget', 'flags', 'done', 'cool', 'leanings', 'extra']) if (!isObject(s[k])) return null;
  for (const k of ['queue', 'notes', 'history', 'log', 'marks']) if (!Array.isArray(s[k])) return null;
  if (!Object.keys(STATS).every((k) => Number.isFinite(s.stats[k]))) return null;
  if (!BLOCS.every((b) => Number.isFinite(s.blocs[b]?.seats) && Number.isFinite(s.blocs[b]?.mood))) return null;
  if (!REGIONS.every((r) => typeof s.regions[r]?.owner === 'string' && Number.isFinite(s.regions[r]?.works))) return null;
  if (s.phase === 'talks' ? !isObject(s.talks) : s.phase !== 'over' && !isObject(s.cabinet)) return null;
  if (s.office !== 'opposition' && s.phase !== 'talks' && !isObject(s.cabinet)) return null;
  return s;
}
