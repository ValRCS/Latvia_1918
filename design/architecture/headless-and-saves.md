# Saves, replay and play without a screen

Version 0.9.5 (commit `3cd9534`), 28 December 2026. Back to the [overview](README.md).

This page was first written for 0.6.1 on 26 December. Its proposals for the save were built in 0.8.0. Sections 1 to 4 have been measured again and describe the game as it is now. Section 5 on flexibility was measured with 0.6.1 and brought up to date where something changed. The plan for automatic campaigns has a page of its own: [playtest-harness.md](playtest-harness.md).

## 1. The short answer

| Question | Finding | |
| --- | --- | --- |
| Which saves does 0.9.5 open? | **All of them, back to 0.1.0.** 1,392 files written by all 22 releases were opened, and 2,436 continuations played to the end | **Yes** |
| Do the real campaigns in Google Drive open? | 18 of 64 were tried, from 0.4.1 to 0.9.4, all three chapters. All 18 open and play on in the engine. On the screen 17 did in 0.9.5, and all 18 do since [the repair](#a-defect-in-095) in 0.9.6 | **Yes, since 0.9.6** |
| How far back can a campaign be *replayed*? | To 0.8.0: 648 of 648, to the last digit. Older files do not say how they began | **Since 0.8.0** |
| Does an update change a running campaign? | Not since 0.8.0. The campaign keeps its rules and is offered the new ones once | **No** |
| Can an older game open a newer save? | Often, but do not count on it. See [the table](#every-version-against-every-other) | **Partly** |
| Is a file complete in itself? | Yes: opening, rules, commands, state, old newspapers. Chapters 2 and 3 no longer need the file of the chapter before | **Yes** |
| Is size a concern? | Not yet. The largest real file is 420 KB, and 290 KB of it are three sets of rules. The limit when loading is 5 MB | **Fine** |
| Can it be played without a screen? | Yes. 1,000 runs from 1918 took 47 seconds on one processor | **Yes** |
| Is there one clean interface for that? | Still no. It is the next step | **No** |

**In one sentence:** the save is in very good shape, and since 0.8.0 it is a complete and honest record. Since 0.9.6 a test also draws old campaigns *on the screen*. What is missing is one door for programs.

## 2. Which version opens which save

### The real campaigns

Google Drive held 64 saves. 18 were chosen by date, so that every version, every chapter, beginnings, middles and ends were among them.

| Saved by | Files | Opens | Plays on | Replays | On the screen |
| --- | --- | --- | --- | --- | --- |
| 0.4.1, 0.5.2, 0.7.0 (twice) | 4 | 4 | 4, with the rules of today | No, too old | 4 |
| 0.9.0 | 3 | 3 | 3, with their own rules or the new ones | 3 identical | **2** |
| 0.9.1 | 4 | 4 | 4, the same | 4 identical | 4 |
| 0.9.2 | 3 | 3 | 3, the same | 3 identical | 3 |
| 0.9.4 | 4 | 4 | 4, the same | 4 identical | 4 |

“Plays on” means that automatic players went on from the file to the end of the chapter ten times. Three of the 18 were finished. The oldest of them, a chapter 2 begun in 0.3.0, went on into chapter 3 in the browser, and a chapter 1 of 0.9.0 into chapter 2. The 14 files since 0.9.0 can also be told again in the other language. There was no file of 0.9.5 yet.

### Files from every release

Each release was unpacked and played its own chapters. It wrote files from the first turn, the middle and the end, and 0.9.5 then read them.

| Written by | Files | Open | Play on | … with the new rules | Replay |
| --- | --- | --- | --- | --- | --- |
| 0.1.0 to 0.7.1 (13 releases) | 744 | All | All | They get the rules of the day | – |
| 0.8.0 to 0.9.4 (8 releases) | 576 | All | All, with their own rules | All 756 | All, identical |
| 0.9.5 | 72 | All | All | The same | All, identical |

### Every version against every other

| Reader | Older files | Newer files |
| --- | --- | --- |
| 0.1.0 to 0.3.0 | All | None from 0.3.1 on: the readable file came then |
| 0.3.1 to 0.4.1 | All | Chapters 1 and 2 only. Chapter 3 did not exist |
| 0.5.0 to 0.7.1 | All | All open and play on, but by their own rules, without a word about it |
| 0.8.0 to 0.9.2 | All | All open. From 0.9.3 on about a quarter of the continuations stop with an error, all in chapter 2: the file brings rules of 0.9.3 that the older code cannot fully follow |
| 0.9.3 and 0.9.4 | All | All open and play on. Up to one replay in eight of 0.9.5 fails |

An older version is only met in a tab that was left open, or in a browser that has kept old files. The game notices that and offers the new version. So the last column is good to know, and no reason to act.

### Why it holds

- `SAVE_VERSION` is still 1. No field ever changed its meaning, new ones were only added.
- `validate()` checks shape and not origin. `resume()` passes over what no longer exists.
- Since 0.8.0 the rules travel along, so a new weight cannot surprise an old campaign.
- New mechanics ask whether the rules know them ([how](engine.md#how-a-rule-changes-without-breaking-a-campaign)).

### A defect in 0.9.5

**A chapter 2 campaign that was begun in 0.8.0 to 0.9.2, and keeps its rules, can become impossible to open on the screen.** It happens in the tab *Situation* when the player heads the government, *Towns and work* is below 45 and it is not yet 1934. The page stays empty. The save is not damaged, and the engine plays it on.

| | |
| --- | --- |
| Cause | The adviser in `ui/republic/panels.js`, line 90, asks whether the project `relief` can be done. That project exists only since 0.9.3, and the older rules have no such entry, so `isDone` in `engine/republic/turn.js`, line 209, reads the steps of nothing |
| How often | 10 to 12% of all pages *Situation* drawn from such campaigns. No other tab of any release failed |
| Seen in | A real campaign of 27 December, chapter 2, first turn |
| Repair | In that line of `panels.js`: `S.projects.relief && doable(…)`. Tried in a copy: every tab of every saved campaign since 0.8.0 could then be drawn, 17,800 pages of chapter 2 among them. (A guard inside `isDone` is not enough, because the cost is asked for next) |
| Why no test noticed | The tests replay old campaigns in the engine, and draw screens only with the rules of the day |
| Test to add | Draw every tab for the golden campaigns, with the rules they bring |

**Repaired in 0.9.6.** `tests/old-rules.test.mjs` plays the golden campaigns again and draws every tab after every command, with the rules they bring. It failed before the repair and passes since. All 18 real campaigns now open on the screen.

### Keeping it that way

1. **A shelf of old saves in the repository:** three files of every release that players have used. Today there are 30 golden campaigns of one engine. The generated files of this analysis can be the start. Real saves contain the name the player typed, so they should not be published without asking.
2. **Every release opens the whole shelf,** in the engine and on the screen.
3. **Rules in a file are checked for completeness too,** not only for unknown names: does everything exist that the code asks for by name?
4. **Watch the size.** Every change to new rules adds a set of 45 to 105 KB to the file. After ten changes a file would have a megabyte. Then only what differs between two sets has to be kept.

## 3. What a save contains

The state is one plain object, `s`, holding only text, numbers, lists and objects. Each field is explained in [state.md](state.md). A file wraps it:

| Part of the file | Content | Size in the largest real file, a finished chapter 3 |
| --- | --- | --- |
| `about` | When, by which version, begun in which, chapter, date, position | 0.2 KB |
| `story` | Turn by turn in words, for people | 11 KB |
| `state` | The truth. Of it: old newspapers 41 KB, commands 12, history 10, opening 3 | 75 KB |
| `rules` | Every set of rules it was played by | 293 KB, because there are three |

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

| Version 0.9.5 | Commands | File, first turn | File, finished | Of it rules |
| --- | --- | --- | --- | --- |
| Chapter 1 | about 80 | 47 KB | 125 KB | 44 KB |
| Chapter 2 | about 180 | 80 KB | 210 KB | 74 KB |
| Chapter 3 | about 130 | 113 KB | 205 KB | 106 KB |

These are campaigns of automatic players. The largest real one, a chapter 3 that changed to new rules twice, has 420 KB. Nearly all of the growth since 0.6.1 is wanted: the rules, and the old newspapers. The opening and the commands alone, from which everything else follows, take 6 to 15 KB.

### What a save does not say directly

The odds that were shown, the answers that were not chosen, the battles of past turns, what rival cabinets did. **All of them come back in a replay**, because the rules calculate them again.

A run from 1918 to 1940 is three files. Each names the campaign it came from and contains its result, but nothing holds the three together. For analysis over all three chapters the harness needs a small envelope around them.

## 4. Playing without a screen

### Replay

A replay uses only `begun`, `log` and the rules in the file, and compares the outcome with `state`. It takes a few milliseconds a chapter. `node tools/replay.mjs campaign.json` does it for any file. The four gaps that the first edition of this page described are closed:

| Gap in 0.6.1 | Since |
| --- | --- |
| The opening of a continued campaign was not in the save | 0.8.0: `begun.from` |
| The save did not say which rules it was played under | 0.8.0: `rules`, and every change of them in the record |
| A new joke in the newspaper changed who won the next vote | 0.8.0: dice of its own |
| The last digit can depend on the browser | 0.9.0: the comparison allows a hair’s breadth |

What remains is a promise about the code: `ENGINE` must rise when the same rules would give another campaign. The golden campaigns watch over that.

### What works today

- No file of the rules imports anything from the interface.
- `replay.js` has the first half of a common door: `command(G, s, c, x)` gives any recorded command to any chapter.
- One automatic player, with the same code for all chapters, has now played 1918 to 1940 through a trial door of 30 lines. All 22 campaign files it wrote in a test opened in the game and replayed to the last digit. **An automatic campaign is an ordinary save.** It can be opened on the screen, with its newspapers.

### What stands in the way

| | Today | Consequence |
| --- | --- | --- |
| **Three doors** | `turn.js`, `republic/turn.js`, `thirties/turn.js`. Chapter 1 calls a target `region`, the others `target`; chapter 1 has no function that says whose decision it is | Every tool needs three versions. There are three automatic players, `tools/bots*.mjs`, 370 lines, with their strategies in code |
| **No list of legal moves** | Actions are listed by `allActions`. Answers, coalitions, posts and budgets each have to be worked out differently | Every automatic player repeats this |
| **Pieces kept with the screens** | The opening of chapter 3 (`openingOf`), the file format and its checks (`save.js`), the story, advice and goals | A tool without a screen has to import from `ui/` |
| **Commands trust the caller** | See below | Harmless with buttons, a trap for programs |

Tried with wrong input in 0.6.1, and not changed since:

| Command | What happens |
| --- | --- |
| Unknown action, or a target that is missing | A technical error, not a reason. Nothing is changed |
| Main front in a region that does not exist (chapter 1) | **Accepted.** The game breaks in the next turn |
| Unknown stance towards a cabinet (chapter 2) | **Accepted** and recorded |
| Lobbying for an answer that does not exist | Refused only if the lobbying succeeds. By then **the dice have been used** |
| Budget with a line that does not exist | **Accepted**, and stored |

None of this can happen on the screen.

## 5. How flexible the engine is

### Events

The game has 331 dispatches with 889 answers, and 114 standing decisions besides the envoys. All are data. (260 and 696 in version 0.6.1, for which the table was made.)

| Kind | How it is written | 1918 | 1920 | 1934 |
| --- | --- | --- | --- | --- |
| Certain, in its window of time | `window`, `priority` | 38 | 51 | 81 |
| May stay away | `chance` | 1 | 5 | – |
| Small ones for quiet turns | `filler` | 11 | 22 | 20 |
| Called by another event | `then`, `called` | 1 | – | 27 |
| Written around the present situation | `dynamic` | – | 1 | 5 |
| Answers that are a gamble | `odds`, `win`, `lose` | 25 | 27 | 14 |

An event can be in more than one row. Conditions (`if`) can be added to any kind. So fully fixed, conditional and random events exist side by side, and an answer can have a certain and an uncertain part.

Three things that could not be said in data in 0.6.1 can be said since 0.8.0: “six months after” (`since.<dispatch>`), “again” (`again: 24`) and “more likely if” (`chance` with `mods`). Chapter 2 uses all three.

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

**Built in version 0.8.0,** in the stronger form of [rules inside the save](general-engine.md#4-rules-inside-the-save). How it works: [state.md](state.md#7-rules-and-replay). The principle stands: **the state is the truth and the record is the proof.**

## 7. Proposal: the interface

**Not built yet, and now the next step.** One file, `engine/game.js`. The present modules stay as they are behind it. What the automatic player needs from it beyond this table is in [playtest-harness.md](playtest-harness.md#4-the-parts).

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

## 8. Order of work

| | Step | Size | State |
| --- | --- | --- | --- |
| 1 | `begun` and `rules` in the save | Small | **Done in 0.8.0** |
| 2 | Dice of its own for the newspaper, and for the test player of chapter 1 | Small | **Done in 0.8.0** |
| 3 | The defect of [section 2](#a-defect-in-095), and a test that draws old campaigns | Very small | **Done in 0.9.6** |
| 4 | `game.js`, with commands that check first. The opening of chapter 3 and the file format move out of `ui/` | Medium | Next. Proof: the same campaigns through the old and the new door, identical |
| 5 | One automatic player instead of three, and the harness | Medium | [Plan](playtest-harness.md) |
| 6 | The shelf of old saves | Small | Open |
| 7 | Lists of regions into the data. No new region yet | Small | Open |
| 8 | Memory between chapters, branches and endings as conditions | Medium | Open |
| 9 | Status of the state, standing of the player with each capital | Medium | With the first story that needs them |

**Not recommended:** raising `SAVE_VERSION`. Nothing requires that old campaigns be refused.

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

With scripts outside the repository, on Node 22 and in Chrome. All 22 releases were taken from Git and unpacked side by side. Each one’s own automatic players wrote its files. The files were then opened in the way each release opens a file, played on by random and sensible players, and replayed where a record of the beginning exists. The pages were drawn with the document model of the tests, every tab for every file. The real saves were opened, played on and carried into the next chapter in a real browser. They are not in the repository.
