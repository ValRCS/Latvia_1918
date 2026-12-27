# Plan for version 0.9.1: numbers that explain themselves

Status: **the first part is built and published as 0.9.1** on 27 December 2026: everything except B3, B4 and C3, see the [build plan and its results](version-0.9.1-build-plan.md#results). **B3, B4 and C3 change the rules of chapter 2. They come as 0.9.2,** after Valdis has played that chapter to its end and added his notes. All ten questions are answered. The plan was written on version 0.9.0 (`c0cf01c`) and follows from [his notes](playtests/2026-12-27-valdis-0.9.md).

## In short

| | What he noticed | What the analysis found | Proposal |
| --- | --- | --- | --- |
| **A** | 3% in Latgale with 12,000 against 14,000 | The rules worked as written, but the screen showed other numbers than the ones that fought. In the game’s own formula, 12 against 14 would be 33% | Show the real calculation. Soften the lowest odds a little |
| **B** | Chapter 2 opens with numbers that do not match chapter 1 | His chapter 1 did count, but nothing says so, the same names mean other things, and much of it is dropped or soon forgotten | A page “What you bring with you”. Let more of chapter 1 count, and for longer |
| **D** | Some decisions cost money unannounced, and it is unclear what projects bring | 30 answers in three chapters take money for certain without printing it. Regional projects say nothing about their use | Print every price, say what a project is good for. Later a strategy guide |
| **C** | The flags in the first picture are too narrow | They are almost square. Three more small faults were found on the way | Repair |

## A. The odds in Latgale

![August 1919 with 12,000 men against 14,000](images/plan-0.9.1-latgale.png)

*A scene set up with his numbers in 0.9.0.*

### Where the 3% comes from

12,000 men, morale 60, no other front:

| Step | Latvia | Red Army | Odds | Does the screen say it? |
| --- | --- | --- | --- | --- |
| As displayed | 12.0 | 14.0 | 33% | Yes |
| Morale | 13.1 | 14.0 | 43% | Not as a factor |
| Only 65% of an army can attack | 8.5 | 14.0 | 3% | **No** |
| Only 60% of the Red Army stands in Latgale | 8.5 | 8.4 | 52% | **No** |
| Reserves from Russia: ×1.9 from May, ×1.8 from September, ×1.25 from December | 8.5 | 16.0 | **3%** | A hint in the objective, no figure |

If Vidzeme is threatened in the same month, part of the army stays there, and 7 attack instead of 8.5.

- **3% is the floor.** Nothing lower exists, so 3% can mean “nearly” or “hopeless”. Alone and with 14,000 against him, a player leaves the floor at about 17,000 men in October and reaches 50% at 26,000.
- **The map contradicts the desk.** The desk says 14,000 in the whole country. The map draws five rifles in Latgale alone, which is 15,000, because it counts the reserves.
- **It is common.** In 900 automatic campaigns, 428 had a turn with an army at 85 to 100% of the Red Army shown. The odds were 3% in 85% of those turns.

### His own campaign

Confirmed from the finished chapter 1 in his Google Drive, played again command by command. It comes out the same, word for word. Odds of an offensive in Latgale at the end of his decisions:

| 1919 | Men | Rifles | Red Army on the desk | Latvia can attack with | Stands in Latgale | Odds | |
| --- | --- | --- | --- | --- | --- | --- | --- |
| August | 14,500 | 13,600 | 12,000 | 8.9 | 13.5 | 5% | |
| **September** | **13,900** | **13,300** | **14,000** | **8.5** | **14.8** | **3%** | Closest to what he describes. Figures before his decisions |
| October | 22,300 | 12,900 | 15,000 | 4.2 | 16.0 | 3% | Bermondt before Rīga. 7,000 new men, no rifles for them |
| November | 20,500 | 19,400 | 16,000 | 13.1 | 17.2 | 20% | British rifles |
| **December** | 24,000 | 18,100 | 17,000 | 8.6 + 8 Poles | 12.5 | **81%** | Attacked, and took Latgale |

**Two hidden things turned December, and it needed both.** When he gave the order it was 78%. Without the Poles it would have been 3%. With the Poles, but with the Soviet reserves of November, 38%. The desk showed neither: there the Red Army had even grown. The dispatch about the Poles promises only “strong help”.

October shows one more thing worth a line on the screen: men without rifles hardly count.

### Was 3% realistic?

**Low odds were right, 3% was not.** The Latvian command did not want to attack alone either:

- Latvia had [about 15,000 men on the eastern front](https://www.lsm.lv/latgales-atbrivosana) and looked for an ally. Of the 30,000 Poles agreed on, perhaps 15,000 took part.
- [LV portāls](https://lvportals.lv/norises/273922-polijas-armijas-atbalsts-latgales-atbrivosana-arvalstu-armijas-latvijas-neatkaribas-kara-ii-2015) gives the Soviet 15th Army 26,000 bayonets on 25 December 1919, with 6,620 infantry facing the Latvians and 7,700 facing the Poles. So strong reserves are not invented. But a front of two to one is not hopeless.

These figures come from two popular articles, and not all of them are dated. A historian should see them.

### Proposal

**Agreed by Valdis on 27 December 2026:** explain and soften, with points 6 and 7 added at his request.

1. **“How these odds are made”** under every offensive and every threatened region: who can attack, who must stay behind, morale, allies, what stands there, reserves. One line each, in thousands, from the same function that rolls the dice.
2. **One number for the enemy,** the same on the map and on the desk: “in Latgale 16,000 with reserves, 14,000 in the whole country without them”.
3. **What would help,** in one sentence: more men, the Poles, or waiting until December.
4. **The Polish offer names its size:** about 8,000 men.
5. **Softer odds for own offensives.** A curve without a floor, `1 / (1 + (D / A)⁴)`, and reserves of ×1.5 instead of ×1.9 and ×1.8:

| Alone, October 1919 | 12 against 14 | 16 against 14 | 20 against 14 | Whole country kept: sensible / history / random player |
| --- | --- | --- | --- | --- |
| Now | 3% | 3% | 21% | 91 / 89 / 40% |
| Curve only | 4% | 12% | 26% | 89 / 89 / 40% |
| **Curve and reserves (recommended)** | **7%** | **20%** | **38%** | 89 / 89 / 40% |
| Floor of 8% for every battle | 8% | 8% | 21% | 79 / 81 / 35% |

In his own September the recommended weights would give about 18% instead of 3%, the curve alone 10%. In December 73% instead of 78%.

600 campaigns for each figure. Differences of 2 to 4 points are chance. The last line shows why the floor is not simply raised for everybody: the Red Army would profit most.

6. **A nudge that it may be too early.** When the odds are poor, an adviser says beside the order that this may not be the moment, and why: “The Soviet reserves are close, and half the army is before Rīga.” It never forbids. Attacking early stays possible and can succeed. It does not give the Poles away either: a new player only hears that an ally or a quieter front would change the picture. Today the only such line is the foreign minister’s “Latgale is too much for us alone”, on the desk, and only while a pact can be proposed to Poland.
7. **Where the army stands.** The desk shows one figure for the whole army, and the split has to be guessed from rifles on the map. It becomes a short list under the army figure: each front, its strength, its odds of holding, and which is the main one. Ordering an offensive shows at once what is taken from the others. His own autumn, in fighting strength (men, rifles and morale together, in thousands):

| 1919 | Whole army | Without an attack on Latgale | With one |
| --- | --- | --- | --- |
| September | 17.2 | Vidzeme 17.2 | Vidzeme 3.6, Latgale 13.6 |
| **October** | 20.0 | **Rīga 17.8,** Vidzeme 2.1 | Rīga 12.1, Latgale 6.4, Vidzeme 1.4 |
| December | 23.9 | | Latgale 13.3, Rīga 7.2, Vidzeme 3.5 |

In October Rīga was the main theatre, and an attack on Latgale would have taken a third of its defenders. Nothing said so. Of what is sent to attack, 65% counts.

## B. From chapter 1 to chapter 2

### His own case

| Chapter 1 ended with | Chapter 2 opened with | From history it would have been | Rule in 0.9.0 |
| --- | --- | --- | --- |
| Treasury 64.9 million roubles | Reserve **5** coins | 4 | One coin for 13 million, 1 to 7 |
| Army 25,000 men | Army **44** | 50 | Thousands of men × 1.6, then six tenths of the distance from 50. Rifles and morale do not count |
| Public mood 70 | Public mood **62** | 59 | Six tenths of the distance from 50 |
| Standing abroad 80 | Standing abroad **64** | 66 | 45% of the distance from 50 |
| Party 61, and 53 of 150 seats | Party **28**, and the same 53 seats | 17, and 26 seats | From the seats: 35% of the assembly, moved four tenths of the way to the usual 17 |
| Britain 56, Estonia 57, Russia −33 | 31, 31, −18 | 51, 34, 3 | 55% |

**So he was not reset.** But he had every reason to suspect it:

- **No screen says anything.** The last page of chapter 1 promises “borders, promises and grudges included”. The next thing one sees is the coalition talks.
- **Same name, other meaning.** “Armija 25 000” becomes “Armija 44”. “Jūsu partija 61” becomes “28”, while the talks speak of 53 seats. In chapter 1 the party figure is a mood, in chapter 2 it is seats in a hundred.
- **The money cannot be converted.** A coin is “about 16 million lats”, and a lats was 50 roubles. Taken at its word, 65 million roubles would be a twelfth of one coin.

### How much chapter 1 really counts

One fact at a time was changed in his result, and chapter 2 was opened again.

| Counts | Does not count at all |
| --- | --- |
| Men, treasury, public mood, standing abroad, relations, seats, regions, treaty, inflation, promises of land and a university, Valka | **Rifles, morale, food, confidence of the council,** the party figure, the score |
| **3 of his 41 answers:** citizenship, mutiny, coalition | The other 38 |

Towns, trust, and fairness to minorities open at 38, 54 and 50 for everybody. Farms, schools and trade move only with a promise or a lost region.

**And it wears off.** Average support for the Farmers’ Union in 300 automatic campaigns each, with the same player in chapter 2:

| Began from | Sept. 1920 | 1922 | 1925 | 1928 | Final score |
| --- | --- | --- | --- | --- | --- |
| Valdis’s chapter 1 (53 seats) | 28 | 21.8 | 20.6 | 21.3 | 72 |
| History (26 seats) | 17 | 18.6 | 20.2 | 21.7 | 70 |
| A weak chapter 1 (14 seats) | 12 | 17.2 | 20.1 | 21.2 | 67 |

By the second election nobody can tell how the war was won. In his own game the party fell from 28 to 21 in three years of good government. That is mostly this rule at work, with the wear of office, and not a mistake of his.

### Proposal

1. **A page “What you bring with you”** between the two chapters. Each line shows the old figure, the new one, the reason in half a sentence, and what history would have given. Below it stands what stays behind. With his numbers:

   | Ko ņemat līdzi | Karš beidzās | Republika sākas | Vēsturē |
   | --- | --- | --- | --- |
   | Kase → rezerve | 64,9 milj. rubļu | 5 monētas | 4 |
   | Armija | 25 000 vīru | 44 no 100 | 50 |
   | Jūsu partija | 53 vietas no 150 | 28 no 100 | 17 |

   It can be opened again from the Situation tab, also in campaigns already under way, because the result of chapter 1 is in every file since 0.8.0. **His own game will get it too.**
2. **Units beside the figures** of chapter 2: “44 no 100”, “28 vietas no 100”.
3. **Three more facts count:** confidence of the council moves trust in the Saeima, food moves farms, rifles and morale move the army. Measured from history, so that **an opening from history does not change by a point.** Tried on his result: trust 58 instead of 54, farms 48 instead of 45, army 43 instead of 44.
4. **A lead that lasts longer.** Half of what the party won in the war stays as habit and fades until 1931. Tried: 26.5 in 1922 and 25.7 in 1925 for his party, 14.9 and 17.7 for the weak one. The final score stays the same.
5. **The same page from chapter 2 to chapter 3,** where the army turns into men and rifles and a reserve above 8 coins is cut without a word.

## C. Small faults

1. **English in the Latvian game.** The first screen of chapter 2 calls his Latvia “Valdis Saule’s” (`main.js`, line 210). The tests did not see it, because the card appears only after a finished chapter 1.
2. **The wrong Latvia is selected.** Whoever opens chapter 2 from the first screen finds “Īsto” chosen, even with an own campaign waiting. The latest own one should be.
3. **Losing Latgale helps the party.** The same result without Latgale opens with 29.6 instead of 28, because the assembly shrinks. The page would show this to everybody.
4. **The flags of the proclamation are too narrow** (noticed by Valdis). The three flags above the stage are 44 wide and 46 high, almost square. The Latvian flag is twice as wide as high, so 92 by 46, and there is room for three of them. The stripes should be 2:1:2, as he says. They are drawn as 19:8:19, with the white a little thin, and become 18.4 : 9.2 : 18.4. To change: `proclamation()` in `tools/engrave.mjs`, then draw the engravings again. The waving flags in the other pictures already have about the right shape.

## D. What a choice costs, and what it is good for

Added on 27 December 2026 at 15:52, **agreed at 16:15.** D1–D3 belong to 0.9.1, D4 and D5 to a later version. Valdis noticed that some decisions cost money without saying so, and that a newcomer cannot tell what the regional projects bring. The theme of the game is that nobody can do everything. That only works if one knows what is being chosen.

### Prices that are not shown

He is right. The game has two ways to take something: a **price**, which is printed on the button, and an **effect**, which is not. Chapter 1 prints no prices on its dispatches at all.

| Answers to dispatches that take from the treasury | Printed | Certain, not printed | Possible, not printed |
| --- | --- | --- | --- |
| Chapter 1 | 0 | **11** (1 to 5 million) | 3 (2 to 4 million) |
| Chapter 2 | 38 | **16** (1 coin each) | 0 |
| Chapter 3 | 9 | **3** (1 or 2 coins) | 1 |

- **Some give a hint in words** (“Expensive, popular, and hard to stop”), others none: “It melts either way”, for butter on every school lunch.
- **He met two of them in chapter 1:** paying the strikers (3 million) and the ships of the *Imanta* on credit, which went wrong (2 million).
- **Men, rifles and food** go the same way. Six answers in chapter 1 take food for certain, and the public kitchens take 7 beside their printed price.

### Regional projects

The panel shows a name, a joke, three dots and the price. What it brings is not said. Each takes three decisions and three coins:

| | Mostly | Also | All three steps together |
| --- | --- | --- | --- |
| Kurzeme, Liepāja railway | Trade | Farms | Trade 13.5, farms 6 |
| Zemgale, sugar factory | Farms | Trade, towns | Farms 12.5, trade 6, towns 2 |
| Rīga, Central Market | Trade, towns | Mood | Trade 11, towns 11, mood 3 |
| Vidzeme, power from small rivers | Farms | Towns, trade | Farms 11, towns 3, trade 3 |
| Latgale, villages into farms | Farms, Latgale’s deputies | Schools, mood | Farms 12, schools 6, mood 3, the deputies’ goodwill 31 |

Figures from the rules, before the game dampens what is already high. **The last step brings nearly two thirds of the whole,** so an unfinished project is a poor bargain. Nothing says that either. He has one step in Kurzeme.

### Rifles, as an example

His finding from chapter 1 is correct. One decision brings:

| Source | If it goes well | If not | Price |
| --- | --- | --- | --- |
| **Britain** | **6,000** | 1,000 | None, but the relations must be good enough |
| Poland | 4,500, certain | | 4 million |
| Sweden | 3,500 | No rifles, half of the money back | 3 million |
| Germany, until April 1919 | 3,200 | 800 | 3 million |
| The countryside | 1,300 | 400 | None |

### Proposal

1. **Every certain loss is printed on the button,** in the same place as a price: money, men, rifles, food. A possible loss reads “may cost”. Only the label changes, not the rules. (Turning the effects into prices would block these answers when the treasury is empty.)
2. **“Good for: trade, farms”** on every national and regional project, in words and without figures, with “most of it comes with the last step”.
3. **A test** that no answer can take from the treasury without saying so. Then it cannot come back with new dispatches.
4. **Later, a strategy guide:** a page of its own, in both languages, linked from the help. What feeds what, which goals exist, which choices exclude each other, a few ways to play, and the common mistakes. The figures come from the data files, so that the guide does not grow old. Spoilers are folded away. A lost game stays a good game, and the guide says so.
5. **Later, hints on or off.** The nudges of the advisers (such as A6) can be switched off by those who know the game.

## Order of work

1. C, and the explanations (A1–A4, A6, A7, B1, B2, B5), and D1–D3. No odds change.
2. The new weights (A5, B3, B4), measured again with the full balance runs.

**Campaigns under way keep their rules.** The new weights go into the data files, and where they are missing the old ones apply. So old saves can still be replayed and still change language.

## When it is finished

- Every line of the new page comes from the function that opens the chapter. A test compares them.
- The odds shown, the lines that explain them and the dice use one calculation.
- An opening from history is the same as in 0.9.0, figure by figure.
- The saved test campaigns and Valdis’s file come out as before.
- Both languages, at 360, 390, 1024 and 1366 points.

## Questions for Valdis

| | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| **1** | Your notes go from “first” to “third”. What was the second? | **Answered:** the flags, now C4 | |
| **2** | Can you send the finished chapter 1? | **Answered:** found in Google Drive, see “His own campaign” | |
| **3** | Odds in Latgale: explain only, or soften too? | **Answered:** both, with a nudge when it is too early (A6) and the split of the army (A7) | |
| **4** | Should more of chapter 1 count? | **Answered:** yes, the three facts in B3. The other 38 answers wait for a later version, as dispatches that remember | |
| **5** | How long should a party live on its war record? | **Answered:** half of the lead, fading until 1931 (B4) | |
| **6** | Roubles into coins: a real exchange rate? | **Answered:** no. The page says that the reserve is counted anew | |
| **7** | When should 0.9.1 be built? | **Answered:** after he has finished chapter 2 in 0.9.0 and added his notes, all in one package | |
| **8** | How much should a choice tell in advance? | **Answered:** the exact price, and gains in words only. Exact gains would be a cheat sheet, and no fun | |
| **9** | Strategy guide: when, and how open? | **Answered:** a version of its own after 0.9.1, with spoilers folded away, and with different goals and ways to play | |
| **10** | Hints on or off? | **Answered:** a switch in time, together with the guide. In 0.9.1 the hints are simply on | |

## How this was measured

- On commit `c0cf01c` with Node 22 and Chrome, with scripts outside the repository. All 159 tests pass on it.
- Variants were played in a copy of the code. The figures under B3 and B4 come from a prototype and will move a little.
- Automatic players do not get suspicious. Whether the page explains enough, only a person can say.
