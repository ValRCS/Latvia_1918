# Plan for versions 0.9.2 and 0.9.3: the later years of chapter 2

Status: **0.9.2 is built and published**, 28 December 2026: [what came of it](#results). 0.9.3 is built as well, and has [a page of its own](version-0.9.3-plan.md). Valdis accepted all four recommendations the same day. It follows from [his notes on 0.9.1](playtests/2026-12-28-valdis-0.9.1.md) and the saved campaign, and takes over what the [plan for 0.9.1](version-0.9.1-plan.md) left for 0.9.2 (B3, B4, C3). Written on version 0.9.1 (`c678036`), and the sections below describe that version unless they say otherwise.

## In short

| | What he noticed | What the analysis found | Proposal |
| --- | --- | --- | --- |
| **E** | Suddenly in opposition | A real fault. The election of 1925 took his office with a majority intact, and no screen said so | A page that tells it, the chance shown before the vote, and better odds for a cabinet that still has its majority |
| **F** | The party keeps falling | Each half-year it moves a fifth of the way back to **the real result of the next election**, however well one governs | Explain it like the battle odds, and let voters remember the player’s own last result |
| **G** | Nothing left to do | **Nothing new opens after 1926** that the player can begin himself. The dam does not say that it goes on in chapter 3 | Thirteen things to begin between 1928 and 1934. Ten of them are found in the sources, three still to be looked for |

**0.9.2** takes E, F, the dam and the three agreed points. **0.9.3** takes G, which is mostly writing.

## E. Losing office without a word

### What happened

![The results page of October 1925. The header already says “Opozīcijas līderis”](images/plan-0.9.2-election.png)

| | |
| --- | --- |
| Before the election | Head of government, Farmers’ Union 24 and Social Democrats 34, together 58 |
| After it | 22 and 34, together 56. Still a majority |
| Goodwill of the Social Democrats | 85 of 100 |
| What the engine did | It drew whether the President asks him again. The chance was **77%**. He lost |
| New cabinet | Social Democrats, Latgale, New Farmers: 52 seats. His partner of five years left him without a reason |
| What he was told | Two words in the header. The page shows seats only. The newspaper reports the election and not the change of government. The next dispatch is about the radio and begins “Par to lemj kabinets” |

**How often:** 600 automatic campaigns of a sensible player, 1,420 elections as head of government.

| Outcome | Share |
| --- | --- |
| Asked again | 81% |
| Offered a ministry in somebody else’s cabinet, with a page that says so | 11% |
| **Out, without a word** | **8%** |

- **The majority does not count.** In 97% of these elections the old coalition still had one, and the draw does not look at it. It looks at the size of the party, its support, and the standing abroad.
- A campaign of the Farmers’ Union meets the silent case 0.3 times on average.
- **Other gaps of the same kind:** after a lost vote of confidence the paper says that the cabinet fell, but never who governs now. The same when a rival cabinet is replaced by another.
- Chapter 3 uses the same code when the Saeima survives, and has the same fault.

### Proposal

1. **E1. A page “Kabinetu sastāda cits”** right after the results: who governs, with whom, how many seats, and why the player is out. It has one button. The same page for every change of government that he did not make.
2. **E2. The newspaper names the new head of government,** as it already does when it is the player.
3. **E3. The chance stands on the election dispatch,** before the vote: “Ja vairākums paliek, prezidents pirmo aicinās jūs: 92 %.”
4. **E4. A cabinet that keeps its majority, with partners who are not cold (goodwill 45 or more), is asked first in 92% of cases.** Today it is 80%, whether the majority is there or not. For everybody else the old rule stays.
5. **E5. The reason is a real one.** If a partner leaves after an election, the page names him and what he got: “Sociāldemokrāti šoreiz grib savu ministru prezidentu.”

E1, E2 and E3 are screens and words. They also work in campaigns already begun. E4 is a rule.

**Tried,** 300 campaigns for each player:

| E4 | Time as head of government, Farmers’ Union | Median score |
| --- | --- | --- |
| Now, 80% | 74% | 70 |
| **92% (recommended)** | 80% | 71 |
| Always | 85% | 71 |

“Always” is not recommended. Moving in and out of government is what the chapter is about.

## F. Why the party keeps falling

### His own campaign, added up

| What moved the party, 1920 to January 1934 | Points |
| --- | --- |
| Pull towards the real result of history | **−42.5** |
| Wear of office | −10.1 |
| The public mood | +8.5 |
| Dispatches | +6.6 |
| Elections and campaigning | +5.3 |
| 23 times “Aprūpēt partiju” | **+25.3** |
| Projects that partners dislike, and the rest | −0.6 |
| **From 28 to** | **20.5** |

He spent more than a quarter of all his decisions to slow a rule that no screen mentions.

### The rule in 0.9.1

Every half-year in office: `(mood − 50) × 0.022 − 0.5 + (base − party) × 0.2`.

- **The base is the real result of the next election:** 17, 16, 16 and 14 for the Farmers’ Union. History goes down, so his party goes down with it.
- **Good government is worth almost nothing.** A public mood of 80 is outstanding. It gives +0.66 and the wear of office takes 0.5. With the base of 1931 the party then settles at 15.
- **Looking after the party** adds 1.1 each time. Done every half-year it holds the party at about 19. That is where he is.
- **Without it** he would have stood at about 16 now.

### Proposal

1. **F1. Explain it on the Saeima tab,** folded, from the same calculation as the engine, like the odds in chapter 1: habit, mood, wear of office, next half-year. This also works in campaigns already begun.
2. **F2. Voters remember the player’s own Latvia.** The base becomes 60% history and 40% the party’s own last election. **This replaces B4,** which did the same for the war only, and had no effect left by 1931.
3. **F3. The mood counts nearly twice as much:** 0.040 instead of 0.022, in both directions.

**Tried** on his own campaign, with everything he did left as it was:

| Party in | 1922 | 1925 | 1928 | 1931 | 1933 |
| --- | --- | --- | --- | --- | --- |
| As played | 23.5 | 22.0 | 22.4 | 21.3 | 19.4 |
| **F2 and F3** | 28.4 | 28.0 | 28.9 | 29.9 | 28.2 |
| F2 and F3, and never once “Aprūpēt partiju” | 26.4 | 23.6 | 22.9 | 23.6 | 21.8 |

So good government would hold a party, work on it would lift it, and nobody would have to spend a quarter of the game on it.

**And on 300 automatic campaigns for each player,** together with E4:

| | Party in 1933, now → new | Median score, now → new |
| --- | --- | --- |
| Farmers’ Union from his chapter 1 | 22.7 → 27.1 | 72 → 72 |
| Farmers’ Union from history | 22.4 → 26.9 | 70 → 70 |
| Democratic Centre | 17.2 → 20.8 | 69 → 70 |
| Social Democrats | 30.2 → 35.2 | 71 → 72 |
| Farmers’ Union, playing at random | 17.2 → 18.9 | 46 → 45 |

The score hardly moves. The Social Democrats gain most and are the ones to watch.

### For the strategy guide

This is how it worked in 0.9.1. With F2 and F3 the direction is the same and the pull is weaker: 60% of it still leads to history, 40% to the player’s own last result. It can go into the guide, folded as a spoiler:

- Support above the historical result melts by a fifth of the difference each half-year. A lead has to be used, above all in the half-year of an election: 1922, 1925, 1928, 1931.
- The best moment for party work is therefore **the half-year before an election:** the first half of 1922, 1925, 1928 and 1931. In the half-year of the election itself the vote comes before the decisions.
- In opposition the party gains a little by itself, and a **low** public mood helps it.
- Rival cabinets go on building. In his five turns out of office they took 11 steps of projects and 2 of regional works, and he kept what they built.

## G. Too little to begin after 1926

### What the analysis found

| Opens for the player’s own initiative | Number |
| --- | --- |
| 1920–1922 | 9 national projects, 2 regional works, most actions Abroad |
| 1923–1925 | 1 project, 3 regional works, 3 actions Abroad |
| 1926 | The customs union with Estonia, and speaking up for parliament |
| **1927–1934** | **Nothing** |

- **The dispatches are not the problem.** There are 4 to 6 fixed ones a year in the thirties, about as many as before. But a dispatch asks, and the player answers. What is missing is something he can begin.
- **There is a fixed amount to build:** 38 steps of projects and 15 of regional works, 53 in all. A whole campaign has about 80 decisions.
- **Of his 27 decisions since January 1930,** 9 built something. 7 went to the party, 6 to dinners, 3 to the officers.
- **Money was short as well.** The reserve stood at 2 to 4 coins from 1930 on. New things may not all cost coins.

### G1. The dam (0.9.2)

- **There was more time than the game lets one see.** Six steps, one each turn. March and April 1934 are turns of their own, so whoever begins by **July 1932** and stays in office can still finish it (tried on his campaign). From 1933 on it is too late.
- **But what is begun is not lost.** Every step goes over into chapter 3, where the dam can be continued from July 1935. The game never says so either. **The project should say both,** and an adviser should name the last good moment.
- **It costs six coins,** and his reserve stood at 2 to 4. That was a second good reason not to begin.
- **The text on the project is incomplete.** It says that the power station was discussed in the early twenties and never begun. In fact the government signed with the American Foundation Company in October 1932. The deal was ended for lack of finance, in mid-1933 the Ķegums site was chosen, and talks with Swedish firms began in 1934 (Karnups).
- **New dispatch, October 1932, “Amerikāņi grib būvēt”:** sign (two steps at once and no coins, but it may fall through, as it did), pay for a first step oneself, or wait for the Swedes.

### G2. New projects (0.9.3)

| Project | Opens | Steps | Good for | What was real |
| --- | --- | --- | --- | --- |
| **Satversmes grozījumi, trīs lasījumi** | November 1933, after the dispatch “Stingrāka roka” | 3, one for each reading | Trust, and the night of 15 May | The Farmers’ Union brought it in that autumn. By the beginning of May 1934 it had passed two readings. The third never came |
| **Krīzes darbi:** roads, peat, forest | January 1932 | 3 | Towns, mood | A law of 1932 paid for work for the unemployed with a crisis tax: half as much again on city property and income tax. **A choice: coins, or the tax and an angry right** |

The first one matters most. It gives the last year a goal, it is the parliamentary way against the coup, and it needs two thirds. So the dinners he gave for want of anything better would suddenly be the point.

### G3. A second work in every region (0.9.3)

Two steps each, open from about 1929 once the first is finished. He finished all five first ones, so this is where his decisions would have gone.

| Region | Work | State |
| --- | --- | --- |
| Vidzeme | The transmitter at Madona, beside the power station on the Aiviekste | Real, 1932 |
| Latgale | The sugar factory at Krustpils | Real, 1932. In 1931 Pļaviņas and Skrunda were still in the running. The town lies on the border of the two regions |
| Kurzeme, Zemgale, Rīga | To be found | Chapter 3 already has the sugar factory of Liepāja, the castle of Jelgava and the court house in Rīga |

### G4. Abroad (0.9.3)

Each can be done once, and opens when it really happened.

| Country | Action | Opens | What was real |
| --- | --- | --- | --- |
| **Great Britain** | Butter for herring | July 1933 | Provisional agreement of 6 July 1933: London takes butter, bacon and eggs as in the year before, Latvia buys at least 10,000 tonnes of herring a year |
| **Germany** | Payments through the two central banks | July 1932 | Agreement with the Reichsbank, in force on 8 July 1932 |
| **Soviet Union** | A new trade treaty | December 1933 | Signed in Moscow on 4 December 1933 |
| **Lithuania** | A trade agreement | December 1933 | Signed in Rīga on 1 December 1933 |
| **Estonia** | The alliance, renewed and open to others | February 1934 | Signed in Rīga on 17 February 1934. Would help the common staff in chapter 3 |
| **Poland** | Farm hands for the harvest | 1928 | Over 100,000 came until 1939. Good for farms, bad for the unemployed in 1932 |

The herring should be written first.

**Together** that is 6 steps of projects, 10 of regional works and 6 actions Abroad: 22 decisions, almost all after 1929. There would be 75 steps to build instead of 53, against about 80 decisions in a campaign, and those also have to serve the party, the partners and the neighbours. So one still cannot do everything, but nobody has to give dinners for want of anything better.

## Agreed earlier, part of 0.9.2

- **B3.** Confidence of the council moves trust, food moves farms, rifles and morale move the army.
- **B4.** Replaced by F2.
- **C3.** Losing Latgale no longer raises the support of the party at the opening.

## Releases

| | Takes | Kind of work |
| --- | --- | --- |
| **0.9.2** | E1–E5, F1–F3, G1, B3, C3 | Rules and screens, little text |
| **0.9.3** | G2, G3, G4 | Text in two languages, a source for each, balance |
| After that | Strategy guide with folded spoilers, switch for hints (D4, D5) | As agreed |
| Around version 1 | Telephone | As agreed |

**What may not happen:** old saves must load and replay. The new formulas stand in the data of chapter 2, so a campaign begun earlier keeps its own. The explanations (E1–E3, F1) reach running campaigns as well. **Limits for the balance:** median scores within 3 points of today, and the endings of May 1934 within 5.

## Questions for Valdis

**Answered on 28 December 2026: the recommendation in all four.**

| | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| **1** | How safe is a cabinet that keeps its majority in an election? | **92%, shown before the vote, and a page with a reason if it goes wrong** | Always safe. Or as now (80%), only with the page |
| **2** | May voters remember his own Latvia instead of only history? | **Yes, 40%, and the mood counts nearly double** | Explain the rule and leave it as it is |
| **3** | One release or two? | **Two.** The fault is repaired soon, and the new texts get the time they need | Everything as 0.9.2 |
| **4** | What comes first among the new things? | **The three readings, the herring, the crisis works** | He picks |

## Results

Everything planned for 0.9.2 is in.

| | What the player sees | Where it is made |
| --- | --- | --- |
| **E1, E5** | “Kabinetu sastāda cits”: who governs, with whom, the chamber, the reason, the chance there was, and what one can do in opposition. For every change of government that he did not make | `tell()` in `republic/parliament.js`, `ui/republic/change.js` |
| **E2** | “KABINETU SASTĀDA SOCIĀLDEMOKRĀTI” in the newspaper of that half-year, on top of its usual stories | `governs()` in `republic/parliament.js` |
| **E3** | The chance on the dispatch of every election | `electionChance()` |
| **E4** | 92% with a majority and partners of 45 or more | `politics.kept` in `scenario.json` |
| **F1** | “Kāpēc partija aug vai krīt” on the Saeima tab. The header also shows where the party is going | `partyParts()` in `republic/economy.js`, `ui/republic/support.js` |
| **F2, F3** | Voters remember, and the mood counts more | `politics.habit` and `politics.record` |
| **G1** | The dam says whether it can still be finished before May 1934, and that what is begun goes on in the next chapter. An adviser speaks up at the last good moment. The record names the contract of 1932. The dispatch “Amerikāņi grib būvēt” | `turnsLeft()` in `republic/turn.js`, `foundation` in `events.json` |
| **B3, C3** | Confidence, food, rifles and morale count at the opening, and “What you bring with you” says so. Losing Latgale no longer helps the party | `opening` in `scenario.json`, `republic/start.js` |

**Balance of chapter 2.** 300 campaigns for each score, 1,500 for each ending:

| | 0.9.1 | 0.9.2 |
| --- | --- | --- |
| Median score: Farmers’ Union from his chapter 1 | 72 | 71 |
| Farmers’ Union, from history | 70 | 70 |
| Democratic Centre | 69 | 69 |
| Social Democrats | 72 | 71 |
| At random | 45 | 46 |
| Time as head of government, Farmers’ Union | 74% | 82% |
| Its party in 1933 | 22.5 | 26.9 |
| Parliament saved, Social Democrats | 20.2% | 21.7% |
| May 1934 as a minister, Democratic Centre | 40.9% | 36.6% |
| Steps of the dam in a campaign | 0.5 | 1.4 |

All of it is inside the limits. The largest shift is the Democratic Centre, 4.3 points of the 5 allowed.

**What turned out differently from the plan**

- **Chapter 3 has the rules as well,** when its Saeima survives. Otherwise a party would remember its voters until May 1934 and forget them in June. Scores there do not move, and time in office rises by 1 to 5 points.
- **The page does not come with the results** of an election but after them, as a page of its own. After a lost vote of confidence the newspaper says that the cabinet fell, the page says who follows, and the next newspaper names him.
- **When a party is so far ahead that the majority hardly matters,** the dispatch gives one figure and not two.
- **An opening from history is the same as before,** to a twentieth of a point. Only chapters 1 that went better or worse than history open differently.

**Checked**

- 175 tests, six of them new: nobody loses office without the page and the newspaper, over 90 campaigns. In 60 campaigns every election is drawn 40 times, and the President asks as often as the dispatch said. The party moves by the figures on the tab. The dam counts its turns correctly.
- **His campaign of January 1934 opens in 0.9.2** and asks once about the new rules. With the old ones and with the new ones it was played on through March and April, with the dam begun. All nine saves that are at hand replay to the same campaign.
- By mouse, in both languages, from the first dispatch of chapter 1 into chapter 3.
- 360, 390, 1024 and 1366 points wide in Latvian. Nothing is cut off.

**Not checked:** a real telephone, and Google Drive itself, which cannot be reached from where the tests run. Nothing in saving was changed.

## Sources

- Viesturs Pauls Karnups, [*Economic and Financial Developments in Latvia (1920–1940)*](https://bank.lv/images/stories/pielikumi/publikacijas/citaspublikacijas/Karnups_EN.pdf): the Foundation Company, Ķegums, the agreement with the Reichsbank, the monopolies of 1932.
- *Latvijas Vēstnesis*, [Latvija: 1929–1938](https://www.vestnesis.lv/ta/id/177297): unemployment, the law of 1932 and the crisis tax. [On the cabinet of Ādolfs Bļodnieks](https://www.vestnesis.lv/ta/id/82327): the agreement with Britain, the alliance with Estonia.
- League of Nations, [Treaty Series, volume 148](https://treaties.un.org/doc/Publication/UNTS/LON/Volume%20148/v148.pdf), nos. 3407 and 3410: Lithuania on 1 December and the Soviet Union on 4 December 1933. *Latvijas Vēstnesis* prints 1934 for the second by mistake.
- [LV portāls on 15 May 1934](https://lvportals.lv/tiesas/175289): two readings at the beginning of May.
- Jerzy Grzybowski, [*Economic Emigration from Poland to Latvia in 1928–1939*](https://journal.lu.lv/luzv/article/view/596).
- [The transmitter at Kalsnava](https://www.visitmadona.lv/lv/box/files/Aiviekstes%20radio%20tornis.pdf), 1932. [Sugar factories](https://jauns.lv/raksts/zinas/632541-nokluseta-pagatne-ka-garsoja-pasaule-dargakais-latvijas-cukurs), 1931 and 1932.

**To check before writing:** the exact terms with the Foundation Company, how the crisis tax worked, and what was built in Kurzeme, Zemgale and Rīga between 1929 and 1933. A historian’s eye on the three readings.
