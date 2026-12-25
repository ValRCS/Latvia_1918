# Strategy

First drafted 2026-12-25 after the [first playtest](playtests/2026-12-25-valdis.md). Updated the same day with the decisions Valdis made at 13:43 (Rīga time). “Decided” is his. Everything under “Still open” is a question with a recommendation to argue with.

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
- A player who is out of favour after the coup has little to do, and that is not much of a game. What happens then is left for later.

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

The proposal is in [chapter-2-1920-1934.md](chapter-2-1920-1934.md), with its own short list of questions.

### Chapter 3

**D2. What does a player outside the regime do?**
Postponed. It does not block chapter 2, provided that chapter ends on the choice of May 1934 and records it.

**D3. How is it told?**
The coup is still argued about in Latvia, and so are the words for it. Recommended: say what it did (parliament dismissed, all parties closed, opponents interned) and what its defenders and critics said, let the label be argued by characters, and have a historian read the chapter first.

**D4. Can 1940 be avoided?**
Recommended: not by winning a war. Score what was preserved, such as lives, legality and the legations abroad. A counterfactual victory would make a different game.

### Newspapers

**E1. Titles, for when this is decided.**
The official gazette was *Valdības Vēstnesis* (1919–1940), preceded by *Pagaidu Valdības Vēstnesis* in December 1918. *Latvijas Vēstnesis* dates from 1993. *Jaunākās Ziņas* ran from 1911 to 1940. *Atpūta* appeared from November 1924 to 1940, apart from a short run before the war.

**E2. What may appear under a real title?**
Recommended: only what it really printed, with date, issue and link.

**E3. Rights.**
Digitised does not mean free to reuse. Text, photographs and scans need checking before they go into a public repository. The MIT licence cannot cover them.

### Languages

**F1. When?**
Recommended: move all wording into language files before the text of chapter 2 is written, because each chapter multiplies the work.

**F2. Who writes the Latvian?**
Recommended: draft by Claude, final wording by a native writer. The jokes will need rewriting, not translating. Headlines assembled from parts, such as “{TOWN} is lost”, do not work in Latvian, where the name changes with its case.

### Architecture and process

**G1. Look and feel.** Colours and type are variables in one stylesheet. Question for Valdis: what would you like to change?

**G2. Chapters in the engine.** Content is divided by chapter. Some dates, armies and region names are still written into chapter 1’s rules (`war.js`, `special.js`). Chapter 2 has no war map, so it needs its own rules more than it needs those made general.

**G3. Old saves.** A changed game refuses old saves. The result passed between chapters has its own version number, so it survives changes to either chapter’s rules.

**G4. Publishing.** So far straight to `main`, which is live at once. Recommended once other people are playing: a branch and a pull request for changes to the game.

## Order of work

1. Release 0.2, then a test with someone new. See [how to test](playtests/how-to-test.md).
2. Foundation for chapters: divided data, the rule for continuing, the result handed on.
3. Agree the outline of chapter 2.
4. Language files (F1).
5. Build chapter 2 thinly from 1920 to 1934, play it, then fill it in.
