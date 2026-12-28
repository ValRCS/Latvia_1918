# State

What a campaign consists of, field by field. Back to the [overview](README.md).

The whole campaign is one plain JavaScript object, `s`. It holds only text, numbers, lists and objects, so `JSON.stringify(s)` **is** the save file. To look inside a running campaign, press **Save** and open [the file](#8-the-campaign-file) in any editor.

The automatic save grows from about 3 KB to 45 KB in chapter 1 and to 60 or 70 KB in the other two. More than half of a finished one is `papers`, and most of the rest `history` and `log`.

## 1. Kinds of state

| Kind | Where | Lives for | Saved |
| --- | --- | --- | --- |
| The campaign | `s` | the campaign | after every decision |
| The game itself: events, weights, texts | `c` | the visit | no, read from `docs/data` each time |
| What is on the screen: tab, open sheet, partners being considered, coins laid out | `view` in `main.js` | until the next sheet or chapter | no |
| Finished campaigns that may go on | `latvia1918.results`, `latvia1920.results` | the latest five of each | yes |

Reloading the page in the middle of cabinet talks therefore brings the talks back, but not the partners you had marked.

## 2. Fields shared by both chapters

| Field | Type | Meaning |
| --- | --- | --- |
| `v` | number | Shape of the save (`SAVE_VERSION`). Another number is refused |
| `build` | text | Release that started the campaign, such as `0.3.0`. For information only |
| `begun` | object | What the campaign began with: `rules`, `engine`, and the opening (party and leader, or the result of the chapter before). Missing before 0.8 |
| `rules`, `engine` | text, number | The print of the rules it is played by now, and the number of the engine. See [rules](#7-rules-and-replay) |
| `chapter` | text | `"1920"`. Missing in chapter 1, whose saves are older than the idea of chapters |
| `seed`, `rng` | text, number | Where the dice started, and where they are now |
| `t` | number | First month of the turn: `year × 12 + month − 1`. 23034 is July 1919 |
| `span` | number | Months in this turn: 1 to 6 |
| `turn` | number | Counts from 1 |
| `phase` | text | `event`, `act`, `paper`, `over`; in chapter 2 also `talks`, `budget`. See [the turn](README.md#5-the-turn) |
| `party`, `leader` | text | `lzs`, `dem` or `lsdsp`; the player’s name |
| `office` | text | `pm`, `opposition`; in chapter 2 also `minister` |
| `ap` | number | Decisions left |
| `stats` | figures | See below. Not rounded; the screens round |
| `rel` | figures | Relations with eight countries, −100 to 100 |
| `regions` | objects | One for each of the five regions |
| `flags` | mixed | See [the flags](#5-the-flags) |
| `done` | id → id | Which option was taken in each event. Prevents repetition, and lets later events ask |
| `cool` | id → month | When an action may be used again |
| `queue` | ids | Dispatches still to come this turn |
| `leanings` | id → id | What a rival cabinet wants to do about them |
| `notes` | list | What happened this turn, with weights. Becomes the newspaper |
| `kept` | list | The private decisions of this turn: `title`, `label`, `text`, and `paper`, the headline if a public version was printed. Goes into `papers` at the end of the turn |
| `paper` | object | The newspaper now on the table, as finished text |
| `papers` | list | The bound volume: every number so far without its table of figures, with `unsaid`, the private decisions of that turn. Missing in campaigns begun before 0.7, which start it with their next number |
| `history` | list | One entry a turn: figures, office, headline, woven sign. Feeds the belt and the last page |
| `log` | list | The record: every command the player gave, in order. See [below](#6-the-record) |
| `opening` | figures | Values at the start of the turn, for “before and now” |
| `over` | object | Ending, score and its parts. `null` until then |

## 3. Fields of one chapter

**Chapter 1**

| Field | Meaning |
| --- | --- |
| `stats` | `men`, `arms` (thousands), `treasury` (million roubles), `food`, `morale`, `people`, `conf`, `party`, `recog` (0–100) |
| `regions.<id>` | `owner` (`LV` `RED` `GER` `WRA` `EST`), `fort` (0–3) |
| `forces` | Strength of the outside armies: `red`, `ger`, `est`, `wra` |
| `stance` | The Germans in Latvia: `withdrawing`, `ally`, `hostile`, `truce`, `gone` |
| `seat` | Where the government sits, or `saratov` |
| `plan` | Attacks expected this turn. The arrows on the map |
| `orders`, `focus` | The player’s offensive, and the main front |
| `election`, `cabinetName` | Seats won in 1920; the rival cabinet’s name |

**Chapter 2**

```mermaid
classDiagram
  class State {
    t, span, turn, phase
    office: pm, minister, opposition
    ap, rng
  }
  class Stats {
    money: coins in the reserve
    farms, schools, army, towns, trade
    people, trust, recog, fair
    party: seats in a hundred
  }
  class Bloc {
    seats
    mood 0 to 100
  }
  class Chamber {
    no: 0 is the Constitutional Assembly
    size: 150 or 100
    turnout, before
  }
  class Cabinet {
    head: bloc
    in: blocs
    you: head, minister or nobody
    ministry
    since: month
    strength: rivals only
  }
  class Promise {
    type: line, project, ministry
    since
    kept: yes, no, not yet judged
  }
  class Talks {
    kind: lead or join
    why
    posts on offer
  }
  class Budget {
    year
    lines: coins on five lines
    income, left
  }
  class Region {
    owner: LV or RED
    works 0 to 5 (1–3 the first work, 4–5 the second, since 0.9.3)
  }
  State "1" --> "1" Stats
  State "1" --> "8" Bloc
  State "1" --> "1" Chamber
  State "1" --> "0..1" Cabinet
  State "1" --> "0..1" Talks
  State "1" --> "1" Budget
  State "1" --> "5" Region
  Cabinet "1" --> "*" Promise
```

| Field | Meaning |
| --- | --- |
| `bloc` | The player’s own bloc, such as `farmers` |
| `projects` | Steps finished, by project |
| `lost` | A region held by Soviet Russia, or `null` |
| `fell` | Why a new cabinet must be found at the start of the next turn |
| `change` | The last change of government that the player did not make, for the page and the newspaper: `turn`, `why`, `was`, `now`, the chance `p`, and `seen`. A note about the campaign and not a part of it: replays do not compare it. Missing before 0.9.2 |
| `budgetDue`, `apTurn` | Whether January’s budget is still to be made; the turn for which decisions were counted out |
| `extra` | The partner and the pretext behind this turn’s ultimatum |
| `marks` | What will be woven into the belt |
| `out` | Half-years spent out of office. The longer, the likelier the President is to ask |
| `score` | Counted when May 1934 begins, before the last choice |
| `from` | Where the campaign came from: history, or which chapter 1 campaign |

Every phase has a promise about `cabinet` and `talks`: in `talks` there is a `talks` object, in `event`, `act` and `budget` there is a cabinet, and `budget` only comes to a head of government. Tests check this at every step of some 400 campaigns.

**Chapter 3**

| Field | Meaning |
| --- | --- |
| `way` | `leader` (the chair) or `saeima` (the hundred) |
| `stats` | As in chapter 2, without a separate army figure to change: `men`, `arms`, `lines`, `law`, `stake`, `candour` are new. `army` is worked out from men and arms |
| `pillars.<id>` | `mood` of the officers, the Home Guard, the farmers, the officials, the town workers and the minorities. With a Saeima only the officers |
| `chairs.<id>` | Five ministers: `kind` (`argues`, `agrees`, `friend`), `name`, `since`. Only in the leader’s way |
| `blocs`, `chamber`, `cabinet`, `talks` | As in chapter 2. Empty in the leader’s way, apart from a cabinet with only the player in it |
| `told` | What was reported to the leader this turn, and how far it leaned. The truth is always inside |
| `callup` | 0 nobody, 1 quietly, 2 everybody |
| `orders` | Guns on their way, with the turn in which they are due |
| `war` | `null`, or the war that has begun. `summer` and `stage` (0 to 4 blows) belong to the war of 1940, since 0.9.5 |
| `flags.guests` | Soviet bases: 1 few and far away, 2 as Moscow wished |
| `flags.table` | The bargaining in the Kremlin, since 0.9.4: what was `got`, and what was `not` |
| `flags.summer`, `flags.note`, `flags.weeks`, `flags.lithuania` | Since 0.9.5: the army was told to resist in June 1940; somebody has come to sign; how long Rīga was held (0 the first week, 4 until October); whether Lithuania `stood` or `signed` |
| `flags.fallen`, `flags.fate`, `flags.honour` | How the state fell, what became of the player, and how he behaved |

## 4. What one chapter hands to the next

`resultOf(s, c)` in `chapters.js` turns a finished chapter 1 into this:

| Field | Content |
| --- | --- |
| `kind`, `v`, `chapter`, `source`, `campaign` | What it is, its version, and which campaign it came from (`played` or `history`) |
| `date`, `party`, `leader`, `office` | When it ended and who the player was |
| `regions` | Who held each region |
| `stats`, `rel`, `seats` | Figures, relations, the assembly of 1920 |
| `treaty`, `ceasefire`, `promises`, `inflation` | What binds the next government |
| `choices` | Every option taken |
| `score`, `timesOut` | For the first screen |

[`docs/data/1920/start.json`](../../docs/data/1920/start.json) is history written in the same shape. `start.js` turns either into the opening of chapter 2.

`resultOf1920(s)` in `republic/endings.js` does the same for chapter 3, and `thirties/start.js` reads it. Two things to know:

- Use `place` and `regime`, not `office`. `office` still says who governed on 14 May; `place` says where the player stood on the 16th.
- `regions` has another shape there: owner and buildings, not only the owner.

## 5. The flags

`flags` is the drawer for everything without a field of its own. Four kinds of things share it:

| Kind | Examples |
| --- | --- |
| Story, set and read by the data files | `treaty`, `landPromise`, `sovietTrade`, `warned`, `plan` |
| Hidden figures used by the rules | `plot`, `loyal`, `thunder`, `inflation`, `debt` |
| Bookkeeping by the engine | `did_<action>`, `usedNews` (chapter 3: `printed`, with the month), `emptyAt`, `peaceAt`, `before` (the regions on the day before the war), `winter`, `stoodAgain`, `brokeAgain` (how the last weeks went), `given` and `refused` (points in Moscow’s sum), `trains`, `reopened` (the treaty has put relations with Moscow on a new page), `used`, `movedAt`, `workedThisTurn` |
| One note made by the interface | `metAbroad`: the hint on the map has done its work |

The first two kinds belong together. The other two would be better elsewhere.

## 6. The record

`log` holds every command in the order given, with its month and turn (`engine/log.js`):

| `do` | Also holds |
| --- | --- |
| `decide` | `event`, `option`, and `won` if it was a gamble |
| `respond` | `event`, `stance` (`back`, `denounce`, `lobby`), what was `wanted`, whether they were `swayed`, and the `option` the cabinet took |
| `act` | `id`, `target`, `won` |
| `form` `decline` `accept` `refuse` | Cabinet talks: partners and prices, or the ministry |
| `budget` | Coins on each line |
| `focus` `cancel` | Chapter 1: the main front, an offensive called off |
| `rules` `engine` | It went on under other rules, or in another engine: `to` |

```json
{ "t": "1922-01", "turn": 4, "do": "act", "id": "project", "target": "lats" }
```

**The record is complete.** With the same opening, seed and rules, giving the recorded commands again plays the same campaign to the last digit. A test does this for 36 campaigns, 12 of each chapter.

Campaigns begun before version 0.3.1 have short entries for standing actions only, `[month, id, …]`. Both forms are understood.

## 7. Rules and replay

**A campaign keeps the rules it was begun with** (since 0.8.0). The rules of a chapter are its files in `docs/data/<chapter>/`: 44, 74 and 106 KB in 0.9.5, without a sentence in them. Their *print* is a short name worked out from the content (`engine/begun.js`).

- The browser keeps each set once, as `latvia.rules.<print>`, for as long as a campaign needs it. A file carries its own.
- When a campaign with older rules is opened, the game asks once whether it should keep them or change to the new ones. A change is written into the record.
- Words always come from the present files. A dispatch that no longer has any is left out.
- Rules from a file are checked before use (`engine/check.js`): every function, figure and operator in them has to exist. If something is wrong, the rules of the day are used.
- Campaigns from before 0.8 get the rules of the day, as they always did.

**The newspaper has dice of its own**, worked out from the seed and the turn (`ownDice` in `engine/rng.js`). A new small story changes no campaign.

**Any campaign begun since 0.8.0 can be played again** from its file: `node tools/replay.mjs campaign.json`. `engine/replay.js` uses only `begun`, `log` and the rules, and compares the result with `state`. Thirty campaigns in `tests/golden/` are played again at every test. If they come out differently, either something is broken, or the engine was changed on purpose. Then `ENGINE` in `begun.js` goes up by one, and `node tools/golden.mjs` writes new ones.

## 8. The campaign file

**Save** is beside the Menu, below every dispatch, and on the first screen. The file is JSON for people as well as for the game:

| Part | Content | Read back |
| --- | --- | --- |
| `file`, `use` | What it is, and what to do with it | no |
| `about` | When it was saved, version, chapter, player, date, turn, position | no |
| `story` | Turn by turn: office, headline, and every decision in words | no |
| `state` | The whole of `s` | **yes** |
| `rules` | The rules it was played by, by print | **yes** |

```json
{
  "turn": "January–June 1922",
  "office": "Head of government",
  "newspaper": "THE REPUBLIC HAS ITS CONSTITUTION",
  "decisions": ["Budget: Land and farms 1, Schools 1, Army and border 1, Towns and work 3, Railways and industry 1", "Eighty-eight articles → Let the Saeima choose the President", "Project: A currency worth having"]
}
```

- A file has 47 to 113 KB at the start, nearly all of it rules, and 125 to 210 KB when a chapter is finished. Every change to new rules adds another set ([sizes](headless-and-saves.md#size)).
- Anything under `state` may be changed by hand, for example to try a situation. The game checks the shape of what it loads, not whether it is fair.
- Loading replaces the campaign of the same chapter in that browser, after a question if decisions would be lost. The other chapter is not touched.
- In [Google Drive](../google-drive.md) the same text is stored, with a few properties for the list: `campaign`, `trail`, `turn`, `over`, `who`, `when`, `years`.
- Files written before version 0.3.1 held only the state, on one line. They still load.

## 9. Storage

| Key in the browser | Content |
| --- | --- |
| `latvia1918.save` | The current campaign of chapter 1 |
| `latvia1920.save` | The current campaign of chapter 2 |
| `latvia1934.save` | The current campaign of chapter 3 |
| `latvia1918.before`, `latvia1920.before`, `latvia1934.before` | The campaign that the current one of the chapter took the place of. “Bring it back” lets the two change places. A finished one never pushes out an unfinished one |
| `latvia1918.results`, `latvia1920.results` | Up to five results each for the next chapter |
| `latvia.chapter` | The chapter opened last |
| `latvia.save` | Where the Save button saves: `drive` or `file` |
| `latvia.drive` | The address of the Google account in use, if Drive is |

- Storage belongs to one browser on one device. The campaign file is the way to move a campaign.
- A save is written after every decision, before the screen is redrawn. The dice are part of it, so reloading does not change what will happen.
- On loading, `validate()` checks the version, the phase, that every figure is a number, and that parties, regions and blocs are known. Then `resume()` passes over a waiting dispatch that no longer exists.
- **A new figure in `STATS` makes older saves of chapter 2 invalid**, because every figure must be present. Raise `SAVE_VERSION`, or fill in the missing one while loading.

## 10. Finished text inside the state

Most of the state is language-free: ids and numbers. These fields hold finished sentences. `tongue` says in which language (`en` or `lv`; missing in saves from before 0.9.0, which are English). After a switch the campaign is told again from its record, and they are written anew: see [languages.md](languages.md#4-changing-the-language-in-the-middle-of-a-campaign).

`paper` · `papers` · `kept` · `notes` · `history[].head` · `over` (title, text, rank, names of the parts) · `score.rows` · `cabinetName` (chapter 1) · `cabinet.promises[].label` (chapter 2)
