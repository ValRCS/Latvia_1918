# Strategy

First drafted 2026-12-25 after the [first playtest](playtests/2026-12-25-valdis.md). Updated the same day with the decisions Valdis made at 13:43 and 16:54 (Rīga time), and on 26 December for chapter 3. “Decided” is his. Everything under “Still open” is a question with a recommendation to argue with.

## Decided

**Foundations** (from the playtest)

- The pilot is the base to build on, with its five regions.
- Bad endings stay possible.
- English and Latvian are both wanted.
- The code is under the MIT licence. The name in it stays as in the Git history.

**The next release**

- Add an “Abroad” tab, correct the advisers’ misleading links, then test with someone new.

**Structure: three linked chapters**

| Chapter | Years | Begins | Ends |
| --- | --- | --- | --- |
| 1 | 1918–1920 | Proclamation of the republic | Peace treaty with Soviet Russia |
| 2 | 1920–1934 | The republic at peace | 15 May 1934 |
| 3 | 1934–1940 | After the coup, whoever carried it out | 1940 |

- Each chapter can be played by itself, from a historically accurate starting position.
- A player who has finished a chapter can take their own Latvia into the next one.
- To go on from chapter 1 you need Rīga, at least two more regions, and a ceasefire.
- Getting a lost region back is a large, long-term goal. It should be historically unlikely, and possible by politics or other means, without the army.

**15 May 1934: the player chooses**

- If you are in office, you can join the Ulmanis government as a minister or senior adviser, or be the leader yourself and take Ulmanis’s place.
- Chapter 3 is about governing under that regime. Valdis would describe it as an authoritarian government without a single ruling party, and not as a dictatorship.
- Anybody who is head of government can take Ulmanis’s place, except a Social Democrat.
- The player may try to save the parliament. The odds are poor, and success is an ending of its own. It should be possible to continue from it, and chapter 3 would then be completely alternative history.
- A player who is out of favour after the coup has little to do, and that is not much of a game. What happens then is left for later.

**Chapter 2** (built in version 0.3, see [chapter-2-1920-1934.md](chapter-2-1920-1934.md))

- Coalitions and one yearly budget are the core.
- A turn is half a year.
- A lost Latgale comes back in about 3% of ordinary campaigns and about 10% of those devoted to it.

**Chapter 3** (built in version 0.5, see [chapter-3-1934-1940.md](chapter-3-1934-1940.md))

- Two scenarios. By default the player rules in the place of Ulmanis. If the parliament was saved, it goes on much as in chapter 2, under the external events of the 1930s.
- Independence at the end of 1940 is possible: unlikely by drifting, realistic with a strategy. Indifferent play ends under the Soviet Union, as in history.
- Latvia’s fate and the player’s fate are separate results.
- “Free, with guests” (Soviet bases on the coast, but an own government) counts as independence, in its weakest form.
- A player in the leader’s chair may give power back and reopen the Saeima.
- A chapter 2 campaign that ended outside the chair goes on with a new person in it.
- The saved parliament can be played from history, marked as another history.
- Its wording is kept apart from its rules. Chapters 1 and 2 follow later.
- A scenario as adviser to Ulmanis may follow later.

**Newspapers**

- Names stay invented for now. Real newspapers are used as sources for what happened, and their titles are not used in the game.
- Matching real headlines from *Jaunākās Ziņas* and *Atpūta* is a decision for later.

## Still open

### The present chapter

**A2. Should diplomacy have its own decision each turn?**
Recommended: no, keep the shared three, and say so on screen. Look again after the next playtest.

**A3. What belongs in Home and Politics?**
Recommended: fewer standing buttons and more matters that arise, such as a strike, a bill or a coalition demand. Chapter 2 is built this way, and what works there can be brought back.

### Chapter 2

**C1. What should change after the first people have played it?**
The chapter has only been played by programs and by the author’s own tests. What to watch for is [at the end of its page](chapter-2-1920-1934.md#what-to-look-at-next).

### Chapter 3

**D1. Are the odds right for people?**
They were set with automatic players: about 10% independent by sensible play without a plan, about 40% with the best plan. Recommended: change nothing until several people have finished the chapter. What to watch for is [at the end of its page](chapter-3-1934-1940.md#what-to-look-at-next).

**D2. What does a player outside the regime do?**
Partly answered: a third scenario, in which the player advises Ulmanis, may come later. Until then the player’s Latvia goes on with a new person as its leader.

**D3. How is it told?**
The coup is still argued about in Latvia, and so are the words for it. The chapter says what was done (parliament dismissed, all parties closed, opponents interned) and leaves the label to its characters. **A historian has not read it yet, and should, June 1940 first.**

### Newspapers

**E1. Titles, for when this is decided.**
The official gazette was *Valdības Vēstnesis* (1919–1940), preceded by *Pagaidu Valdības Vēstnesis* in December 1918. *Latvijas Vēstnesis* dates from 1993. *Jaunākās Ziņas* ran from 1911 to 1940. *Atpūta* appeared from November 1924 to 1940, apart from a short run before the war.

**E2. What may appear under a real title?**
Recommended: only what it really printed, with date, issue and link.

**E3. Rights.**
Digitised does not mean free to reuse. Text, photographs and scans need checking before they go into a public repository. The MIT licence cannot cover them.

**E4. What does the paper make of a secret?**
Decided by Valdis on 26 December 2026, for 0.7: it can print a public version, and the player knows the fuller one. See [public versions of private stories](newspaper-public-versions.md).

### Languages

**F1. When?**
Done in 0.9.0, 27 December 2026, all three chapters at once: [plan and result](version-0.9-plan.md), [how it works](architecture/languages.md).
Before that: not done before chapter 2, which was asked for first. Chapter 3 keeps all its wording, labels and advice included, in `docs/data/lang/en/1934/`. A Latvian version of it is a second folder. In chapters 1 and 2 the wording still has to be separated, and the shell (first screen, menu, saving) has English in its code.

**F2. Who writes the Latvian?**
Decided on 27 December 2026: Claude writes all of it for 0.9.0, and Valdis notes improvements while he plays both versions. His first remark, on ten samples: they read like a machine translation, correct but slightly awkward, and therefore less funny. So the rule became: say it as somebody would who has never seen the English.
Recommended: draft by Claude, final wording by a native writer. The jokes will need rewriting, not translating. Headlines assembled from parts, such as “{TOWN} is lost”, do not work in Latvian, where the name changes with its case.

### Architecture and process

The [architecture](architecture/README.md) was analysed on 25 December 2026. What it still needs for tuning by hand and a desktop version, in which order, and the open questions for Valdis, are in [evolution.md](architecture/evolution.md).

**G1. Look and feel.** Colours and type are variables in one stylesheet. Question for Valdis: what would you like to change?

- **The first screen** (0.9.6, wish of Valdis of 28 December 2026) has the map of the game behind it, drawn faintly from the same data. What lies on the map belongs to the chapter that is chosen: five arrows in 1918, the public works of the regions in 1920, Russia and Germany in colour in 1934. The code is `ui/backdrop.js`. It is not shown where the system asks for more contrast.
- **Ideas not built:** your last campaign on this map, with the regions you held when you left it; an [engraving](../docs/assets/engravings/) above each of the three chapters; the buttons “Sources”, “Load a file” and “Google Drive” smaller than “Begin”.

**G2. Chapters in the engine.** Content is divided by chapter. Chapter 2 has its own rules in `engine/republic/` and its own screens in `ui/republic/`, chapter 3 in the two folders called `thirties/`. They share the calendar, the random numbers, the condition language, the map, the dispatches and the newspaper. Chapters 2 and 3 also share the turn cycle, and with a saved parliament the rules of the Saeima.

**G3. Old saves.** Settled. Version 0.9.5 opens every save back to 0.1.0, and replays every campaign since 0.8.0 ([measured](architecture/headless-and-saves.md#2-which-version-opens-which-save) on 28 December 2026). The result passed between chapters has its own version number, so it survives changes to either chapter’s rules.

**G4. Publishing.** So far straight to `main`, which is live at once. Recommended once other people are playing: a branch and a pull request for changes to the game.

## Order of work

1. ~~Release 0.2. Foundation for chapters. Agree the outline of chapter 2. Build it.~~ Done on 25 December 2026.
2. Play chapters 2 and 3, then test all three with someone new. Chapter 3 was played on 26 December 2026. The [improvement plan](chapter-3-improvement-plan.md) follows from it: 0.5.2, 0.6.0 (war, peace and the summer after), 0.6.1 (polish) and 0.7.0 (armies in pictograms, public versions of private stories, old newspapers: [plan and result](version-0.7-plan.md)) are done. Next: a play-through of 0.7 by Valdis, and then somebody new. See [how to test](playtests/how-to-test.md).
3. Correct what they find. A historian reads May 1934 and June 1940.
4. ~~Language files (F1), then Latvian.~~ Done in 0.9.0.
5. ~~Plan chapter 3, and build it.~~ Done on 26 December 2026.
6. ~~Version 0.8.~~ Done on 26 December 2026, in four releases: repairs, engine, content, screen. [Plan and results](version-0.8-plan.md#results). The words of all three chapters are now in files of their own, so (4) has become a matter of writing.
7. ~~Version 0.9: the whole game in Latvian and English.~~ Done on 27 December 2026. [Plan and results](version-0.9-plan.md#results).
8. Going on: Valdis plays 0.9 in Latvian. His first notes, on 27 December 2026, led to the [plan for 0.9.1](version-0.9.1-plan.md), agreed the same day. The part that does not touch chapter 2 was published the same evening as [0.9.1](version-0.9.1-build-plan.md#results). He then played on to January 1934 and [noted](playtests/2026-12-28-valdis-0.9.1.md) a lost office without notice, a party that keeps falling, and too little to do in the thirties. The [plan for 0.9.2 and 0.9.3](version-0.9.2-plan.md) was agreed the same day, and [0.9.2](version-0.9.2-plan.md#results) published. [0.9.3](version-0.9.3-plan.md), with more to begin in the thirties, followed within the day, while he played chapter 3. [His notes on that](playtests/2026-12-28-valdis-0.9.2-chapter-3.md) led to the [plan for 0.9.4 and 0.9.5](version-0.9.4-plan.md), agreed on 28 December 2026. [0.9.4](version-0.9.4-plan.md#results-of-094) was published the same day, and [0.9.5](version-0.9.4-plan.md#results-of-095), with a war in the summer of 1940, was built after it.
9. Next: he plays the rest in both languages and notes what can be said better. A historian reads May 1934 and June 1940, now also in Latvian. “One door to the engine” is now the first step of (12).
10. A version of its own: the strategy guide and a switch for hints ([D4 and D5](version-0.9.1-plan.md#d-what-a-choice-costs-and-what-it-is-good-for)). What it has to explain is collected [here](economy-notes.md#for-the-strategy-guide).
    - **Also for a later version: [an economy that matters](economy-notes.md).** Events for areas that are neglected or flourish, in chapters 2 and 3.
11. **Around version 1, or after it: a version for playing on a phone.** Wish of Valdis, 27 December 2026. Not for 0.9.1. It need not be as handsome as on a computer, but a whole campaign should be reasonable to play, with a layout and controls of its own where needed.
    - **What exists:** a narrow layout since 0.8.2, tried in browser windows 360 and 390 points wide. Valdis has not tested it, and no real phone with Google Drive has been tried.
    - **Known weak points:** on small screens the desk begins below the middle, the row of tabs has no room to spare, and 0.9.1 adds more to show (the odds, the split of the army, the page between chapters).
    - **First step, before any design:** one chapter on a real phone, with notes on where it hurts. Then decide between improving the present layout and a separate one.
    - **Perhaps with it:** the [installable web page](architecture/evolution.md), which would also allow play without a connection.
12. **Automatic campaigns by strategy.** Wish of Valdis, 28 December 2026: a program that plays whole campaigns by a strategy, a hundred or a thousand times, without a screen and without a language model. [The plan](architecture/playtest-harness.md), with a trial that works. Its first two steps, one door to the engine and the agent with a runner, make a release of their own. Five questions for Valdis are at its end. The small [defect on the screen](architecture/headless-and-saves.md#a-defect-in-095) that stood before it was repaired in 0.9.6.
