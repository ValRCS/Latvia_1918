# Automatic campaigns: a plan for the playtest harness

28 December 2026, based on version 0.9.5. Back to the [overview](README.md). The engine: [engine.md](engine.md). Saves and replay: [headless-and-saves.md](headless-and-saves.md).

**Status:** a plan with a working trial. The trial was written outside the repository and nothing in the game was changed.

**The idea (Valdis):** manual replays take too long. A program should play whole campaigns by a strategy, 10, 100 or 1,000 times, without a screen and without a language model. For example: friendly to Estonia, mean to Russia, sign everything with Helsinki, develop schools. Or an edge case: really mean to Lithuania and really nice to Estonia. The kinds of agents come from Russell and Norvig, *Artificial Intelligence: A Modern Approach*.

## 1. The short answer

| Question | Finding |
| --- | --- |
| Can it be done with the present engine? | **Yes, and the trial does it.** One agent, with the same code for all chapters, played by your two strategies and two more: 1,400 runs with 2,732 chapters, without an error |
| Do the strategies show? | **Clearly, and with a surprise.** Your northern strategy makes Estonia stand up to Moscow in 1939 twice as often. It also leaves a poorer and weaker Latvia, which is free in the end less often: [section 7](#7-what-the-trial-found) |
| 1,000 times quickly? | A blind player through the same door: 47 seconds for 1,000 runs, and rules add little to that. An agent that looks one turn ahead: 15 to 30 minutes on two processors, before anything was done for speed |
| Can I look at one of these campaigns? | **Yes.** Each is an ordinary save. It opens in the game with its newspapers, and replays to the last digit (22 of 22 tried) |
| Is there an Estonian alliance against Lithuania? | **No, and the harness shows why.** The game has almost no way to be mean to Lithuania, and Lithuania never answers. That is a matter of content: [section 8](#8-the-edge-case-with-estonia-against-lithuania) |
| What is missing? | One door for all chapters, a format for strategies, a runner with a report. Then a page to use it without a command line |

## 2. The task, in the words of the textbook

| PEAS | Here |
| --- | --- |
| **Performance** | The points and the ending of the game, and separately how well the aims of the strategy were reached |
| **Environment** | A chapter, or the three in a row |
| **Actuators** | The commands of the record: answer a dispatch, make a decision, form a cabinet, share out the budget, choose the main front, end the turn |
| **Sensors** | What the screen shows a person, and nothing more |

| Property | | What follows |
| --- | --- | --- |
| Observable | Fully in chapters 1 and 2. In chapter 3 a leader sees ranges | There the agent must work with what the staff believes. The game has that figure already (`sight`, “mid”) |
| Single agent | Rival cabinets, Moscow and the neighbours follow rules, they do not think | No game theory is needed |
| Stochastic | Yes | One campaign proves nothing. Hence many runs, and uncertainty in every report |
| Sequential | Strongly: a school pays after years | Looking one turn ahead is not enough for schools. The strategy has to say that they matter |
| Static and discrete | The game waits, and there are at most 64 choices | Trying every choice is possible |
| Known rules | Yes, they are the engine itself | The agent can try a move on a copy of the game. This is the great advantage |

## 3. Which kind of agent

| Kind | In this game | Time for 1918–1940 | Good for |
| --- | --- | --- | --- |
| **Simple reflex** | “If relations with Finland are below 60 and an envoy can go, send one” | 0.05 s | Clear orders, finding errors, 1,000 runs while you wait |
| **Reflex with memory** | The same, with “last time it failed” or “promised in 1923” | 0.05 s | Nearly free, because the state remembers: `done`, `since`, the record |
| **Goal-based** | “The university finished by 1925, common staff by 1939” | 0.1 s or more | Plans over years |
| **Utility-based** | Weights say how good a situation is. Every move is tried on a copy, and the best is taken | 1 to 3 s | Sensible play in the 331 dispatches for which nobody wants to write a rule |
| **Learning** | A program changes the weights and keeps what works | Hours | Finding the strongest strategy, and loopholes |

**Recommended: one agent in layers, not five programs.** For every choice it asks in this order:

1. **Never:** what the strategy forbids is taken off the list.
2. **Always:** if a rule applies, it is followed.
3. **Weights:** otherwise each remaining move is made on a copy, the turn is ended there, and the situation is valued. The best one is played.

A strategy with rules only is a reflex agent, one with weights only is a utility agent, and yours are a mixture. The trial works exactly like this, in 35 lines.

**The look ahead has to be honest.** The copy gets dice of its own, so the agent knows the odds but never the roll. In chapter 3 the copy is made from what the staff believes, not from the hidden figures. In the trial this honesty cost nothing: 58.3 ± 1.9 points against 57.8 ± 1.5 for an agent that saw everything, over 150 campaigns each.

## 4. The parts

```mermaid
flowchart LR
  S["Strategy<br/>north.json"] --> A["Agent<br/>never · always · weights"]
  A <--> D["The door · game.js<br/>begin · legal · command · view · goOn"]
  D <--> E["Three chapters<br/>as they are"]
  R["Runner<br/>100 runs, all processors"] --> A
  R --> L["One line for each campaign"]
  R --> F["Save files<br/>to open in the game"]
  L --> P["Report<br/>endings · figures · comparison"]
```

| Part | File | |
| --- | --- | --- |
| **The door** | `docs/js/engine/game.js` | The [interface already proposed](headless-and-saves.md#7-proposal-the-interface). The only part that knows there are three chapters |
| **The agent** | `docs/js/lab/agent.js` | Knows strategies and the door, and no chapter |
| **Strategies** | `docs/data/strategies/*.json` | Can be written without programming |
| **The runner** | `tools/play.mjs` | `node tools/play.mjs run north --runs 100` |
| **The page** | `docs/lab.html` | Later: the same in the browser, without a command line |

Agent and strategies lie under `docs/`, because the page will use the same files.

**What the door needs beyond the first proposal:**

| | Why |
| --- | --- |
| Every legal move says what it is: country, project, region, cost, and **what it raises and lowers** | “Everything with Helsinki” can then be written as `{"raises": "rel.finland"}`. Nobody has to mark 889 answers by hand, because their effects are data |
| `copy(s, dice)` | For the look ahead |
| The limits of a budget, and coalitions with their prices | These are not simple lists |
| Main front, and calling off an offensive | The trial leaves both to the staff. A person does not |
| `view(s)` with ranges in chapter 3 | Honesty |

## 5. A strategy

Your example, as it could be written. Conditions are those of the [rule language](engine.md#5-the-rule-language), so there is nothing new to learn.

```json
{
  "name": "north",
  "about": "Friends with Estonia and Finland, cool to Moscow, schools first",
  "party": "lzs",
  "values": {
    "rel.estonia": 0.5, "rel.finland": 0.5, "rel.russia": -0.25,
    "schools": 1.4, "project.university": 9, "project.staff": 10, "project.north": 9
  },
  "always": [
    { "do": { "raises": "rel.finland" }, "if": ["rel.finland", "<", 60] }
  ],
  "never": [{ "raises": "rel.russia" }],
  "budget": { "schools": 3 },
  "aims": [
    ["project.university", ">=", 4],
    ["rel.finland", ">=", 60, "1939-06"]
  ]
}
```

| Part | Meaning |
| --- | --- |
| `values` | What one point of a figure is worth to this player, on top of what any government wants: money, an army, calm, office. Negative means “I would rather have less of it” |
| `always` `never` | Orders. A move is described by `id`, `event`, `option`, `group`, `region`, `raises`, `lowers`. `if` says when |
| `budget` | At least so many coins |
| `aims` | Only for the report: in how many campaigns was this reached, and when? |
| `1918` `1920` `1934` | Any part can be different in one chapter |

**What any government wants** is a strategy too, `plain`. It is the yardstick: a strategy is only interesting in comparison with it.

## 6. How many runs

The spread between campaigns of the same strategy is large: 28 points in chapter 1.

| Runs | A share of endings is known to within | A difference of points between two strategies in chapter 1 is known to within |
| --- | --- | --- |
| 10 | ± 31 percentage points | ± 25 |
| 100 | ± 10 | ± 8 |
| 400 | ± 5 | ± 4 |
| 1,000 | ± 3 | ± 2.5 |

So **10 runs show whether a strategy works at all, 100 show large differences, and 1,000 are for balance.** Every figure in a report should carry its uncertainty.

**The same seeds do not help.** It would seem fair to give two strategies the same luck and compare them pair by pair. In the trial that changed the uncertainty from ± 6.2 to ± 6.0, which is nothing. All events share one set of dice, so after the first different answer the luck is different too. Dice by purpose (battle, vote, weather), as the newspaper has them, would repair that. But it would change every campaign that exists, and `ENGINE` would have to rise. More runs are cheaper.

**The skill of the agent matters as much as its wishes.** The same wishes in chapter 1, 300 campaigns each:

| Dice thrown for each move | Points | Time |
| --- | --- | --- |
| 1 | 59 ± 4 | 0.2 s |
| 2 | 72 ± 3 | 0.4 s |
| 4 | 80 ± 3 | 0.7 s |
| 8 | 83 ± 3 | 1.5 s |

Two strategies may only be compared at the same skill. And a judgement such as “chapter 1 is too easy” needs at least two levels, a careless player and a careful one.

## 7. What the trial found

Four strategies, 200 runs each, all from the historical opening of September 1920 to the end of 1940. Same skill (two looks), same seeds, Farmers’ Union.

- **plain:** what any government wants, no preferences.
- **north:** the strategy of section 5, but with five coins a year for schools.
- **north, 3 coins:** the same with three coins, and no other change.
- **edge:** everything for Estonia, no friendly decision towards Lithuania, and pleasure in every point that is lost there.

| | plain | north | north, 3 coins | edge |
| --- | --- | --- | --- | --- |
| **Chapter 2, points** | 70.2 ± 0.9 | 53.6 ± 0.6 | 59.8 ± 0.9 | 67.8 ± 0.8 |
| Relations 1934: Estonia · Finland | 100 · 16 | 100 · 100 | 100 · 100 | 100 · 17 |
| Relations 1934: Russia · Lithuania | 33 · 38 | −17 · 34 | −21 · 36 | 30 · 6 |
| Schools | 66 | **84** | 81 | 63 |
| Towns and work · trade | 64 · 70 | **25 · 22** | 39 · 40 | 63 · 69 |
| Public mood | 73 | 49 | 59 | 71 |
| Parliament saved in 1934 | 39% | 29% | 34% | 33% |
| **Chapter 3, points** | 60.1 ± 1.4 | 51.5 ± 0.9 | 53.3 ± 1.1 | 57.5 ± 1.3 |
| Relations 1940: Russia · Lithuania | −60 · 27 | −91 · 13 | −90 · 12 | −69 · −3 |
| Army 1940 | 50 | 43 | 44 | 49 |
| **Estonia refuses the bases in 1939** | 24% | **52%** | **55%** | 22% |
| Latvia conquered in war | 12% | 34% | 32% | 13% |
| **Free at the end of 1940** | 11% ± 4 | 3% ± 2 | 6% ± 3 | 6% ± 3 |

What can be read from it:

1. **Friendship with Helsinki works, and it works through Tallinn.** When Finland is a friend, Estonia refuses twice as often. Friendship with Estonia alone does not do it: the edge player has the same Estonia and only 22%. The rules say so (`neighbours` in `rules.json`: Finland counts in Estonia’s decision), but nobody would find it by playing three times.
2. **The northern player ends in war more often, and goes into it poor.** A third of its campaigns end in conquest, against an eighth. The strategy brings courage and does not pay for it.
3. **The schools are the expensive part, not the friends.** Two coins less for schools cost 3 points of schooling and bring back 14 points of towns, 17 of trade and 6 of the 17 lost points. Of five coins a year the last two are nearly wasted.
4. **Freedom is too rare to compare with 200 runs.** Between 3%, 6% and 11% there is a certain difference only between the first and the last.

From November 1918 the picture is the same, with more luck in it. Of 150 runs each, 101 of `plain` reached the second chapter, 67 of `edge` and 49 of `north`. Its army was about half as large, 13 thousand men against 23, because decisions spent on Helsinki are missing at the front. So “always sign everything with Helsinki” is good advice **from 1920 on, not in 1919.**

None of this says how a *person* would fare. It says what the rules reward.

## 8. The edge case with Estonia against Lithuania

**The harness can play it. The game has nothing to answer.** The hostile player ended chapter 2 with Lithuania at 6 instead of 38 and lost 2.4 points by it. It ended 1940 at −3 instead of +27, and lost 2.7 points. No page of the game took notice.

| What an alliance with Estonia against Lithuania needs | Today |
| --- | --- |
| Ways to be mean to Lithuania | **6 of 889 answers** lower relations with it, 22 raise them. For Russia it is 81 and 63. No standing decision is aimed against Lithuania. What the player found in chapter 2: complaining about the border award, signing in Warsaw, a pact with Poland, the Powers’ view on Memel. Poland does more harm there than Latvia |
| A Lithuania that answers | None. No dispatch comes because relations are bad. Below zero only the odds of an envoy and of two treaties go on falling |
| Consequences | Only what is lost: help against Bermondt (from 12), better odds for a wider alliance, the staff talks with Kaunas, the night of June 1940 |
| An alliance that is *against* somebody | The alliance with Estonia is a treaty for defence, and never asks against whom |
| Estonia’s opinion of the quarrel | None. Relations are pairs with Latvia. Between two others there is nothing |

So the honest answer to “what happens if I am really mean to Lithuania?” is today: **you get a slightly poorer chapter, and nobody mentions it.** That is a finding about the content, and such findings are what the harness is for.

What would make it a story, in the order of effort:

1. **Data only:** three or four decisions against Lithuania (tariffs, the port of Liepāja closed to its goods, support for Warsaw), two dispatches in which Kaunas answers, conditions for relations *below* −30, and a newspaper story. A few days of writing, no code.
2. **A little code:** a figure for relations between two others, so that Tallinn can disapprove or join in.
3. **The model:** a common front or a customs union as a status that the next chapter remembers. This is step 5 of the [general engine](general-engine.md#10-the-way-there).

The same check can be made for every neighbour before a story is written:

| | Answers that raise | Answers that lower |
| --- | --- | --- |
| Russia | 63 | 81 |
| Germany | 32 | 47 |
| Britain | 33 | 27 |
| Estonia | 40 | 23 |
| Poland | 9 | 12 |
| Finland | 23 | 11 |
| Lithuania | 22 | 6 |
| Sweden | 20 | 5 |

## 9. What a report says

For one strategy, or several side by side:

1. **Endings** of each chapter, in percent with uncertainty, and how many runs reached the next chapter.
2. **Figures** at fixed dates (1920, 1925, 1930, 1934, 1938, June 1940), against `plain`.
3. **Aims:** reached in how many campaigns, and when.
4. **What it did:** the most frequent decisions, coalitions, budgets.
5. **What it never met:** dispatches that did not come, answers that were not possible, decisions nobody took. This is the list for the writer.
6. **Turning points:** which answers go together with good and bad endings. That is a hint and not a proof. The proof is `branch`: play on 500 times from that moment, once with each answer.
7. **Three campaigns to open in the game:** the best, the worst and the most typical.

And without being asked, for every campaign: no error, no refused command, no figure that is not a number, an ending that exists, and a replay that is identical. A thousand strange strategies are also the best test of the engine.

## 10. Stranger openings

| | How | Needs |
| --- | --- | --- |
| Another beginning | `--set rel.lithuania=-60 --set army=70`. The game accepts changed saves already | The runner |
| From one of your campaigns | `--from campaign.json --at 1934-05`: a hundred futures of the Latvia you had that evening | The runner |
| Only one chapter | `--chapter 1920`, from history or from a result | The runner |
| Other rules | A layer of extra dispatches and weights over a chapter | [Layers](general-engine.md#layers-how-a-union-or-a-split-region-is-added) |

Rules travel with campaigns since 0.8.0. So an experiment with other rules can be saved, sent and replayed without touching the game that others play.

## 11. What it cannot do

- **It is not a person.** It finds loopholes, dead ends and poor odds. It does not know what is unclear, dull or funny. [Playtests with people](../playtests/how-to-test.md) stay.
- **It plays the wishes that were written down.** If a strategy does badly, the reason may be the strategy, the weights or the agent. To keep them apart, change one thing at a time, as with the coins for schools in section 7.
- **One turn of foresight is short.** Schools, the constitution and the staff talks pay after years. The weights must say so, because the agent will not find out.

## 12. The steps

| | Step | Size | Proof |
| --- | --- | --- | --- |
| **0** | The [defect on the screen](headless-and-saves.md#a-defect-in-095) with chapter 2 campaigns from 0.8.0 to 0.9.2 | **Done in 0.9.6** | Every tab drawn for old campaigns |
| **1** | **The door,** `game.js`, with commands that check first and moves that say what they raise and lower | Medium | The golden campaigns and 450 new ones through the old and the new way, identical. 1,000 blind runs without a refusal |
| **2** | **Agent, strategies, runner,** and a report as text. The plans of the three old automatic players become strategies | Medium | The results of section 7 again. Every campaign replays |
| **3** | **Compare:** several strategies side by side, with uncertainty. A few promises tested with every release, such as “no strategy wins more than 60%” and “indifferent play is rarely free in 1940” | Small | A weight changed on purpose is noticed |
| **4** | **Branch:** play on from a moment of a real campaign | Small | One of your own campaigns |
| **5** | **The page:** choose a strategy or move the weights, press *Play 100*, watch the endings fill up, open one of the campaigns | Medium | Works on a telephone |
| **6** | **Speed:** no newspaper in imagined turns (23% of the time), copying only what a turn can change (24%), a second look only at moves that are close to the best | Small | The same moves, in less than half the time |
| **7** | **Strange openings and layers** | Medium | The first story that needs them |
| **8** | **Learning:** change the weights, keep the best, repeat | Small, but hours of computing | It finds a strategy that beats ours, or it does not. Both are worth knowing |

Steps 0 to 2 are one release. They give you the command line. Step 5 gives you the interface you asked for, and it can come before 3 and 4 if you prefer clicking to typing.

## 13. Decisions for Valdis

| | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| 1 | Command line or page first? | Command line, because the page needs the same parts below it | The page at once. Later results, but no typing |
| 2 | May the agent see hidden figures in chapter 3? | No. It plays by what the staff believes | Yes. Simpler, and the results would hardly differ |
| 3 | Is the page public? | Yes, at `/lab.html`, without a link from the game | Only on our computers |
| 4 | Dice by purpose, so that strategies can be compared pair by pair? | Not now. It ends the replay of all present campaigns once more | Together with the next change that raises `ENGINE` |
| 5 | Does Lithuania get an answer to a hostile Latvia? | Yes, as data, after the harness exists, and measured with it | Leave it. History was calmer than that |

## 14. How this was measured

A trial of 80 long lines on Node 22: a door, the agent, the strategies, a runner. The campaigns began in November 1918 or from the historical opening of chapter 2, for the Farmers’ Union. Each strategy got the same seeds. Unless stated otherwise the agent threw the dice twice for every move. In chapter 3 it saw the exact figures, which made no difference (section 3). “±” is the range that holds the true mean in 95 of 100 cases. The time is that of one processor of a small rented computer.
