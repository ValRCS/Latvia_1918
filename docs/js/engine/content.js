// Loads and assembles the JSON content. The same code serves the browser and the tests.

export const FILES = ['scenario', 'regions', 'countries', 'actions', 'events', 'news', 'archive', 'endings', 'map'];

export function assemble(parts) {
  const { scenario, regions, countries, actions, events, news, archive, endings, map } = parts;
  const envoys = Object.entries(countries).map(([id, k]) => ({
    id: `${k.code}-envoy`, group: `country:${id}`, office: 'any', cool: 2,
    label: k.envoyLabel ?? `Send an envoy to ${k.capital}`,
    desc: k.envoy,
    odds: { base: 0.6, mods: [['recog', 0.005, 20], [`rel.${id}`, 0.003, 0]] },
    win: { effects: [[`rel.${id}`, 10], ...(k.envoyBonus ?? [])], result: k.envoyWin },
    lose: { effects: [[`rel.${id}`, 2]], result: k.envoyLose },
  }));
  const all = [...envoys, ...actions].map((a) => ({ office: 'pm', ap: 1, ...a }));
  return {
    scenario, regions, countries, news, archive, endings, map,
    seats: scenario.seats, sides: scenario.sides,
    actions: all, actionById: Object.fromEntries(all.map((a) => [a.id, a])),
    events, eventById: Object.fromEntries(events.map((e) => [e.id, e])),
  };
}

export async function loadContent(base = './data/') {
  const parts = {};
  await Promise.all(FILES.map(async (f) => {
    const r = await fetch(`${base}${f}.json`);
    if (!r.ok) throw new Error(`Could not load ${f}.json (${r.status})`);
    parts[f] = await r.json();
  }));
  return assemble(parts);
}
