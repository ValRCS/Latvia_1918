// The choice of language: what this browser has chosen, the switch in the corner, and the words that stand in index.html itself.
import { h, svg } from './dom.js';
import { LANGUAGES, language, speak, tr } from '../engine/language.js';
import { loadCommon } from '../engine/content.js';

const KEPT = 'latvia.language';
const kept = (code) => { try { if (code) localStorage.setItem(KEPT, code); return localStorage.getItem(KEPT); } catch { return null; } };

/** ?lang= in the address, or what was chosen before, or Latvian for whoever has it among the languages of the browser, or English. */
export function preferred(address = globalThis.location?.search ?? '', before = kept(), browser = globalThis.navigator?.languages ?? []) {
  const asked = new URLSearchParams(address).get('lang');
  return [asked, before, browser.some((x) => /^lv\b/i.test(x)) ? 'lv' : 'en'].find((x) => LANGUAGES.includes(x));
}

/** From now on everything is said in this language. */
export async function use(code) {
  speak(code, await loadCommon(code));
  document.documentElement.lang = code;
  for (const n of document.querySelectorAll('[data-words]')) if (!n.dataset.save) n.textContent = tr(n.dataset.words);
  for (const n of document.querySelectorAll('[data-label]')) n.setAttribute('aria-label', tr(n.dataset.label));
  document.querySelector('meta[name="description"]')?.setAttribute('content', tr('page.description'));
}
export const remember = (code) => kept(code);

/** Whoever came by an address with ?lang= has chosen by it. It leaves the address, or it would overrule the switch when the page is loaded again. */
export function settle() {
  const at = new URL(location.href); if (!at.searchParams.has('lang')) return;
  kept(language()); at.searchParams.delete('lang'); history.replaceState(null, '', at);
}

/** Drawn here, because the flags among the letters of a computer are missing on Windows. */
const FLAG = {
  lv: () => [svg('rect', { width: 24, height: 14, fill: '#9d2235' }), svg('rect', { y: 5.6, width: 24, height: 2.8, fill: '#fff' })],
  en: () => [svg('rect', { width: 24, height: 14, fill: '#1f2f6b' }), svg('path', { d: 'M0 0L24 14M24 0L0 14', stroke: '#fff', 'stroke-width': 3 }), svg('path', { d: 'M0 0L24 14M24 0L0 14', stroke: '#c22d3a', 'stroke-width': 1.1 }),
    svg('path', { d: 'M12 0V14M0 7H24', stroke: '#fff', 'stroke-width': 4.6 }), svg('path', { d: 'M12 0V14M0 7H24', stroke: '#c22d3a', 'stroke-width': 2.6 })],
};
const flag = (code) => svg('svg', { viewBox: '0 0 24 14', class: 'flag-of', 'aria-hidden': 'true' }, FLAG[code]());

/** Both languages, the present one lit. On a telephone only the other one is shown. afloat: above an open sheet, where the header cannot be reached. */
export const languageSwitch = (to, afloat = false) => h('div', { class: `tongues ${afloat ? 'afloat' : ''}`, role: 'group', 'aria-label': tr('page.switch') }, ['lv', 'en'].map((code) => h('button', {
  type: 'button', lang: code, 'data-language': code, 'aria-pressed': String(code === language()), title: `${tr(`page.to.${code}`)} (${tr('page.key')})`, 'aria-label': { lv: 'Latviešu', en: 'English' }[code], onclick: () => to(code) }, flag(code), h('span', { 'aria-hidden': 'true' }, code.toUpperCase()))));
export const otherLanguage = () => LANGUAGES.find((x) => x !== language());
