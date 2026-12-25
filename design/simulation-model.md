# Simulation model

## State

One plain JSON object (see `newGame` in `docs/js/engine/turn.js`). It includes the random generator’s state, so a saved game continues exactly as it would have.

| Group | Values |
| --- | --- |
| `stats` | `men`, `arms` (thousands); `treasury` (million roubles); `food`, `morale`, `people`, `conf`, `party`, `recog` (0–100) |
| `rel` | Relations with eight countries, −100 to 100 |
| `regions` | `owner` (`LV`, `RED`, `GER`, `WRA`, `EST`) and `fort` (0–3) for five regions |
| `forces` | Effective strength of outside armies, in thousands |
| `stance` | The Germans in Latvia: `withdrawing`, `ally`, `hostile`, `truce`, `gone` |
| `flags` | Everything else, including the hidden `plot` value behind the April coup |

Morale, public mood, confidence, party support and standing abroad have diminishing returns (`soften` in `dsl.js`).

## War

Army power is armed men plus 30% of unarmed men, multiplied by morale. The chance that an attack succeeds is `0.5 + 2.2 × (A − D) / (A + D)`, kept between 3% and 97%.

Outside armies follow monthly tables in `scenario.json` (`red`, `ger`, `est` and how much of each is committed). Battles and events push them off course and they drift back. Defence is improved by trenches, rivers, ships, allies and choosing a main front. An offensive can use only 65% of the army.

When several armies take a region together, the Latvian flag goes up only if the Latvian share is large enough (`flagShare`).

## Writing an event

Events are in `docs/data/1918/events.json`.

```json
{
  "id": "example",
  "window": ["1919-08", "1919-09"],
  "priority": 50,
  "if": ["region.riga", "==", "LV"],
  "title": "…", "place": "…", "date": "…", "text": ["…"],
  "voices": [["Foreign Minister", "…"]],
  "archive": "What really happened, or null for an invented filler event.",
  "options": [
    { "id": "a", "historical": true, "label": "…", "hint": "…",
      "effects": [["people", 4], ["rel.britain", 5], ["flag.example", true]],
      "result": "…", "headline": "…", "weight": 60 },
    { "id": "b", "label": "…", "hint": "…",
      "odds": { "base": 0.4, "mods": [["rel.britain", 0.006]] },
      "win": { "effects": [], "result": "…" },
      "lose": { "effects": [], "result": "…" } }
  ]
}
```

- **Conditions:** `[path, operator, value]`. A list of conditions means all of them. `{"any": […]}` and `{"not": …}` also work.
- **Effects:** a number is added, anything else is set. `["=", path, n]` sets a number. `["fn", name, …]` calls a function from `special.js`.
- **`personal`:** the player decides even in opposition.
- **`keepOpen`:** choosing this option leaves the event available next turn.
- **`then`:** another event that follows immediately.
- **`lean`:** how strongly a rival cabinet prefers an option. The default is 5 for the historical one and 1.2 for others.

`npm test` checks every path, flag, function and window in the data.

## Balance

Measured with `npm run balance` over 300 campaigns for each combination:

| Automatic player | Whole country free, treaty signed |
| --- | --- |
| Sensible, with full view of the odds | 86–94% |
| Follows history | 84–89% |
| Clicks at random | 27–53% |

These are bots. The target for people is that sensible play keeps the whole country 80–90% of the time. The [first playtest](playtests/2026-12-25-valdis.md) fell short of that, mainly because the country actions were hard to find.
