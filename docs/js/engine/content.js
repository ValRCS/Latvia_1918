// Loads and assembles the JSON content. The same code serves the browser and the tests.
// Each chapter has its own folder; the map and the list of chapters are shared by all of them.

export const CHAPTER_FILES = ['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'archive', 'endings'];

/** Every file a chapter needs, as [name, path below data/]. */
export const filesFor = (chapter) => [
  ['chapters', 'chapters.json'], ['map', 'map.json'],
  ...CHAPTER_FILES.map((f) => [f, `${chapter}/${f}.json`]),
  ...(chapter === '1918' ? [] : [['start', `${chapter}/start.json`]]), // the historical opening
];

export function assemble(parts, chapter) {
  const { chapters, scenario, regions, countries, actions, events, news, archive, endings, map } = parts;
  const envoys = Object.entries(countries).map(([id, k]) => ({
    id: `${k.code}-envoy`, group: `country:${id}`, office: 'any', cool: scenario.envoyRest ?? 2,
    label: k.envoyLabel ?? `Send an envoy to ${k.capital}`,
    desc: k.envoy,
    odds: { base: scenario.envoyBase ?? 0.6, mods: [['recog', 0.005, 20], [`rel.${id}`, 0.003, 0]] },
    win: { effects: [[`rel.${id}`, 10], ...(k.envoyBonus ?? [])], result: k.envoyWin },
    lose: { effects: [[`rel.${id}`, 2]], result: k.envoyLose },
  }));
  const all = [...envoys, ...actions].map((a) => ({ office: 'pm', ap: 1, ...a }));
  return {
    chapters, chapter: chapters.find((x) => x.id === chapter), start: parts.start ?? null,
    scenario, regions, countries, news, archive, endings, map,
    seats: scenario.seats, sides: scenario.sides,
    actions: all, actionById: Object.fromEntries(all.map((a) => [a.id, a])),
    events, eventById: Object.fromEntries(events.map((e) => [e.id, e])),
  };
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
