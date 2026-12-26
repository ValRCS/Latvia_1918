// Loads and assembles the JSON content. The same code serves the browser and the tests.
// Each chapter has a folder for its rules and one for its wording; the map and the list of chapters are shared by all of them.
import { overlay, speaker } from './wording.js';
import { printOf } from './begun.js';

/** What has both rules and wording. data/<chapter>/ holds the rules, data/lang/<language>/<chapter>/ the wording, in the same shape. */
const BOTH = ['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'endings'];
/** Rules without a word in them, and wording without rules, beyond what every chapter has. */
const MORE = { 1918: { rules: [], words: [] }, 1920: { rules: ['start'], words: [] }, 1934: { rules: ['rules', 'start', 'start-saeima'], words: ['words'] } };
export const RULE_FILES = Object.fromEntries(Object.entries(MORE).map(([chapter, x]) => [chapter, [...BOTH, ...x.rules]]));

/** Every file a chapter needs, as [name, path below data/]. */
export function filesFor(chapter, language = 'en') {
  return [
    ['chapters', 'chapters.json'], ['map', 'map.json'],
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
  events: parts.events.map((e) => ({ ...e, options: e.options.filter((o) => o.label) })).filter((e) => e.title && e.options.length),
  actions: parts.actions.filter((a) => a.label),
  news: Object.fromEntries(Object.entries(parts.news).map(([k, list]) => [k, Array.isArray(list) && list[0]?.id ? (kept.news[k] ? list.filter((x) => x.head || x.text) : []) : list])),
});

/** Rules and wording, joined. */
const join = (parts) => ({ ...parts, archive: parts['lang.archive'], ...Object.fromEntries(BOTH.map((f) => [f, overlay(parts[f], parts[`lang.${f}`])])) });

/** kept: rules that a campaign brought with it, to be used instead of the present ones. */
export function assemble(raw, chapter, kept = null) {
  const parts = kept ? worded(join({ ...raw, ...kept }), kept) : join(raw);
  const ruleset = kept ?? rulesetOf(raw, chapter);
  const { chapters, scenario, regions, countries, actions, events, news, archive, endings, map } = parts;
  const envoys = Object.entries(countries).map(([id, k]) => ({
    id: `${k.code}-envoy`, group: `country:${id}`, office: 'any', cool: scenario.envoyRest ?? 2, ...(k.until ? { to: k.until } : {}),
    ...(k.war === undefined ? {} : { war: k.war }), ...(k.envoyIf ? { if: k.envoyIf, needs: k.envoyNeeds } : {}),
    label: k.envoyLabel ?? `Send an envoy to ${k.capital}`,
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

const files = {};
export async function loadContent(chapter = '1918', kept = null, base = './data/') {
  if (!files[chapter]) {
    const parts = {};
    await Promise.all(filesFor(chapter).map(async ([name, path]) => {
      const r = await fetch(`${base}${path}`);
      if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
      parts[name] = await r.json();
    }));
    files[chapter] = parts;
  }
  return assemble(files[chapter], chapter, kept);
}
