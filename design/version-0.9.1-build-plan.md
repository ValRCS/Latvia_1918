# Build plan for 0.9.1: what can be done before chapter 2 is played

Status: **built and published as 0.9.1** on 27 December 2026. [What came of it](#results) is at the end; the rest is the plan as it was proposed at 18:07. It takes from the [plan for 0.9.1](version-0.9.1-plan.md) everything that Valdis had decided and that his playthrough of chapter 2 cannot change. The reasons and figures are there. The letters (A1, B1 …) are the same.

## In short

- **Now, as 0.9.1:** the screen explains itself. Odds, the split of the army, the step from chapter to chapter, prices, and what projects are good for. Also the softer odds in chapter 1, the flags, and two small faults.
- **After chapter 2, as 0.9.2:** the weights of chapter 2, together with his notes.
- **His running game is safe.** The rules of chapter 2 do not change, so it goes on as it is, is not asked about new rules, and still gets the new explanations.

### Why the line runs there

| | Goes into 0.9.1 | Waits for 0.9.2 |
| --- | --- | --- |
| Changes only the screen | A1–A4, A6–A8, B1, B2, B5, C1, C2, C4, D1–D3 | |
| Changes the rules of chapter 1 | A5 | |
| Changes the rules of chapter 2 | | B3 (more of chapter 1 counts), B4 (a lead that lasts), C3 (losing Latgale helps the party) |

B3, B4 and C3 are agreed too. But they change the chapter he is playing, his game would ask him in the middle whether to change over, and how the party’s support feels until 1934 is just what his playthrough will show.

## The work, in six steps

Each step is a commit of its own, with its tests, and can be published alone.

### Step 1. Small repairs

| | What | How |
| --- | --- | --- |
| **C1** | “Valdis Saule’s” in the Latvian game | The ending moves from the code into the language files. English keeps “Valdis Saule’s”. Latvian names cannot be put into another case safely, so there it reads “Kampaņa: Valdis Saule” |
| **C2** | “Īsto” is chosen although an own campaign waits | The latest own campaign is chosen. The real Latvia stays one click away |
| **C4** | Flags of the proclamation | 92 by 46 instead of 44 by 46, stripes 2:1:2. The other engravings must come out unchanged |

### Step 2. The war explains its odds (A1, A2, A3, A4, A6)

Under the order to attack, his September 1919 would read:

> **Uzbrukt Latgalei** · 3%
>
> | Kā rodas šīs izredzes | tūkstošos |
> | --- | --- |
> | Visa armija: vīri, šautenes un kaujas gars kopā | 16,6 |
> | Paliek Vidzemē | −3,5 |
> | Uzbrukumā var iet 65% no pārējiem | **8,5** |
> | Latgalē stāv | 8,2 |
> | Rezerves no Krievijas, tepat aiz robežas | +6,6 |
> | Pretī | **14,8** |
>
> *Armijas virspavēlnieks:* „Vēl ir par agru. Viņu rezerves ir tuvu. Ar sabiedroto vai klusāku fronti būtu cita runa.”

- **The same list for a defence:** who comes, who stands there, trenches, river or forest, ships, allies.
- **The list is folded** and opens with one click. The warning is always visible when the odds are under 35%. It never blocks the order.
- **The Poles are not given away.** The adviser speaks only of “an ally”. A3 had named the Poles and December, and gives way to what Valdis asked for later in A6.
- **The offer of the Poles names its size** once it is on the table: about 8,000 men.
- **One number for the enemy:** beside “in the whole country” stands what is in this region with its reserves. That is what the rifles on the map already show.

*Code:* one new function in `engine/war.js` returns the parts, and `offensiveOdds` and `holdOdds` are made of the same parts. `ui/panels.js` shows them.

### Step 3. Where the army stands (A7), and men without rifles (A8, new)

On the Situation and Army tabs, his October 1919:

> | Kur stāv armija | Spēks | Noturēs |
> | --- | --- | --- |
> | **Rīga** | 17,8 | 84% |
> | Vidzeme | 2,1 | 97% |

- **An ordered attack** joins the list at once, and the others show what they lost.
- **The main front** is marked, and can be chosen here. Today the button is only in the panel of a threatened region. From September to December he never used it, and the game divided the army by itself.
- **A8. Recruiting without rifles.** The quartermaster already warns, but on another tab. The warning moves to where men are called up: “for 9,400 men there is no rifle”. That was his October.

### Step 4. Softer odds in chapter 1 (A5)

- The agreed curve without a floor, and Soviet reserves of ×1.5 until December. His September becomes about 18%, his December 73%.
- **Only for new campaigns of chapter 1.** The numbers go into the data file. Where they are missing, the old formula applies, so finished and saved campaigns can still be replayed.
- **Measured again** with the full balance runs. Accepted if the whole country is kept as often as now, within 3 points for each kind of player. Otherwise only the curve goes in.

### Step 5. What you bring with you (B1, B2, B5)

A page between two chapters:

> | Ko ņemat līdzi | Karš beidzās | Republika sākas | Vēsturē |
> | --- | --- | --- | --- |
> | Kase → rezerve | 64,9 milj. rubļu | 5 monētas | 4 |
> | Armija | 25 000 vīru | 44 no 100 | 50 |
> | Noskaņojums | 70 | 62 | 59 |
> | Vārds ārzemēs | 80 | 64 | 66 |
> | Jūsu partija | 53 vietas no 150 | 28 no 100 | 17 |
>
> *Rezervi skaita no jauna, tas nav maiņas kurss. Šautenes, kaujas gars, pārtika un Tautas padomes uzticība paliek karā.*

- Each line has its reason in half a sentence. Relations, regions, promises and the treaty follow below.
- **It opens by itself** when a new chapter begins from an own campaign. **In games under way it is a link** on the Situation tab, so it does not interrupt his.
- **From chapter 2 to chapter 3** the same page, with its own lines.
- **Units in chapter 2:** “44 no 100” and “28 vietas no 100”, under the figure where there is room, and in its explanation everywhere.
- **No figure is written twice.** The page opens the chapter with the same function as the game, once from the own result and once from history, and compares. Tried on his saved file: it gives exactly the opening he had.
- “What stays behind” belongs to the rules of the campaign. When 0.9.2 lets food and rifles count, his old game must still say that they did not.

### Step 6. Prices, and what projects are good for (D1, D2, D3)

- **Every certain loss is printed on the button:** money, men, rifles, food. That concerns **54 answers:** 24 in chapter 1, 16 in chapter 2, 14 in chapter 3. Another 11 say “may cost”. The labels are made from the rules, so nobody has to write them.
- **Projects say what they are good for,** in words and without figures:

  | | Good for | Also |
  | --- | --- | --- |
  | Kurzeme, Liepāja railway | Trade | Farms |
  | Rīga, Central Market | Trade, towns | Mood |
  | Latgale, villages into farms | Farms, Latgale’s deputies | Schools, mood |
  | Land reform | Farms, mood | Trust |

- **And what they harm.** “Latvian in public offices” takes a good deal from fairness to minorities. Today one reads only which parties it annoys.
- **“Most of it comes with the last step”** stands with every project where that is true.
- **D3, a test:** it takes every answer in the game and compares what is lost with what was printed. A new dispatch cannot hide a price again.

## What does not change

- The rules of chapters 2 and 3, and the engine number. All old saves load, replay and change language as before.
- No figures for gains, no strategy guide, no switch for hints. Those are a later version.
- No new look and no new telephone layout. But nothing may be cut off at 360, 390, 1024 and 1366 points.

## Risks

| Risk | What is done about it |
| --- | --- |
| **The desk gets crowded,** above all on a telephone | Explanations are folded. One line of warning at most. Looked at in both languages at four widths |
| The explanation and the dice drift apart | One calculation for both, and a test that compares them in some thousand positions |
| Chapter 1 becomes easier or harder | Step 4 has its limit and its way back |
| The warning becomes a nag | Only under 35%, only where one orders the attack |
| The Latvian is stiff | Written in Latvian from the start, and not translated. Valdis is the reader |

## Before it is published

1. All tests, old and new. The saved test campaigns come out the same.
2. **His own files:** the finished chapter 1 and the running chapter 2 replay figure by figure. Chapter 2 opens in a browser without a question about rules.
3. A chapter 1 with a mouse, on into chapter 2 and chapter 3, in both languages.
4. Results are written into this file.

## Questions for Valdis

| | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| **1** | What is it called? | **0.9.1 now, 0.9.2 after your chapter 2.** The tools behind the game need three numbers, so “0.9.05” is not possible | Keep 0.9.1 for the whole package and publish this without a new number |
| **2** | Publish it while your game is running? | **Yes.** Your chapter 2 keeps its rules, and you can already judge the prices and the project hints while you play | Finish first, and nothing on the screen changes in between |

## Results

All six steps are in. Questions 1 to 3 were answered as recommended.

| | What the player sees | Where it is made |
| --- | --- | --- |
| **C1, C2, C4** | “Savu: Valdis Saule” instead of an English ending. The latest own campaign is chosen on the first screen. Wider flags on the proclamation, 92×46 | `main.js`, `tools/engrave.mjs` |
| **A1–A4, A6** | “How these odds are made”, folded, under every offensive and every threatened region. The enemy in the region with his reserves beside his number in the whole country. Under 35% the commander says that it may be too early, and why. The Polish offer names its 8,000 men | `offenceParts()` and `holdParts()` in `engine/war.js`, `ui/why.js` |
| **A7, A8** | “Where the army stands” on the Situation and Army tabs, with odds, the main front, and what an offensive takes from the others. Recruiting says how many men have no rifles already | `posts()` in `engine/war.js` |
| **A5** | Softer odds for own offensives in chapter 1 | `tables.attackCurve` and `redReserves` in `data/1918/scenario.json` |
| **B1, B2, B5** | “What you bring with you”, before the first dispatch of chapters 2 and 3, and always on the Situation tab. “/100” beside the figures in the header where there is room | `engine/handover.js`, `ui/brought.js` |
| **D1–D3** | The price on every answer and button. What projects and regional works are good for, and what they harm | `engine/losses.js`, `ui/prices.js`, `engine/useful.js`, `ui/useful.js` |

**Balance of chapter 1,** 1,200 campaigns for each figure:

| Whole country at the end | 0.9.0 | 0.9.1 |
| --- | --- | --- |
| Sensible | 90.7% | 89.2% |
| As in history | 87.9% | 87.5% |
| At random | 40.5% | 38.8% |

The limit was 3 points, so the reserves went in with the curve.

**What turned out differently from the plan**

- **The last step.** It brings most of the good in nearly every project, so the list says it once, at the top. A region says it beside its own building.
- **“Good for”** became “Iegūst” (gains) and “Cieš” (suffers) in Latvian, because those take the names of the figures as they are.
- **The peace treaty** is on the page between chapters as a fact. In chapter 2 it changes no figure at the opening. The promise of citizenship is not on the page, because the opening makes no use of it.
- **A leader without a parliament** reads “trained men” as a price, without a number, and ranges on the page into chapter 3. Nobody tells him exactly.
- **What a battle costs is not printed.** Nobody knows it beforehand.

**Checked**

- 169 tests, ten of them new. They hold the explanations against the dice in every position of 16 campaigns, and try every answer and every button of the three chapters on a copy, to compare what is gone with what was printed.
- The four saved games of Valdis replay word for word. His chapter 2 opens in a browser without a question about rules, has the link to the new page, and ends its turn.
- By mouse, in both languages: the beginning of chapter 1, its end, on into chapter 2, its end, on into chapter 3.
- 360, 390, 1024 and 1366 points wide in Latvian. Nothing is cut off.

**Not checked:** a real telephone, and Google Drive itself, which cannot be reached from where the tests run. Nothing in saving was changed.

**A chapter 1 that was begun in 0.9.0** keeps its rules and asks once whether it should change to the new ones.
