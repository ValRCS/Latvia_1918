// Local saves. One autosave slot for each chapter in this browser, plus export and import as a file.
import { SAVE_VERSION } from '../engine/turn.js';
import { validResult } from '../engine/chapters.js';
import { validate as validate1920 } from '../engine/republic/validate.js';

const KEYS = { 1918: 'latvia1918.save', 1920: 'latvia1920.save' };
export const chapterOf = (s) => (s?.chapter === '1920' ? '1920' : '1918');
const RESULTS = 'latvia1918.results';
const KEEP = 5;
export let storageWorks = true;

export function store(s) {
  try { localStorage.setItem(KEYS[chapterOf(s)], JSON.stringify(s)); storageWorks = true; } catch { storageWorks = false; }
  return storageWorks;
}
export function load(chapter = '1918') {
  try { const s = validate(JSON.parse(localStorage.getItem(KEYS[chapter]))); return s && chapterOf(s) === chapter ? s : null; } catch { return null; }
}
export function clear(chapter) { try { localStorage.removeItem(KEYS[chapter]); } catch { /* nothing to clear */ } }

/** Which chapter was open last. */
export function lastChapter(id) {
  try { if (id) localStorage.setItem('latvia.chapter', id); return localStorage.getItem('latvia.chapter'); } catch { return null; }
}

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
  if (chapterOf(s) === '1920') return validate1920(s);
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
  a.download = s.over ? `latvia-${chapterOf(s)}-finished-${s.over.score}-points.json` : `latvia-${chapterOf(s)}-turn-${s.turn}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function importFile(file) {
  if (file.size > 2_000_000) return null;
  try { return validate(JSON.parse(await file.text())); } catch { return null; }
}
