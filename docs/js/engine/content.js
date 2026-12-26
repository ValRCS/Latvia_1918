// Loads and assembles the JSON content. The same code serves the browser and the tests.
// Each chapter has its own folder; the map and the list of chapters are shared by all of them.
import { overlay, speaker } from './wording.js';

export const CHAPTER_FILES = ['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'archive', 'endings'];
/** Chapters whose wording lives apart from their rules, in data/lang/<language>/<chapter>/. */
const APART = { 1934: ['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'endings'] };

/** Every file a chapter needs, as [name, path below data/]. */
export function filesFor(chapter, language = 'en') {
  const shared = [['chapters', 'chapters.json'], ['map', 'map.json']];
  if (!APART[chapter]) {
    return [...shared, ...CHAPTER_FILES.map((f) => [f, `${chapter}/${f}.json`]), ...(chapter === '1918' ? [] : [['start', `${chapter}/start.json`]])]; // the historical opening
  }
  return [
    ...shared,
    ...APART[chapter].map((f) => [f, `${chapter}/${f}.json`]),
    ...['rules', 'start', 'start-saeima'].map((f) => [f, `${chapter}/${f}.json`]),
    ...[...APART[chapter], 'archive', 'words'].map((f) => [`lang.${f}`, `lang/${language}/${chapter}/${f}.json`]),
  ];
}

/** Rules and wording, joined. For chapters that keep them together there is nothing to do. */
function join(parts, chapter) {
  if (!APART[chapter]) return parts;
  return { ...parts, archive: parts['lang.archive'], ...Object.fromEntries(APART[chapter].map((f) => [f, overlay(parts[f], parts[`lang.${f}`])])) };
}

export function assemble(raw, chapter) {
  const parts = join(raw, chapter);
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
    chapters, chapter: chapters.find((x) => x.id === chapter), start: parts.start ?? null,
    scenario, regions, countries, news, archive, endings, map,
    seats: scenario.seats, sides: scenario.sides,
    actions: all, actionById: Object.fromEntries(all.map((a) => [a.id, a])),
    events, eventById: Object.fromEntries(events.map((e) => [e.id, e])),
  };
  if (!APART[chapter]) return c;
  const names = Object.fromEntries(scenario.names.map((n) => [n.id, n.name]));
  return { ...c, rules: parts.rules, startSaeima: parts['start-saeima'], words: parts['lang.words'], say: speaker(parts['lang.words']), name: (id) => names[id] ?? id };
}

export async function loadContent(chapter = '1918', base = './data/') {
  const parts = {};
  await Promise.all(filesFor(chapter).map(async ([name, path]) => {
    const r = await fetch(`${base}${path}`);
    if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
    parts[name] = await r.json();
  }));
  return assemble(parts, chapter);
}
