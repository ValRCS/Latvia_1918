# Plan for version 0.8: a second campaign worth playing

Status: **built**, with all recommendations accepted by Valdis on 26 December 2026. What has been done, and what came out of it, is in [Results](#results). The text below is the proposal as he read it, based on version 0.7.0. The pictures are mock-ups drawn over the real screens.

He asked for targets in three groups: what can be added in the JSON files alone, what needs the engine, and what can be improved on the screen.

## In short

**The first campaign is good. The second one repeats most of it.** That is the strongest finding of the analysis, and the proposed theme of 0.8.

| Release | Contents | Group | What the player notices | Odds |
| --- | --- | --- | --- | --- |
| **0.7.1 Repairs** | Six faults found while looking | All three | A little | Nearly the same |
| **0.8.0 Foundation** | Dice of its own for the newspaper, rules in the save, words of chapters 1 and 2 in files of their own, the same abilities in all chapters | Engine | Nothing | To be measured again |
| **0.8.1 More to read** | About 90 small stories, 41 dispatches, variants for the ones that always come | JSON | Another campaign the second time | To be measured again |
| **0.8.2 More to see** | Telephone layout, a desk that remembers, engravings, neighbours that go dark | Screen | A great deal | Same |

Each release is useful alone. The order has two reasons:

1. **Dice before stories.** Today every story in the newspaper moves the dice of the rules. Once the paper has its own, stories can be added at any time without touching the odds or ending old replays.
2. **Files before words.** New texts for chapters 1 and 2 would otherwise be written in one place and moved to another a week later.

The first two items of 0.8.2 depend on nothing and could come first (question 1).

## What the analysis found

Measured with automatic players, 150 campaigns for each figure. “Repeats” compares two campaigns with the same party.

| | Chapter 1 | Chapter 2 | Chapter 3 |
| --- | --- | --- | --- |
| Dispatches in the data | 50 | 79 | 131 |
| Met in one campaign | 39 | 53 | 57 to 65 |
| **A second campaign repeats** | **93%** | **86%** | **81%** |
| Dispatches that come by chance, apart from the small invented ones | 1 | 5 | 0 |
| Dispatches whose condition asks about an earlier decision or event | 15 | **8** | 26 |
| Dispatches that treat one party differently | **0** | 7 | 1 |
| Small newspaper stories in the data / printed in a campaign | 22 / 17 | **44 / 52** | 68 / 36 to 48 |
| The next campaign repeats of them | 71% | **91%** | 59 to 71% |
| Newspapers without a voice from outside (“Others write”) | 3 of 18 | **16 of 31** | Hardly any |

- **The newspaper of chapter 2 is the weakest spot,** and it is the part that you enjoy most. It has fewer small stories than one campaign prints, and its column of voices runs dry after the fifteenth number.
- **Seven half-years of chapter 2 have one dispatch or none:** the first halves of 1923, 1925, 1929 and 1931, the second halves of 1929 and 1932, and January 1934, which has none at all.
- **The choice of a party changes the odds, and hardly the story.**
- **In chapter 1 no dispatch is about Sweden or Finland.** They only sell and lend.

### What helps against repetition, and what does not

Placeholder texts were added to a copy of chapter 2 to see what each kind of content is worth.

| Added | Words to write | Repeats before | after |
| --- | --- | --- | --- |
| **60 small stories and 20 voices** | about 1,400 | 91% of the small stories | **52%** |
| 7 dated dispatches and 24 by chance | about 5,500 | 86% of the dispatches | 81% |
| 7 dated and 40 by chance | about 8,300 | 86% | 78% |
| 7 dated and 24 by chance, and 15 existing ones of the second rank come only in 7 of 10 campaigns | about 5,500 | 86% | 76% |

**More dispatches alone do not solve it.** About 35 of the 53 are the backbone: elections, presidents, treaties, the crisis, May 1934. They have to come. So the backbone must *read differently* according to what happened before. That needs variants, and variants exist only in chapter 3 today. This is why the engine comes before the content.

A tried alternative was a deck, from which every half-year is filled up to two dispatches. It makes turns more even (45% of half-years have one dispatch or none today, 12% with the deck), but it repeats just as much. You wanted the 1920s to pass quickly, so I would leave it out (question 4).

## 0.7.1: repairs

| | Fault | How often | Group |
| --- | --- | --- | --- |
| **R1** | **The belt weaves June 1940 as “a quiet turn”.** Occupation has no sign of its own, so the turn in which the country falls gets the sign for peace and quiet | 69 of 69 campaigns that fell in June 1940 | Engine, a few lines |
| **R2** | “Moscow’s sum” runs into the next figure (`86–88 : 66–89 40`) when both sides are ranges, on telephones and in a window 1024 wide | Seen in September 1939 | Screen |
| **R3** | On telephones and tablets the names at the edge of the map are cut: Sweden is reduced to its last letter, and “Britain & the Allies” in chapter 1 loses its first | Always | Screen |
| **R4** | A dispatch can push a project past its last step, and can finish it without its reward. Known since the [architecture analysis](architecture/evolution.md#7-weaknesses-found) | 44 of 150 campaigns of chapter 2 have a project past its last step | Engine, a few lines |
| **R5** | January and February 1934 have no dispatch | Nearly always | JSON |
| **R6** | The belt cannot be reached with the keyboard on a telephone-sized window, and the game page has no main heading for screen readers | Always | Screen |

Contrast was checked as well, on 24 screens in two sizes. No fault was found outside the map, which the tool does not judge.

## Group 1: JSON alone

### What JSON can do today

Tried in each chapter with test entries, not read from the notes.

| | Chapter 1 | Chapter 2 | Chapter 3 |
| --- | --- | --- | --- |
| New dispatch: certain, by chance, or on a condition | Yes | Yes | Yes, in two files |
| A later dispatch that an earlier decision opens, between fixed dates | Yes | Yes | Yes |
| New standing decision | Yes, but rival cabinets hardly use it | Yes | Yes |
| New small story, new voice | Yes | Yes | Yes |
| New national project | – | Yes | Not tried |
| Public version of a private story | Printed, but without the rules for it | Yes | Yes |
| Other words when something is done again (`more`) | **No** | Yes | Yes |
| Other words, or another effect, in another situation (`variants`) | **No** | **No** | Yes |
| “Six months after”, “again”, “more likely if” | **No** | **No** | **No** |
| Picture | **No** | **No** | **No** |

“More likely if” can be imitated with two copies of a dispatch, each with its own condition and chance.

### What to add in 0.8.1

| | What | How many | Why |
| --- | --- | --- | --- |
| **J1** | Small stories and voices | 60 and 20 in chapter 2, 30 and 6 in chapter 1 | The cheapest variety there is |
| **J2** | Real events for the empty half-years | 7, below | History, exactly where nothing happens |
| **J3** | Dispatches by chance, among them the Scottish professor and the courier, below | 24 in chapter 2 | You asked for some randomised events in the 1920s |
| **J4** | Variants for the backbone: party, office, an earlier promise, a lost region | 15 dispatches of chapters 1 and 2 | The part that always comes no longer reads the same. Needs E3 |
| **J5** | Matters that arise at home, instead of buttons that offer nothing | 6 in chapter 1 | Open since your [first playtest](playtests/2026-12-25-valdis.md): Home and Politics often had nothing useful |
| **J6** | A regiment in Siberia, two hundred Danes, one dispatch each for Sweden and Finland | 4 in chapter 1 | Below |
| **J7** | Advertisements, and a serial that goes on from number to number | 40 and one | The paper as a place, not only as a report. Needs a frame on the page (V5) |

Together 41 new dispatches and about 12,000 words. The game has about 100,000 today.

**Chapter 3 gets no new dispatches, apart from perhaps one.** It has 2.6 a turn already. New ones also push out small existing ones, whose gains then are missing: with 40 neutral ones, 40.7% of campaigns stayed free instead of 44.3%. The difference may be chance (one standard error is 2.9), but it does not invite more.

### Candidates from history

None of these is mentioned in the game today. “Found” means that I looked the facts up for this plan.

| When | What happened | What there is to decide | |
| --- | --- | --- | --- |
| Summer 1919 | Some 200 Danish volunteers fight in Estonia and Latvia | Pay, praise, or send them where it is worst | Found [1] |
| **February–June 1920** | The Imanta regiment, 1,200 Latvians in Vladivostok, sails home round half the world. In June it parades in Rīga. Latvia pays France 8.5 million francs and Britain 150,000 pounds | Pay for the ships, or leave them there | Found [2] |
| **March 1921** | A Scottish professor of natural science decides the border with Lithuania. Palanga goes to Lithuania, Aknīste to Latvia | Accept, grumble, or bargain for the harbour | Found [3] |
| *January–June 1923* | Lithuania takes Memel | Congratulate, protest, or look at the sea | To check |
| *January–June 1925* | Nothing found yet | – | From the library? |
| **February 1926** | The Soviet courier Nette is shot dead on the Moscow–Rīga train, on Latvian ground. Moscow accuses the government of not wanting to find out | Let Moscow’s people investigate, investigate yourself, or both | Found [4] |
| **June 1929** | The King of Sweden visits Rīga | How much to spend, and what to ask him for | Found [5] |
| **September 1929** | Rainis dies: poet, Social Democrat, former Minister of Education | Whose funeral is it? Another question for each party | Found [6] |
| **1931–1933** | Americans in Rīga read Soviet newspapers for Washington, which has no embassy in Moscow. One of them is George Kennan | Look away, help, or tell Moscow that you do not know | Found [7] |
| **August 1932** | Jānis Daliņš walks 50 kilometres in Los Angeles and wins Latvia’s first Olympic medal, in the middle of the crisis | Two athletes were sent. Who paid, and who meets him at the station | Found [8] |
| *January 1934* | Germany and Poland sign a promise not to attack each other | What to make of it | To check |
| October 1937 | Latvia loses 2:1 in Vienna, for a place at the World Cup. Five months later there is no Austria | Ask for the empty place, or not | Match found [9], the rest to check |

*Italics:* the empty half-years for which something is still missing. Real people appear only for what they did and are given no invented words, as everywhere in the game.

## Group 2: the engine

### What to change in 0.8.0

| | What | What it brings | Size |
| --- | --- | --- | --- |
| **E1** | **Saves with rules.** Step 1 of the [general engine](architecture/general-engine.md#10-the-way-there): dice of its own for the newspaper, opening and rules in the save, an engine number, a check of rules when they are loaded, about 30 campaigns kept as a test | Every campaign can be replayed for good. Stories can be added without changing odds | Medium |
| **E2** | **Words apart** in chapters 1 and 2, as in chapter 3 | Latvian becomes a matter of writing. Rules can go into the save without 40,000 words | Medium, mostly moving |
| **E3** | **The same abilities in every chapter:** `variants`, `more`, public versions with their rules | J4. Without it the backbone cannot change | Small. Tried for chapter 2: a few lines, and 450 of 450 campaigns stayed identical |
| **E4** | **Three words for the rules:** `since` (months after something was decided), `again` (may come back after a time), and a `chance` that depends on the situation, written like the odds of an answer | Consequences that arrive when they should, and events that fit | Small |
| **E5** | **Ids for small stories.** Today they are remembered by their place in the list | One can be inserted or removed without repeating another | Small |

**What it costs.** Replays of campaigns from before 0.8.0 end here, once. You have [agreed to that](architecture/headless-and-saves.md#9-decisions-for-valdis). The campaigns themselves load and go on.

### Not in 0.8

| | Why not now |
| --- | --- |
| **One door to the engine** (`game.js`, step 2) | The general engine paper wanted it directly after step 1. I would put it first in 0.9: nothing in 0.8 needs it, and E2 and E3 change what stands behind the door |
| **Union with Lithuania** | It needs memory between chapters (step 5) and is large enough to be the theme of a version |
| **More regions** | As decided: prepare, do not split |
| **Aeroplanes, armour to buy, animated battles** | New rules and new odds, and no playtest has asked for them |

## Group 3: the screen

Each item can be done alone. None changes a rule.

### V1. The telephone

Today the desk, where everything is decided, begins at 723 of 844 points, so that one line of it can be seen. With one row of figures and a lower map it begins at 459. On the left today, on the right the mock-up:

![A telephone, today and proposed](images/plan-0.8-phone.png)

### V2. A desk that remembers

The Situation tab is half empty on a computer, and nothing in the game shows how things have developed. Every campaign already stores the figures of each turn, so this also works for campaigns that have begun. The bands show when you governed:

![The desk with six lines from 1920 to 1932](images/plan-0.8-desk.png)

The same lines belong on the last page. Without a parliament some figures are hidden from the player, and the lines must not give them away: the mood is then drawn as the range that was reported, which is stored as well, and the others are left out.

### V3. Engravings

The game has 260 dispatches and no picture. Proposed are engravings in ink and carmine, drawn for the game as vector files. One picture serves the dispatch and, in grey, the newspaper:

![A dispatch with an engraving of a flooded farm](images/plan-0.8-engraving.png)

- **Twelve to begin with,** four for each chapter, for dispatches that come in every campaign. Then decide whether to go on.
- About 6 KB each when transferred, loaded only when needed.
- **None for June 1940,** for arrests or for the dead.
- Needs one field, `image`, beside the title of a dispatch.

### V4. Neighbours that go dark

The map takes most of the screen in chapter 2, and in 31 turns hardly anything on it changes. Two things could:

- **Neighbours lose their light** when they stop being governed by a parliament: Poland and Lithuania in 1926, Germany in 1933, Estonia in March 1934. In spring 1934 Latvia is one of the last lit countries on the map. No text has to say it.
- **What you have built stays visible:** a school, a radio mast, a bridge, beside the five works that are drawn already.

![The map of April 1934](images/plan-0.8-map.png)

The labels say what was done and not what it was, as decided for chapter 3. Whether Latvia itself goes dark after 15 May is question 7.

### V5. The newspaper as a page

A picture under the main headline, a framed advertisement, the serial:

![The newspaper with a picture, an advertisement and a serial](images/plan-0.8-newspaper.png)

### V6. If there is time: the last page

The campaign played back on the map in some twenty seconds, from the owners of the regions that chapters 1 and 3 store for every turn. And one picture of the result, to send to somebody.

### Not proposed

Sound, a framework, a choice of colours. Nobody has asked for them, and each would have to be maintained.

## How we know that it is good

| Release | Finished when |
| --- | --- |
| 0.7.1 | A test finds no fallen country with the sign for quiet and no project past its last step. No name is cut and no figure runs over at the seven widths |
| 0.8.0 | Every campaign replays from its file alone. With the newspaper’s dice separated in both versions, 450 campaigns are identical before and after the words have moved. Campaigns of 0.7 can be finished |
| 0.8.1 | In chapter 2 a second campaign repeats at most 76% of the dispatches (81% if question 3 is answered with no) and 55% of the small stories, and no newspaper is without a voice. Balance within the agreed ranges. `npm test` prints these figures from then on |
| 0.8.2 | The desk begins in the upper 55% of a telephone screen. Every picture has a description for screen readers. First visit at most 100 KB heavier |
| All | **A person has played it.** Automatic players measure repetition. They do not know whether something is funny |

## Results

| Release | Done | Measured |
| --- | --- | --- |
| **0.7.1** | All six repairs | No name is cut and no figure runs over at nine widths. Balance unchanged |
| **0.8.0** | E1 to E4: dice of its own for the newspaper, words of chapters 1 and 2 apart, the same abilities in all chapters, rules in the save | 450 campaigns identical before and after moving the words. 120 campaigns begun in 0.7.0 could be finished |
| **0.8.1** | J1 to J7: 60 dispatches (48 in chapter 2, 11 in chapter 1, one in chapter 3), 37 variants of 25 others, 100 newspaper stories, 32 voices, 44 advertisements, and *The Countess of Kuldīga* in 31 parts | In chapter 2 a second campaign repeats 73% of the dispatches and 45% of the small stories, and no newspaper is without a voice. Dispatches in a turn: 2.3 instead of 1.7. Balance within the agreed ranges |
| **0.8.2** | V1 to V6: telephone layout, lines on the desk and the last page, twelve engravings, neighbours that go dark, finished reforms on the map, a picture on the front page, playback and a picture to send | On a telephone of 390 × 844 the desk begins at 460 instead of 723, which is 54% of the height. Every engraving is described and has 4 to 10 KB. A first visit is about 35 KB heavier. No name cut, nothing running over at seven widths, no serious finding in the accessibility check |

Four things turned out differently:

- **More dispatches than planned in chapter 2** (48 instead of 24), because Valdis asked for more action there.
- **The people’s President.** Until now, giving that choice to the people in 1922 changed nothing afterwards. The three presidential dispatches now know of it.
- **On small telephones** the desk still begins below the middle: at 442 of 740 points when the screen is 360 wide.
- **Playback** is on the last page of chapters 1 and 3 only, and there only if land has changed hands. In chapter 2 nothing moves on the map.

## Questions for Valdis

All recommendations were accepted on 26 December 2026. Question 6 (who reads the Latvian) and 9 (*Jaunākās Ziņas*) remain open.

Questions 1 to 5 decide what is built, and question 10 how well. The others can wait until their part begins.

| | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| **1** | In which order? | Repairs, engine, content, screen | Telephone and desk (V1, V2) together with the repairs, because they show at once and depend on nothing |
| **2** | Is “a second campaign worth playing” the right theme? | Yes | Latvian. Then 0.8 is E2 and the translation of chapter 1 (about 15,600 words), and new content waits |
| **3** | May a real event of the second rank be missing from a campaign? Radio, spelling, the jubilee, the League: 15 of them, each coming in 7 of 10 campaigns | Yes. The backbone always comes. Four of the 15 come by chance already | No, every campaign tells all of it. Repetition then falls to 81% instead of 76% |
| **4** | Quiet half-years in the 1920s: leave them, or fill them? | Fill only the seven empty ones, each with one real event | Two dispatches in every half-year. More even, and a longer chapter |
| **5** | Engravings: is this the style? | Yes, twelve of them | None, or real photographs. Those need their rights checked one by one ([strategy](strategy.md#newspapers)) |
| **6** | Who reads the Latvian, and is there a date by which you want to show it, for example at the library? | Files now (E2), chapter 1 as a trial in 0.9, final wording by you or another native writer | As in question 2 |
| **7** | Does Latvia go dark on the map after 15 May 1934, when the player has closed the Saeima? | Yes, without a word about it. In chapter 3 it becomes light again if the Saeima is reopened | No, only the neighbours. The coup is still argued about |
| **8** | Two questions still open from the [general engine](architecture/general-engine.md#11-decisions-for-valdis): does a running campaign keep its rules when the game changes, and do the words go into the save? | It keeps them, and is offered the new ones. No words in the save | Always the new rules. Words too: old campaigns read exactly as they were, in files about three times as large |
| **9** | Could you look for something in *Jaunākās Ziņas*? Most wanted: one event of January–June 1925, and ten small curiosities from the 1920s. Facts and dates are enough, no scans | Yes, if the library project allows it. The game retells them and names no paper | I search elsewhere |
| **10** | **Have you played chapter 2 to its end as a player?** There are notes for chapters 1 and 3, and none for 2. It is the chapter that 0.8 would change most | Play it once in 0.7 before 0.8.1 is written, and send the saved file. It shows every decision | Begin without it, on the word of automatic players |

## Sources

1. [*The Latvian War of Independence 1918–1920: the Danish Factor*](https://letland.um.dk/-/media/country-sites/letland-da/om-letland/100-gadi-eng.ashx), Embassy of Denmark and National Library of Latvia. [Danish-Baltic Auxiliary Corps](https://en.wikipedia.org/wiki/Danish-Baltic_Auxiliary_Corps)
2. [LSM, 28 February 2025](https://www.lsm.lv/raksts/dzive--stils/vesture/28.02.2025-troickas-bataljons-un-imantas-pulks-pirms-105-gadiem-sarkanbaltsarkanie-strelnieki-devas-majup.a349970/). [American telegram on the two regiments, 1920](https://history.state.gov/historicaldocuments/frus1920v03/d835), which counts 3,500 men
3. [Award of 20 March 1921](https://cilj.co.uk/?p=4593). [James Young Simpson and the border](https://www.lituanistika.lt/content/79277)
4. [Auckland Star, 13 February 1926](https://paperspast.natlib.govt.nz/newspapers/AS19260213.2.41). [Theodor Nette](https://en.wikipedia.org/wiki/Theodor_Nette)
5. [*Latvijas Vēstnesis* on June 1929](https://www.vestnesis.lv/ta/id/37330). [Ministry of Foreign Affairs, relations with Sweden](https://www2.mfa.gov.lv/en/stockholm/bilateral-relations-of-latvia-and-sweden/history-of-diplomatic-relations-1776-2005)
6. [Association of Memorial Museums](https://memorialiemuzeji.lv/en/personalities/rainis/). [*Latvijas Vēstnesis*, chronicle 1929–1938](https://www.vestnesis.lv/ta/id/177298)
7. [Kennan’s memorandum from Rīga, August 1932](https://www.nybooks.com/articles/2001/04/26/memorandum-for-the-minister/). [*Foreign Service Journal*, February 2004](https://afsa.org/sites/default/files/flipping_book/0204/23/)
8. [Olympedia, 50 kilometres walk, 3 August 1932](https://www.olympedia.org/results/58015). [Latvia at the 1932 Olympics](https://en.wikipedia.org/wiki/Latvia_at_the_1932_Summer_Olympics)
9. [RSSSF, matches of Latvia](https://rsssf.org/tablesl/let-intres.html)

Only search results and extracts of these were read, not whole books or articles. Each dispatch needs its own check before it is written, as before.

The years in which the neighbours go dark are general knowledge and were not looked up for this plan.

## How this was measured

- With scripts outside the repository, on commit `0b877fd`, Node 22. All 130 tests of the project pass on it.
- 150 campaigns for each figure, by the project’s automatic players: “sensible” in chapters 1 and 2, “mixed” in chapter 3. The comparison of odds in chapter 3 used 600 on each side.
- “Repeats” is the share of what one campaign showed that the next one with the same party shows again. Automatic players choose alike, so people will see somewhat less repetition.
- Added dispatches were placeholders with almost no effect. Real ones will move the balance.
- 24 moments of the three chapters were opened in Chrome at seven widths, from 360 to 1920.
