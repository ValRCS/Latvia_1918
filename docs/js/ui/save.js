// Local saves. One autosave slot in this browser, plus export and import as a file.
import { SAVE_VERSION } from '../engine/turn.js';
import { validResult } from '../engine/chapters.js';

const KEY = 'latvia1918.save';
const RESULTS = 'latvia1918.results';
const KEEP = 5;
export let storageWorks = true;

export function store(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); storageWorks = true; } catch { storageWorks = false; }
  return storageWorks;
}
export function load() {
  try { return validate(JSON.parse(localStorage.getItem(KEY))); } catch { return null; }
}
export function clear() { try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ } }

/** Finished campaigns that may go on to the next chapter, newest first. */
export function results() {
  try { return (JSON.parse(localStorage.getItem(RESULTS)) ?? []).map(validResult).filter(Boolean); } catch { return []; }
}
export function keepResult(r) {
  const rest = results().filter((x) => x.campaign !== r.campaign);
  try { localStorage.setItem(RESULTS, JSON.stringify([r, ...rest].slice(0, KEEP))); return true; } catch { return false; }
}

/** Accept only a save that this version can continue. */
export function validate(s) {
  if (!s || typeof s !== 'object' || s.v !== SAVE_VERSION) return null;
  const nums = ['t', 'span', 'turn', 'ap', 'rng'];
  if (!nums.every((k) => Number.isFinite(s[k]))) return null;
  if (!['event', 'act', 'paper', 'over'].includes(s.phase)) return null;
  if (!['pm', 'opposition'].includes(s.office)) return null;
  if (!['lzs', 'dem', 'lsdsp'].includes(s.party)) return null;
  for (const k of ['stats', 'rel', 'forces', 'regions', 'flags', 'done', 'cool', 'orders', 'leanings']) if (!s[k] || typeof s[k] !== 'object') return null;
  for (const k of ['queue', 'plan', 'notes', 'history']) if (!Array.isArray(s[k])) return null;
  if (!['men', 'arms', 'morale', 'treasury', 'food', 'people', 'conf', 'party', 'recog'].every((k) => Number.isFinite(s.stats[k]))) return null;
  if (!['kurzeme', 'zemgale', 'riga', 'vidzeme', 'latgale'].every((k) => typeof s.regions[k]?.owner === 'string')) return null;
  return s;
}

export function exportFile(s) {
  const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = s.over ? `latvia-1918-finished-${s.over.score}-points.json` : `latvia-1918-turn-${s.turn}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function importFile(file) {
  if (file.size > 2_000_000) return null;
  try { return validate(JSON.parse(await file.text())); } catch { return null; }
}
