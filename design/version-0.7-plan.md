# Plan for version 0.7: what the paper says, and what stands at the border

Status: **built** in version 0.7.0, on 26 December 2026. Valdis accepted all four recommendations at the end. The pictures show the finished game. The section that follows says what came out differently; the rest is the plan as it was agreed, with its numbers brought up to date where they changed.

## What 0.7.0 changed, and where it differs from the plan

- **Done:** all of A, B and C, in the order of the plan.
- **Odds:** the same 300 campaigns, played by the automatic players in 0.6.1 and in 0.7.0 with the same dice, took the same course in all 300, turn by turn. Nothing had to be balanced again.
- **Campaigns saved by 0.6.1** go on: 940 of chapter 3, 255 of chapter 2 and 384 of chapter 1 were loaded in the middle and played to the end. They collect old newspapers from then on.
- **More public versions than planned:** 70 decisions in chapter 3 instead of 55, with 91 texts, and 24 in chapter 2 instead of 15, with 28. A campaign of chapter 3 prints about 11 of them under the regime and about 9 with a Saeima, in 23 to 25 numbers.
- **A public story is printed once in a campaign.** If the same decision comes again, the paper has nothing.
- **Two signs more:** three fir trees for ground that is easier to defend than to attack, and, in chapter 3, rifles for the divisions that the Finns keep busy. Without them the rows did not explain the odds.
- **The army of chapter 3 is one group of signs on the map until there is a war,** not a count for each region. Nobody has decided yet where it will stand.
- **The replaced campaign** is kept once for each chapter, beside the current one. A finished campaign never pushes out an unfinished one. Loading a file sets the current campaign aside in the same way.
- **Tanks:** the sources do not agree on how many Latvia had. The help page says “fewer than thirty, which is not enough for a sign”.
- **Keys:** in all three chapters. Each answer shows its number, except on a telephone. Enter also turns the page of a result and closes the newspaper.
- **The notice about a newer version** looks for the first time after 11 minutes, then every 10, and only while the page is visible. It asks the game’s own site for one small file.

Found while building, not in the plan:

- **Seventeen stories in chapter 1 spoke to the player:** “your officers”, “you sign”. They were results that had been printed as news, the fault that 0.5.2 repaired in chapter 3. They have been rewritten, together with four reports about motions and resignations. A test now reads the newspapers of whole campaigns in all three chapters and finds no “you”, apart from “thank you”.
- **The help page of chapter 3 did not open** in the first version of the signs, and no test saw it. All help pages, the sources, the menu, the last pages and every old number of several campaigns are now built in a test.

Asked for by Valdis on 26 December 2026: public versions of private stories; pictograms that show how strong the armies are, at first rifles and perhaps armour; and other small improvements.

## In short

| Part | What the player gets | Changes the odds? |
| --- | --- | --- |
| **A. Armies in pictograms** | Rifles, tanks and trenches on the map wherever armies are in the field, in chapters 1 and 3. In quiet years only on the Defence tab | No |
| **B. Public versions of private stories** | About 120 short texts in chapters 2 and 3. A campaign of chapter 3 prints about ten of them | No |
| **C. Small improvements** | Old newspapers can be read again; a new campaign asks before it replaces the old one; keys for answers; a notice when there is a newer version; an easy way to report something odd | No |

No rule changes, so nothing has to be balanced again, and campaigns saved in 0.6.1 go on.

## A. Armies in pictograms

### When to show them

**Whenever an army is in the field, and only then.**

| When | On the map | On the Defence tab |
| --- | --- | --- |
| Chapter 1, 1918–1920 | Every turn. It is a war from the first page | Not needed |
| Chapter 2, 1920–1934 | Nothing. The map shows what has been built | Nothing |
| Chapter 3 until summer 1938 | Nothing | Nothing. The bars stay as they are |
| From July 1938, when Moscow’s sum is opened | Nothing | **If they came:** two rows, theirs and yours |
| From September 1939, or from a call-up, until the men go home | Both armies, each on its own side of the border | The same two rows |
| At war | One plate for each front, with both sides and the odds | The same, front by front |

Always showing them would tell the player that the 1920s are about armies, and they are not. Showing them only in an attack would come too late: in September 1939 the picture of what stands across the border is the reason for every decision that follows.

### What it looks like

September 1939. Yours are dark, the blue rifles are Estonian, and the Red Army is waiting on its side:

![September 1939: the Latvian army and the Red Army, each on its own side](images/army-signs-autumn-1939.png)

At war. The plate takes the place of today’s “Hold 80%”:

![War in October 1939: a plate with both sides and the odds](images/army-signs-war-1939.png)

October 1919. Bermondt has twelve rifles, and Rīga still holds with 97%. The row below the line says why: beside the men there are an armoured train from Estonia, a trench, the Daugava and a British ship:

![October 1919: Bermondt before Rīga](images/army-signs-october-1919.png)

On a telephone, and on the Defence tab:

![A telephone screen](images/army-signs-phone.png)

![The two rows on the Defence tab](images/army-signs-desk.png)

The style is that of the picture statistics of the 1930s: every sign is worth the same, and more is shown by more signs, never by bigger ones.

### What a sign is worth

A sign stands for **strength in this battle**, not for heads. That is what makes the picture useful: the rows explain the percentage below them.

| | Chapter 1 | Chapter 3 |
| --- | --- | --- |
| One sign | About 3,000 men who can fight | A tenth of 100 points of the war rule |
| Theirs | The attack that is planned, from the rules | The attack is 82 points, so 8 signs. In June 1940 it is 10, or 11 with garrisons inside the country |
| Yours | The part of the army that stands on this front, and what helps it | Army, trenches, Estonia, the Finnish front, the ground |
| Equal rows | Nearly an even chance, unless a helper is drawn | An even chance |

Checked against the rules, with automatic campaigns:

- **Chapter 1:** 3,734 fronts. In all but one, the longer row or a helper explains the odds. More than twelve signs on one side are needed in 0.5% of them.
- **Chapter 3:** 1,110 fronts. Rows and odds agree in all of them. The longest row has eleven signs.

### The signs

| Sign | Means | Where |
| --- | --- | --- |
| Rifle | Troops, in the colour of their side. Attackers face left or right, the way that they come | Both chapters |
| Rifle in outline | Do not count on it. Chapter 1: men without a rifle. Chapter 3, without a parliament: some reports have it and others do not | Both |
| Tank | Part of the Red Army’s strength, 3 signs of its 8 | Chapter 3 |
| Trench | Fortifications | Both |
| Armoured train | Borrowed from Estonia. The game already has them, and nobody has seen them | Chapter 1 |
| Ship | British guns | Chapter 1 |
| Waves | The Daugava, at Rīga | Both |
| Fir trees | Ground that is easier to defend than to attack | Both |

The outline does something that no figure has done so far. A dictator usually sees two to four rifles that may not exist. A Saeima in chapter 3 sees none of those, because there everything is shouted.

**Latvia gets no tank.** On 1 September 1939 it had fewer than thirty, some of them from the First World War. The Soviet Union had set aside more than 3,000 for the Baltic states in June 1940. The help page says it in one line. Aeroplanes stay out as well: no rule knows them, and a sign without a rule would be decoration.

### Details that the prototype showed

- **Loose signs on the map do not work at a front.** They cover names and cannot be compared. Hence one plate for each front, outside the country and next to the arrow.
- **Two plates at once** occur in 24% of the turns of chapter 1. The places have to be chosen for wide and narrow screens separately.
- **The name of the region** belongs on the plate: “Latgale, main front: hold 80%”.
- **Estonian blue is too pale** on Latvian land and needs a darker shade there.
- **Occupied regions** in chapter 1 show who holds them and how strongly. That is new information, and useful: one sees where to strike.
- **After a decision that adds a sign,** the new one is amber until the next decision.
- **Without eyes or without colours:** each plate has a sentence for screen readers, and the sides differ by place and direction, not only by colour.

### How it is built

- `docs/js/engine/forces.js` and `docs/js/engine/thirties/forces.js`, new: from a campaign to a list of fronts, sides, kinds and numbers. No drawing. This is what the tests check.
- `docs/js/ui/signs.js`, new: draws rows and plates. `map.js` and `thirties/borders.js` call it instead of the badges “Hold” and “Main front”.
- `scenario.json` of chapter 1 and `rules.json` of chapter 3 get a block `signs`: what a sign is worth, and in chapter 3 how much of the Red Army is drawn as tanks. It can be adjusted there like every other weight.

## B. Public versions of private stories

The idea and its rules are in the [design note](newspaper-public-versions.md). What is new here is the size, the choice and the texts.

### How many

| | Decisions | With a headline | Printed as they are | **Silent in 0.6.1** | With a public version now |
| --- | --- | --- | --- | --- | --- |
| Chapter 2 | 213 | 108 | 56 | **49** | 24 |
| Chapter 3 | 354 | 178 | 35 | **141** | 70 |

A campaign of chapter 3 contains about 23 silent decisions. About ten of them now leave a trace, in one number of every two or three. More would turn a surprise into a habit. The other 71 stay silent, and some have to: whoever writes a last letter, or decides where to be on Monday, is not in the newspaper.

Eighteen of the texts in chapter 3 exist twice, one for a press that is told what to write and one for a free one. Some decisions have a text of their own for success and for failure.

### Two kinds of newspaper

| | Under the regime | With a Saeima |
| --- | --- | --- |
| Typical | A statement, a denial, a gap | A rumour, a witness, a question to the ministry |
| How wrong | Not wrong. Merely incomplete | Wrong in the details, right in the direction |
| After the Saeima has been reopened | Changes to the free kind | – |

### Texts, first drafts

The texts in the game are in `events.json` of chapter 2 and in `docs/data/lang/en/1934/events.json`. Several differ from these drafts.

| What the player did | Under the regime | With a free press |
| --- | --- | --- |
| Promised Tallinn to come, September 1939 | **THE LINE TO TALLINN.** It was engaged for some time last night. The exchange apologises to its other subscribers. | **A CALL TO TALLINN.** It lasted eleven minutes. The Ministry says that it was about the weather. Our correspondent reports that it is raining there. |
| Full powers for the envoy in London, in a hollow book | **LIGHTS AT THE FOREIGN MINISTRY.** They were on until two. The Ministry says that somebody had forgotten to put them out. | **BOOKS FOR LONDON.** The Foreign Ministry has sent our envoy a history of Latvia by special courier. We hear that he already has two. |
| Filed the report from Washington | **A NEW LOCK.** The Foreign Ministry has ordered one for its archive. The old one had been satisfactory. | **NOTHING FROM WASHINGTON.** The Ministry confirms that a report has arrived, and that there is nothing in it. It has been locked away. |
| Had the Soviet garrison counted by a laundress | **BUSINESS IN PRIEKULE.** The laundry there is doing well. It has bought an abacus. | The same |
| Paid for nine guns, and got three | **COD FROM BERGEN.** Three crates have arrived. It took eight men to lift each of them. | The same |
| Kept the army at the border after the peace | **NOTHING UNUSUAL AT THE BORDER.** The Ministry of War says that everything is as agreed. | **PLOUGHING AFTER MIDNIGHT.** It has been heard in eleven parishes. The Ministry says that the men are on leave, and will not say from what. |
| Went to see the plotters in the villa, with a bottle | – | **GARDENERS MEET IN MEŽAPARKS.** A guest brought a bottle. The club has decided not to meet again. |
| Got the cook to tell the joke | **A DOCTOR AT THE CASTLE.** He was not needed. | – |
| Agreed with Tallinn in secret, after it had said no | **TELEPHONES.** The line that is tested on Fridays was also tested on Thursday. It works. | The same |
| Sent a photographer with the border commission | **LARKS.** They are being photographed along the new border for the Museum of Nature. The museum was glad to hear of it. | The same |
| Let two envoys without a country stay, August 1940 | **NEW NEIGHBOURS IN MEŽAPARKS.** Two quiet gentlemen have moved in. They have asked where one can buy blue cloth. | The same |
| Chapter 2: called on a general, in April 1934 | – | **SEEN IN TOWN.** A deputy, leaving a general’s house at a late hour. He says that they are old friends. The general says the same, in the same words. |
| Chapter 2: got Kreuger’s loan without the monopoly | – | **MATCHES.** Mr Kreuger has left Rīga. He is said to have been surprised. It is not known when that last happened. |

### Rules for the printing

- **At most one in a number,** never as the lead, and never in the number in which Rīga falls.
- **In wartime** only the quiet ones, marked `quiet` in the data.
- **From June 1940** none, if the country has been occupied.
- **No consequences.** Moscow does not read about the lights. It would be tempting, but the player could not see it coming.

The texts go into a field `public` beside `headline`, with the variants that already exist for the two kinds of Latvia. A test makes sure that no public text says “you” or repeats more than a few words of the confidential one.

## C. Small improvements

Chosen by one question: what has cost a player something so far?

| | Improvement | Why |
| --- | --- | --- |
| **1** | **“Start a new campaign” asks first,** and the campaign that it replaces can be brought back once | Today one click on the first screen replaces a saved campaign without a question. Tried with one in its 19th turn: it was gone |
| **2** | **Old newspapers can be read again.** Select a sign on the belt, or “Past numbers” in the menu | Today only the main headline is kept. It appears when the mouse rests on the belt, so not on a telephone, and in the list on the last page. The paper is the part that is enjoyed most |
| **3** | **What the paper did not know:** below an old number, one line for each decision of that turn that it left out or got wrong | This is where public and private version stand side by side. In the fresh number nothing is explained |
| **4** | **Keys:** 1 to 4 move to an answer, Enter takes it | A campaign has more than 60 dispatches. A number alone does not decide anything, so a slip costs nothing |
| **5** | **“There is a newer version. Reload”** on the page | The site changes while a game is open, and the player sees nothing of it |
| **6** | **“Report something odd”** in the menu: copies version, turn and dispatch as text, without the leader’s name | Reports so far had to describe from memory where it happened. Also useful for the test with somebody new |

![An old number, with what the paper did not know](images/old-number.png)

Keeping all newspapers adds about 28 KB to a campaign, which doubles its file. That is no problem for the browser or for Google Drive. Campaigns from before 0.7 collect their numbers from then on.

## Not in 0.7

- **Armour or aeroplanes as something to buy.** That would be a new rule, and all odds would have to be measured again. If the pictograms work, it can be decided on their basis.
- **Animated battles.** The plates have to be readable first.
- **Latvian.** The largest open wish. It needs the wording of chapters 1 and 2 in files of their own first. A good subject for 0.8.
- **Real headlines** from *Jaunākās Ziņas* and *Atpūta*.

## Order of work

1. C1, because it can cost somebody a campaign.
2. A: `forces.js` with its tests, then the drawing, then the texts of the help pages.
3. C2 and C3, because B is judged best in old numbers.
4. B: the field, the rules for printing, then the texts.
5. C4 to C6.
6. Read, play and measure as for 0.6.1: whole campaigns as text and with a mouse, wide and on a telephone.

## Tests

1. For every front of 300 automatic campaigns: the longer row or a helper explains the odds.
2. The Defence tab, the plate and the rule give the same strength.
3. Outlined rifles appear only where something is uncertain. In chapter 3 the truth always lies between the two lengths.
4. In chapter 2, and before the first call-up or September 1939 in chapter 3, there are no armies on the map.
5. No public text says “you”, names what only the people in the room knew, or appears twice in one campaign.
6. The odds of all strategies are the same as in 0.6.1.
7. A new campaign does not replace an old one without a question.
8. Campaigns saved in 0.6.1 load and can be finished.

## Decisions for Valdis

He agreed with all four recommendations on 26 December 2026.

| # | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| 1 | When are armies on the map? | Whenever they are in the field: all of chapter 1, and chapter 3 from September 1939 or a call-up | Only during an attack; or always, with a switch |
| 2 | What does a sign count? | Strength in the battle, so that equal rows are an even chance | Real numbers of men. Then the Red Army is a wall of rifles, and trenches, unity and Estonia cannot be seen |
| 3 | Tanks? | Drawn for the Red Army, without a new rule. None for Latvia | Rifles only |
| 4 | Does the paper help the player to recognise a private story? | Not in the fresh number. In old numbers, below the page | A small mark beside the story |

## Sources

- Latvian armour on 1 September 1939 (27 tanks, 6 armoured cars): https://telegramnewsen.blogspot.com/2022/09/autotank-brigade-of-latvian-army.html. Another list adds up to about 29. Hence “fewer than thirty” in the game. A better source would be welcome.
- Soviet forces set aside for the Baltic states in June 1940 (435,000 men, more than 3,000 tanks): https://en.wikipedia.org/wiki/Soviet_occupation_of_the_Baltic_states_(1940)
- *Conflict: Middle East Political Simulator* (1990): https://en.wikipedia.org/wiki/Conflict:_Middle_East_Political_Simulator. The article describes a bar that shows how a war is going, and a sign on the map for nuclear sites. Whether the game also drew armies could not be confirmed.
