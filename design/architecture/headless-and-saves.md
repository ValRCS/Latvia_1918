# Saves, replay and play without a screen

An analysis of version 0.6.1 (commit `faef038`), 26 December 2026. Back to the [overview](README.md).

**Status:** sections 1 to 5 describe the code as it is, and every figure in them was measured. Sections 6 to 8 are proposals. Nothing in the game was changed, and nothing here is meant for version 0.7.

Asked for by Valdis: how complete is a save, how well can a campaign be replayed from it, can the game be played without the interface, and how far can the engine be bent if we later want more regions, other countries or stranger histories?

## 1. The short answer

| Question | Finding | |
| --- | --- | --- |
| Does a save hold the whole campaign? | Yes. The state and every command of the player. A campaign goes on from it exactly | **Yes** |
| Can a campaign be replayed from its save alone? | Yes, if it began from history and the rules have not changed since: 600 of 600 | **Mostly** |
| … if it goes on from the player’s own earlier chapter? | No. The save names that campaign but does not contain its result: 0 of 149. With the earlier files at hand, 149 of 149 | **No** |
| … after a new release? | Only if nothing changed that touches the dice, and a new item in the newspaper is enough to do that. The save does not say which rules it was played under | **No** |
| Is size a concern? | No. Three finished chapters are about 150 KB as readable files. The limit when loading is 5 MB | **Fine** |
| Can it be played without a screen? | Yes. The rules never use the interface. One small layer played all three chapters: 48,589 commands, none refused | **Yes** |
| Is there one clean interface for that? | No. Three modules with slightly different functions, and some pieces that live with the screens | **Half** |
| Are events general? | Yes. New ones, with conditions, odds and consequences, need no code | **Yes** |
| More regions? | Not today: with a sixth region most campaigns of chapter 1 end without a valid score. 15 changed lines in the rules were enough to make it work | **Nearly** |
| More or fewer countries? | A country as somebody to deal with is data. A country with a will of its own is code | **Half** |
| Latvia going over to Moscow or Berlin, or a union with Lithuania? | It can be told within a chapter. It cannot be carried into the next one, or have an ending of its own, without code | **Not yet** |

**In one sentence:** the foundation is right and needs no rebuilding. What is missing is small: the opening and a mark of the rules in the save, separate dice for the newspaper, and one written interface.

## 2. What a save contains

The state is one plain object, `s`, holding only text, numbers, lists and objects. This was checked at 4,262 moments of 40 campaigns: written as JSON and read back, it is the same every time. The meaning of each field is explained in [state.md](state.md). This is the complete list as found in real campaigns, by purpose.

| Purpose | All chapters | Chapter 1 only | Chapters 2 and 3 | Chapter 3 only |
| --- | --- | --- | --- | --- |
| Which campaign | `v` `build` `seed` `party` `leader` | `scenario` | `chapter` `bloc` `from` | `way` |
| Where we are | `t` `span` `turn` `phase` `ap` | | `apTurn` `budgetDue` | |
| The dice | `rng` | | | |
| The country | `stats` `rel` `regions` `flags` `office` | `forces` `stance` `seat` `election` `cabinetName` | `blocs` `chamber` `cabinet` `talks` `fell` `out` `projects` `budget` `lost` | `pillars` `chairs` `callup` `war` `orders` `outAt` |
| Dispatches and decisions | `queue` `leanings` `done` `cool` | `plan` `orders` `focus` | `extra` | `inspected` |
| For the page of this turn | `notes` `paper` `opening` | | `openingMoods` `marks` | `told` |
| The record | `log` `history` `over` | | `score` (chapter 2) | |

Three things to know:

- **`orders` means two things.** In chapter 1 it is the offensive that was ordered, in chapter 3 a list of guns on their way.
- **`flags` is a large drawer.** 38 different flags were seen in chapter 1, 34 in chapter 2 and 55 in chapter 3. Story, hidden figures and bookkeeping lie side by side.
- Not yet described in state.md: `scenario`, `openingMoods`, `inspected`, `outAt`.

### The record of commands

`log` holds each command with its month and turn:

| `do` | Holds | Example |
| --- | --- | --- |
| `decide` | dispatch, answer, whether a gamble came off | `{"t":"1918-11","turn":1,"do":"decide","event":"proclamation","option":"army"}` |
| `respond` | the same from opposition: stance, what was wanted, whether they listened | `{…,"do":"respond","event":"liepaja","stance":"lobby","wanted":"ships","swayed":false,"option":"ships"}` |
| `act` | action, target, whether it came off | `{…,"do":"act","id":"ru-envoy","won":false}` |
| `form` `decline` `accept` `refuse` | cabinet talks | `{…,"do":"form","picks":{"left":[0,1]}}` |
| `budget` | coins on each line | `{…,"do":"budget","lines":{"farms":3,"schools":2,"army":1,"towns":2,"trade":1}}` |
| `focus` `cancel` | main front, offensive called off | `{…,"do":"focus","target":"riga","on":true}` |

Ending a turn and folding the newspaper are not recorded. They follow from the turn numbers.

### Size

Typical finished campaigns, played by the automatic players:

| | Commands | State | Readable file | Compressed |
| --- | --- | --- | --- | --- |
| Chapter 1 | 90 | 18 KB | 35 KB | 7 KB |
| Chapter 2 | 154 | 26 KB | 55 KB | 11 KB |
| Chapter 3 | 145 | 30 KB | 59 KB | 12 KB |
| 1918 to 1940 | 389 | 74 KB | 147 KB, at most 153 | |

The openings and commands alone take 28 KB. Version 0.7 plans to keep old newspapers, about 28 KB more for a campaign. All of that stays far below a megabyte.

### What a save does not say directly

For analysis these are missing from the file: the odds that were shown, the answers that were not chosen, the battles of past turns, what rival cabinets did, and earlier newspapers. **All of them come back in a replay**, because the rules calculate them again. This is why replay matters more than a longer file.

## 3. How well a campaign can be replayed

### Under the same rules: exactly

| Test | Result |
| --- | --- |
| 600 finished campaigns, all chapters, both ways through chapter 3 | 600 identical, to the last digit |
| 13,890 saves from the middle of campaigns | 13,890 identical |
| 149 linked campaigns, 1918 to 1940, with all three files | 149 identical |

A replay takes 5 to 8 milliseconds a chapter.

### Four gaps

**1. The opening of a continued campaign is not in the save.** Chapters 2 and 3 begin from a [result](state.md#4-what-one-chapter-hands-to-the-next). The save keeps only `{"source":"played","campaign":"…","date":"1920-08"}`. The result itself would take 1.4 KB for chapter 2 and 2.2 KB for chapter 3.

**2. The save does not say which rules it was played under.** `build` is the release in which the campaign began. If it went on under a newer one, nothing records that. Commands from older releases, given again under 0.6.1, 60 campaigns each:

| Played under | Chapter 1 | Chapter 2 | Chapter 3 |
| --- | --- | --- | --- |
| 0.3.1 | 60 identical | 0, all stop at a command that no longer fits | – |
| 0.5.0 | 60 identical | 0, all stop | 0, all stop |
| 0.5.2 and 0.6.0 | 60 identical | 60 identical | 29 take the same course, 3 another, 28 stop |

*Loading* is not affected: the finished saves of all these releases are accepted by 0.6.1.

A replay that stops is at least honest. One that runs through and tells another story is worse. Changing the upkeep of the army in chapter 1 from 0.46 to 0.47 gave 57 of 60 campaigns another course without any error. A replay must therefore always be compared with the state in the same file.

**3. Everything shares one set of dice.** Each random number moves the next one along. The newspaper takes 30% of all draws in chapter 2 and about 28 to 38% in chapter 3. So a new joke in the paper changes who wins the next vote:

| One item and one letter added to the newspaper | Chapter 1 | Chapter 2 |
| --- | --- | --- |
| Today | 43 of 60 take the same course | **1 of 60** |
| Trial: the newspaper has dice of its own | 60 of 60 | 60 of 60 |

The trial needed one function of five lines and one changed call in each chapter. The new dice are worked out from the seed, the turn and the word “paper”, so the save needs no new field. In chapter 3 this particular addition made no difference either way.

This is also why chapter 2 could not be replayed across 0.5.0 and 0.5.2. Between them its newspaper changed, and not one rule of its politics.

**4. The last digit can depend on the JavaScript engine,** and browsers do not all use the same one. The language does not fix the last digit of `Math.exp` and `Math.pow`. In a second JavaScript engine (QuickJS) 89 of 90 campaigns were identical. In one, a figure differed in its sixteenth digit (41.05786668710969 and …968). Between Node 22 and Chrome it happened again while 0.9.0 was tested, in one of the four campaigns looked at. So `same()` in `engine/replay.js` allows a hair’s breadth. A roll that falls exactly between two such numbers is possible in theory and was not seen.

### Smaller findings

- The “sensible” automatic player of chapter 1 rolls the game’s own dice while thinking. None of its 60 finished campaigns can be replayed. People are not affected, but its files are useless for analysis.
- The interface writes one flag, `metAbroad`, which no replay can know.
- Since 0.6.1, loading an older chapter 3 campaign with a peace treaty changes its relations with Moscow, and the record does not mention it.
- A save edited by hand is accepted. That is wanted for trying things out. A replay shows the difference at once.

## 4. Playing without a screen

### It works today

- No file of the rules imports anything from the interface.
- The rules of all three chapters ran in an empty JavaScript environment, with nothing from a browser or Node, and played to the same final state. **One exception:** asking for the options of some dispatches in chapter 3 uses `structuredClone`, which such an environment does not have (45 of 348 questions failed).
- The content was locked against writing during 120 campaigns. The rules never tried to change it.
- An automatic campaign takes 7 to 28 ms a chapter. The project’s own tests all pass (165 seconds).

“API calls” here means function calls inside one program. A server is not needed. A program in another language could use a small command-line tool that reads and writes JSON.

### What stands in the way

| | Today | Consequence |
| --- | --- | --- |
| **Three doors** | `turn.js`, `republic/turn.js`, `thirties/turn.js`. Chapter 1 calls a target `region`, the others `target`; chapter 1 has no function that says whose decision it is | Every tool needs three versions. There are three automatic players |
| **No list of legal moves** | Actions are listed by `allActions`. Answers, coalitions, posts and budgets each have to be worked out differently | Every automatic player repeats this |
| **Pieces kept with the screens** | The opening of chapter 3 (`openingOf`), the file format and its checks (`save.js`), the story, advice and goals | A tool without a screen has to import from `ui/` |
| **Commands trust the caller** | See below | Harmless with buttons, a trap for programs |

Tried with wrong input:

| Command | What happens |
| --- | --- |
| Unknown action, or a target that is missing | A technical error, not a reason. Nothing is changed |
| Main front in a region that does not exist (chapter 1) | **Accepted.** The game breaks in the next turn |
| Unknown stance towards a cabinet (chapter 2) | **Accepted** and recorded |
| Lobbying for an answer that does not exist | Refused only if the lobbying succeeds. By then **the dice have been used** |
| Budget with a line that does not exist | **Accepted**, and stored |

None of this can happen on the screen.

### One interface is enough

As a trial, a layer of 28 lines was put over the three modules: begin, list the legal commands, give a command, go on to the next chapter. A random player that knew nothing about the chapters used only this layer:

> 100 runs from 1918, 294 chapters finished, 48,589 commands, none refused, at most 64 choices at once, 6 seconds.

The trial offered one budget and the first price of each partner, so a real version has to describe those two more fully.

## 5. How flexible the engine is

### Events

The game has 260 dispatches with 696 answers, and 131 standing actions. All are data.

| Kind | How it is written | 1918 | 1920 | 1934 |
| --- | --- | --- | --- | --- |
| Certain, in its window of time | `window`, `priority` | 38 | 51 | 81 |
| May stay away | `chance` | 1 | 5 | – |
| Small ones for quiet turns | `filler` | 11 | 22 | 20 |
| Called by another event | `then`, `called` | 1 | – | 27 |
| Written around the present situation | `dynamic` | – | 1 | 5 |
| Answers that are a gamble | `odds`, `win`, `lose` | 25 | 27 | 14 |

An event can be in more than one row. Conditions (`if`) can be added to any kind. So fully fixed, conditional and random events exist side by side, and an answer can have a certain and an uncertain part.

Three things cannot be said in data today:

- **“Six months after …”** There is no condition for the time since something happened.
- **“Again.”** An ordinary event happens once, apart from three answers in chapter 1 that leave the question open.
- **“More likely if …”** The chance that an event comes at all is one fixed number. Only the odds of an *answer* can depend on the situation.

Each would be a small addition to the rule language. They should be added when a story needs them.

### Regions

Zemgale was split into Zemgale and Sēlija, first in the data alone, then with small changes to a copy of the rules. 90 campaigns for each case.

| | Data alone | With 15 changed lines in 7 files of the rules |
| --- | --- | --- |
| Chapter 1 | Every campaign ends, but 73 of 90 without a valid score, and their saves are refused. Holding all six regions counts as losing some | Works. The whole country is held in 58 of 90, against 69 with five regions |
| Handing on to chapter 2 | Sēlija is forgotten | Kept |
| Chapter 2 | Works. Territory gives too many points | Works |
| Chapter 3 | Sēlija can never be attacked: it fell in none of 110 wars | It fell in 103 of 110 |

With the usual five regions, the changed copy played 450 campaigns to **exactly the same results** as the original. The change is safe. It replaces a few fixed lists (the points of a region, the order of attack, “five means all”) with entries in the data.

What the 15 lines do not cover:

- **The map:** `build_map.py` has to cut the shape, and `ui/map.js` keeps the positions of names, arrows and odds by hand.
- **Stories that name regions:** the April coup, Bermondt, what Moscow wants in 1940. They would go on speaking of the old five.
- **Balance:** a sixth region is one more place to lose. All odds have to be measured again.
- **Old saves:** a campaign with five regions stops with an error in a game with six. It needs converting.
- **The check of saves** lists the five by name. It accepts a sixth without looking at it.

### Countries

| | Finding |
| --- | --- |
| Add one | Denmark was added to all three chapters by data alone: its page, an envoy, relations. 135 campaigns without an error, and saves are accepted. It needs a shape on the map |
| Take one away | Lithuania was removed from chapters 1 and 2: 24 campaigns without an error. Dispatches that speak of it have to go too. Chapter 3 names countries in its rules and was not tried |
| Give one a will | Code. A country is one number (`rel`), an envoy and a list of actions. What Germany, the Red Army, Estonia and Bermondt do in chapter 1, and what Moscow and Berlin want in chapter 3, is written for each of them |

This is the right division. Eight countries with a general mind of their own would be a different game, and none of them would behave like the history we want to tell.

### Parties

Three parties for the player and eight blocs are named in the rules in some 100 places. Their figures, prices and quarrels are data. A new bloc is possible with work. Nobody has asked for one.

### Stranger histories

A union with Lithuania was tried in chapter 2 as two events, in data alone. 25 of 45 campaigns said yes. Relations, moods and a later event followed correctly. **Then chapter 3 began, and knew nothing of it** (0 of 25).

| What such a story needs | Today | Missing |
| --- | --- | --- |
| A decision, consequences, later events | Data | – |
| To be remembered in the next chapter | The answer is in the result (`choices`), but chapter 3 reads only one of them, about the monument | A general way for conditions to ask about earlier chapters |
| Another path through the next chapter | `wayOf` knows three outcomes: `mine`, `theirs`, `parliament`. A fourth, `moscow`, was refused | Branches as data |
| Its own ending | Texts are data. Which one applies is decided in code | Conditions for endings, as events have them |
| A state that is neither free nor lost | Regions have an owner. The country has no status | One field: independent, client of …, in union with … |
| A politician who follows Moscow or Berlin | Only relations between countries exist | A second figure: how each capital sees *you* |

The last two are the real extension of the model. The others are the same step three times: something that code decides today becomes a condition in the data.

## 6. Proposal: the save

**Replaced** by [rules inside the save](general-engine.md#4-rules-inside-the-save). `begun` and the comparison with the state remain, the fingerprint gives way to the rules themselves.

Keep the present design, in which **the state is the truth and the record is the proof**. A save made only of commands would be smaller, but every change of a rule would destroy it.

Two additions inside `state`, so that the browser, files and Google Drive all get them:

```json
"begun": {
  "chapter": "1920", "seed": "…", "party": "lzs", "leader": "J. Kalniņš",
  "from": { "kind": "latvia-result", "…": "the whole result, 1.4 to 2.2 KB" }
},
"rules": [
  { "turn": 1,  "build": "0.7.0", "content": "k3f9x1" },
  { "turn": 12, "build": "0.8.0", "content": "m81c0a" }
]
```

- **`begun`** makes every file complete in itself.
- **`rules`** gets a new line whenever a campaign goes on under another release or other weights. `content` is a fingerprint of the data files, which takes about 4 ms to calculate. The rules of any release can be fetched from Git, so each stretch can be replayed with the rules it was played under.
- **Older saves stay valid.** Both fields are extra, and the check does not mind them. An old campaign simply cannot promise a full replay.
- **What changes the state without a command gets a line in the record**, such as the correction of relations when a 0.6.0 campaign is loaded.

Every campaign file can then be checked by one question: does replaying `begun` and `log` under `rules` give `state`? If yes, everything in it can be analysed, including what the file does not say.

## 7. Proposal: the interface

One file, `engine/game.js`. The present modules stay as they are behind it.

| Function | Does |
| --- | --- |
| `begin(options)` | A new campaign in any chapter, from history or from a result |
| `legal(s)` | Everything that may be done now, as commands ready to be given. For budgets and coalitions: the limits and the prices |
| `command(s, x)` | Checks first, then changes the state. A refusal has a reason and leaves the state untouched, dice included |
| `view(s)` | What a player may know: figures, options with odds, advice, goals. In chapter 3 without the hidden figures |
| `goOn(s)` | The next chapter, or the reason why there is none |
| `save(s)` `load(text)` | The file, as in section 6 |
| `replay(save, upTo)` | Plays a record again and compares. `upTo` stops at any command, to look at that moment or go on differently |

Commands have the names that the record uses already, plus `end` (of a turn) and `next` (fold the newspaper).

On top of it, one small tool, `tools/play.mjs`:

| Use | For |
| --- | --- |
| `check campaign.json` | Is the file complete and honest? |
| `explain campaign.json` | Turn by turn: odds, battles, what rivals did, what was not chosen |
| `branch campaign.json --at 40 --runs 500` | Go on from command 40 five hundred times: was that decision really the mistake? |
| `compare campaign.json --rules ../other` | The same campaign under other weights |

`branch` is the most valuable one for strategy. It turns a playtest into evidence, and it needs nothing but the parts above.

## 8. Order of work, after 0.7

Each step is useful alone. “Proof” is how we know that nothing else has changed.

| | Step | Size | Proof |
| --- | --- | --- | --- |
| 1 | **Done in 0.8.0** ([how](state.md#7-rules-and-replay)). `begun` and `rules` in the save | Small | A continued campaign is replayed from its file alone. Old files load |
| 2 | **Done in 0.8.0.** Dice of its own for the newspaper, and for the test player of chapter 1 | Small | The trial of section 3. Balance stays in range. Replays of older campaigns end here once, so do it together with step 1 |
| 3 | `game.js`, with commands that check first. The opening of chapter 3 and the file format move out of `ui/` | Medium | The same campaigns through the old and the new door, identical |
| 4 | `tools/play.mjs`, and one automatic player instead of three for random play | Medium | – |
| 5 | Lists of regions into the data. No new region yet | Small | 450 campaigns identical, as in section 5 |
| 6 | Memory between chapters, branches and endings as conditions | Medium | Existing endings unchanged over some thousand campaigns |
| 7 | Status of the state, standing of the player with each capital | Medium | With the first story that needs them |

**Not recommended:**

- A general engine for any country and any period. The three chapters are good because their rules are particular.
- Splitting regions now. Step 5 makes it possible, and the cost is in map, texts and balance.
- Raising `SAVE_VERSION` for this. Nothing here requires that old campaigns be refused.

## 9. Decisions for Valdis

**Answered on 26 December 2026.** (1) Saves should carry the rules of their version, so that they can always be replayed. Section 6 is replaced by [general-engine.md](general-engine.md#4-rules-inside-the-save), which was tested and works. (2) Yes, the replay of older campaigns may end once. They still load and go on. (3) and (4) Prepare the engine for both, keep the present behaviour, and split no region yet.

The questions as they were asked:

| | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| 1 | When rules have changed, what counts in an old save: the state or the commands? | The state. The campaign goes on, and the replay belongs to analysis | The commands. Pure, but every release would end campaigns |
| 2 | May step 2 end the replay of campaigns from before it? | Yes. They still load and go on. Few exist | Keep both sets of dice, for good |
| 3 | Which strange history comes first? | The union with Lithuania. It needs only step 6 and tests the whole path | A politician who follows Moscow or Berlin. Richer, but it needs step 7 as well |
| 4 | More regions? | Prepare it (step 5), decide when a story asks for it | Split now, and measure all odds again |

## 10. How this was measured

With scripts outside the repository, on Node 22, in copies of the released code. Campaigns were played by the project’s automatic players and by a random one. They show what the engine does, not how people play. Older releases were taken from Git (`4e39084`, `ad8b3f6`, `41eb552`, `dc53066`). Regions, countries and events were added in memory. The screens were not part of this analysis, apart from reading which rules they use.
