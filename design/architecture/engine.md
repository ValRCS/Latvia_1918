# The engine as it is

A complete description of the engine of version 0.9.5 (commit `3cd9534`), brought up to date on 28 December 2026. The first edition described 0.6.1. Back to the [overview](README.md).

It describes what exists and proposes nothing. What it would take to make the engine independent of Latvia is in [general-engine.md](general-engine.md). Fields of the save are explained in [state.md](state.md), the weights in [tuning.md](tuning.md), which version opens which save in [headless-and-saves.md](headless-and-saves.md), and the plan for automatic campaigns in [playtest-harness.md](playtest-harness.md).

**In one paragraph:** the rules know nothing of the screens, and a campaign is one plain object. All dispatches, decisions and most weights are JSON, and a campaign takes them along. The three chapters are still three programs that share a language, dice, a record and, for two of them, a turn cycle. They speak to each other only through a small result object. A chapter can therefore be changed without fear for the others, but a fourth one cannot be made from JSON alone.

## 1. The parts

All files are in `docs/js/engine/`. Lines are lines of code, without comments: 4,307 in all, 785 more than in 0.6.1.

| Part | Files | Lines | Knows about Latvia? |
| --- | --- | --- | --- |
| **Shared: language and time** | `dsl` `arrivals` `calendar` `rng` `wording` `language` | 303 | Hardly: `dsl.js` also contains the figures of chapter 1 and counts regions held by `LV` |
| **Shared: the turn** | `cycle` `press` `forces` `losses` `useful` | 269 | `forces.js` and `losses.js` list the chapters |
| **Shared: content and record** | `content` `begun` `check` `log` `replay` `version` | 197 | `content.js` and `replay.js` list the chapters |
| **Handing on** | `chapters` `handover` | 101 | Yes |
| **Chapter 1** | `turn` `war` `economy` `ai` `special` `news` `endings` | 934 | Yes |
| **Chapter 2** | `republic/`: `turn` `parliament` `economy` `works` `lang` `special` `start` `ai` `news` `endings` `validate` | 1,036 | Yes |
| **Chapter 3** | `thirties/`: `turn` `sum` `front` `summer` `peace` `regime` `reports` `situation` `forces` `economy` `lang` `special` `start` `ai` `news` `endings` `validate` | 1,467 | Yes |

Nothing in the engine imports anything from the interface. How much the chapters share is measured in [section 13](#13-how-separate-the-chapters-are).

New since 0.6.1:

| Since | Part | For |
| --- | --- | --- |
| 0.7.0 | `forces` `press` | Armies as signs on the map, what the newspaper may know, old issues |
| 0.8.0 | `begun` `replay` `check` `arrivals` | Rules inside the save, playing a campaign again, looking at rules from a file; “again after two years”, “six months after”, “likelier if” |
| 0.9.0 | `language` | No sentence is left in the code |
| 0.9.1 | `handover` `losses` `useful` | What you bring with you, what a decision costs, what a project is good for |
| 0.9.3 | `republic/works` | Second public works, votes on the constitution |
| 0.9.5 | `thirties/summer` | The war of the summer of 1940 in four blows instead of one roll |

## 2. Two objects

| | `s`, the state | `c`, the content |
| --- | --- | --- |
| Is | One campaign | One chapter’s rules and texts |
| Made by | `newGame()`, or a save | `assemble()` from the JSON files |
| Changes | With every command | Never |
| Saved | Yes | No |

**Loading.** `filesFor(chapter, language)` names the files, `loadContent` fetches them, `assemble` joins them. `overlay()` first lays the wording over the rules, by `id` or by position. `assemble` then does three things: it makes one “send an envoy” action for each country, fills in defaults (`office: 'pm'`, `ap: 1`), and builds tables by id.

**The rules of a campaign.** `assemble(raw, chapter, kept)` can be given the rules that a campaign brought along. It then uses them with today’s words, and leaves out what has no words any more. `rulesetOf` cuts the rules out of the content, and `printOf` gives them their short name, the *print*. The state holds `rules` and `engine`, and in `begun` what the campaign began with. More in [state.md](state.md#7-rules-and-replay).

An envoy succeeds with `envoyBase + 0.005 × (recog − 20) + 0.003 × relations`, bringing +10, otherwise +2.

## 3. Time

A month is a whole number, `year × 12 + month − 1`. A turn begins at `t` and lasts `span` months. What happens “per month” or “per half-year” is scaled by `span`.

| Chapter | Length of a turn |
| --- | --- |
| 1 | One month in a crisis, otherwise to the end of the quarter. Crisis: no ceasefire yet, Germans or Bermondt in the country, or Germans hostile |
| 2 | 4 months in September 1920, then 6, then 2 in January 1934, and 1 from March 1934 |
| 3 | 2 in May 1934, 6 until the end of 1937, 3 until June 1939, then 1, except 2 in July 1939 and in January, August and October 1940. 28 turns |

## 4. Dice

One generator for everything, `mulberry32`. Its state is the number `s.rng`. The seed is a text, turned into a number by the FNV-1a hash. There are four ways to use it:

| Function | Gives |
| --- | --- |
| `rand(s)` | A number from 0 up to 1 |
| `between(s, lo, hi)` | A number in between |
| `pick(s, list)` | One of a list |
| `noise(s, sd)` | Roughly normal, from three draws |

`pickFresh` (in `cycle.js`) picks what has not come up lately. Every draw moves all later ones.

**The newspaper has dice of its own** since 0.8.0 (`ownDice`, from the seed and the turn). Everything else still shares one set: battles, votes, rival cabinets, whether a dispatch comes. Two campaigns that differ in one early answer have nothing in common afterwards but their seed. This matters for [comparing strategies](playtest-harness.md#6-how-many-runs).

## 5. The rule language

`makeLanguage()` in `dsl.js` builds a language for a set of figures. Each chapter has its own vocabulary with the same grammar.

### Grammar

| | Form | Meaning |
| --- | --- | --- |
| Condition | `[path, op, value]` | `==` `!=` `<` `>` `<=` `>=` `in`. `true` and `false` compare as “is there anything” |
| | `[cond, cond]`, `{all}`, `{any}`, `{not}` | A plain list means all |
| Effect | `[path, number]` | Adds |
| | `[path, anything else]` | Sets |
| | `["=", path, value]` | Sets a number |
| | `["fn", name, …]` | Calls a named function |
| Odds | `{base, mods: [[path, k, ref]], min, max}` | `base + Σ k × (value − ref)`, between 5% and 95% unless given otherwise |
| Outcome | `{effects, odds, win, lose, result, headline, body, weight}` | Effects first, then the roll, then `win` or `lose` |

An unknown path, operator or function is an error. A flag that was never set counts as 0. `knows(path)` says whether there is such a path, and `foresee(s, effects, names)` what certain effects would do to given figures, without doing it.

**Limits and wear.** Each figure has a lowest and a highest value. Moods wear off:

| | Gains count | Losses count |
| --- | --- | --- |
| Chapters 1 and 2 | `(100 − x) / 50`, from 0.12 to 1 | `0.35 + x / 50`, at most 1 |
| Chapter 3 | `((100 − x) / 70)^1.5`, from 0.05 to 1 | `0.4 + x / 80`, at most 1.2 |

**Changes.** `apply` returns the visible changes as `{path, from, to}`. `skip` leaves out what does not concern the player when others act.

### Paths

| In | Paths |
| --- | --- |
| All chapters | every figure, `office` `party.id` `date` `span` `held` `rel.<country>` `region.<id>` `flag.<name>` `done.<dispatch>` `since.<dispatch>` (months since it was answered) |
| Chapter 1 | `seat` `stance` `fort.<region>` `force.<army>` |
| Chapters 2 and 3 | `strength` `seats` `lost` `seats.<bloc>` `in.<bloc>` `mood.<…>` `project.<id>` `works.<region>` `line.<id>`; in chapter 2 also `turns.out` |
| Chapter 3 | `way` `unity` `callup` `war` `summer` `season` `month.<1–12>` `estonia` `signed` `terms` `cancede` `ceded` `had.<region>` `first.<chair>` `bloc.<id>` `chair.<id>` |

### Figures

| Chapter | Figures |
| --- | --- |
| 1 | `men` `arms` `morale` `treasury` `food` `people` `conf` `party` `recog` |
| 2 | `money` `farms` `schools` `army` `towns` `trade` `people` `trust` `recog` `fair` `party` |
| 3 | `money` `farms` `schools` `towns` `trade` `people` `recog` `fair` `men` `arms` `lines` `army` `law` `candour` `stake` `trust` `party`. `army = √(men × arms)` |

### Named functions

Anything that needs a calculation or a sequence is a function in `special.js`: 56 of them.

| Chapter | Functions |
| --- | --- |
| 1 (15) | **Means:** `recruit` `conscript` `print` `fleet`. **War:** `order` `abandon` `claimCoast` `exile` `return` `bermondt` `gerLeave`\* `gamble`\*. **Politics:** `leaveOffice` `takeOffice` `election` |
| 2 (7) | `campaign` `election` `extraDecision` `advance` `regain` `lastCabinet` `after` |
| 3 (34) | **Means:** `order` `inspect` `atLeastQuiet` `replace` `advance` `honour`. **Autumn 1939:** `estoniaAnswers` `sign` `signIt` `toPen` `again` `haggle` `gained` `rebuffed` `refuse`. **Winter war:** `spirit` `peace` `fightOn`. **June 1940:** `juneDraw` `fall` `stand` `firstBlow` `lastDays` `askBerlin` `rollcall` `fate`. **November 1940:** `novemberDraw` `client` `shakeOff`. **Saeima:** `campaign` `election` `allParties` `votedOut` `oneVoice` |

\* no longer used by the data.

### Wording and variants (all chapters)

- `variants`: each has a condition. All that hold are laid over the thing, the later ones on top (`dress`). The record notes which were worn.
- `more`: other words for what is done often. Which one is used follows from the number of times in the record (`retold`), without dice.
- `shows`: the button shows a chance that belongs to the situation, calculated on a copy of the state (`after`).

## 6. Dispatches

| Field | Meaning |
| --- | --- |
| `id` `title` `place` `date` `text` `voices` `archive` | What is read. `archive` is what really happened |
| `window` | First and last month. It is due in every turn that touches the window |
| `if` | Tested when its turn in the queue comes, not when it is queued |
| `priority` | Order in the queue, 50 unless given |
| `chance` | A number, or `{base, mods}` like the odds of an answer: likelier in some situations. Rolled again each turn within the window |
| `again` | It may come back that many months after it was last answered |
| `filler` | Only for quiet turns |
| `then` / `called` | Another dispatch directly after it / never comes by itself |
| `dynamic` `regional` `partner` | Written around a bloc, a minister or a region |
| `personal` `ministry` | Always the player’s / the player’s if he holds that ministry |
| `election` | The result of an election is shown with it |
| `picture` | In the wording: a description. The engraving with the same id stands above the text, and in the newspaper if the dispatch makes the main headline |

An answer can have `effects` `odds` `win` `lose` `cost` `if` `show` `needs` `result` `headline` `body` `weight` `print` `historical` `lean` `keepOpen`. A dispatch is over once it has been answered (`done`), except with `again` or `keepOpen`, or if it is `dynamic`.

The game has 331 dispatches with 889 answers (61, 129 and 141 in the three chapters) and 114 standing decisions besides the envoys. All are data.

**What comes in a turn**

| | Chapter 1 | Chapter 2 | Chapter 3 |
| --- | --- | --- | --- |
| Due | All in their window | The same | The same, without `called` |
| Added | – | An ultimatum, 75%, if a partner’s goodwill is below 40 | The same with a Saeima. Without one, once a year, a minister who refuses (80%) |
| Fillers | One, 75%, if fewer than two others are possible | Two, one, or one at 25%, with none, one or two others | Two, one, or one at 60%, with none, one or two others. None from September 1939 |

**When it is not the player’s decision,** the cabinet leans towards one answer, by weight: `lean`, or 5 for the historical one and 1.2 for others. The player can back it, denounce it, or lobby for another answer.

## 7. Standing decisions

| Field | Meaning |
| --- | --- |
| `group` | Where it is offered: `home`, `army`, `council`, `bench`, `region`, `project`, `bloc`, `pillar`, `chair`, `country:<id>` … |
| `office` | Who may do it |
| `ap` `cost` `cool` `from` `to` `once` | Decisions, money, months until it can be repeated, first and last month |
| `if` `needs` `show` | Condition, the reason given if it fails, whether it is visible at all |
| `war` | Chapter 3: `true`, `false` or `only` |
| `special` | Handled by code: `offensive` `fortify` `motion`; `project` `work` `dinner` `reshuffle` `resign`; `appoint` `counter` `callup` |

`why()` asks in a fixed order: office, dates, once, cooling off, condition, the chapter’s own reasons, money, decisions left. The same check runs again when the command is given.

## 8. The turn

### Phases

| Phase | What is awaited | Chapters |
| --- | --- | --- |
| `talks` | A cabinet | 2, 3 |
| `budget` | Coins on five lines, in January | 2, 3 |
| `event` | An answer | all |
| `act` | Decisions, or the end of the turn | all |
| `paper` | The newspaper is folded away | all |
| `over` | Nothing | all |

`settle()` chooses the next phase. In `cycle.js` it asks the chapter first (`first`: talks, budget), then goes through the queue, then asks once more (`last`: has the state fallen?), and otherwise opens `act`.

### What a chapter hands to `cycle.js`

`lang` `clampAll` `maxActions` `mine` `first` `last` `fill` `subject` `lean` `lobbyChance` `stance` `why` `odds` `cost` `perform` `dress` `view` `words`. Each is described at the head of the file.

### Decisions a turn

| Chapter | |
| --- | --- |
| 1 | 3 as head of government (2 at sea), one more in a long turn. 2 in opposition |
| 2 | 3 as head of government, otherwise 2 |
| 3 | As leader 3 in a turn of two months or more, otherwise 2. One more with three ministers who agree, one less with a reopened Saeima, in long turns only. With a Saeima 3 as head of government in long turns, otherwise 2, one more with decrees until May 1940 |

### End of a turn

| Chapter 1 | Chapter 2 | Chapter 3 |
| --- | --- | --- |
| Rival cabinet acts | Rival cabinet works | Rival cabinet works |
| Battles | Promises about projects | Promises about projects |
| Gains and losses change moods | Half a year of the economy | Battles, if there is a war |
| Each month: economy, outside armies | Goodwill, the party | Half a year of the economy |
| Seat of government | Politics | Regime and the risk of the chair, or parliament |
| Politics | | |
| Newspaper, history, ending | Newspaper, history, ending | Newspaper, history, ending |

## 9. Rules of chapter 1

**War.** Strength is counted in thousands of men who can fight.

| | |
| --- | --- |
| Own army | `(armed + 0.3 × unarmed) × (0.55 + morale / 110)` |
| Its division | By the size of each threat, 2.2 times for the main front. An offensive takes at least 1.5 |
| Chance of the attacker | `0.5 + 2.2 × (A − D) / (A + D)`, from 3% to 97% |
| Chance of the player’s own offensive | Since 0.9.1 `1 / (1 + (D / A)⁴)`, from 1% to 97% |
| Defence | `0.5 + share`, then helpers, trenches (+15% each), ground, ships (+30%) |
| Occupier | A share of the army by the number of regions held: 0.38, 0.45 or 0.6. The Red Army has reserves behind Latgale, 1.5 times from May to November 1919 |
| Attack | 65% of the share, then ships (+15%), helpers |

**Outside armies** return by 40 to 50% a month to tables by month (`driftForces`). `planMoves` decides where they go:

| Army | Rule |
| --- | --- |
| Red Army | Until the ceasefire. The first one or two regions in a fixed order that touch Russia or red ground |
| Germans | As allies or enemies: Zemgale, then Rīga, not before May 1919 |
| Estonians | Vidzeme if it is red, and relations are above −30 |
| Bermondt | Zemgale, then Rīga or Kurzeme; Kurzeme in November 1919. Melts away from October |

**Each month:** taxes by region and public mood, upkeep by men and regions, harvest by season. An empty treasury costs morale, confidence and 3% of the men. Hunger begins below 18, famine below 6. Moods drift back, the council tires by 3.2.

**Office.** Below a confidence of 24 the council votes: 25% to 95%. In opposition the player is asked if confidence in the cabinet falls below 18, or after a motion that succeeds.

**Endings.** All regions red and three months at sea; no region and six months at sea; public mood at 5; party at 2; otherwise the end of August 1920. Points: territory 52, treaty 12, election 8, standing 7, mood 7, party 14.

## 10. Rules of chapter 2

**Coalitions** (`parliament.js`). A bloc joins for one price from a goodwill of 45, for both from 25. Some never sit together. The President wants 40% of the seats. Rival cabinets are chosen from every workable set of blocs, small ones with a majority preferred.

| Chance, for half a year | |
| --- | --- |
| The player’s cabinet falls | 3.5%, plus missing seats, partners, time in office, mood below 48, the crisis, less friends outside |
| A partner walks out | From a goodwill below 26 |
| A rival cabinet falls | `0.6 − 0.0095 × strength` |
| The President asks the player | 20%, plus size, results, time out of office and the reason |

**Budget.** Whole coins on `farms` `schools` `army` `towns` `trade`, at most 6 on a line and 3 from the reserve. A figure needs `1 + x / 50` coins. One coin more or less is worth 2.5 points in half a year. Income is `4 + 0.07 × trade + 0.045 × farms`, then single items.

**Projects** (12) have steps, a cost, friends and enemies among the blocs, effects of each step and of the last. Two bills a turn. An amendment of the constitution (`readings`) needs a share of the whole house, and `votes()` shows who would give it. Each region has a first public work of three steps and a second one of two.

**Elections** start from the real results. The state of the country moves each bloc, the player’s own bloc gets what `party` says, at most 46 seats. Since 0.9.2 voters also remember the last result (`habit`, 40%), and a cabinet that keeps its majority and the goodwill of its partners is asked first (92%).

**Endings.** 15 May 1934, with place and regime chosen by the last dispatch; earlier if public mood falls to 6, or perhaps, from July 1926, if trust in the Saeima is below 14 (35% each half-year). The points are counted before the last choice.

## 11. Rules of chapter 3

**Moscow’s sum** (`sum.js`). What draws it minus what it would cost, as a list of reasons, each with a weight from `rules.json`. The chance that it comes is `1 / (1 + e^(−balance / 5.5))`, from 2% to 99%. It is asked in October 1939, June 1940 and November 1940.

| Other chances | Depend on |
| --- | --- |
| Estonia refuses | Common staff, the north, army, call-up, pledges |
| Germany’s friendship becomes a leash | `stake`, from 45 |
| A region is held | Army with unity, trenches, Estonia, the north, ground, main front |
| The army stands in June 1940 | The same defence against 100, or 112 with garrisons inside |
| The house refuses | Every way the blocs can vote, added up exactly |

**The winter war** lasts at most four turns. The attacks per month are in `rules.json`. Rīga lost means the state is lost.

**The summer war of 1940** (`summer.js`, since 0.9.5) has four blows: 16–23 June, the end of June, July, August with September. A place that breaks lets them drive on. Garrisons that are already inside add up to 28 points to every blow. From the end of June there may be a peace. Rules from before 0.9.5 decide the same war with one roll.

**Regime** (`regime.js`). Six pillars and five ministers who argue, agree or are friends. They move candour, law and the work of their fields. The risk of being shown out is a sum of reasons.

**Reports.** A leader sees mood, men, arms and pillars as ranges, wider the less he is told. The truth is always inside.

**Endings.** What became of Latvia, of the player, and how he behaved are worked out separately, then combined in pairs.

## 12. Newspaper

Everything that happens leaves a note with a weight in `s.notes`. `buildPaper` sorts them, adds battles, politics, small stories and a letter, and prints the heaviest first with at most five more. It has dice of its own. `press.js` decides what the newspaper may know of private stories, and keeps old issues (`papers`).

## 13. How separate the chapters are

### The rules of a chapter

Followed from each `turn.js` through everything it imports:

| Lines of code | Used by |
| --- | --- |
| 362 | All three chapters |
| 648 | Chapters 2 and 3: the turn cycle, and chapter 2’s parliament, budget, works and language |
| 934 | Chapter 1 only |
| 518 | Chapter 2 only |
| 1,399 | Chapter 3 only |

The remaining 446 lines are not needed to play a turn: loading, checking, replaying, handing on, signs on the map, what a decision costs.

| Chapter | Its own share of the code it runs on |
| --- | --- |
| 1 | 934 of 1,296 lines, 72% |
| 2 | 518 of 1,528 lines, 34% |
| 3 | 1,399 of 2,409 lines, 58% |

**Judgement:** *separate* is good, *general* is not. Chapters 1 and 2 do not know each other. Chapter 3 stands on chapter 2 on purpose, because a saved parliament goes on under the same rules. So a change in `republic/parliament.js` or `republic/economy.js` changes two chapters, and the tests of both have to run. A change in `war.js` cannot touch anything after 1920.

### What crosses from one chapter to the next

Only a **result**: a plain object of 1.4 to 2.2 KB, made at the end (`resultOf`, `resultOf1920`), checked at the beginning (`validResult`), and turned into an opening by the *next* chapter (`settleOpening`). History is written in the same shape, so a chapter cannot tell which of the two it was given.

| | 1 → 2 | 2 → 3 |
| --- | --- | --- |
| Condition | Rīga, two more regions and a ceasefire: **data** (`continueIf` in `chapters.json`) | The regime on the last night: **code** (`wayOf` in `thirties/start.js`) |
| Which path | One | `mine` and `theirs` lead to the chair, `parliament` to the Saeima |
| Figures | Drawn towards the usual opening, some capped | The same: 50% to 80% of the distance from 50 remains |
| Relations | × 0.55, Moscow between −45 and +5 | × 0.5, Moscow between −20 and +15 |
| Regions | Owner | Owner. Public works become points |
| Decisions | All in `choices`, three are read: citizenship, the mutiny, the coalition. Besides them three promises: land, university, Valka | All in `choices`, one is read: the monument |
| Projects | – | The dam, the Baltic alliance, the constitution, and points for whatever was finished |

Two consequences for long strategies. **A friendship or a quarrel is halved at each border**, so Moscow never begins chapter 3 as an enemy, however a player treated it. And what is not in the table is forgotten: no rule of chapter 3 can ask what was decided in 1919.

### How the change happens

1. The campaign ends (`s.over`). The screen keeps its result in the browser, or takes it from a campaign file.
2. The shell (`main.js`) loads the content of the next chapter and shows its first screen with this result chosen.
3. `newGame(c, { from, seed })` makes a **new campaign** with a seed, a record and rules of its own. The result is copied into `begun.from`, so the new save is complete without the old one.
4. The page “What you bring with you” (`handover.js`) makes the opening twice, from the result and from history, and compares the two.

A run from 1918 to 1940 is therefore three campaigns and three files, linked by `from.campaign`. No object holds the whole of it.

### Can a chapter be brought to life from JSON alone?

**The content yes, the chapter no.** A save holds its rules as JSON, and `assemble` makes a complete `c` of them. But these rules only make sense to the module of their chapter:

| From JSON | From the module of the chapter |
| --- | --- |
| Dispatches, answers, odds, effects, dates | What a turn does: war, budget, elections, regime |
| Standing decisions, projects, public works | The phases and their order |
| Countries, regions, borders, wealth | What each country and army *wants* |
| Most weights of chapter 3, about half of those of chapters 1 and 2 | The rest of the weights |
| Small stories and the texts of the endings | Which ending applies, and the points |
| Condition for going on from chapter 1 | Condition for going on from chapter 2, and the opening |

A fourth chapter would need a folder of code like `republic/`, and entries in the five files of the engine that list the chapters: `content.js`, `replay.js`, `losses.js`, `handover.js`, `chapters.js`. On the screens `save.js`, `main.js` and five smaller files do the same.

### How a rule changes without breaking a campaign

Since 0.8.0 an old campaign keeps its old rules, but runs on today’s code. New mechanics therefore ask whether the rules know them. There are about a dozen such places:

```js
const k = c.scenario.tables.attackCurve; if (!k) return winChance(a, d);      // 0.9.1
export const juneChance = (s, c) => (c.rules.summer ? summerOdds(s, c).week : oneRoll(s, c)); // 0.9.5
```

This works: `ENGINE` is still 1, and every campaign since 0.8.0 replays. **The rule for whoever changes the engine:** a new weight or list is read with a fallback that means “as before”. The screens must do the same. In 0.9.5 one place did not ([what happened](headless-and-saves.md#a-defect-in-095)), and since 0.9.6 a test draws every tab with older rules.

## 14. Commands and questions

`s` and `c` always come first.

| Command | Chapter 1 | Chapters 2 and 3 |
| --- | --- | --- |
| Begin | `newGame(c, {party, leader, seed})` | `newGame(c, {from, seed})`, in chapter 3 also `way` |
| Dispatch | `decide(option)` `respond(stance, option)` | the same |
| Decision | `act(id, region)` | `act(id, target)` |
| Cabinet | – | `form(picks)` `declineLead()` `acceptPost(ministry)` `declinePost()` |
| Budget | – | `budget(lines)` |
| War | `setFocus(region)` `cancelOffensive()` | chapter 3: `setFocus(region)` |
| Turn | `endTurn()` `closePaper()` | the same |
| Pick up a save | `resume()` | the same |

`setFocus` takes `s` and the region, without `c`.

| Question | Chapters |
| --- | --- |
| `currentEvent` `eventOptions` `listActions` `allActions` `maxActions` `lobbyChance` `motionChance` | all |
| `inCrisis` `threats` `offensiveOdds` `holdOdds` `monthlyBalance` | 1 |
| `mine` `offers` `whyNot` `riskParts` `risk` `askChance` `income` `ceiling` `lineEffect` `sponsorChance` | 2, 3 |
| `parts` `comeChance` `estoniaChance` `leashChance` `holdChance` `juneChance` `palaceParts` `report` `spread` `targetsOf` | 3 |

## 15. What is Latvian in the code

### Names

| Written into the rules | How often |
| --- | --- |
| The five regions | about 150 places |
| Countries | about 80 |
| Parties and blocs | about 90, written as names |
| `'LV'` as the owner of a region | 90 |
| Dates | 55 |
| Flags | 93 different names |
| Dispatches | 10 of 61 in chapter 1, 4 of 129 in chapter 2, 39 of 141 in chapter 3 |
| Standing decisions | 28 of 39 in chapter 1, because the rival cabinet scores them by name; 6 of 30 and 12 of 45 in the others |
| Sentences | None since 0.9.0. Before, about 100, nearly all in chapters 1 and 2 |

The number of names has grown a little since 0.6.1, with the summer war and the signs on the map. In a stricter test, in which names are changed and the campaign should not notice, [nothing has moved since 0.6.1](general-engine.md#3-how-latvian-is-the-engine-a-test).

### Country by country

| Country | In code, chapter 1 | In code, chapters 2 and 3 |
| --- | --- | --- |
| **Russia** | Its advance, its reserves in Latgale, the ending when it holds everything | Relations at each opening are limited. Moscow’s sum, the winter war, the terms of peace, June and November 1940 |
| **Germany** | Five attitudes (`stance`), the advance, the April coup, the plot, what it gives back, Bermondt | The leash, the answer from Berlin |
| **Estonia** | Its advance, help in Vidzeme, armoured trains | Its own decision in 1939, seven situations (`situation.js`), its part in the defence |
| **Lithuania** | Help against Bermondt | A small part in Moscow’s sum, the date of its end, the night in Kaunas in June 1940 |
| **Poland** | 8,000 men in Latgale if there is a pact | The date of its end |
| **Britain** | Ships on the coast, displeasure at an attack on the Germans | – |
| **Finland** | – | Its part in the defence and in Moscow’s sum, a bonus for parliaments |
| **Sweden** | – | A bonus for parliaments |

In data are, for every country: relations at the start, the envoy, everything the player can do there, its texts, and in chapter 3 the weights of all sums.

### Not a country, but fixed as well

- The seats of government and the order in which it moves
- Which bloc stands for which pillar, and what each pillar’s mood tends to
- The five budget lines, and how they make up public mood (0.28, 0.28, 0.24, 0.2)
- Special treatment of single projects: the dam, land reform, the lats, Latgale
- The rows and the points of every last page

## 16. Checks

| When | What is checked |
| --- | --- |
| At every release, on our computers | Every condition, effect, function and date in the data; some thousand campaigns; 30 golden campaigns, played again to the last digit; the odds shown against the odds rolled; both languages |
| When a file brings rules | `faults()` in `check.js`: does every path, operator and function exist? If not, the rules of the day are used |
| When a save is opened | Version, phase and shape, by `validate` of its chapter |
| Not checked | Whether tables, projects and weights in those rules are complete. Whether the *screens* can be drawn with older rules |
