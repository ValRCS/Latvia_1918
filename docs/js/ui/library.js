// The content of each chapter: as the game has it today, or with the rules that a saved campaign brought along.
import { loadContent } from '../engine/content.js';
import { faults } from '../engine/check.js';
import * as war from '../engine/dsl.js';
import * as republic from '../engine/republic/lang.js';
import * as thirties from '../engine/thirties/lang.js';
import * as Save from './save.js';

const LANGUAGE = { 1918: war, 1920: republic, 1934: thirties };
const today = {};
const older = new Map();

export async function content(id) {
  if (!today[id]) { today[id] = await loadContent(id); Save.meet(today[id].ruleset, today[id].print); }
  return today[id];
}

/** What a campaign is played with. Rules that are missing or damaged are replaced by those of the day. */
export async function contentOf(s) {
  const id = Save.chapterOf(s); const now = await content(id);
  if (!s.rules || s.rules === now.print) return now;
  if (!older.has(s.rules)) {
    const kept = Save.ruleset(s.rules); let c = null;
    if (kept) try { c = await loadContent(id, kept); if (faults(c, LANGUAGE[id]).length) c = null; } catch { c = null; }
    older.set(s.rules, c);
  }
  return older.get(s.rules) ?? now;
}
