// Local saves. One autosave slot for each chapter in this browser, plus export and import as a file.
import { SAVE_VERSION } from '../engine/turn.js';
import { BUILD } from '../engine/version.js';
import { hashSeed } from '../engine/rng.js';
import { label, monthKey } from '../engine/calendar.js';
import { validResult } from '../engine/chapters.js';
import { validate as validate1920 } from '../engine/republic/validate.js';
import { validate as validate1934 } from '../engine/thirties/validate.js';
import { officeName, story } from './story.js';

const KEYS = { 1918: 'latvia1918.save', 1920: 'latvia1920.save', 1934: 'latvia1934.save' };
export const chapterOf = (s) => (['1920', '1934'].includes(s?.chapter) ? s.chapter : '1918');
const RESULTS = { 1918: 'latvia1918.results', 1920: 'latvia1920.results' };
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

// ------------------------------------------------------------ the campaign before this one

const aside = (chapter) => `latvia${chapter}.before`;
/** Has anything been decided in it? */
export const begun = (s) => !!s && (s.turn > 1 || (s.log?.length ?? 0) > 0);
/** The campaign that the present one of a chapter took the place of, if there is one. */
export function before(chapter) {
  try { const s = validate(JSON.parse(localStorage.getItem(aside(chapter)))); return s && chapterOf(s) === chapter ? s : null; } catch { return null; }
}
/** Keeps the campaign of a chapter before something else takes its place. A finished one never pushes out an unfinished one. */
export function setAside(chapter, s = load(chapter)) {
  if (!begun(s)) return false;
  const old = before(chapter);
  if (s.over && old && !old.over) return false;
  try { localStorage.setItem(aside(chapter), JSON.stringify(s)); return true; } catch { return false; }
}
/** The two change places, so that nothing is lost by changing one’s mind. Returns the campaign to go on with. */
export function bringBack(chapter) {
  const s = before(chapter); const now = load(chapter);
  if (!s) return null;
  try { if (begun(now)) localStorage.setItem(aside(chapter), JSON.stringify(now)); else localStorage.removeItem(aside(chapter)); } catch { return null; }
  store(s);
  return s;
}

/** Which chapter was open last. */
export function lastChapter(id) {
  try { if (id) localStorage.setItem('latvia.chapter', id); return localStorage.getItem('latvia.chapter'); } catch { return null; }
}

/** Finished campaigns of a chapter that may go on to the next one, newest first. */
export function results(chapter = '1918') {
  try { return (JSON.parse(localStorage.getItem(RESULTS[chapter])) ?? []).map(validResult).filter((r) => r?.chapter === chapter); } catch { return []; }
}
export function keepResult(r) {
  const rest = results(r.chapter).filter((x) => x.campaign !== r.campaign);
  try { localStorage.setItem(RESULTS[r.chapter], JSON.stringify([r, ...rest].slice(0, KEEP))); return true; } catch { return false; }
}

/** Accept only a save that this version can continue. */
export function validate(s) {
  if (chapterOf(s) === '1920') return validate1920(s);
  if (chapterOf(s) === '1934') return validate1934(s);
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

// ------------------------------------------------------------ files

/** JSON that a person can read and edit: whatever fits on a line stays on one. */
export function pretty(x, pad = '', lead = 0) {
  const inline = (v) => (Array.isArray(v) ? `[${v.map(inline).join(', ')}]` : v && typeof v === 'object' ? (Object.keys(v).length ? `{ ${Object.entries(v).filter(([, y]) => y !== undefined).map(([k, y]) => `${JSON.stringify(k)}: ${inline(y)}`).join(', ')} }` : '{}') : JSON.stringify(v) ?? 'null');
  const one = inline(x);
  if (x === null || typeof x !== 'object' || one.length + pad.length + lead <= 130) return one;
  const next = `${pad}  `;
  const rows = Array.isArray(x) ? x.map((v) => next + pretty(v, next)) : Object.entries(x).filter(([, v]) => v !== undefined).map(([k, v]) => `${next}${JSON.stringify(k)}: ${pretty(v, next, k.length + 4)}`);
  return `${Array.isArray(x) ? '[' : '{'}\n${rows.join(',\n')}\n${pad}${Array.isArray(x) ? ']' : '}'}`;
}

/** The whole campaign as text: a summary and its story for people, then the state for the game. */
export function fileText(s, c, now = new Date()) {
  return `${pretty({
    file: 'Latvia 1918–1940: a saved campaign',
    use: 'Open the game on any computer, choose “Load a file” and pick this file. The game reads back only “state”. The rest is for people.',
    about: {
      saved: `${now.toLocaleString('sv-SE')}, ${Intl.DateTimeFormat().resolvedOptions().timeZone}`, game: BUILD, begunIn: s.build ?? null,
      chapter: `${c.chapter.title}, ${c.chapter.years}`, player: s.way === 'leader' ? s.leader : `${s.leader}, ${c.scenario.parties[s.party].name}`,
      ...(s.over ? { ended: s.over.title, score: s.over.score } : { date: label(s.t, s.span), turn: s.turn, position: officeName(s, c) }),
    },
    story: story(s, c),
    state: s,
  })}\n`;
}
export const fileName = (s) => `latvia-chapter-${Object.keys(KEYS).indexOf(chapterOf(s)) + 1}-${s.over ? `finished-${s.over.score}-points` : `${monthKey(s.t)}-turn-${s.turn}`}.json`;

// ------------------------------------------------------------ which campaign, and how far

const print = (x) => hashSeed(JSON.stringify(x)).toString(36);
/** Which campaign this is, the same on every computer. */
export const campaignId = (s) => `${chapterOf(s)}-${print(s.seed)}`;
/** How far it has got: the number of decisions, and a fingerprint of them. */
export const trail = (s, n = s.log?.length ?? 0) => `${n}-${print((s.log ?? []).slice(0, n))}`;
/** Does this campaign go on from the one with that id and trail? Then nothing in that one would be lost with it. */
export function goesOnFrom(s, id, mark) {
  const n = Number.parseInt(mark, 10);
  return campaignId(s) === id && n <= (s.log?.length ?? 0) && trail(s, n) === mark;
}

export const reached = (s) => (s.over ? `Finished with ${s.over.score} points` : label(s.t, s.span));

/** What Google Drive is told about a campaign, so that a list can be shown without opening the files. */
export function card(s, c) {
  const who = s.way === 'leader' ? s.leader : `${s.leader}, ${c.scenario.parties[s.party].abbr}`; // in the chair there are no parties
  const when = reached(s);
  const plain = s.leader.replace(/[\\/:*?"<>|]/g, ' ').trim();
  return {
    name: `Latvia ${c.chapter.years}, ${plain}, ${s.over ? 'finished' : `${monthKey(s.t)}, turn ${s.turn}`}.json`,
    description: `${who}. ${when}${s.over ? '' : `, turn ${s.turn}. ${officeName(s, c)}`}. A saved campaign of the game Latvia 1918–1940.`,
    about: { campaign: campaignId(s), trail: trail(s), turn: s.turn, over: s.over ? 1 : 0, who, when, years: c.chapter.years },
  };
}

/** Reads a campaign from a file, in the present form or as versions before 0.3.1 wrote it. */
export function readText(text) {
  try { const x = JSON.parse(text); return validate(x?.state && x.file ? x.state : x); } catch { return null; }
}

export function exportFile(s, c) {
  const blob = new Blob([fileText(s, c)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName(s);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
export async function importFile(file) {
  if (file.size > 5_000_000) return null;
  return readText(await file.text());
}
