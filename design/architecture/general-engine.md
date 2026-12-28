# An engine that knows no country

An analysis of 26 December 2026, based on version 0.6.1. Back to the [overview](README.md). The engine as it is today: [engine.md](engine.md).

**Status:** an analysis with trials, made in copies outside the repository. Measured again on 28 December 2026 with version 0.9.5.

**What has come of it so far:** step 1 of [section 10](#10-the-way-there) is done, and it works: 648 of 648 campaigns written by the versions 0.8.0 to 0.9.5 replay exactly in 0.9.5. The rule words `since` and `again`, and chances that depend on the situation, came with it. Steps 2 to 8 have not been begun. The way there is unchanged, and step 2 is now the most useful one, because [automatic campaigns](playtest-harness.md) stand on it.

**The idea (Valdis):** the engine starts knowing nothing. The rules, with all odds and with the logic of each country, come with the game state. A save carries the rules of its version, so it can always be replayed. The same engine could then play Latvia with more regions, a union with Lithuania, Estonia, or Brazil with twenty neighbours.

## 1. The short answer

**The idea is sound, and most of it can be reached step by step without losing the present game.** Four trials support that. One part has to be corrected: not everything can be data. Some procedures must stay in the engine.

| Question | Finding |
| --- | --- |
| Can rules travel inside a save? | **Yes, tried on the real game.** With rules in the save, 180 of 180 campaigns replayed exactly, although today’s rules and newspaper were different. With today’s rules 3 of 180 did. Cost: 54 to 130 KB a chapter |
| Is that enough for “always replayable”? | **Not yet.** Too many rules are in the code. Old campaigns were given their own old data on today’s engine, and none that failed before could be rescued that way |
| Can the logic of single countries become data? | **Yes, tried with two of the hardest cases.** The four armies of chapter 1 and Moscow’s sum of chapter 3 were moved into data. 450 campaigns stayed identical |
| Can one engine play any country? | **In a toy, yes.** A small engine on top of the present shared parts played invented states with 5 to 27 regions and 8 to 20 neighbours, from 1822 to 2040 |
| How far is the real engine from that? | Far. Of 3,522 lines in 0.6.1, 12% were general, about 12% pure story, and three quarters useful mechanisms with Latvia written into them. In 0.9.5 it is 18% of 4,307 lines, because the record, the replay and the languages are general |
| Is it too early? | For the save and for moving logic into data: no, that pays at once. For a complete general engine: yes, until a second game is chosen that tests it |

## 2. What the idea gets right, and where it needs correcting

| Thought | Judgement |
| --- | --- |
| Rules belong to the state that is loaded | **Right.** It also settles what happens to campaigns when we change a weight: nothing |
| Two kinds of countries: the one being played, and the others | **Right,** with one addition. Armies are not always countries: Bermondt belonged to nobody, and the Germans in Latvia in 1919 did not do what Berlin wanted. So there are *countries* and *forces*, and a force may belong to a country or to none |
| Some countries have special logic in the code | **Right,** and it is more than Russia. See the [list](engine.md#country-by-country). Chapter 2 is nearly free of it |
| Distance, close or far | **Good.** Distance and shared borders are properties that a rule can use, like strength or wealth |
| As many regions as one wishes | **Right,** and the nearest of all. See [the trial](headless-and-saves.md#regions) |
| All logic goes into the game state | **Partly.** Numbers, conditions, formulas and choices: yes. How seats are shared out or how a coalition is found: no. See section 5 |
| The present engine could not do a union with Lithuania | **Half right.** Within a chapter it can, by data alone. It is forgotten in the next one, and has no ending |

## 3. How Latvian is the engine? A test

A general engine does not notice when a name is changed. So one kind of name after another was changed everywhere in the data, for example each region to a meaningless word. A blind player then played 40 campaigns as before, and the names were changed back. **How many took the same course as with the real names,** turn by turn, in all figures, offices and headlines? (For the years: figures and offices.)

| Changed in the data | 0.6.1: chapter 1 | 2 | 3 | 0.9.5: chapter 1 | 2 | 3 |
| --- | --- | --- | --- | --- | --- | --- |
| Regions | 0 | 0 | 0 | 0 | 0 | 0 |
| Countries | 0 | **40** | 0 | 0 | **40** | 0 |
| Owners and armies | 0 | 0 | 0 | – | – | 0 |
| Parties | 20 | 0 | **40** | 16 | 0 | **40** |
| Blocs | – | 0 | 0 | – | 0 | 0 |
| Ministries | – | 34 | 0 | – | 31 | 0 |
| Pillars | – | – | 1 | – | – | 1 |
| Projects | – | 0 | 0 | – | 0 | 0 |
| Standing decisions | 1 | **40** | 20 | 1 | **40** | 21 |
| Dispatches | 17 | 0 | 0 | 10 | 0 | 0 |
| Story flags | 0 | 0 | 0 | 0 | 0 | 0 |
| All years, 100 later | 1 | 0 | 0 | 1 | 0 | 0 |

Between the two versions nothing has moved. The small differences are other campaigns, not another engine. (Owners were renamed together with armies the first time, and only in chapter 3 the second time.)

This table is the measure of the whole undertaking. **The engine is general when every cell says 40.** The test can go into the repository, and each step below should turn some cells. It also answers whether a chapter can be brought to life from JSON alone: not yet, see [engine.md](engine.md#can-a-chapter-be-brought-to-life-from-json-alone).

## 4. Rules inside the save

### The trial

Three weights were changed to make “the rules of that version”. 60 campaigns a chapter were played, and the rules were put into the save without their wording. Then they were replayed in a game with other weights, other small stories, and all words from today.

| | With the rules from the save | With today’s rules | Size of the rules | Compressed |
| --- | --- | --- | --- | --- |
| Chapter 1 | **60 of 60** | 0 | 54 KB | 9 KB |
| Chapter 2 | **60 of 60** | 0 | 68 KB | 10 KB |
| Chapter 3 | **60 of 60** | 3 | 130 KB | 18 KB |

A finished campaign with its rules would be 90 to 190 KB, all three chapters together about 400 KB. That is well below a megabyte.

### Your first two answers do not contradict each other

They need each other. In this trial the newspaper had dice of its own. Without that, its stories would have to be in the save as well, because every story moves the dice of the rules. Replays end once, when this is introduced. After that, changes to rules and newspaper no longer touch them.

### What such a save holds

```json
{
  "file": "…", "format": 2, "engine": 1,
  "rules":  { "id": "latvia-1920", "version": "0.8.0", "figures": {}, "countries": {}, "events": [] },
  "begun":  { "seed": "…", "party": "lzs", "leader": "J. Kalniņš", "from": {} },
  "state":  { "log": [] },
  "story":  []
}
```

- **`rules`** without wording: numbers, conditions, effects, odds, and lists from which the rules draw, such as pretexts and refusals.
- **Words stay outside,** by `id`. With them the rules would be about three times as large, and a campaign could not change its language. The price: a dispatch that no longer exists shows its `id` when an old campaign is told.
- **In the browser** the rules are stored once, not after every decision. They are added when a file is written.
- **Old saves** have no rules. They get those of the day on which they are loaded, and go on.

### What follows for players

A campaign keeps its own rules to the end. That is fair, but corrections no longer reach it either. Version 0.6.0 repaired a peace that contradicted itself, and a running campaign would not have noticed. **Recommended:** offer it. “This campaign was begun with older rules. Keep them, or change to the new ones?” A change is noted in the record.

### What the rules do not save us from: changes of the engine

Campaigns from releases 0.3.1 to 0.6.0 were given their own old data, on today’s engine. Every chapter that could not be replayed before still could not be. In chapter 3 the engine even needed a list that the old data did not have. The rules had changed in the code as well.

So “always replayable” is a promise about the engine:

1. **As much of the rules as possible must be data.** Section 5.
2. **The engine gets a number of its own.** It rises only when the same rules would give another result.
3. **Golden saves.** Some 30 campaigns are kept in the repository. If one no longer replays exactly, the tests fail. Only then can we say that the engine is ready for old campaigns, because we have tried.

## 5. How logic becomes data

### Three levels

| Level | Example | Where it belongs |
| --- | --- | --- |
| **Numbers** | A division costs 0.46 | Data. Chapter 3 is there, chapters 1 and 2 have about 650 numbers in code |
| **Formulas and choices** | Moscow comes if … | Data. Needs a small language for formulas |
| **Procedures** | Share out 100 seats, find a coalition, print a newspaper | Engine, as *mechanisms* that rules switch on and adjust |

### The trial: armies and Moscow out of the code

Hard cases were taken on purpose. **The outside armies of chapter 1**, where each army has its own logic, now read like this. The interpreter, 25 lines, knows no country:

```json
{ "side": "GER", "force": "ger", "commit": "gerCommit",
  "if": [["stance", "in", ["ally", "hostile"]], ["force.ger", ">", 1]],
  "goals": [{ "of": ["zemgale", "riga"], "where": { "owner": ["RED"], "near": ["GER", "LV"] },
              "wait": ["riga", "1919-05"] }] }
```

**Moscow’s sum of chapter 3** became a list of reasons with formulas. The interpreter for formulas has 16 lines:

```json
["disunity", ["*", ["-", 50, "unity"], 0.3], ["unity", "<", 50]],
["witnesses", ["*", "recog", 0.05]]
```

| Check | Result |
| --- | --- |
| 450 campaigns of all chapters, and 150 results of chapter 1 | All identical to the original |
| 13,065 single sums, three questions at every moment of 40 campaigns | All identical, to the last digit |
| Speed | A sum takes 12 millionths of a second instead of 0.6. It does not matter |

**That is how Russia and Britain can differ without a line of code.** Britain has no `goals`. Russia has a list of reasons.

### What stays in the engine

These are procedures with loops, searches and exact sums. Written as data they would be a programming language in JSON, which is harder to read, harder to test, and dangerous in a file from a stranger.

| Mechanism | From | What is Latvian in it today |
| --- | --- | --- |
| War over regions | `war.js`, `front.js` | Names of armies and regions, helpers, ships |
| Parliament and coalitions | `parliament.js` | Eight blocs, who heads cabinets, March 1934 |
| Elections | `parliament.js`, `special.js` | What moves each bloc |
| Yearly budget | `republic/economy.js` | Five lines, what makes people content |
| Monthly economy | `economy.js` | Little |
| Rule without a parliament | `regime.js` | Six pillars, five ministries |
| Pressure from a great power | `sum.js` | Which power, which reasons |
| Reports with ranges | `reports.js` | Which figures are hidden |
| Projects and public works | three `turn.js` | Little |
| Newspaper | three `news.js` | Which stories go with which notes |

A game chooses from this list. Chapter 1 would be war, monthly economy, newspaper. A game about Brazil might take parliament, budget and projects. **What is not on the list has to be programmed once,** for all games. That is the honest limit of “everything is supplied”.

### Sequences

In chapter 3 code decides which dispatch follows which: the haggling in Moscow, the three days of June. About 30 dispatches are named in functions. Most of it can be said with four more words in the rule language:

| Word | For |
| --- | --- |
| `next` | Put this dispatch directly after the present one |
| `only` | Throw away the rest of the queue and go on with these |
| `draw` | Roll a named chance and set a flag |
| `since` | How long ago something happened. Then “six months after” can be said |

## 6. The shape of general rules

| Part | Holds | Today |
| --- | --- | --- |
| `figures` | Name, limits, start, how gains wear off, how it is shown | In code, `STATS` |
| `regions` | Borders, neighbours, wealth, ground, value, any number of them | Data, but with fixed lists beside it |
| `countries` | Relations, strength, distance, borders, and *behaviour* | Relations in data, behaviour in code |
| `forces` | Armies, with or without a country | Tables in data, conduct in code |
| `groups` | Parties, blocs, pillars: size, mood, prices, quarrels | Mostly data |
| `offices` | Who the player may be, and what he may decide there | Code |
| `time` | Beginning, length of turns, decisions | Code |
| `mechanisms` | Which are switched on, with their settings | – |
| `every` | What happens each month or turn, as formulas | Code |
| `events` `actions` `projects` | As now | Data |
| `endings` | Conditions, order, points | Texts in data, choice in code |
| `after` | Which chapter follows from which ending, and what it remembers | Code |

### Layers: how a union or a split region is added

Chapter 3 already lays one file over another by `id`, for its wording. The same can be done with rules:

> **latvia-1920** + **union with Lithuania** = a different game, and `latvia-1920` stays as it is.

A layer holds only what is new or different. The present behaviour is then safe by design, not by care.

| | Union with Lithuania | Seven regions |
| --- | --- | --- |
| The layer holds | Dispatches, a changed attitude of Warsaw and Moscow, endings | New regions, their neighbours, wealth and works |
| The engine must learn | To remember across chapters. The status of the state: free, client, union. Endings as conditions | Lists of regions from data (15 lines, tried), `main` instead of `'LV'` |
| Not solved by the engine | What Vilnius means for such a state | Map, stories that name a region, balance |

## 7. The challenges, in order of weight

**1. Content, not code.** A general engine makes a game about Brazil *possible*. The game itself is the dispatches, the history, the jokes and the odds. Latvia has 260 dispatches, 131 standing decisions and some 87,000 words. That work starts again for each country, and it is the larger part.

**2. Generalising from one example.** Every guess about what other countries need is made from Latvia. What is built for imagined cases usually fits the real one badly. The remedy is a second game that is really wanted.

**3. The screens.** Another 3,000 lines, with regions, countries and parties written into some 170 places. Gauges, tabs and the positions of names on the map have to come from the rules too. Until then another country can be simulated but not played.

**4. Damaged rules.** Today nobody checks rules when they are loaded, because they come from us. 400 single damages were tried, such as a missing entry or a word instead of a number:

| What happened | Of 400 |
| --- | --- |
| Refused when loading | **1** |
| An error in the middle of a campaign | 114 |
| The campaign ends with a damaged state | 13 |
| **It plays on, differently, without a word** | **75** |
| No effect in three campaigns | 197 |

Rules inside saves therefore need a checker that runs in the game: is every reference known, is every number a number, is it within sensible limits? Most of it exists in our tests and can be moved. A fingerprint shows whether a file was damaged or changed by hand. Changing it by hand stays allowed, and the file is then marked as “own rules”.

**5. Rules from strangers.** A file from somebody else must never be able to run code. With formulas as data it cannot: they have no loops and always end. All text enters the page as text, as today. Limits are needed on size and on chains of dispatches that call each other. This is the strongest reason against putting real program code into saves.

**6. Three chapters, three dialects.** `orders` means two things, chapter 1 has its own turn cycle, `army` is a figure in one chapter and calculated in another. They must speak one language before one engine can read them.

**7. Losing what is particular.** “Nobody changes the coachman in the middle of a river” is a rule about one regime in one war. Such rules make the game good. Every step must keep them, which is why every step is measured against the same campaigns.

## 8. The toy

To see whether the goal can be reached at all, a small engine was written that gets everything from the save: figures, regions, countries, powers with formulas, events, endings. It uses the present rule language, turn cycle, dice and calendar **unchanged**, with the formulas of section 5, and adds 49 rather long lines.

| Invented state | Replayed from the save alone | Names changed, not noticed | Save with rules | A campaign |
| --- | --- | --- | --- | --- |
| 5 regions, 8 countries, from 1918 | 100 of 100 | 30 of 30 | 21 KB | 2 ms |
| 8 regions, 15 countries, from 1822 | 100 of 100 | 30 of 30 | 26 KB | 3 ms |
| 12 regions, 20 countries, from 2040 | 100 of 100 | 30 of 30 | 30 KB | 6 ms |
| 27 regions, 10 countries, from 1889 | 100 of 100 | 30 of 30 | 33 KB | 3 ms |

It has repeating events, chances that depend on the situation, and “six months after”, which the real engine lacks. It even has wars: with eight regions, 55 of 100 blind players lost at least one.

**It is not a game.** It has no parliament, no texts and no balance. It shows that numbers of regions and countries are no obstacle, and that the shared parts are already good enough to build on. It also found a trap: the word `held` in the shared language counts regions of `LV`.

## 9. Three ways

| | A. Leave it, repair single spots | **B. Engine with mechanisms, rules as data** | C. All logic as scripts in the save |
| --- | --- | --- | --- |
| Replay for ever | No | Yes, as long as golden saves pass | Yes |
| Another country | Copy the code and change it | New rules, perhaps a new mechanism | New scripts |
| Can be read and tuned by non-programmers | Partly | Yes | No |
| Files from strangers | Safe | Safe | **Dangerous** |
| Risk for the present game | None | Small, each step is proved | Large, everything is rewritten |

**Recommended: B.** It is your idea, with a fixed list of mechanisms instead of free code.

## 10. The way there

Each step is useful alone, and one can stop after any of them. “Proof” is always the same: 450 campaigns identical before and after, unless a change is intended.

| | Step | What it brings at once | Cells of section 3 |
| --- | --- | --- | --- |
| **1** | **Saves with rules. Done in 0.8.0** ([how](state.md#7-rules-and-replay)). Opening, rules and engine number in the save. Newspaper with its own dice. Checker. Golden saves | Every campaign can be replayed and analysed for good | – |
| **2** | **One door. Next.** `game.js` with `begin`, `legal`, `command`, `view`, `replay` ([proposal](headless-and-saves.md#7-proposal-the-interface)). A second trial on 0.9.5 played 1,000 runs from 1918 through it without a refusal ([plan](playtest-harness.md)) | Play without a screen, one automatic player for all chapters | – |
| **3** | **Numbers and formulas into data.** Language for formulas. `rules.json` for chapters 1 and 2. Moscow, Berlin, Estonia as lists of reasons | Everything can be tuned without code | Countries |
| **4** | **Names into data.** Regions, armies, seats, owners, dates. `main` instead of `LV` | Regions can be split | Regions, owners, years |
| **5** | **Memory, status, endings.** Conditions that ask about earlier chapters. Free, client, union. Layers | Union with Lithuania, Moscow’s or Berlin’s man | Projects, flags |
| **6** | **One cycle, one list of mechanisms.** Chapter 1 moves to `cycle.js`. Sequences as data | A chapter is a set of rules, not a folder of code | The rest |
| **7** | **Screens from rules** | Another country can be played | – |
| **8** | **A second game** | Proof | All |

**My advice on timing:** step 2 now, together with the first part of the [playtest harness](playtest-harness.md). Steps 3 to 5 before version 1, because the stranger histories of Latvia need them anyway. Steps 6 to 8 only when a second game has been chosen.

**Which second game?** Estonia 1918–1920 first. It is the same war seen from the north, so mechanisms and research can be reused, and yet every name, border and army is different. If the engine passes that, a distant country tests the rest. Brazil as the first step would test everything at once, and a failure would teach little.

## 11. Decisions for Valdis

| | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| 1 | Does a running campaign keep its rules when the game changes? | Yes, and it is offered the new ones | Always the new ones, as today |
| 2 | Are the words in the save too? | No. Smaller, and the language can change | Yes. About 540 KB for chapter 3 instead of 190. Old campaigns read exactly as they were |
| 3 | May players change the rules in a file? | Yes, marked as “own rules” | No. The checker could refuse them, but nobody could try things out |
| 4 | Mechanisms in the engine, or free scripts? | Mechanisms (way B) | Scripts (way C) |
| 5 | What is version 1? | Latvia 1918–1940 on steps 1 to 5 | The complete general engine. Much later, and Latvia would wait for it |

## 12. How this was measured

On Node 22, with copies of version 0.6.1. Campaigns were played by the project’s automatic players and by a blind one that chooses at random among what is allowed. The split into general, story and mechanism was judged file by file, so its percentages are rough. In the trial of section 4 the weights changed were the upkeep of the army (chapter 1), income from trade (chapters 2 and 3) and the strength of the attack (chapter 3). The old releases were `4e39084`, `ad8b3f6`, `41eb552` and `dc53066`.
