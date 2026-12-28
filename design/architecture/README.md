# Architecture

An analysis of version 0.3 (commit `4101376`), 25 December 2026. It describes the code as it is, including the parts that do not yet do what we want. Counts and percentages were measured on that version. Saving to files, and the record of decisions, were extended the same evening in version 0.3.1, and [saving to Google Drive](../google-drive.md) was added in version 0.4.0. Both are described as they are now. **Chapter 3 came in version 0.5.0.** Section 13 says what it added and changed; counts in the other sections are still those of version 0.3.

| Page | For |
| --- | --- |
| **This page** | How the parts fit together, how a turn works, which choices were made and why |
| [state.md](state.md) | Every field of the saved state, and what is kept where |
| [tuning.md](tuning.md) | Where each weight lives, how to change it, and which ones matter most |
| [evolution.md](evolution.md) | What Latvian, chapter 3, a new look or a desktop version would need, what is weak today, and in which order to proceed |
| [languages.md](languages.md) | Version 0.9.0: how two languages work, how to correct a text, how to add a language |
| [engine.md](engine.md) | **Version 0.9.5:** the whole engine in one place. Rule language, dispatches, turns, the rules of each chapter, how separate the chapters are and how one leads to the next, every command, and what is Latvian in the code |
| [general-engine.md](general-engine.md) | What it would take to make an engine that knows no country and gets everything from its rules, with trials |
| [headless-and-saves.md](headless-and-saves.md) | **Version 0.9.5:** which version opens which save, what a file contains, replay, playing without a screen, and how far regions, countries and histories can be bent |
| [playtest-harness.md](playtest-harness.md) | **A plan:** automatic players that follow a strategy through whole campaigns, 1,000 times if need be. With a working trial and its results |

## 1. The short answer

| Expectation | Finding | |
| --- | --- | --- |
| Game logic is separate from the interface | The rules never import anything from the interface, and there are no circular imports. Packed into one file and run in an empty JavaScript environment, with nothing from a browser or from Node, they played a campaign to exactly the same final state | **Yes** |
| The interface can be changed freely | It can be replaced without touching the rules. Colours and type are partly variables: 31 of them, but another 134 colours are written directly into the styles | **Mostly** |
| Events are configuration | All 129 events and 62 standing actions are JSON: dates, conditions, effects, odds and text | **Yes** |
| Weights are in configuration files | About 2,600 numbers are in JSON. About 650 more are still written into the rules, among them the formulas for war, coalitions and money | **Half** |
| Loading of content is separate | One function fetches the files, another assembles them. The tests use the second without the first | **Yes** |
| State is explicit and preserved | One plain object holds the whole campaign, including the random generator. It is saved after every decision | **Yes** |
| Anybody can look inside and change it | Nothing is compiled or hidden. The published files are the source files | **Yes** |
| Latvian and English switch | Since 0.9.0. No sentence for players is left in the code. A campaign is told again when the language changes: [languages.md](languages.md) | **Yes** |
| Chapters are independent | Each has its own rules, data and screens behind one shell. Chapters 2 and 3 share one turn cycle, chapter 1 still has its own | **Mostly** |
| Could move to another front end | The rules and data, yes. The advisers’ judgement and all goals shown to the player live in the interface and would be left behind | **Mostly** |

The largest gap between the plan and the code is the weights. It is described, with a way to close it, in [evolution.md](evolution.md).

## 2. The parts

```mermaid
flowchart TB
  subgraph DATA["docs/data · JSON: what the game says, and most of its numbers"]
    D1["Rules<br/>1918/ · 1920/ · 1934/"]
    D2["Wording, same ids<br/>lang/en/ · lang/lv/<br/>1918/ · 1920/ · 1934/ · common.json"]
    DS["chapters.json · map.json"]
  end
  subgraph ENGINE["docs/js/engine · the rules, no browser code (4,500 lines)"]
    LOAD["content.js<br/>load and assemble"]
    SH["Shared<br/>dsl · rng · calendar · arrivals · chapters<br/>press · forces · begun · check · replay"]
    R1["Chapter 1<br/>turn · war · economy · ai<br/>special · news · endings"]
    CY["cycle.js<br/>turn cycle of chapters 2 and 3"]
    R2["Chapter 2 · republic/<br/>turn · parliament · economy · ai<br/>special · start · news · endings"]
    R3["Chapter 3 · thirties/<br/>turn · regime · reports · sum · front<br/>economy · special · start · news · endings · forces"]
  end
  subgraph UI["docs/js/ui · the screens (3,000 lines)"]
    U0["Shared<br/>map · sheets · belt · dom · format<br/>saving · save · story · drive<br/>signs · keys · newer · report"]
    U1["Chapter 1<br/>play-1918 · panels"]
    U2["Chapter 2 · republic/<br/>play · panels · sheets · chamber · words"]
    U3["Chapter 3 · thirties/<br/>play · panels · sheets · sum · advice · borders · words"]
  end
  MAIN["main.js · the shell (285 lines)<br/>first screen, menu, files, redraw"]
  CSS["docs/css<br/>style.css · republic.css · thirties.css"]
  STORE[("Browser storage,<br/>campaign files,<br/>Google Drive")]
  TOOLS["tools/ and tests/<br/>automatic players, balance, checks"]

  D1 & D2 & DS --> LOAD
  R1 --> SH
  CY --> SH
  R2 --> CY
  R3 --> CY
  R3 --> R2
  U1 --> R1
  U2 --> R2
  U3 --> R3
  U3 --> U2
  U1 --> U0
  U2 --> U0
  MAIN --> LOAD
  MAIN --> U1
  MAIN --> U2
  MAIN --> U3
  U0 --> STORE
  CSS -.-> UI
  TOOLS --> ENGINE
```

An arrow means “uses”. Two things follow from their direction:

- **Nothing points from the rules to the screens.** The tests and the balance simulator are a second user of the rules, with no screen at all. A new front end would be a third.
- **The rules of chapters 1 and 2 do not know each other.** What passes between them is a small, versioned [result](state.md#4-what-one-chapter-hands-to-the-next). Chapter 3 uses chapter 2’s rules for cabinets, budgets and elections, because a saved parliament goes on under them. The screens are less strict: chapter 2 borrows two helpers from chapter 1, and one shared file does too.

There are no libraries and there is no build step. The `.js` files that GitHub Pages serves are the ones we edit.

### Two objects

Almost every function takes the same two arguments:

| | `s`, the state | `c`, the content |
| --- | --- | --- |
| Holds | This campaign: date, figures, who holds what, what was decided | This game: events, actions, places, tables, texts |
| Comes from | `newGame()` or a save | The JSON files of the chapter |
| Changes | With every decision | Never while the game runs |
| Saved | Yes, 3 to 85 KB | Its rules, since 0.8.0. Not its words |

Until 0.7 `c` was not saved, and a changed weight took effect at once in campaigns that were already running. **Since 0.8.0 a campaign keeps the rules it was begun with** and is offered the new ones ([how](state.md#7-rules-and-replay)). For tuning this means: begin a new campaign, or accept the new rules. Words always come from the present files.

## 3. Choices, reasons and costs

| Choice | Why | What it costs |
| --- | --- | --- |
| **Static files, no build, no dependencies** | GitHub Pages can serve it. Anybody can read, copy and change it. Nothing will need upgrading in five years | 95 to 104 small requests on the first visit, 410 to 460 KB compressed. Editors get little help from types |
| **Rules without browser code** | Thousands of automatic campaigns can be played in seconds, about 15 ms each | Every value the screen shows must be asked for |
| **Events in JSON with a small rule language** | Writers can add an event without touching code, and a test can check every reference | Anything that needs real calculation has to become a named function in `special.js` |
| **One plain state object, changed in place** | Simple to save, inspect and compare | There is no undo and no list of past states. A screen could change the state by accident, and in one place it does ([evolution.md](evolution.md#7-weaknesses-found)) |
| **Random numbers from a seed kept in the state** | Reloading does not re-roll the dice. The same campaign can be replayed exactly in a test | Adding one draw changes everything that follows. Since 0.8.0 the newspaper has dice of its own, and golden campaigns notice if the engine itself changes |
| **Time as a count of months** | Turns of one, two, three, four or six months use the same arithmetic | Day dates are only text |
| **Separate rules for each chapter** | A war and a parliament have little in common. A general engine would have fitted neither | The turn cycle exists twice: once for chapter 1, once for chapters 2 and 3 |
| **Screens drawn by hand, without a framework** | Small, and no build. The whole visible page is redrawn after each action, so it cannot disagree with the state | Focus and scroll position must be restored by hand. Large lists would become slow |
| **The map is SVG** | Sharp at any size, every region can be selected, reached by keyboard and styled | Label positions are set by hand for each region, in code |
| **Wording in files of its own, by language** | Translators and editors see only words | A new event is written in three places: rules, English, Latvian |

## 4. Opening the page

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant M as main.js
  participant L as content.js
  participant P as Chapter screens
  participant S as save.js
  B->>M: index.html loads the styles and one module
  M->>S: Which chapter was open last?
  M->>L: loadContent("1920")
  L->>L: Fetch 11 JSON files at the same time
  L->>L: assemble(): add envoys, defaults, look-up tables
  L-->>M: c, the content
  M->>P: BOOKS["1920"](app)
  P-->>M: header, footer, panel, sheet, draw, begin …
  M->>B: Put up the map
  M->>S: Is there a campaign to continue?
  S-->>M: A checked state, or nothing
  M->>B: First screen
```

- **Fetching and assembling are two functions.** `loadContent` fetches; `assemble` turns the parts into `c`. The tests call `assemble` with files read from disk, so what they check is what the browser runs.
- **Only the chosen chapter’s data is loaded.** Changing chapter loads the other set and keeps both. The code of both chapters is always loaded.
- **`assemble` does three things only:** it creates one “send an envoy” action per country, fills in the defaults of actions (head of government only, one decision), and builds look-up tables by id.
- **Addresses are relative**, because the site lives under `/Latvia_1918/`. The local server uses the same path, so a wrong address fails there first.

## 5. The turn

A campaign is always in exactly one phase, stored in `s.phase`. The phase decides what the player may do, and the screens only read it.

**Chapter 1**

```mermaid
stateDiagram-v2
  [*] --> event: newGame
  event --> event: decide / respond, more dispatches waiting
  event --> act: no dispatches left
  act --> act: act, setFocus, cancelOffensive
  act --> paper: endTurn
  paper --> event: closePaper, next turn begins
  paper --> act: closePaper, nothing waiting
  paper --> over: closePaper, the campaign has ended
  over --> [*]
```

**Chapter 2** adds two phases, `talks` and `budget`. After every step one small function, `settle()`, looks at the state and chooses the next phase, always in the same order. Cabinet talks come first, because nothing else can be decided without knowing who governs.

```mermaid
stateDiagram-v2
  state "settle() chooses" as settle
  [*] --> settle: newGame
  settle --> talks: 1. a cabinet must be formed
  settle --> budget: 2. January, and you lead
  settle --> event: 3. a dispatch is waiting
  settle --> act: 4. otherwise
  talks --> settle: form, decline, accept a post
  budget --> settle: budget
  event --> settle: decide, respond
  act --> act: act
  act --> talks: reshuffle, resignation, no confidence
  act --> paper: endTurn
  paper --> settle: closePaper, next turn
  paper --> over: closePaper, the end
  over --> [*]
```

Chapter 1 has a `settle()` too, with only the last two choices.

**Length of a turn.** Chapter 1 works it out from the state: a month while there is a crisis (`inCrisis`), otherwise up to the end of the quarter. Chapter 2 follows the calendar (`spanAt`): half-years, with a short first autumn and monthly turns in spring 1934. Everything that happens “per month” or “per half-year” is scaled by `s.span`.

### Beginning a turn

1. Decisions are handed out: `maxActions`.
2. Everybody else plans (chapter 1: `planMoves`), or a fallen cabinet is replaced (chapter 2).
3. Every event whose window touches this turn is queued by priority. Events with a `chance` may stay away. If little is happening, one or two invented fillers are drawn.
4. `settle()` decides what the player sees first. Conditions are tested when an event’s turn comes, not when it is queued, because an earlier answer may have changed them.

### Ending a turn

| | Chapter 1 | Chapter 2 |
| --- | --- | --- |
| 1 | The rival cabinet acts, if you are out of office | The rival cabinet works, if you are not its head |
| 2 | `resolveWar`: enemy attacks, then offensives | `auditProjects`: promises about laws |
| 3 | Regions gained and lost change the moods | `runSeason`: budget, crisis, prices |
| 4 | For each month: `runMonth`, `driftForces` | `driftMoods`, `driftParty` |
| 5 | `moveSeat`: where the government sits | `runPolitics`: partners walk out, cabinets fall |
| 6 | `runPolitics`: a vote of confidence | |
| 7 | `buildPaper` | `buildPaper` |
| 8 | `checkEnding` | `checkEnding` |

Each step reads and changes `s` and leaves notes in `s.notes`. The newspaper is made from those notes, sorted by weight, so a new rule gets into the paper by leaving a note.

## 6. One decision, from click to screen

```mermaid
sequenceDiagram
  autonumber
  actor You
  participant UI as Panel or sheet
  participant P as play.js (chapter)
  participant G as turn.js (rules)
  participant L as dsl.js
  participant S as save.js
  You->>UI: Press “Next step” on the new currency
  UI->>P: on.act("project", "lats")
  P->>G: act(s, c, "project", "lats")
  G->>G: why(): allowed? affordable? any decisions left?
  G->>L: resolve(): draw, then apply the effects
  L-->>G: won, text, list of changes
  G->>G: Note for the newspaper, entry in the record
  G-->>P: Outcome
  P->>S: store(s)
  P->>UI: Redraw everything from s
  UI-->>You: Result, changes, new figures
```

- **The rules check again.** A disabled button is a courtesy; `act()` refuses an illegal move itself.
- **The odds on the button are the odds that are rolled.** Both come from `chance()`. A test plays the same motion of no confidence 3,000 times and compares.
- **The list of changes** (`deltas`) is what the coloured labels show. The rules report `{path, from, to}`; the interface chooses the words.

What the screens may ask of the rules is not written down anywhere as a contract, but it has a clear shape:

| | Chapter 1 | Chapter 2 |
| --- | --- | --- |
| **Commands** (change the state) | `decide` `respond` `act` `setFocus` `cancelOffensive` `endTurn` `closePaper` | `form` `declineLead` `acceptPost` `declinePost` `budget` `decide` `respond` `act` `endTurn` `closePaper` |
| **Questions** (change nothing) | `currentEvent` `eventOptions` `listActions` `threats` `motionChance` `offensiveOdds` `holdOdds` `monthlyBalance` … | `currentEvent` `eventOptions` `listActions` `offers` `whyNot` `riskParts` `risk` `askChance` `income` `ceiling` `lineEffect` … |

## 7. The rule language

`dsl.js` reads conditions, effects and odds from JSON. `makeLanguage()` builds it for the figures of a chapter, so both chapters share the syntax and not the vocabulary.

An option from the last night of chapter 2, slightly shortened:

```json
{
  "id": "stop", "label": "Put down the pen, and walk across to the Saeima",
  "odds": { "base": 0.13, "min": 0.03, "max": 0.36,
            "mods": [["flag.warned", 0.045], ["trust", 0.0035, 45]] },
  "win":  { "effects": [["fn", "after", "parliament", "saved"]], "result": "…" },
  "lose": { "effects": [["fn", "after", "theirs", "outside"]], "result": "…" }
}
```

```mermaid
flowchart LR
  O["Option or action"] --> E1["Apply its effects"]
  E1 --> Q{"Has odds?"}
  Q -- no --> R["Result"]
  Q -- yes --> C["chance = base + Σ weight × (value − reference)<br/>kept between min and max"]
  C --> D{"rand(s) below chance?"}
  D -- yes --> W["Apply win"]
  D -- no --> X["Apply lose"]
  W & X --> R
  R --> N["Text, headline, list of changes"]
```

| | Form | Example |
| --- | --- | --- |
| Condition | `[path, operator, value]`, or `any`, `all`, `not` | `["rel.britain", ">=", 20]` |
| Add | `[path, number]` | `["trust", -3]` |
| Set | `[path, anything else]`, or `["=", path, number]` | `["flag.convention", true]` |
| Calculate | `["fn", name, …]` | `["fn", "recruit", 1.5]` |

- **Limits are applied everywhere.** Each figure has a lowest and a highest value (`STATS`).
- **Praise wears off.** Moods have diminishing returns (`soften`): +6 on a public mood of 90 adds about 1.2.
- **There are 21 named functions**, 15 in chapter 1 (two of them no longer used) and 6 in chapter 2, for things a list of additions cannot express, such as an election or the April coup.
- **A wrong name is an error, not a silent nothing.** With `peopel` in one effect, `npm test` stops at “Unknown path: peopel”.

How to write an event is explained in [simulation-model.md](../simulation-model.md).

## 8. What each chapter calculates

**Chapter 1** is about force. Outside armies follow historical tables by month and are pushed off course by what happens. A battle compares two strengths: `chance = 0.5 + 2.2 × (A − D) / (A + D)`. Money, food, morale and the council’s confidence are settled every month. A head of government whose confidence falls below 24 may be voted out.

**Chapter 2** is about arithmetic between people. A cabinet needs partners; each has goodwill (0–100) and a price. The chance of losing office is a sum of named reasons, and the Saeima tab shows the same list. The yearly budget moves five figures, each needing `1 + figure / 50` coins to stand still.

**Opponents.** While the player is out of office another cabinet governs by the same rules.

- In chapter 1 it chooses from the player’s own actions, scored by a table in `ai.js`. **A new action that is not in that table scores 1, against 5 to 14 for a useful one, so rivals will hardly ever choose it.**
- In chapter 2 it pushes on with projects its partners like. There is no list to maintain, apart from special treatment of the dam, land reform, the currency and Latgale.
- On dispatches it leans towards what happened in reality (weight 5 against 1.2), unless the event says otherwise (`lean`).

The same judgement plays the automatic campaigns in the tests. Balance figures therefore describe that player, not people.

## 9. The screens

`main.js` is a shell that knows no rules. A chapter gives it one object:

| Part | Returns |
| --- | --- |
| `header()` `footer()` `panel()` | What belongs in those places now |
| `sheet()` | What lies on top of the map (dispatch, newspaper, talks, budget, ending), or nothing |
| `draw(selected)` | The map |
| `on` | What happens when something is pressed |
| `begin(data)` `keep()` | A new campaign; what to keep when one ends |
| `help()` `sources()` `title` `blurb` `foot` | Texts for the first screen and the menu |

**Drawing.** After each action `render()` asks for all of these again and replaces the page’s contents. Only the map’s land stays in place. What is merely on screen (which tab, which partner is being considered, which coins are laid out) is kept in `view`, apart from the state, and is not saved.

**Look.** Colours, type and spacing are in two style sheets. As a test, 13 variables were overridden with a light theme. The frame, tabs, buttons and links followed at once. The introductions became unreadable and the map’s labels vanished, because those colours are fixed, or because one variable (`--linen`) is both the colour of text and the colour of Latvia. The structure of a screen (what stands beside what) is in the JavaScript that builds it.

**Text safety.** All text enters the page as text, never as HTML, so neither a data file nor a campaign file from a stranger can run code.

## 10. Saves, and passing from one chapter to the next

```mermaid
flowchart LR
  P1["Chapter 1<br/>campaign"] -- "resultOf()" --> OK{"Rīga, two more<br/>regions, ceasefire?"}
  OK -- no --> STOP["Ends here"]
  OK -- yes --> RES[("Results<br/>the latest five")]
  RES --> ST["settleOpening()"]
  HIST["start.json<br/>history itself"] --> ST
  ST --> P2["Chapter 2<br/>campaign"]
  P2 -- "resultOf1920()" --> OK2{"Does a state<br/>go on?"}
  OK2 -- "coup, by whomever" --> P3A["Chapter 3<br/>the chair"]
  OK2 -- "Saeima saved" --> P3B["Chapter 3<br/>the hundred"]
  OK2 -- no --> STOP
  HIST2["1934/start.json<br/>start-saeima.json"] --> P3A & P3B
```

A finished campaign is reduced to a **result**: facts in a shape that does not depend on the rules that produced them. History itself is written in the same shape, so chapter 2 begins the same way from either. Chapter 3 joins in the same manner, with one file of history for each of its two ways. Details are in [state.md](state.md).

- Each chapter has one automatic save in the browser, written after every decision. **Save** writes the whole campaign to a [file](state.md#8-the-campaign-file), at any moment of the game, and any computer can load it. The same file can go to [Google Drive](../google-drive.md).
- Opening a campaign asks first if the one in the browser has decisions that would be lost (`take` in `saving.js`).
- A dispatch that has since been removed from the game is passed over when a campaign is picked up (`resume`).
- A save from another version, or a damaged one, is refused, and the player starts afresh. There is no conversion of old saves yet. Raise `SAVE_VERSION` whenever the state changes shape.
- If the browser blocks storage the game still runs, and the menu says that nothing is being saved.
- `?chapter=1920` in the address opens a chapter directly. Otherwise the last one opened comes back.

## 11. Checks, publishing, map

**Tests.** `npm test` runs 183 tests in about four minutes, without a browser:

| File | Checks |
| --- | --- |
| `content.test.mjs`, part of `republic.test.mjs` | Every path, flag, function, window and headline in the data |
| `engine.test.mjs`, `republic.test.mjs` | Campaigns of every party reach an end, limits hold at every step, saves load, balance stays in range |
| `chapters.test.mjs` | The rule for going on, and the result |
| `saves.test.mjs` | A file brings back the same campaign in every phase; older files load; the recorded commands, given again, play the same campaign |
| `drive.test.mjs` | Saving to and opening from Google Drive, with a stand-in for Google; the settings; the version shown is the version of the project |
| `interface.test.mjs`, part of `republic.test.mjs` | Advisers only point at things that can be done |
| `thirties.test.mjs`, `thirties-interface.test.mjs` | Chapter 3: data and wording fit together, every ending can be reached, the chances shown are the chances rolled, the truth is always inside the range, balance, advice |
| `thirties-logic.test.mjs` | Chapter 3 does not contradict itself. Many campaigns are played, and whatever could be read or done is held against war or peace, the season, and who holds which region. Nothing private is printed. Every possible winter leads to a border that could exist |
| `explained.test.mjs` | The explained odds, the list of fronts, the page between chapters and the use of projects say what the engine does |
| `government.test.mjs` | Nobody loses office without a page and a line in the newspaper; the President asks as often as the dispatch said; the party moves by the figures on the desk; what chapter 1 does to the opening of chapter 2 |
| `early-thirties.test.mjs` | Second works, the count of votes for the constitution, crisis works, six treaties: each in its time, once, and unknown to campaigns under older rules |
| `prices.test.mjs` | Every answer and every button is tried on a copy: nothing takes money, men, rifles or food that was not printed |
| `golden.test.mjs`, `arrivals.test.mjs`, `repeats.test.mjs` | Old campaigns replay under their own rules; when dispatches come; how much a second campaign repeats |
| `pages.test.mjs`, `press.test.mjs`, `screen.test.mjs` | Pages built with a stand-in for a document; what the newspaper may print; every engraving has a dispatch and a description, dark neighbours, the lines of the desk |

There is no automatic test of how the screens look in the repository. They were played through with a scripted browser before each release.

**Publishing.** Anything merged into `docs/` on `main` is live within a minute or two. Run `npm test` first. Notes, tests and tools are outside `docs/`, so they are not published as web pages. `.nojekyll` makes Pages serve the files unchanged.

**Version.** The foot of the first screen shows the version and the time of the last commit that changed the game. The number comes from `package.json`. The time is written into `docs/js/engine/version.js` by a commit hook, which each clone switches on once with `npm run hooks`. After an edit made on the GitHub website the time stays as it was, until the next commit with the hook or `npm run stamp`.

**Map.** `docs/data/map.json` is generated by `tools/build_map.py` (Python with Shapely) from the `world-atlas` npm package, which repackages Natural Earth. To rebuild it, run `npm pack world-atlas`, unpack it, install `topojson-client`, run `node tools/extract_countries.cjs`, then `python3 tools/build_map.py` in the same folder.

## 12. Typical changes, and where to make them

| To … | Change | Code needed |
| --- | --- | --- |
| Correct a text | The entry in `docs/data/lang/<language>/<chapter>/`, or in `common.json` there: [how](languages.md#1-correcting-a-text) | No |
| Correct a date or an odds figure | The entry in `docs/data/<chapter>/` | No |
| Add an event | A new entry in `events.json`, with its wording under the same id in `lang/en/` and `lang/lv/`. It appears by itself when its window comes | No |
| Add something the player can do in a country | A new entry in `actions.json` with `"group": "country:sweden"` | No. In chapter 1, add a score in `ai.js` if rival cabinets should use it |
| Add small news, a voice or an advertisement | A new entry at the **end** of its list in `news.json`: the rule and an id in `data/<chapter>/`, the wording under the same id in `data/lang/en/<chapter>/` and `lv/`. Lists must be equally long in both | No |
| Give a dispatch a picture | `picture` in its wording: what can be seen, for people who cannot see it. The drawing is `assets/engravings/<id>.svg`. The present ones are drawn by `tools/engrave.mjs`: a new scene there, then `node tools/engrave.mjs` | Only for the drawing |
| Let a neighbour go dark | `shut` in `countries.json`: the first month without a parliament. `shutNote` in its wording is the line below its name | No |
| Add a national project | `projects` in `scenario.json` of chapter 2 | No |
| Give an event an effect that must be calculated | A named function in `special.js`, called with `["fn", …]` | A few lines |
| Change a label | `data/lang/<language>/common.json`, in chapter 3 `1934/words.json` | No |
| Add an adviser’s remark | `advice()` in the `panels.js` of the chapter, and its words in both languages | Yes, a line |
| Add a figure, such as “health” | `STATS`, the rule that moves it, its gauge in `play.js`, its name in `words.js` or `format.js`. Older saves become invalid | Yes |
| Add a phase to the turn | `settle()`, a command, a sheet, and `validate()` | Yes |
| Add a chapter | See [evolution.md](evolution.md#4-chapter-3) | Yes |

After any of these: reload the page, then run `npm test`.

## 13. What chapter 3 added

| New | Where | Why |
| --- | --- | --- |
| **One turn cycle for two chapters** | `engine/cycle.js` | Dispatches, answers, standing decisions and the record. A chapter hands over what is its own (extra reasons why something cannot be done, what follows an answer). Chapter 2 was moved onto it without changing a single result |
| **Wording apart from rules** | `engine/wording.js`, `data/lang/en/1934/` | `overlay()` lays the words over the rules by `id`, or by position in a list. `c.say('ui.sum.title')` gives a sentence. The rules never contain one |
| **Weights in a settings file** | `data/1934/rules.json`, read as `c.rules` | Everything that is not in a dispatch |
| **Two ways through one chapter** | `s.way` | The same calendar, neighbours and tests. The leader’s way has pillars and chairs, the other the Saeima of chapter 2 |
| **Ranges instead of figures** | `engine/thirties/reports.js` | `report()` gives the lowest and highest value a leader is told. `spread()` calculates any chance at both ends, so what depends on a hidden figure is shown as a range too |
| **Chances that belong to no single option** | `GAUGES` in `engine/thirties/turn.js` | An option says `"shows": "june"`, and the button prints the chance that will be rolled |
| **One description of the situation** | `engine/thirties/situation.js` | War or peace, the season, what became of the neighbours. Conditions ask for it with the paths `season`, `month.6`, `estonia` and `first.war`, screens with `standing()` |
| **What can be signed in March 1940** | `engine/thirties/peace.js` | The price depends on the winter (`terms`, 0 to 4), the land that goes on the map. Conditions ask with `terms`, `ceded`, `cancede` and `had.<region>` |
| **Variants** | `variants` in the data, `dress()` in `engine/wording.js` | An option, action, dispatch, country or ending can be worded, or can work, differently in a certain situation. Every variant whose condition holds is laid over the thing, the later ones on top. The record notes which was worn |
| **The same thing in other words** | `more` in the data, `retold()` in `engine/wording.js` | A list of other results, headlines and texts for what is done often. The second time the first of them is used, and so on, round and round. No dice are needed: the record of the campaign is counted. A variant with a result of its own has a list of its own |
| **War closes what it should** | `war` on every action: `true`, `false` or `"only"` | A test fails if an action does not say |
| **Borders that change** | `ui/thirties/borders.js` | Memel, Poland and Vilnius are pieces of the old outlines, seen through rough windows. The map file stayed as it is |
| **Armies in signs** (0.7) | `engine/forces.js`, `engine/thirties/forces.js`, `ui/signs.js` | The rules side turns a campaign into fronts, sides, kinds and numbers: `{ region, them, us, odds }`. The screen only draws them, on the map and on the Defence tab. A test compares the length of the rows with the odds |
| **What the paper is not told** (0.7) | `engine/press.js` | Private decisions, their public versions and the volume of old numbers, for all three chapters. See [public versions](../newspaper-public-versions.md) |
| **Small helpers of the screen** (0.7) | `ui/keys.js`, `ui/newer.js`, `ui/report.js` | Numbers and Enter; the notice about a newer version; the text of a report |

- In `data/` the split is strict: a test joins the files and fails if a rule has no words, or if words belong to no rule.
- Adding a dispatch to chapter 3 means one entry in each of the two `events.json` files, with the same `id`. The same goes for a variant: its condition stands among the rules, its words in the wording.
- The newspaper prints a result if the option has a headline, or `"print": true`. Everything else is private, and may have a `public` version. That holds for chapter 2 as well. A result that is printed never says “you”: a test reads whole campaigns for it.
- `tools/bots-1934.mjs` holds the automatic players. Each has a plan, from “guns only” to “two buyers”.
