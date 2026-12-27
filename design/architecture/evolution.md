# Evolution

What the plans for the game ask of the architecture: how far it is ready, what is weak, and what to do first. Back to the [overview](README.md). Everything under “Recommended” is a proposal. **Chapter 3 was built in version 0.5.0**, and with it a settings file, separate wording and a shared turn cycle, for that chapter. What remains is to bring chapters 1 and 2 to the same state.

## 1. How far each plan is prepared

| Plan | Ready today | Missing | Size |
| --- | --- | --- | --- |
| Tune weights by hand | Everything in `docs/data`. Chapter 3 completely | About 650 numbers of chapters 1 and 2 are in code | Medium |
| New look | Styles are separate from logic | 134 fixed colours; screen structure is in JavaScript | Small for a theme, large for a new layout |
| Latvian and English | **Built in 0.9.0:** see [languages.md](languages.md) | Reading by people | Done |
| Chapter 3 | Built | A third scenario, as adviser to Ulmanis | Medium |
| Desktop application | The site needs no server logic, so it can be put into a wrapper unchanged | Trying it out; saving to a real file | Small |
| Another engine, such as Godot or Unity | Rules and data run outside a browser | A written interface to the rules; advice and goals moved out of the screens | Medium to large |

## 2. Weights in a settings file

**Today** a writer can change what an event does, but not how risky a minority cabinet is.

**Recommended:** one `rules.json` for each chapter, loaded like any other content and read as `c.rules`. For example, the risk of losing office:

```json
{
  "risk": {
    "always": 0.035,
    "noMajority": 0.09,
    "perMissingSeat": 0.021,
    "perExtraPartner": 0.02,
    "tired": { "afterHalfYears": 3, "perHalfYear": 0.03, "most": 0.2 },
    "gloomyBelow": 48,
    "perGloomyPoint": 0.006,
    "crisis": 0.045
  }
}
```

- **Move only what somebody would want to turn.** Some 60 to 80 weights for each chapter, beginning with those in [tuning.md](tuning.md#4-weights-still-in-the-code). Limits such as 0 and 100, and the arithmetic itself, stay in the code. A formula in JSON would be a second programming language, and a worse one.
- **Give every weight a name, a sentence and a sensible range** in a small companion file. The test checks the range, and the guide can be generated from it.
- **Prove that nothing changed.** The game is deterministic, so this can be done exactly: keep the final states of a few hundred automatic campaigns from before, and compare them byte for byte afterwards.
- **Then a tuning panel becomes easy:** `?tune=1` in the address opens sliders over the same file, with a button to download the result. Values that differ are written into the save, so a playtest file says which rules it was played under.

## 3. Latvian and English

**This was the analysis of 25 December 2026. It was built in 0.9.0, with one difference: instead of keeping finished sentences out of saves (point 3), a campaign is told again from its own record. How it works now is in [languages.md](languages.md).**

**Where the words were**

| Place | Words | Share |
| --- | --- | --- |
| `docs/data/1920` | about 23,200 | 53% |
| `docs/data/1918` | about 15,200 | 35% |
| Screens: help, sources, advisers, labels | about 5,000 | 11% |
| Rules: reasons why something is not possible, headlines, income and risk | about 570 | 1% |

**What Latvian needs that English does not**

- **Cases.** Names are put into sentences in 74 places in the data, and in more in the code. “Lost in {region}” needs *Rīgā*, “the people of” needs *Rīgas*. Each region, country and party needs its forms, and each sentence must say which one it wants: `{region.loc}`.
- **Plurals.** Latvian has three forms, and 21 counts as one. `Intl.PluralRules('lv')` knows them; “1 decision, 2 decisions” is worked out by hand in the code today.
- **Numbers and dates.** Decimal comma, and months in the genitive or locative.
- **Jokes.** They must be written again, not translated.

**Recommended**

1. **Leave English where it is, and lay Latvian over it.** A file such as `docs/data/lang/lv/1920.json` holds only wording, by the ids that already exist:

   ```json
   { "events": { "landlaw": { "title": "…", "options": { "fifty": { "label": "…", "result": "…" } } } } }
   ```

   `assemble()` merges it into `c`. The rules never notice. Whatever is not yet translated appears in English, so the work can be published in pieces, and a tool can list what is missing.
2. **Give the words in the code ids as well.** The rules should answer `{ reason: "needsReserve", n: 2 }`, and the screens should say it.
3. **Keep finished sentences out of saves** ([the list](state.md#10-finished-text-inside-the-state)). Store the id and the numbers. Otherwise a campaign shows English headlines after a switch.
4. **Remember the choice of language** beside the last chapter, and offer it on the first screen and in the menu.

Chapter 3 was written this way (point 1 in reverse: English is a layer too, and the rules contain no words). Its 43,000 words can be translated without touching a rule.

## 4. Chapter 3

*Written before the chapter was built, and kept for its reasons. Chapters 2 and 3 now share `cycle.js`; chapter 1 is still to follow.*

The shell, the map, the newspaper sheet, saves and results are ready for it. A third chapter needs a data folder, a rules folder, a screen object listed in `BOOKS`, and an entry in `chapters.json`.

The weak point is the turn cycle. `engine/turn.js` (414 lines) and `republic/turn.js` (475) do the same things in the same order: queue dispatches, decide, respond, list actions, act, begin and end turns. A third copy would mean correcting every mistake three times.

**Recommended:** take that common part out first.

```mermaid
flowchart TB
  subgraph FRONT["Front ends"]
    WEB["Web page"]
    DESK["Desktop wrapper"]
    TEST["Tests and balance"]
    OTHER["Another engine"]
  end
  API["Game interface<br/>new · command · view · save · load"]
  subgraph CORE["Kernel, shared by all chapters"]
    K1["Turn cycle and dispatch queue"]
    K2["Actions, decisions, log"]
    K3["Rule language, dice, calendar"]
    K4["Newspaper, results, saves"]
  end
  subgraph CH["Chapter rules"]
    C1["1918<br/>war"]
    C2["1920<br/>parliament, budget"]
    C3["1934<br/>regime"]
    C4["1934, Saeima saved<br/>chapter 2 rules, new neighbours"]
  end
  subgraph FILES["Files anyone can edit"]
    F1["content<br/>events, actions, places"]
    F2["rules.json<br/>weights"]
    F3["lang/lv, lang/en<br/>wording"]
    F4["theme<br/>colours, type"]
  end
  WEB & DESK & TEST & OTHER --> API
  API --> CORE
  CORE --> CH
  FILES --> API
  F4 -.-> WEB
```

- A chapter would supply its figures, its extra phases, what happens at the end of a turn, and how it scores. The kernel would do the rest.
- **Two chapters may follow from chapter 2.** A saved parliament can reuse chapter 2’s rules, which is the strongest reason to separate rules from dates and events.
- `resultOf1920` records everything we could think of. When chapter 3 begins, write its opening in the same shape first, as was done with `start.json`.

## 5. A new look

| Wish | Today |
| --- | --- |
| Other colours or type | Change the variables at the top of `style.css` and `republic.css`. Expect to correct fixed colours in the map, the sheets and the newspaper |
| Several themes to choose from | First name variables by purpose, not by colour. Now `--linen` is a text colour and also the colour of Latvia. Then a theme is one short file |
| Pictures or sound | Nothing prepared, nothing in the way. An `image` field in an event, shown by `eventSheet`, would be the natural start |
| Another arrangement of the screen | Rewrite the functions that build it (`panels.js`, `sheets.js`). The rules stay as they are |
| A framework such as React or Svelte | Possible: the same rules, new screens. It would bring a build step. No need is visible yet |

**Advice and goals are in the wrong place.** `advice()` and `objective()` are in the interface, although deciding that the reserve is dangerously low, or what the player should aim for now, is a judgement about the game. Together they are about 120 lines, with their own thresholds. **Recommended:** move them beside the rules, returning ids and numbers. Then every front end gets the same advisers, and the thresholds can join the settings file.

## 6. Desktop, or another engine

| Way | What stays | What is new | Judgement |
| --- | --- | --- | --- |
| **Wrapper** (Tauri, Electron) around `docs/` | Everything | An installer that serves the files through its own address, because browsers do not load JSON from disk; later, saving to real files | The right first step. Not yet tried |
| **Installable web page** | Everything | A manifest and a small offline script | Cheapest. Also gives offline play on phones |
| **Another engine with the rules embedded** as JavaScript | Rules and data | All screens; a JavaScript interpreter inside the engine | Works in principle: the rules ran in an empty environment as one file of 122 KB |
| **Rules rewritten** in C# or similar | Data | About 2,600 lines of rules, and all screens | Only if the others fail. The dice use whole-number arithmetic and can be copied exactly, so replaying the same campaigns would prove the copy right |

For the last two, the way in and out should be narrowed to a few functions that speak JSON:

```js
const game = createGame({ content, rules, language });
game.command({ type: 'act', id: 'project', target: 'lats' }); // checks, changes, returns the outcome
game.view();   // everything a screen needs: figures, options with odds, reasons, advice
game.save();   // text
```

The list of commands is already kept: since version 0.3.1 [the record](state.md#6-the-record) is complete and can be replayed.

## 7. Weaknesses found

Found while writing this analysis, most important first. Only number 6 touches normal play, and only slightly. Number 1 was corrected the same evening, in version 0.3.1.

| | Weakness | Consequence | Remedy |
| --- | --- | --- | --- |
| 1 | ~~A save that is waiting on an event which has since been renamed or removed cannot continue~~ | Affected people who play while we edit events | **Done** in 0.3.1: `resume()` |
| 2 | About 650 weights in the code | Section 2 | `rules.json` |
| 3 | Wording mixed with rules, in code and in saves | Section 3 | Language files |
| 4 | The turn cycle exists twice: in chapter 1, and in `cycle.js` for chapters 2 and 3 | Section 4 | Kernel |
| 5 | Advice and goals are in the interface | Section 5 | Move beside the rules |
| 6 | **An event can push a project past its steps, or complete it without its bonus.** Tried: choosing “Sign for a third of it” in 1927, after one step of the trade treaty, marks the project finished without its reward (trade, towns, and a coin a year until 1930) | A small loss for the player, with no explanation | Let `project.<id>` effects go through `stepProject` |
| 7 | No conversion of old saves. In chapter 2 a new figure makes all older saves invalid | A campaign in progress is lost with such a release | A short function for each version |
| 8 | A save records the release but not the content or weights | Playtest files from different days may not be comparable | Store a fingerprint of the content |
| 9 | Shared screen files lean on chapter 1: `sheets.js` uses its `panels.js`, chapter 2 uses two helpers from `play-1918.js`, `dsl.js` contains chapter 1’s figures | Chapter 1 cannot be changed without looking at the others | Move the shared pieces to shared files |
| 10 | The interface writes one flag into the campaign (`metAbroad`) | Harmless, but it breaks the rule that only the engine changes the state | Keep it with the settings of the browser |
| 11 | Parties, regions, blocs and countries are named in the code in some 200 places | A sixth region or a fourth party needs more than data | Accept. The cast is fixed by history |
| 12 | Rival cabinets in chapter 1 judge actions by a list in the code | New actions are ignored by rivals and by the tests’ players | A `worth` field in `actions.json` |
| 13 | News items already used are remembered by position | Inserting one in the middle can repeat or skip another in running campaigns | Give them ids |
| 14 | No test of the screens in the repository | A broken button would only be found by playing | Add the scripted browser player as an optional test |
| 15 | For some minutes after a release a browser may combine old copies of some files with new ones. Expected from how GitHub Pages works, not observed | An error until the page is reloaded | A version number in the addresses |

## 8. Recommended order

1. **Play first.** Several people should play chapter 2 before anything is rebuilt. Their findings decide which weights matter.
2. **Settings file** (section 2), with weaknesses 6 and 8. This is the foundation for tuning, and it is safest while campaigns can be compared exactly.
3. **Language layer** (section 3), then the Latvian text in portions, chapter 1 first.
4. **Kernel** (section 4), with weaknesses 4, 5, 7 and 9.
5. ~~**Chapter 3** on top of it.~~ Built first after all, in version 0.5.0, with its own settings file, wording and cycle.
6. **Look**, whenever there is a design to follow. **Desktop**, whenever somebody asks for it.

Steps 2 to 4 change no rule and no picture. Each can be proved harmless by replaying the same campaigns before and after.

## 9. Questions for Valdis

1. **How far should the settings file go?** Recommended: the 60 to 80 weights a designer would want for each chapter, not all 650 numbers.
2. ~~**What should old newspapers do after a change of language?**~~ They are told again in the new language, since 0.9.0. The recommendation was: appear in the new language like everything else. Leaving them in the language of printing is charming, but the last page would mix two languages.
3. ~~**Who writes the Latvian?**~~ Claude wrote it for 0.9.0, and Valdis corrects it while playing. The question was: about 87,000 words with many jokes. Recommended: draft by Claude, final wording by a native writer, as already noted in [strategy.md](../strategy.md).
4. **Is a desktop version a wish or a plan?** Until it is a plan, recommended: keep the rules free of browser code, as now, and build nothing for it.
