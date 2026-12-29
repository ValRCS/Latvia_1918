# Latvia 1918

A turn-based political simulation of Latvia between 1918 and 1940, played in the browser.

**Play: https://valrcs.github.io/Latvia_1918/** · **Latviski: https://valrcs.github.io/Latvia_1918/lv/**

| Chapter | Years | Status |
| --- | --- | --- |
| The War of Independence | 1918–1920 | Playable |
| The Parliamentary Republic | 1920–1934 | Playable |
| Between Two Neighbours | 1934–1940 | Playable, new in version 0.5 |

In **1918–1920** you keep the country alive, from the proclamation of the republic to the peace treaty with Soviet Russia. A campaign is about 18 turns. If you finish it holding Rīga and at least two more regions, with a ceasefire, your Latvia goes on into the second chapter.

In **1920–1934** you try to govern it. No party ever has a majority, every partner has a price, and there is one budget a year to pay them from. A campaign is 31 turns, mostly half-years, and ends on the night of 15 May 1934. You can begin here from history without playing the first chapter.

In **1934–1940** you have six years’ warning. Either the Saeima has been closed and you sit in the leader’s chair, where nobody contradicts you and nobody tells you anything. Or the Saeima was saved, and a hundred people have to agree on what to do about Moscow and Berlin. A campaign is 28 turns, faster as 1940 comes nearer. An independent Latvia at the end of it is unlikely, and possible for a player with a plan. What becomes of Latvia and what becomes of you are told separately. You can begin from history, or from your own chapter 2.

Where armies are in the field, the map shows them in signs that can be counted: every sign weighs the same, so equal rows are about an even chance. Every number of the newspaper is kept and can be read again, with what it did not know printed below it.

The game speaks **English and Latvian**. The two flags in the upper right corner, or the key L, change the language at any moment. What has been printed so far, old newspapers included, is told again in the other one. The Latvian is written for people who live there, not converted word for word.

The browser keeps your campaign after every decision, and the one before it. **Save** writes all of it to a readable file, which can be loaded on any other computer. It can also save to [your Google Drive](design/google-drive.md) and open campaigns from there.

In the first two chapters you lead a political party. You may be head of government or in opposition, and you will probably be both. Latvia sits in the middle of the map with Estonia, Soviet Russia, Poland, Lithuania, Germany, Sweden and Finland around it and British ships offshore. The interface owes a great deal to *Conflict: Middle East Political Simulator* (1990). The writing, art and code are original.

## Run it locally

There is no build step and there are no dependencies. You need Node 20 or later for the local server and the tests.

```sh
npm start                # serves docs/ at http://localhost:8080/Latvia_1918/
npm test                 # data checks, rules, and several thousand automatic campaigns
npm run balance          # chapter 1: plays 2,700 campaigns and prints how they end
npm run balance:1920     # chapter 2: the same with 2,200
npm run balance:1934     # chapter 3: 200 campaigns for each kind of player, both ways
node tools/replay.mjs campaign.json   # plays a saved campaign again from its file, and compares
node tools/engrave.mjs   # draws the engravings again, after a change in that file
node tools/words.mjs     # what the Latvian still owes the English, after a change in the texts
node tools/repeats.mjs   # how much of a second campaign is new, for each chapter
npm run hooks            # once per clone: commits then stamp the version and time shown on the first screen
```

Opening `docs/index.html` directly from disk does not work, because browsers do not load JSON over `file://`.

## Where things are

| Path | Contents |
| --- | --- |
| `docs/` | The game. GitHub Pages serves this folder as it is, so anything here is public. |
| `docs/data/` | The list of chapters and the map. |
| `docs/data/1918/`, `1920/`, `1934/` | The rules of each chapter, as JSON: when a dispatch comes, what an answer does, what it costs, the odds. |
| `docs/data/lang/en/`, `lang/lv/` | Everything that is said, in English and Latvian: the same files with the same ids, and no numbers. `1918/`, `1920/` and `1934/` for the chapters, `common.json` for buttons, menus and help. This is what a translator or an editor needs: [how to correct a text](design/architecture/languages.md#1-correcting-a-text). |
| `docs/lv/` | The address for Latvian links. It leads to the same game. |
| `docs/js/engine/` | The rules. No browser code, so it also runs in Node. Chapter 2 is in `republic/`, chapter 3 in `thirties/`. |
| `docs/js/ui/` | The map, panels and sheets, with the same two folders. |
| `design/` | Notes on the game, the simulation model, the architecture and the history. |
| `tests/`, `tools/` | Tests, the balance simulator, the local server and the map generator. |

## Design notes

- [Critical review of version 0.9.6](design/reviews/2026-12-30-version-0.9.6.md) · 30 December 2026 · [Simulation results and reproducible checks](design/reviews/measurements-0.9.6.md)
- [Game design](design/game-design.md): what the player does, and why. Also [similar games and references](design/game-design.md#similar-games-and-references)
- [Simulation model](design/simulation-model.md): numbers, war, politics, and how to write an event
- [Architecture](design/architecture/README.md): how the parts fit together, with diagrams. Also [the saved state](design/architecture/state.md), [where the weights are and how to tune them](design/architecture/tuning.md), and [what the plans for the game still need](design/architecture/evolution.md)
- [History](design/history.md): sources, and where the game departs from the record
- [Strategy](design/strategy.md): what has been decided, and what has not
- [Chapter 2, 1920–1934](design/chapter-2-1920-1934.md): how it works, and what it is based on
- [Chapter 3, 1934–1940](design/chapter-3-1934-1940.md): how it works, what it is based on, and how likely each ending is
- [Plan for version 0.8](design/version-0.8-plan.md): a second campaign worth playing. What was proposed, what was built, and what came out of it
- [Plan for version 0.9](design/version-0.9-plan.md): the whole game in Latvian and English, and what came of it. [How the languages work](design/architecture/languages.md)
- [Plan for version 0.9.1](design/version-0.9.1-plan.md): numbers that explain themselves. The rest of it becomes 0.9.2, after chapter 2 is played
- [Build plan for 0.9.1](design/version-0.9.1-build-plan.md): built and published, with [what came of it](design/version-0.9.1-build-plan.md#results)
- [Plan for versions 0.9.2 and 0.9.3](design/version-0.9.2-plan.md): the later years of chapter 2. 0.9.2 is built and published, with [what came of it](design/version-0.9.2-plan.md#results)
- [Version 0.9.3](design/version-0.9.3-plan.md): something to begin between 1928 and 1934. What was built, what came of it, and the sources
- [Plan for versions 0.9.4 and 0.9.5](design/version-0.9.4-plan.md): an army that counts, and a table that one can leave. Both are built, with what came of [0.9.4](design/version-0.9.4-plan.md#results-of-094) and [0.9.5](design/version-0.9.4-plan.md#results-of-095), a war in the summer of 1940. [An economy that matters](design/economy-notes.md) is for later
- [Google Drive](design/google-drive.md): how saving there works, and how to switch it on
- [Playtests](design/playtests/): feedback from people, and [how to run a test](design/playtests/how-to-test.md)

## Licence and credits

MIT, see [LICENSE](LICENSE).

Two things in the repository are not covered by it. The map data comes from Natural Earth and is in the public domain. The fonts League Gothic, Old Standard and Libre Franklin are under the SIL Open Font License; the licence texts are in `docs/assets/fonts/`.
