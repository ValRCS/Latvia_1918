# Strategy: open decisions

Drafted 2026-12-25 by Claude after the [first playtest](playtests/2026-12-25-valdis.md). Nothing here is decided unless it says so. Each question has a recommendation to argue with.

## Decided

- The code is under the MIT licence.
- The pilot is the base to build on.
- The five regions stay.
- Bad endings stay possible.
- English and Latvian are both wanted.
- The invented newspaper stays for now.

## A. The next small release

**A1. How should countries be found?**
Recommended: a fourth tab, “Abroad”, listing all eight with their relations and one line on what each can offer. Correct the advisers’ links, and have the first turn point at the map once. Alternative: only a visual cue on the map, which is lighter but easier to miss.

**A2. Should diplomacy have its own decision each turn?**
Recommended: no, keep three shared decisions, and say so on screen. Choosing between London and the trenches is the game. Look again after the next playtest.

**A3. What belongs in Home and Politics?**
Recommended: fewer standing buttons and more matters that arise, such as a strike, a bill or a coalition demand. This becomes essential in the 1920s, when the army stops being the main subject.

**A4. Who tests next?**
Recommended: one person who knows neither the game nor *Conflict*, without help. Keep their campaign file.

## B. Carrying a campaign forward

**B1. One long campaign, or linked chapters?**
Recommended: linked chapters (1918–1920, 1920–1934, 1934–1940). Each ends in a result that the next one reads, and each can also be started alone from a historical position. Easier to build, test and save.

**B2. What is the least Latvia that can continue?**
Suggested in the playtest: three regions. Recommended: three regions including Rīga, and at least a ceasefire. Below that, the campaign ends.

**B3. What does a smaller Latvia change?**
Recommended: three lasting effects. Less revenue, refugees from the lost region, and a grievance that parties compete over. Without effects like these the lost region is only a colour on the map.

**B4. Can Latgale ever come back?**
Agreed in spirit: almost never. Recommended: one narrow chance, tied to a real moment of Soviet weakness. The obvious one is the retreat from Warsaw in August–October 1920, directly after the pilot ends. After that, not by force.

## C. 1920 to 1934

**C1. How long is a turn?**
August 1920 to May 1934 is about 55 quarters. Recommended: half-years, about 28 turns, slowing to quarters or months for elections and crises.

**C2. What is the player struggling with?**
The war gave every turn a purpose. Recommended: coalitions. Many small parties, short cabinets, and one budget to divide between land reform, schools, the army and debts. Diplomacy continues underneath.

**C3. How much is real and how much random?**
Recommended: real turning points at their dates (land reform, constitution, the lat, elections, the depression), with invented events drawn between them and labelled as invented, as now.

## D. 1934 to 1940

**D1. Who carries out the coup of 15 May 1934?**
The hardest question in the project. The player is a fictional leader who may be standing where Ulmanis stood.

- *Player’s choice:* if you lead the Farmers’ Union and are in office, you may carry it out, refuse, or be overtaken by it.
- *Always happens to you:* simpler and nearer the record, but it takes away the most important decision in the game.
- *Chapter ends there:* avoids the problem, and leaves 1934–1940 without a player.

Recommended: the first. For other parties it is something to foresee, resist or survive.

**D2. What does the player do afterwards?**
The real regime abolished all parties, including its own. The game’s politics, which are about parties and a council, would stop working. Recommended: decide this before building the 1920s, because it determines whether “party leader” can carry the whole game.

**D3. How is it told?**
The coup is still argued about in Latvia. Recommended: show what it did and what it cost, avoid a verdict, never score it as a success, and have a historian read this chapter first.

**D4. Can 1940 be avoided?**
Recommended: not by winning a war. Score what was preserved, such as lives, legality and the legations abroad, and not whether the state survived. The alternative, a counterfactual victory, would make a different game.

## E. Newspapers

**E1. Which titles?**
For the period the official gazette was *Valdības Vēstnesis* (1919–1940), preceded by *Pagaidu Valdības Vēstnesis* in December 1918. *Latvijas Vēstnesis* dates from 1993. *Jaunākās Ziņas* ran from 1911 to 1940. *Atpūta* belongs to the next chapter: apart from a short run before the war, it appeared from November 1924 to 1940.

**E2. What may appear under a real title?**
Recommended: only what it really printed, with date, issue and link, in “What the record shows”. Invented headlines stay in the invented paper. A real masthead above made-up news would mislead, and would undo the separation of fact and fiction that the pilot depends on.

**E3. Rights.**
Digitised does not mean free to reuse. Text, photographs and scans need checking before they go into a public repository. The MIT licence cannot cover them.

## F. Languages

**F1. When?**
Recommended: move all wording into language files before the second chapter is written, because each chapter multiplies the work. Translate the pilot once its text has settled.

**F2. Who writes the Latvian?**
Recommended: draft by Claude, final wording by a native writer. The jokes will need rewriting, not translating. Headlines assembled from parts, such as “{TOWN} is lost”, do not work in Latvian, where the name changes with its case. They need the declined forms, or whole sentences.

## G. Architecture and process

**G1. Look and feel.**
Colours and type are already variables in one stylesheet, and the rules know nothing about the screen, so the look can change without touching the game. Question for Valdis: what would you like to change?

**G2. Chapters in the engine.**
Dates, armies and region names are partly written into the pilot’s rules (`war.js`, `special.js`). Recommended: move them into the chapter’s data before starting the 1920s.

**G3. Old saves.**
A changed game refuses old saves. Fine for a pilot. Recommended: decide before campaigns span several chapters.

**G4. Publishing.**
So far straight to `main`, which is live at once. Recommended: from now on a branch and a pull request for changes to the game, and `main` directly only for notes.

## Suggested order

1. Release A1, then test again (A4).
2. Decide D1, D2 and B1. They shape everything after them.
3. Prepare the engine: language files (F1) and chapters (G2).
4. Build 1920–1934 in outline, with a few events of each kind, and play it before filling it in.
5. Newspapers, look and feel, sound.
