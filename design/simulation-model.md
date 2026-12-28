# Simulation model

How the numbers work, and how to write an event. Where each weight is found, and what happens when it is changed, is in [tuning.md](architecture/tuning.md).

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

Every event has two halves with the same `id`. Its rules are in `docs/data/<chapter>/events.json`:

```json
{
  "id": "example",
  "window": ["1919-08", "1919-09"],
  "priority": 50,
  "if": ["region.riga", "==", "LV"],
  "options": [
    { "id": "a", "historical": true, "effects": [["people", 4], ["rel.britain", 5], ["flag.example", true]], "weight": 60 },
    { "id": "b", "odds": { "base": 0.4, "mods": [["rel.britain", 0.006]] }, "win": { "effects": [] }, "lose": { "effects": [] } }
  ]
}
```

Its wording is in `docs/data/lang/en/<chapter>/events.json`:

```json
{
  "id": "example",
  "title": "…", "place": "…", "date": "…", "text": ["…"],
  "voices": [["Foreign Minister", "…"]],
  "archive": "What really happened. An invented event has “filler” and “archive”: null among its rules instead.",
  "options": [
    { "id": "a", "label": "…", "hint": "…", "result": "…", "headline": "…", "body": "…" },
    { "id": "b", "label": "…", "hint": "…", "win": { "result": "…" }, "lose": { "result": "…" } }
  ]
}
```


- **Conditions:** `[path, operator, value]`. A list of conditions means all of them. `{"any": […]}` and `{"not": …}` also work.
- **Effects:** a number is added, anything else is set. `["=", path, n]` sets a number. `["fn", name, …]` calls a function from `special.js`.
- **`personal`:** the player decides even in opposition.
- **`keepOpen`:** choosing this option leaves the event available next turn.
- **`then`:** another event that follows immediately.
- **`lean`:** how strongly a rival cabinet prefers an option. The default is 5 for the historical one and 1.2 for others.
- **`chance`:** the event may stay away. `0.7`, or `{"base": 0.3, "mods": [["farms", -0.01, 50]]}` if that depends on the situation, written like the odds of an option.
- **`again`: 24:** it may come back that many months after it was last answered.
- **`["since.example", ">=", 12]`** in any condition: a year or more after the event `example` was answered. Before it has been answered no such comparison holds.
- **`variants`:** `{"id", "if", …}` lays other rules or other words over the event while its condition holds. **`more`** in an option, in the wording: other ways of telling the result when it happens again. **`public`:** what the newspaper makes of a private decision ([public versions](newspaper-public-versions.md)). All three work in every chapter, for actions as well.
- An `id` is for ever. Campaigns keep the rules they were begun with and take their words from the present files, so a sentence may be improved at any time, but the wording of an id must not be deleted while campaigns with it are about.

`npm test` checks every path, flag, function and window in the data.

## Balance

Measured with `npm run balance` over 300 campaigns for each combination:

| Automatic player | Whole country free, treaty signed |
| --- | --- |
| Sensible, with full view of the odds | 86–94% |
| Follows history | 84–89% |
| Clicks at random | 27–53% |

These are bots. The target for people is that sensible play keeps the whole country 80–90% of the time. The [first playtest](playtests/2026-12-25-valdis.md) fell short of that, mainly because the country actions were hard to find.

# Chapter 2, 1920–1934

The files are in `docs/js/engine/republic/`, `docs/data/1920/` (rules) and `docs/data/lang/en/1920/` (wording). Events are written exactly as above. The differences:

| | |
| --- | --- |
| Figures (0–100) | `farms`, `schools`, `army`, `towns`, `trade`, `people`, `trust` (in the Saeima), `recog`, `fair` (to minorities) |
| Others | `money` (coins in the reserve, 0–30), `party` (seats in a hundred if there were an election, 1–48) |
| Extra paths | `mood.<bloc>`, `seats.<bloc>`, `in.<bloc>`, `project.<id>`, `works.<region>`, `strength` (a rival cabinet’s grip), `lost` |
| Options | `cost` takes coins from the reserve. `show` hides an option. `min` and `max` bound the odds |
| Events | `ministry` lets a minister of that field decide. `personal` always belongs to the player |

**Cabinets** (`parliament.js`). A bloc with goodwill of 45 or more joins for one of its two prices, from 25 for both, below that not at all. The Farmers’ Union and the Social Democrats want ten more from each other. The President wants at least 40% of the seats behind you. The chance of losing office in half a year is the sum of the reasons listed on the Saeima tab: missing seats, number of partners, time in office, public mood, the crisis. A partner below 26 may walk out. A rival cabinet falls more easily the lower its `strength`.

**Two thirds** (`votes` in `works.js`). An amendment of the constitution needs 67 of 100 votes in each of three readings. A party votes for it if its goodwill reaches what `vote` in `scenario.json` asks of it, and then gives 7 of that goodwill away. Nothing is rolled.

**Works in the regions** (`workAt` in `works.js`). Three steps for the first, two for the second. `works.<region>` counts them together, from 0 to 5.

**Budget** (`economy.js`). A line needs `1 + figure / 50` coins a year to stand still. Income is about ten coins, moved by trade, farms, prices, loans, ministries given away and lost regions. A partner’s promise about a line is judged when the budget is passed (+11 or −17), a promise about a project once a year.

**Elections.** Real results are the starting point for every bloc except the player’s, and the state of the country moves them by a few seats. The player’s bloc gets what `party` says. Then the President looks for a head of government. One whose cabinet kept its majority, with partners who have not cooled, is asked first in 92% of cases. For everybody else the chance depends on the size of the party, its support, the standing abroad and the time out of office. The dispatch of the election states it beforehand.

**The party** (`partyParts` in `economy.js`). Each half-year it moves a fifth of the way towards its habit: 60% the result that it had in history, 40% its own last result. A public mood above 50 lifts it by 0.04 a point, and office wears it down by 0.5. The Saeima tab shows the sum.

**The end.** `tally` runs when May 1934 begins, before the last dispatch.

`npm run balance:1920` plays 200 campaigns for each kind of player and prints how they end. `node tools/simulate-1920.mjs 50 v` prints more.

# Chapter 3, 1934–1940

The files are in `docs/js/engine/thirties/`, `docs/data/1934/` (rules) and `docs/data/lang/en/1934/` (wording).  [Why the numbers are what they are](chapter-3-1934-1940.md#odds).

| | |
| --- | --- |
| Figures (0–100) | `farms`, `schools`, `towns`, `trade`, `people`, `recog`, `fair` as before. New: `men`, `arms`, `lines`, `law`, `stake` (Berlin’s), `candour` (what a leader is told). `trust` and `party` only with a parliament |
| Worked out | `army` = √(men × arms). `unity` = 0.45 × mood + 0.3 × law + 0.25 × fairness |
| Extra paths | `way` (`leader` or `saeima`), `mood.<pillar>`, `chair.<ministry>`, `callup` (0, 1, 2), `war`, `unity`, `season`, `month.<1–12>` (is it part of this turn?), `estonia` (`free`, `stood`, `alone`, `bases`, `fighting`, `peace`, `gone`), `first.<ministry>`, `terms`, `ceded`, `cancede`, `had.<region>` (see `peace.js`), and those of chapter 2 |
| Options | `shows` names a chance that depends on more than the option, such as `october` or `june`. It is printed on the button, and it is the one that is rolled |

**The weights** are all in [`rules.json`](../docs/data/1934/rules.json), in this order: Moscow’s sum, the army, the neighbours, the leash, reports, the regime, losing the chair, half a year, the opening, the war, conduct, score.

**War** calls everybody up. An action is open in it only if it says `war: true`. After an own peace the chance of an attack in June 1940 is 0, and Moscow’s sum counts for November, with three more lines: what it left unfinished, what it has been given, and what it has been refused. From the treaty on, relations with Moscow count as well, up to 4 points either way.

**Variants** change the wording, and sometimes the effects, in a season or situation: trees are felled across the roads when the ground is frozen, and Berlin buys half as much in a war.

**Gains wear off** more steeply than in chapter 2: a gain counts `((100 − x) / 70)^1.5`, so the last third of every scale is expensive.

**Reports.** A leader sees mood, men, arms, the army and the pillars as ranges. The truth is always inside. Its width is 0.4 for every point of candour that is missing. A chance that depends on them is shown as a range as well.

**The pillars.** Below 44 a pillar slows its own field (0.1 a point each half-year) and adds a line to Moscow’s sum (0.15 a point). Two below 32 begin to whisper, which endangers the chair.

**With a parliament** the rules of chapter 2 apply as they are, including prices, promises, elections and the chance of losing office.

`npm run balance:1934` plays 200 campaigns for each kind of player and both ways. `node tools/simulate-1934.mjs 100 "" mixed,nobody` plays 100 with two of them only.
