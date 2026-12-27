// The content of each chapter: as the game has it today, or with the rules that a saved campaign brought along. In the language of the moment.
import { loadContent } from '../engine/content.js';
import { faults } from '../engine/check.js';
import { language } from '../engine/language.js';
import { retell } from '../engine/replay.js';
import * as war from '../engine/dsl.js';
import * as republic from '../engine/republic/lang.js';
import * as thirties from '../engine/thirties/lang.js';
import * as Save from './save.js';

const LANGUAGE = { 1918: war, 1920: republic, 1934: thirties };
const today = {};
const older = new Map();

export async function content(id) {
  const key = `${language()}/${id}`;
  if (!today[key]) { today[key] = await loadContent(id, null, language()); Save.meet(today[key].ruleset, today[key].print); }
  return today[key];
}

/** A chapter with the rules of that print, or null if they are missing or damaged. */
async function withRules(id, print) {
  const now = await content(id);
  if (!print || print === now.print) return now;
  const key = `${language()}/${print}`;
  if (!older.has(key)) {
    const kept = Save.ruleset(print); let c = null;
    if (kept) try { c = await loadContent(id, kept, language()); if (faults(c, LANGUAGE[id]).length) c = null; } catch { c = null; }
    older.set(key, c);
  }
  return older.get(key);
}
/** What a campaign is played with. Rules that cannot be had are replaced by those of the day. */
export const contentOf = async (s) => (await withRules(Save.chapterOf(s), s.rules)) ?? content(Save.chapterOf(s));

/** A campaign in the language of the moment: see retell() in replay.js. Null if it has to stay as it is. */
export async function inThisLanguage(s) {
  const all = new Map();
  for (const print of Save.rulesUsed(s)) { const c = await withRules(Save.chapterOf(s), print); if (!c) return null; all.set(print, c); }
  return retell(s, (print) => all.get(print));
}
