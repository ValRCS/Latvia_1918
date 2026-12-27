// Loads the game content from disk, for tests and tools. English is spoken from the start; use speakNode() for another language.
import { readFileSync } from 'node:fs';
import { assemble, filesFor } from '../docs/js/engine/content.js';
import { overlay } from '../docs/js/engine/wording.js';
import { language as spoken, speak } from '../docs/js/engine/language.js';

export const readData = (path) => JSON.parse(readFileSync(new URL(`../docs/data/${path}`, import.meta.url), 'utf8'));
export const common = (language) => (language === 'en' ? readData('lang/en/common.json') : overlay(readData('lang/en/common.json'), readData(`lang/${language}/common.json`)));
export const speakNode = (language) => speak(language, common(language));
speakNode('en');

const raw = (chapter, language) => {
  const get = (code) => Object.fromEntries(filesFor(chapter, code).map(([name, path]) => [name, readData(path)]));
  const en = get('en'); if (language === 'en') return en;
  const own = get(language);
  return Object.fromEntries(Object.entries(en).map(([name, x]) => [name, name.startsWith('lang.') ? overlay(x, own[name]) : x]));
};
/** kept: the rules of a saved campaign, if not the present ones. In the language that is spoken at the moment, unless another one is asked for. */
export const readContent = (chapter = '1918', kept = null, language = spoken()) => assemble(raw(chapter, language), chapter, kept);
