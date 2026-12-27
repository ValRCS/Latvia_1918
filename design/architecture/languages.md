# Languages

As of version 0.9.0, 27 December 2026. The game speaks English and Latvian. [The plan and what came of it](../version-0.9-plan.md) say why it was built this way; this page says how it works, how to correct a text, and how to add a language.

## 1. Correcting a text

1. Search for a few words of it in `docs/data/lang/lv/` (or `en/`). The files are the same in every language: `1918/`, `1920/` and `1934/` for the chapters, `common.json` for everything they share, `chapters.json` for the three cards on the first screen.
2. Change the sentence between the quotation marks. Leave everything in `{braces}`, and leave ids alone.
3. `npm test`. It says so if a blank, a quotation mark or a form is missing.

Campaigns that are already under way keep the sentences that were printed. Switching the language there and back prints them again.

After a change to an English text, `node tools/words.mjs <commit>` lists the sentences whose English was changed since that commit while their translation was not. Without a commit it lists what is missing.

## 2. How a sentence is found

```mermaid
flowchart LR
  A["?lang= · last choice · browser"] --> B["ui/tongue.js<br/>preferred()"]
  B --> C["engine/language.js<br/>speak(code, words)"]
  C --> D["tr('page.title')<br/>count · listing · thousands"]
  B --> E["engine/content.js<br/>rules + English + Latvian"]
  E --> F["dispatches, actions,<br/>newspaper"]
```

- **English is always loaded.** Latvian is laid over it by id or position, like wording over rules. A missing sentence appears in English, never as a gap.
- **`engine/language.js` has no browser code.** The engine writes headlines and reasons, so it needs words, but it asks for each at the moment it is needed. Nothing is worked out while a file is being loaded, or it would stay in the first language.
- **The language is not part of the rules.** The print of the rules, the dice and all figures are the same. Lists from which the dice choose (advertisements, small news, reasons, deputations) must be equally long in every language; a test compares them.

## 3. Blanks

| Written | Gives |
| --- | --- |
| `{region}` | The name as it is: *Vidzeme* |
| `{region.gen}` `.dat` `.acc` `.loc` | *Vidzemes, Vidzemei, Vidzemi, Vidzemē* |
| `{town.near}` | *pie Rīgas*, *pie Cēsīm* |
| `{capital.to}` | After *uz*: *Rīgu*, but *Cēsīm*, *Helsinkiem* |
| `{chair.low}` | With a small letter: *finanšu ministrs* |
| `{n:krēsls,krēsli,krēslu}` | One, several, none: 21 *krēsls*, 3 *krēsli*, 11 *krēslu*. English needs two forms |
| `{TOWN.loc}` | In capitals, for headlines |

The endings are in the table `forms` of `common.json`: genitive, dative, accusative, locative, and if needed the forms after *pie* and *uz*. A name of several words, or a date, is looked up word by word. A name without an entry stays as it is, and a test says so.

**The player’s name has no endings.** Nobody can decline whatever somebody types. A sentence with `{name}` is built around the nominative.

## 4. Changing the language in the middle of a campaign

A campaign contains finished sentences: `paper`, `papers`, `notes`, headlines, results. `retell()` in `engine/replay.js` plays it again from its record with the other words, in at most a few hundredths of a second, and returns the same campaign. Then the page, the tab, a half-made budget and the result on the screen are put back.

- `s.tongue` says in which language a campaign was last printed. A file from another computer, or the other language, is retold when it is opened.
- `same()` decides whether the two are equal. It ignores the sixteenth digit, because browsers do not agree on it.
- A campaign from before 0.8.0, or one that was edited by hand, cannot be played again. It goes on in the new language, and what has been printed stays as it was printed. The game says so once.

## 5. Adding a language

1. Copy `docs/data/lang/en/` to a folder with the code of the language, and translate the words, not the ids.
2. Fill `forms`, `towns`, `letters`, `point`, `percent`, `thousands`, `and`, `head` and `numbers` in its `common.json`. If its months, regions or parties do not change their endings, `forms` stays empty.
3. Add the code to `LANGUAGES` in `engine/language.js`, a flag and a name in `ui/tongue.js`, and `page.to` in every `common.json`. With three languages the switch on a telephone, which shows the one other flag, needs a new idea.
4. `npm test`: `tests/languages.test.mjs` runs for every code in the list.
5. A page like `docs/lv/index.html`, so that a shared link carries a title in that language.

## 6. What the tests hold

`tests/languages.test.mjs`: the same files, places and blanks; quotation marks, spaces and plural forms; every name that is used in a case has one; every page of three chapters without an English line and without a gap; the same campaigns, figure by figure, with newspapers of the same length; there and back at many moments; the order of address, last choice and browser; the key L. `MANY=20 node --test tests/languages.test.mjs` plays 440 campaigns in each language.

A test does not know whether something is funny.
