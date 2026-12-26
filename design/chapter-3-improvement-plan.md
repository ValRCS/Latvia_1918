# Chapter 3: improvement plan after the first playthrough

Status: **agreed** on 26 December 2026. Valdis accepted all five recommendations at the end. **0.5.2, 0.6.0 and 0.6.1 are done**, 0.7 is not. The findings describe version 0.5.1. The playtest itself is recorded [here](playtests/2026-12-26-valdis-chapter-3.md).

## What 0.6.1 changed, and where it differs from the plan

- **Done:** E3, the rest of C3 and C4, the wartime newspaper, new small stories, and a last reading.
- **How it was read:** all 131 dispatches, long parts of five campaigns turn by turn as a player sees them, and the war newspapers of five more. Two whole campaigns were played with a mouse, one of them at the size of a telephone. The counts below come from several hundred automatic campaigns each.
- **Relations with Moscow.** Letting them count was not enough: after a war they stood at −98 in nearly every campaign, and could only stay there. A treaty now begins a new page, at −30. From then on they are worth up to 4 points against or for Latvia in autumn. The fixed line “They do not like to leave things unfinished” fell from 10 points to 5.5, so that the danger is about the same and more of it can be influenced.
- **Every country page has “What it is good for”,** not only Moscow’s. It says truthfully what friendship changes. For Poland and Sweden that is little.
- **Country pages by period:** 3 to 11 descriptions for each of the eight. The list of countries also stops speaking of eight governments when three of them have gone.
- **The wartime newspaper** has a line of its own under the title, a story about the neighbours in nearly every number, and 20 quiet small stories. Two lost regions no longer get the same article. If Rīga falls, that number has nothing else in it.

Found in the reading, not in the plan, and repaired:

- **After the Saeima has been called back** the game went on joking about a silenced country: a hymn competition, “I have no opinion”, eleven people in custody for a joke, the festival of 15 May. In 114 of 120 campaigns of the leader the automatic players call it back, so this was the usual case.
- **The same words again and again.** A visit to a region is made nine times in a campaign and always met the same old woman. Sixteen decisions now have two to eleven results, and three of them also two to four headlines or articles. The advisers, the budget news and the yearly refusal have more than one wording, too.
- **“Winter” in October 1939,** a plan that “faces east” although nobody had turned it round, half a common staff described as none at all, “What is new? – Nothing” in the month of a peace, and the same headline twice in one number.

Checked: five new tests. 945 campaigns saved by 0.6.0 can be finished. A campaign that had already signed its peace gets its new page when it is opened. Odds as in 0.6.0 (after an own peace 76% against 77%).

## What 0.6.0 changed, and where it differs from the plan

- **Done:** A3–A6, A8, A9, and sections 2 (front), 3, 4, 5 and 9 below.
- **Ten new dispatches instead of five.** The three notes are three dispatches. A peace that costs no land needs other carts, another commission and another third note than one that does.
- **“A quiet Sunday” in May** has gone. “Who may go home” in April asks the same question better.
- **Three regions lost** counts as “Rīga and one other”. The plan named it in two rows.
- **Fighting on in March** can also go well. The price then comes down by one line.
- **Lost in March, when the price was already land and harbour:** all three. Otherwise losing would have been cheaper than signing.
- **Regions lost in 1920 stay lost.** Before, a lease of Liepāja could bring them back.
- **One way in:** with Estonia at your side only Latgale can be attacked. What was meant for a second place now falls there too, or the war would have become easier. It has not: 489 peaces in 1,450 wars, against 484 before.
- **Odds:** after an own peace 77% stay independent (planned: 78%, before: 91%). Over all automatic campaigns, with the aimless ones, 18.6% against 19.5%.
- **Checked:** every Latvia that chapter 2 can hand on, with every way of losing its regions, has something to sign, and every border could exist. 939 campaigns saved by 0.5.2 can be finished.

## What 0.5.2 changed, and where it differs from the plan

- **Done:** B1–B6, C1, C2, C5, C6, D1–D8, E1, E2, A1 (no June attack after an own peace) and A7. Half of C3 and C4: the Soviet Union, Estonia, Finland and Lithuania are labelled and described by what is happening to them. The other countries follow in 0.6.1.
- **Festivals:** 15 May was missing from the plan. It was the regime’s own anniversary. Without it, playing alone as leader became 5 points harder, because nothing could lift the mood in spring. A festival in May now lifts it by 4 instead of 6.
- **The suitcase** (ciphers, gold, ships) can be prepared in a war. That is when it is needed.
- **The newspaper** got 45 new small items and voices instead of the planned 15, because private results no longer fill it. Four of the voices are for wartime. In chapter 2 it got 14.
- **Odds:** 27% of all automatic campaigns stay independent, against 25% before. Most of the difference is the missing June attack, which 0.6.0 replaced by a dangerous autumn. After an own peace 92% survived.
- **Left for 0.6.0, and done there:** a border that could not exist (A3–A5), the way home for the army and the refugees (A6), the front that ignores the map (A8), Estonia’s end (A9).

## In short

1. **The June 1940 attack after your peace was a fault in the design, not bad luck.** The game forgot that there had been a war and a treaty. It rolled the same dice as for a country that had never fought, and then used the same texts.
2. **Trade with the enemy was a fault in the rules.** The data said “not in war” and the engine ignored it.
3. **Both have one cause.** The chapter has no single description of the situation (war, peace, season, who holds what) that every decision and dispatch has to respect. Fixing cases one by one would leave the next one for you to find.
4. **The peace itself is wrong too.** In 44% of peaces the ceasefire line becomes a border that could not exist: Latvia in pieces, or a Soviet Vidzeme with no road to the Soviet Union.
5. **Proposal:** three releases. First the repairs, then a real war, a negotiated peace and a summer that follows from it, then polish. Five decisions are yours; they are at the end, each with a recommendation.

## What you reported

| You wrote | What happens in the game | Cause |
| --- | --- | --- |
| Fought, lost Latgale and Zemgale, signed in March 1940, and was attacked in June | Reproduced. In the same situation the Defence tab showed a 20% chance in June, inside a range of 2–40%. The final page mentions neither the war, nor the peace, nor the lost regions | The treaty is not part of the June test. Only “They have tried it once” counts, and it does not always outweigh the rest |
| Could trade with the hostile Soviet Union during the war | Reproduced. “Fulfil an order from Moscow” is open in every month of the war | `ru-trade` has `inWar: false`, but `why()` in `turn.js` lets all country decisions through without reading it |
| Summer training in winter | Reproduced. “Call reservists to summer exercises” is offered in all 28 turns. 13 of them contain no summer month | The name is fixed. No decision knows the season |
| Estonia “presumably” fought too | You could not have known. Nothing on any screen says whether Estonia is at war | The game stores that Estonia refused the bases, and never says what became of that |

## How this was checked

- **4,000 automatic campaigns**, both scenarios, five kinds of player. They contain 1,193 wars and 447 peaces. All figures about war and peace below come from these, and the counts of endings from 2,000 of them.
- **1,200 more campaigns** in which every offered decision and every text was compared with the situation. In three quarters of them the refusal in Moscow was forced, to get many wars, so I quote counts from these and no percentages, except for the newspaper.
- **The proposed rules tried** on a separate copy of the game, to see what they do to the odds.
- **Six campaigns read** as text from October 1939 to the last page: yours, two with a parliament, two with Soviet bases, and one in which Moscow never came.
- The war, the peace and the month after it, looked at in a browser.

The campaigns were played by programs. A person will notice other things, as you did.

## Findings

### A. War and peace

| # | Finding | How often |
| --- | --- | --- |
| A1 | June attack after an own peace. No text mentions the war or the treaty, and nothing at the signing warns of it | 70 of 447 peaces (16%) |
| A2 | The chance shown beforehand is usually small, so the attack feels arbitrary | Half of the players see 8% or less, one in ten more than 35% |
| A3 | Latvia in pieces after the peace, for example Kurzeme cut off from Rīga when Zemgale is lost. This was your border | 108 of 447 |
| A4 | Moscow receives land that does not touch the Soviet Union (Vidzeme without Latgale) | 90 of 447 |
| A5 | Only Rīga is left, and is treated as a normal country | 19 of 447 |
| A6 | Everybody is still mobilised in June, three months after the peace. No dispatch is about going home, refugees or rebuilding | 443 of 447 |
| A7 | After your own war comes the dispatch about the Finnish one, in which the commander says “We could not have done it” | All peaces |
| A8 | Moscow’s attack may open in Vidzeme although Estonia stands and fights. It would have to come through Estonia or Latgale | 173 of 356 wars with Estonia standing in which a region was lost |
| A9 | Estonia is said to stand beside you in Moscow’s June sum, falls in the same week, and votes under one list in July. Nobody explains how | Every campaign in which Estonia refused and Latvia is still free |

### B. Decisions that do not fit

| # | Finding |
| --- | --- |
| B1 | **Open in war with Moscow:** order from Moscow, “Be correct with Moscow” (“no two countries have fewer differences”), commission for border incidents, “Send them home” |
| B2 | **Open in war and out of place:** harvest festival, portraits in classrooms, party congress with a buffet, week of friendship, English bacon, taking Lithuania’s side “about something” |
| B3 | **Closed in war and missed:** visiting a region that you still hold. The leader cannot go to the front |
| B4 | **Open after the peace:** “Take it back”. The rules allow an attack across the new border. The screen hides it, automatic players could use it |
| B5 | **Mobilisation in war is optional.** A player can fight with nobody called up |
| B6 | **May 1940 offers to call people up** when they have stood there since October, and describes a hundred and thirty thousand people arriving in the east within a week |

### C. Names and seasons

| # | Finding |
| --- | --- |
| C1 | Fixed to the wrong season: summer exercises, “There is hay to get in”, harvest festival, Polish harvest workers |
| C2 | The desk says “Winter” until the end of May 1940 |
| C3 | Soviet Union labelled “Hostile”, never “At war”. Its description still praises its promises in the middle of the invasion |
| C4 | Country descriptions never change in six and a half years. Germany “has opinions about sixty thousand of your citizens” after they have left, and Finland “looks at its long eastern border in the evenings” while it is being bombed |
| C5 | Newspaper fillers without a season: good mushrooms in March, a stork that came “on the third of May” in January, “Summer works in the east” in February |
| C6 | July 1940 reports that Washington does not recognise “the end of the Baltic states” while Latvia is still there |

### D. Texts that contradict the situation

| # | Finding |
| --- | --- |
| D1 | Lost regions still speak: singers in Daugavpils, the man from Balvi, Zilupe, Krustpils, Valka, a farmer in Zemgale. A deputation from Latgale fears the map although Latgale is already lost |
| D2 | “Christmas on the Aiviekste” is the wrong front in most wars |
| D3 | The war minister complains that there is “no constitution” after you have finished one |
| D4 | Transit through Liepāja is something “Moscow does not know”, with a Soviet garrison in Liepāja |
| D5 | “Help the Finns” mentions Soviet bases in your country when there are none |
| D6 | Lithuania still wants Vilnius after receiving it in October 1939 |
| D7 | “Taken, Not Given” says that “nobody opened the door”. In 889 of 1,006 such endings Soviet bases had been agreed to in 1939 |
| D8 | “Smaller, and voted out” has an old woman who sees her Latgale home across the border. In 9 of 26 cases Latgale was never lost |

### E. Newspaper and relations

| # | Finding |
| --- | --- |
| E1 | **70% of newspapers print something private** as news, addressed to “you”: full powers for London, a secret telephone call, the report from Washington |
| E2 | “The reserve is empty” or “The Treasury regrets” appears for up to 23 turns in a row |
| E3 | **Relations with Moscow decide almost nothing.** They change the odds of single conversations and do not appear in Moscow’s sum. The game does not say so |

## Proposal

### 1. One description of the situation

A small function returns the facts that everything else may ask for: `war`, `ownPeace`, `season` (from all months of the turn), `held` regions, `front`, `estonia` (free, bases, fighting, gone), `finland`, `bases`, `calledUp`.

- Every decision states when it is possible: `war: yes / no`, `afterPeace: yes / no`, `season`, `needs`. The content check **fails** if a decision leaves out `war`, and a test makes sure that the engine obeys. That would have caught `ru-trade`.
- Names, hints and results may have variants by season or situation. The rules stay the same, only the wording changes.
- Every place name in a dispatch is linked to its region. If the region is lost, a variant is used.

### 2. War as a state of its own

| | In war | After an own peace |
| --- | --- | --- |
| Order from Moscow, be correct, border commission | Closed. “There is a war on. With them.” | Open, with new names: trade agreement, embassy again, the commission that the treaty provides for |
| Call up, mobilise | Automatic when war begins | Replaced by the question who may go home |
| Send them home | Closed | The central decision of April |
| Take it back | Open | Closed |
| Train | “Train the new men behind the front” | By season |
| Visit a region | Open: “Go to the front” | Open |
| Festival, portraits, congress, week of friendship, bacon, Swedish loan | Closed | Open, except the festival until summer |
| Envoys to Helsinki, Stockholm, London, Berlin | Open, with war wording | Open |
| Envoy to Tallinn | Open only if Estonia fights | Until June |
| Guns, trenches, inspection, Geneva, volunteers | Open | Guns, trenches and inspection |
| Trade with Germany | Open at half value (decision 4 below) | Open |
| Taking Lithuania’s side about Vilnius | Closed, because Lithuania has received it | Closed |

Also:

- The Soviet Union is labelled **At war**. Estonia and Finland get **Fighting too**, **Bases** or **Made peace**.
- **The front follows the map.** The attack comes through Latgale. Vidzeme opens when Latgale falls, or from the north if Estonia has Soviet bases. As far as I can establish, Vidzeme had no border with the Soviet Union in 1939, because the Abrene district belonged to Latgale. The setting `bordersRussia` for Vidzeme, and the sentence in its description, should be checked against a map of the time.
- **The newspaper changes in war:** the front, Finland and Estonia first, and no bouquets.

### 3. A peace with a border that could exist

What the armies hold is the bargaining position, not the border. There is a precedent in both directions: in March 1940 Finland gave up land that it still held, and got back Petsamo, which the Soviet army had taken.

| How the winter went | What can be signed |
| --- | --- |
| All or nearly all held | Lease of Liepāja and no land lost, **or** Latgale and no lease |
| Two or three regions lost | Latgale is lost and the rest returned. With a lease of Liepāja, Latgale too, if Moscow has been answered in winter |
| Only Rīga, or Rīga and one other | Latgale **and** a lease |
| Fought on in March and lost | Latgale and Vidzeme |

Moscow’s part always touches the Soviet Union, and Latvia is always in one piece. In your campaign Zemgale would have come back and Latgale would not.

The treaty text says what it is worth. One voice at the table: “We had one from 1920 as well. It was also for ever.”

### 4. The summer after the war

This answers your main point. **Recommendation: no attack in June after an own peace. Pressure in summer instead, and the real danger in autumn.**

Why this is the better history. Finland is the only comparison, and it was not attacked in June 1940. It was pressed. Moscow asked for things that were not in the treaty: Åland without weapons, the nickel mines of Petsamo, a minister removed from the government. A Finnish airliner was shot down by Soviet bombers on 14 June. Two weeks later the two countries signed a trade agreement. In November Moscow asked Berlin for a free hand.

| When | Dispatch | What is decided |
| --- | --- | --- |
| March | **A pencil, and a map of Latvia** (rewritten) | The border, as above |
| April | **Carts** (new) | Families from the lost land: one to every farm, a camp, or Sweden. Farms, mood, fairness |
| April | **Who may go home** (new) | All before the sowing, half, or nobody. Farms and mood against the army in autumn |
| May | **The commission walks the border** (new) | A farm with the line through the kitchen. Exact, generous, or with a camera |
| June | **Three notes** (new, instead of the ultimatum) | On 14–17 June the neighbours get ultimatums and you get notes: trains to Liepāja with their own guards; a minister whom they do not like; the refugees back. Give, bargain or refuse, one after the other. The bargaining of October 1939 can be reused |
| July | **Elections next door** (with a variant) | People come over from two countries |
| August | **A trade agreement** (new), and the railway (with a variant) | Income and calm against dependence |
| November | **They are talking about you** (with a variant) | The third test, now the serious one |

Every answer in summer is a visible line in Moscow’s sum for autumn. What was given draws them, what was refused is a pretext, an army that stayed is a cost. The danger can be seen coming, and it can be played.

Effect on the odds, 4,000 automatic campaigns for each row:

| Rule for June after a peace | June attacks | Free at the end of 1940, after a peace |
| --- | --- | --- |
| Now | 16% | 79% |
| Rare: “They have tried it once” counts 35 instead of 20 | 4% | 89% |
| None | 0% | 91% |
| **None, and autumn 10 points more dangerous (recommended)** | 0% | **78%** |

So the peace does not become a free pass. The danger moves from one hidden throw of the dice to decisions that can be seen and played. Over all campaigns 24.6% stay independent, against 24.9% today. The last row was tried on a separate copy, with the repairs of 0.5.2 included. The summer decisions, which will move the danger up and down, do not exist yet.

### 5. Estonia and Finland

- **If Estonia refused the bases and you did too, it is at war.** The map, the newspaper and the war dispatches say so, and it holds the north.
- **Its peace is worse than yours:** in March it has to accept bases at Paldiski. Paldiski is about fifty kilometres from Tallinn, and Liepāja about two hundred from Rīga. That is how Estonia falls in June without a new war, and why you do not, even with a lease. The lease still counts against you in autumn. The outside world keeps its real dates, and the later texts about the last lighted window stay true.
- **If Estonia has bases and you refuse,** the attack also comes from the north.
- Finland’s war appears in your war newspaper from December, and in March the two peaces are signed on the same night.

### 6. Names by season

| Now | Proposed |
| --- | --- |
| Call reservists to summer exercises | Winter: “Call reservists to winter exercises”. Spring and summer: “to summer exercises”. Autumn: “to autumn manoeuvres” |
| Dig | Winter: “Fell trees across the roads”, with a smaller effect, because the ground is frozen |
| Send them home. “There is hay to get in” | Spring: the sowing. Summer: the hay. Autumn: the potatoes. Winter: Christmas, and the wood is not chopped |
| Hold a festival, UNFORGETTABLE HARVEST FESTIVAL | Summer: Midsummer. Autumn: harvest. November: 18 November. Not offered from December to April |
| Let in the harvest workers | Offered from January to June. They come in summer |
| Heading “Winter” until May | “Winter” until February, then “The thaw” and “The long days”. After a peace: “After the war” |
| “The second test: summer 1940” | After a peace: “What they ask for next” |
| “Monthly turns” | After a peace: “The first summer after the war” |

Half-year turns contain a summer month, so the first eight turns keep their present names.

### 7. Newspaper

- Each option says whether its result is public. If it is not, the newspaper prints nothing. Chapter 2 uses the same function and gets the same repair.
- The empty reserve is reported when it becomes empty, and then at most once a year.
- Fillers get months, and none is repeated within a year. About fifteen new ones are needed, five of them for wartime and quiet in tone.

### 8. Relations with Moscow

Say what they do, and let them do it. Before 1939 the card says honestly that good relations buy trade and polite conversations, and do not move the sum. After an own peace they count: up to about 4 points in autumn.

### 9. Endings

- **New: “The Treaty Held”** – fought, signed, still free.
- **New: “The Second Time”** – fought, signed, and fell in autumn. This would have been the right page for a campaign like yours.
- **“Taken, Not Given”** gets a second version for a country that had already let in the bases.
- One sentence on every last page names the war, the peace and the lost land, if there were any.

## Order of work

| Release | Contents | Size | Changes the odds? |
| --- | --- | --- | --- |
| **0.5.2 Repairs** | Description of the situation; what is open in war; automatic mobilisation; names by season; labels and headings; private news; D1–D8; no Finnish dispatch after an own war | About 50 texts, `turn.js`, `news.js`, `cycle.js`, the content check | Hardly. Tried on a copy: 24.8% independent instead of 24.9%, and no strategy moves by more than 2 points |
| **0.6.0 War, peace and the summer after** | Sections 2 (front), 3, 4, 5 and 9 | 5 new dispatches, about 10 variants, 2 new endings, `special.js`, `sum.js`, `front.js` | Yes. Measure again and publish new tables |
| **0.6.1 Polish** | Relations with Moscow, country descriptions by period, new fillers, war newspaper, last reading of all texts | About 40 texts | A little |
| **0.7 The newspaper and the armies** | Added on 26 December 2026: public versions of private stories in chapters 2 and 3, armies in pictograms, small improvements. It has a [plan of its own](version-0.7-plan.md) | See there | No |

0.5.2 can go out alone. Until 0.6.0 I would close the June hole with the simplest rule: no June attack after an own peace. It raises independence over all campaigns to 26.3%, and most of all for the mixed strategy with a parliament, from 41% to 46%. That is tolerable until 0.6.0.

## Tests that keep it fixed

The checks written for this analysis become part of `npm test`:

1. In war, no decision is open that is marked as closed, and every decision is marked.
2. No dispatch or option names a place in a lost region.
3. No seasonal word in a turn without that season.
4. No text in the newspaper from a private option.
5. After every peace, Latvia is in one piece and Moscow’s part touches the Soviet Union.
6. After an own peace, no text that denies the war.
7. Your campaign, replayed from start to finish.

Old saved campaigns have to load. A campaign saved after an unlikely border keeps it.

## What I would leave alone

- **The October war itself.** Its odds, the length of the winter and the choice of a main front work.
- **June 1940 for everybody who did not fight.** The dispatches from 14 to 17 June are the best part of the chapter. They only need variants for lost regions.
- **Leaving the country as an ending.** You said that it would have been fine. With the war in the text it will be.

## Decisions for you

| # | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| 1 | June 1940 after an own peace? | None. Notes in summer, danger in autumn | Rare (about 4%), announced at the signing, with its own ultimatum |
| 2 | May a peace leave Latvia in pieces? | No. Only borders that could exist | Keep the ceasefire line, and explain it |
| 3 | Does Estonia still fall in June if it fought beside you? | Yes, because of the bases in its own peace | It survives too. Then about ten later texts change |
| 4 | Trade with Germany during the war with Moscow? | Yes, at half value, by sea | Closed until March. The odds hardly notice |
| 5 | Should relations with Moscow count? | Only after an own peace, and say so | Count a little from the start |

## Sources

- Moscow Peace Treaty and Petsamo: https://en.wikipedia.org/wiki/Moscow_Peace_Treaty
- Soviet demands after the treaty (Åland, Petsamo, a minister): https://www.globalsecurity.org/military/world/war/ww2/continuation-war.htm
- The nickel demands in American diplomatic reports, July 1940: https://history.state.gov/historicaldocuments/frus1940v01/d329
- Trade agreement of 28 June 1940: https://www.histdoc.net/pdf/NKID1940-06-28.pdf
- Airliner *Kaleva*, 14 June 1940: https://en.wikipedia.org/wiki/Kaleva_(airplane)
- November 1940, a free hand: https://histdoc.net/history/NaSo1940-11-13.html
- Abrene district as part of Latgale: https://en.wikipedia.org/wiki/Latgale
