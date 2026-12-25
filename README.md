# Latvia 1918

A turn-based political simulation of Latvia between 1918 and 1940, played in the browser.

**Play the first chapter: https://valrcs.github.io/Latvia_1918/**

| Chapter | Years | Status |
| --- | --- | --- |
| The War of Independence | 1918–1920 | Playable, version 0.2 |
| The Parliamentary Republic | 1920–1934 | [Being planned](design/chapter-2-1920-1934.md) |
| After the Coup | 1934–1940 | Later |

The first chapter runs from the proclamation of the republic in November 1918 to the peace treaty with Soviet Russia in August 1920. A campaign is about 18 turns. If you finish it holding Rīga and at least two more regions, with a ceasefire, your Latvia can go on into the second chapter when that is ready.

You lead a political party. You may be head of government or in opposition, and you will probably be both. Latvia sits in the middle of the map with Estonia, Soviet Russia, Poland, Lithuania, Germany, Sweden and Finland around it and British ships offshore. The interface owes a great deal to *Conflict: Middle East Political Simulator* (1990). The writing, art and code are original.

## Run it locally

There is no build step and there are no dependencies. You need Node 20 or later for the local server and the tests.

```sh
npm start        # serves docs/ at http://localhost:8080/Latvia_1918/
npm test         # data checks, rules, and more than 2,000 automatic campaigns
npm run balance  # plays 2,700 campaigns and prints how they end
```

Opening `docs/index.html` directly from disk does not work, because browsers do not load JSON over `file://`.

## Where things are

| Path | Contents |
| --- | --- |
| `docs/` | The game. GitHub Pages serves this folder as it is, so anything here is public. |
| `docs/data/` | The list of chapters and the map. |
| `docs/data/1918/` | Everything written for the first chapter: events, actions, countries, regions, news and history notes, as JSON. Most changes to the game happen here. |
| `docs/js/engine/` | The rules. No browser code, so it also runs in Node. |
| `docs/js/ui/` | The map, panels and sheets. |
| `design/` | Notes on the game, the simulation model, the architecture and the history. |
| `tests/`, `tools/` | Tests, the balance simulator, the local server and the map generator. |

## Design notes

- [Game design](design/game-design.md): what the player does, and why
- [Simulation model](design/simulation-model.md): numbers, war, politics, and how to write an event
- [Architecture](design/architecture.md): files, saves and publishing
- [History](design/history.md): sources, and where the game departs from the record
- [Strategy](design/strategy.md): what has been decided, and what has not
- [Chapter 2, 1920–1934](design/chapter-2-1920-1934.md): the plan
- [Playtests](design/playtests/): feedback from people, and [how to run a test](design/playtests/how-to-test.md)

## Licence and credits

MIT, see [LICENSE](LICENSE).

Two things in the repository are not covered by it. The map data comes from Natural Earth and is in the public domain. The fonts League Gothic, Old Standard and Libre Franklin are under the SIL Open Font License; the licence texts are in `docs/assets/fonts/`.
