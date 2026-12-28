// Loads and assembles the JSON content. The same code serves the browser and the tests.
// Each chapter has a folder for its rules and one for its wording; the map and the list of chapters are shared by all of them.
import { overlay, speaker } from './wording.js';
import { printOf } from './begun.js';
import { fill } from './language.js';

/** What has both rules and wording. data/<chapter>/ holds the rules, data/lang/<language>/<chapter>/ the wording, in the same shape. */
const BOTH = ['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'endings'];
/** Rules without a word in them, and wording without rules, beyond what every chapter has. */
const MORE = { 1918: { rules: [], words: [] }, 1920: { rules: ['start'], words: [] }, 1934: { rules: ['rules', 'start', 'start-saeima'], words: ['words'] } };
export const RULE_FILES = Object.fromEntries(Object.entries(MORE).map(([chapter, x]) => [chapter, [...BOTH, ...x.rules]]));

/** Every file a chapter needs, as [name, path below data/]. */
export function filesFor(chapter, language = 'en') {
  return [
    ['chapters', 'chapters.json'], ['map', 'map.json'], ['lang.chapters', `lang/${language}/chapters.json`],
    ...RULE_FILES[chapter].map((f) => [f, `${chapter}/${f}.json`]),
    ...[...BOTH, 'archive', ...MORE[chapter].words].map((f) => [`lang.${f}`, `lang/${language}/${chapter}/${f}.json`]),
  ];
}

const bare = (x) => { if (Array.isArray(x) || !x.about) return x; const { about, ...rest } = x; return rest; }; // a remark for whoever edits the file
/** The rules of a chapter, without a word in them, as a campaign takes them along. */
export const rulesetOf = (raw, chapter) => Object.fromEntries(RULE_FILES[chapter].map((f) => [f, bare(raw[f])]));
/** Older rules may speak of something that has no wording any more, and older rules do not know of what has been written since. Both are left out. */
const worded = (parts, kept) => ({
  ...parts,
  scenario: parts.scenario.projects ? { ...parts.scenario, projects: Object.fromEntries(Object.entries(parts.scenario.projects).filter(([, p]) => p.steps)) } : parts.scenario,
  regions: Object.fromEntries(Object.entries(parts.regions).map(([id, { second, ...r }]) => [id, second?.steps ? { ...r, second } : r])),
  events: parts.events.map((e) => ({ ...e, options: e.options.filter((o) => o.label), ...(e.variants ? { variants: e.variants.filter((v) => v.if) } : {}) })).filter((e) => e.title && e.options.length),
  actions: parts.actions.filter((a) => a.label).map((a) => (a.variants ? { ...a, variants: a.variants.filter((v) => v.if) } : a)),
  news: Object.fromEntries(Object.entries(parts.news).map(([k, list]) => [k, Array.isArray(list) && list[0]?.id ? (kept.news[k] ? list.filter((x) => x.head || x.text) : []) : list])),
});

/** Rules and wording, joined. */
const join = (parts) => ({ ...parts, archive: parts['lang.archive'], chapters: overlay(parts.chapters, parts['lang.chapters']), ...Object.fromEntries(BOTH.map((f) => [f, overlay(parts[f], parts[`lang.${f}`])])) });

/** kept: rules that a campaign brought with it, to be used instead of the present ones. */
export function assemble(raw, chapter, kept = null) {
  const parts = kept ? worded(join({ ...raw, ...kept }), kept) : join(raw);
  const ruleset = kept ?? rulesetOf(raw, chapter);
  const { chapters, scenario, regions, countries, actions, events, news, archive, endings, map } = parts;
  const envoys = Object.entries(countries).map(([id, k]) => ({
    id: `${k.code}-envoy`, group: `country:${id}`, office: 'any', cool: scenario.envoyRest ?? 2, ...(k.until ? { to: k.until } : {}),
    ...(k.war === undefined ? {} : { war: k.war }), ...(k.envoyIf ? { if: k.envoyIf, needs: k.envoyNeeds } : {}),
    label: k.envoyLabel ?? fill(scenario.envoy, { capital: k.capital }),
    desc: k.envoy,
    odds: { base: scenario.envoyBase ?? 0.6, mods: [['recog', 0.005, 20], [`rel.${id}`, 0.003, 0]] },
    win: { effects: [[`rel.${id}`, 10], ...(k.envoyBonus ?? [])], result: k.envoyWin },
    lose: { effects: [[`rel.${id}`, 2]], result: k.envoyLose },
    ...(k.variants ? { variants: k.variants.map((v) => ({ id: v.id, if: v.if, label: v.envoyLabel, desc: v.envoy, win: { result: v.envoyWin }, lose: { result: v.envoyLose } })) } : {}),
  }));
  const all = [...envoys, ...actions].map((a) => ({ office: 'pm', ap: 1, ...a }));
  const c = {
    chapters, chapter: chapters.find((x) => x.id === chapter), start: parts.start ?? null, ruleset, print: printOf(ruleset),
    scenario, regions, countries, news, archive, endings, map,
    seats: scenario.seats, sides: scenario.sides,
    actions: all, actionById: Object.fromEntries(all.map((a) => [a.id, a])),
    events, eventById: Object.fromEntries(events.map((e) => [e.id, e])),
  };
  if (!parts['lang.words']) return c; // chapters 1 and 2 keep the wording of their screens in the code
  const names = Object.fromEntries(scenario.names.map((n) => [n.id, n.name]));
  return { ...c, rules: parts.rules, startSaeima: parts['start-saeima'], words: parts['lang.words'], say: speaker(parts['lang.words']), name: (id) => names[id] ?? id };
}

/**
 * All parts of a chapter in one language. read(path): what is in the file, or a promise of it.
 * Every other language is laid over English, so that a sentence that has not been translated yet is English, and never missing.
 */
export async function partsOf(chapter, language, read) {
  const get = async (code) => Object.fromEntries(await Promise.all(filesFor(chapter, code).map(async ([name, path]) => [name, await read(path)])));
  if (language === 'en') return get('en');
  const [en, own] = await Promise.all([get('en'), get(language)]);
  return Object.fromEntries(Object.entries(en).map(([name, x]) => [name, name.startsWith('lang.') ? overlay(x, own[name]) : x]));
}

const files = {};
const fetched = (base) => (path) => (files[path] ??= (async () => {
  const r = await fetch(`${base}${path}`);
  if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
  return r.json();
})().catch((err) => { delete files[path]; throw err; }));
/** The words that belong to no chapter: buttons, menus, months. */
export async function loadCommon(language, base = './data/') {
  const get = (code) => fetched(base)(`lang/${code}/common.json`);
  return language === 'en' ? get('en') : overlay(await get('en'), await get(language));
}
export const loadContent = async (chapter = '1918', kept = null, language = 'en', base = './data/') => assemble(await partsOf(chapter, language, fetched(base)), chapter, kept);
