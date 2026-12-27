# Plan for version 0.9: the whole game in Latvian and English

Status: **built and published as 0.9.0** on 27 December 2026. The plan below is as it was proposed, on version 0.8.2 (`0c3dfac`), except where a line says otherwise. What came of it is under [Results](#results). The pictures are mock-ups drawn over the real screens.

**The task:** a switch between Latvian and English on every page and at any moment of a campaign. Everything that can be read is translated, with the same wit, and not word for word. No new feature, no new rule, no other odds.

## Results

**What Valdis decided** (27 December 2026): translate everything for 0.9 and publish. He plays both versions and notes what can be better. All other questions as recommended. On the ten samples: *“Tone reads like direct machine translation from English into Latvian … not incorrect but slightly awkward and thus less funny.”*

So the samples below are not how it was done. The rule became: **say it as somebody would who has never seen the English.** No borrowed sentence structure, no needless *tas ir*, *kāds* or *jūs*, the point at the end, and Latvian idioms where English had its own. Facts, numbers and hints about consequences are exact. June 1940, the arrests and the dead are told plainly.

| Planned | What came of it |
| --- | --- |
| **Nothing is missing** | 10,747 different texts in Latvian. 127,000 English words became 95,000: Latvian needs fewer, not shorter sentences |
| **No English is left** | Every page of played campaigns in three chapters is compared with its English one, line by line, screen-reader texts included. In a browser: 44 situations |
| **Same game** | 440 campaigns are identical in both languages, figure by figure, with newspapers of the same length |
| **There and back** | More than 1,000 moments in tests, and 44 situations in Chrome: with an open dispatch, a result, a half-made coalition, a half-made budget |
| **Spelling** | 18,200 different words against a Latvian dictionary. 320 were unknown to it, nearly all of them names; a handful were corrected |
| **Nothing is cut** | At 360, 390, 1024 and 1366 points. Five labels were shortened, and on the narrowest telephone the Latvian date is a little smaller |
| **A person has read it** | **Not yet.** That is the next step |

**Two mistakes that only a browser showed**

- The mark for the language had the name of a field that chapter 3 uses for something else. After a switch, a campaign of chapter 3 would have been refused when the page was loaded again. It has another name now, and a test.
- Browsers do not agree on the sixteenth digit of some figures. A campaign played on one computer and opened on another could not always be told again. A hair’s breadth no longer counts.

**Different from the plan**

- Published in one step, and not in five. The switch was finished before the texts were.
- Two more forms than expected: after *uz* (*uz Rīgu*, but *uz Cēsīm*), and with a small letter (*finanšu ministrs*).
- English changed in three small ways: the arrests of 1934, a few capitals at the beginning of a sentence, and “1 600” instead of “1600”.
- The privacy page exists in Latvian too, at `lv/privacy.html`.

How it works, how to correct a text and how to add a language: [Languages](architecture/languages.md).

## In short

| | |
| --- | --- |
| **To translate** | About 129,000 words: 121,000 in the language files, 7,400 still inside the code, and the privacy page |
| **The rules** | Do not depend on the language. 180 campaigns were played in English and in a made-up language, and every decision and every figure was the same |
| **Switching in the middle of a campaign** | Works without a new kind of save. The campaign is retold from its own record in at most 32 thousandths of a second, old newspapers included |
| **Must be built first** | The words in the code move to language files, and names get their Latvian cases |
| **The real work** | The writing. Latvian jokes have to be written, not converted. [Ten samples](#how-it-should-sound) are below, so that you can judge the tone before 129,000 words follow it |

## What there is to translate

| Where | Texts | Words | |
| --- | --- | --- | --- |
| Chapter 1, language files | 1,963 | 19,937 | 61 dispatches, 14 variants |
| Chapter 2, language files | 3,588 | 38,419 | 128 dispatches, 25 variants, the novel, the advertisements |
| Chapter 3, language files | 5,109 | 62,651 | 132 dispatches, 43 variants, the endings, all labels and advice |
| **Still in the code** | 1,214 | 7,425 | Help, sources and advisers of chapters 1 and 2, all buttons and menus, saving, reasons why something is not possible |
| List of chapters, page title and description | 15 | about 100 | |
| Privacy page | 1 page | 367 | Linked from the Google sign-in |

About 5,400 of these words are repetitions, where a variant repeats most of a dispatch.

**Easily forgotten, and included:** descriptions for screen readers, tooltips, the twelve picture descriptions, foreign towns on the map (Tallina, Pleskava, Kēnigsberga), the picture one can send from the last page, the story inside a saved file, the report form, names and descriptions of files in Google Drive, error messages, the note about a newer version.

**Stays as it is:** the design documents, comments in the code, messages for programmers, titles of cited books and articles, and the name of the Google Drive folder, which exists already.

## The switch

![First screen and a dispatch, on a computer](images/plan-0.9-desk.png)

- **Upper right, always in the same place.** Two flags with LV and EN; the present language is lit.
- **Also above an open dispatch or newspaper.** While one is open, the header behind it cannot be clicked. A switch only in the header would be dead exactly when there is most to read. So every sheet carries it, in the same corner.
- **On a telephone,** one flag: the language you would change to. There is no room for two beside the date, the decisions and the menu.
- **Key: L.** Not while a name or a report is being typed.
- **You stay where you are:** same page, same tab, same scroll position, the same half-made budget or coalition. An open result is retold as well.
- **The choice is remembered** in the browser. `?lang=lv` or `?lang=en` in the address overrules it, for links.

![Three telephone screens](images/plan-0.9-phone.png)

The flags are drawn for the game. Flag emoji do not appear in Chrome on Windows, where one would see only letters.

## What has to be built

Nothing here is visible to a player who stays with English.

### 1. The last words leave the code

1,214 texts move into language files, beside those that are there already. 227 of them are assembled from parts (`${n} seats short of a majority`) and become whole sentences with blanks. English is then a language like any other, and a third one would need only its files.

One trap was found by trying: **the map looks up a town by its displayed name** (`map.js`, line 148). As soon as a town has another name in Latvian, the screen stops working. Towns get ids.

### 2. Blanks that know their case

English puts any name into any sentence. Latvian does not: *Vidzeme, Vidzemē, Vidzemi*. And “near {town}” is *pie Rīgas*, but *pie Cēsīm*. 216 sentences in the files have blanks.

| | |
| --- | --- |
| **Names carry their forms** | A small table for regions, towns, countries, armies, parties, ministries, months and the 36 matters of the deputations. The sentence says which it wants: `{region.loc}`, `{town.near}` |
| **Numbers** | 1 *lēmums*, 2 *lēmumi*, 10 *lēmumu*, 21 *lēmums*. Browsers know this rule for Latvian |
| **Figures and dates** | 3,2 and not 3.2. *1923. gada septembris*. Quotation marks „like this” |
| **The player’s name** | Stands only in the nominative, because nobody can decline whatever a player types. The sentence is built around it: *J. KALNIŅŠ VEIDO KABINETU* |

### 3. Retelling a campaign

A finished campaign contains 4,300 to 6,400 words of finished English on average, depending on the chapter: every newspaper, headline and result. After a switch these would stay English.

Since 0.8.0 a save holds everything needed to play the campaign again. So the switch **replays it silently with the other words**. Tried at 1,385 moments in three chapters, in the middle of dispatches, budgets and coalition talks: always the same campaign, and exactly the same again after switching back.

- **Campaigns begun before 0.8.0** cannot be replayed. They go on in either language, and their old newspapers stay in English. The same goes for a save that was edited by hand. The game says so in one sentence.
- **One correction is needed:** the check that two campaigns are equal also compares the wording of coalition promises. It must compare only facts.

### 4. A safety net

Latvian is laid over English, so a missing sentence appears in English and never as a blank (tried with 1,512 sentences left out). A test refuses to release 0.9.0 while anything is missing. If an English text changes later, a tool names the Latvian one that has become old.

### 5. Room for longer words

With texts 6% longer, the layout holds at 360, 390, 1024 and 1366 points, with **one exception: the row of tabs.** It cannot shrink, and in chapter 3 it pushes the whole desk off the screen. With the intended Latvian labels it fits on a computer, and is 24 points too wide on a telephone of 390. It will be corrected. Tried with that row repaired: nothing leaves the screen any more, and only two long labels are shortened with dots, on the narrowest telephone and at 1024. The three fonts have all Latvian letters.

## How it should sound

**These samples were rejected, rightly.** See [Results](#results). The rules below the table stayed.

**The rule: the same joke, the same length, the same straight face.** If an English joke depends on English, it is replaced by one that works in Latvian at the same spot. Facts, numbers and hints about consequences stay exact, because people decide by them.

| English | Latvian | What was done |
| --- | --- | --- |
| Former owners may keep fifty hectares and their opinions. | Bijušie īpašnieki paliek pie piecdesmit hektāriem un savām domām. | *Palikt pie savām domām* is a Latvian idiom, so the joke gains |
| COW COMES FIRST IN ALL-LATVIA MILK TRIALS. Her owner made a short speech. She did not. | GOVS UZVAR PIENA SACENSĪBĀS. Saimnieks teica īsu runu. Govs atturējās. | She abstains, like a deputy |
| WEATHER. Rain, clearing towards the elections. | LAIKS. Lietus. Uz vēlēšanām skaidrosies. | Word for word, and it works |
| The Finance Minister describes it as balanced. So was the acrobat, until February. | Finanšu ministrs to sauc par līdzsvarotu. Tāds bija arī akrobāts, līdz februārim. | Word for word |
| On Tuesday nobody can find the railway timetable, which is now under Z. | Otrdien neviens nevar atrast dzelzceļa sarakstu. Tas ir aizbraucis uz citu burtu. | Rewritten: the timetable has departed for another letter |
| It is your turn to speak. | Vārds jums. | What a chairman says |
| You were ill that weekend. | Tajā nedēļas nogalē jūs slimojāt. | Not *bijāt slims*, see below |
| TENT FOR TWO. Reason for sale: one. | DIVVIETĪGA TELTS. Pārdošanas iemesls: viens. | Word for word |
| The enemy probed our line near {town}, found it, and went away. | Ienaidnieks {town.near} meklēja mūsu līniju, atrada un aizgāja. | *pie Cēsīm*, *pie Rīgas* |
| No one had been told to resist and no one had been told that it was wrong. This is very nearly how it was. | Nevienam nebija pavēlēts pretoties, un neviens nebija pateicis, ka tā ir netaisnība. Gandrīz tieši tā arī bija. | June 1940. No joke is added |

**Rules for the whole text**

- **The player is *jūs*,** in small letters, as a secretary would address a head of government.
- **The player is neither a man nor a woman.** English never says it, and two of the three suggested politicians are women (A. Ozola, R. Liepiņa). Latvian gives it away in every *esat noguris/nogurusi*. So sentences about the player use forms without gender. In the language files, 1,384 texts address the player.
- **Modern spelling, words of the time:** *Ministru prezidents*, *Tautas padome*, *Satversmes sapulce*, *aizsargi*, *depeša*, *ķesteris*.
- **Explanations meant for foreigners go.** Nobody in Latvia needs to be told what the Saeima is.
- **June 1940, the arrests and the dead** are translated plainly, sentence by sentence.

**Words that return hundreds of times.** Please correct them now, it is cheapest here:

| English | Latvian | English | Latvian |
| --- | --- | --- | --- |
| The War of Independence | Brīvības cīņas | Dispatch | Depeša |
| The Parliamentary Republic | Parlamentārā republika | Decision | Lēmums |
| Between Two Neighbours | Starp diviem kaimiņiem | Reserve, coin | Rezerve, monēta |
| Situation, Abroad, Defence | Stāvoklis, Ārzemes, Aizsardzība | Public mood | Noskaņojums |
| The chair, The hundred | Krēsls, Simts | Standing abroad | Vārds ārzemēs |
| Moscow’s sum | Maskavas aprēķins | What your people say | Ko saka jūsējie |
| What the record shows | Kā bija patiesībā | Friendly, Cordial, Cold | Draudzīgi, Sirsnīgi, Vēsi |

## To settle before it is translated

- **Arrests of May 1934.** Chapter 2 says about 2,000 Social Democrats, chapter 3 at least 1,080 people by the end of summer. Our notes ask for this to be settled before translation. In Latvian more readers will know, and will care (question 4).
- **Latvian readers are another audience.** The English text explains Latvia to strangers. In Latvian the same sentences about Ulmanis, Latgale, the minorities and June 1940 speak to people whose families were there. A historian has still not read them.

## Order of work

| Release | Contents | What the player notices |
| --- | --- | --- |
| **0.8.3 Foundation** | Words out of the code, cases, retelling, the switch behind `?lang=lv`, tests | Nothing |
| **0.8.4 Chapter 1** | 20,000 words, and everything shared: buttons, menus, saving, help | Nothing. **You read the first five dispatches (1,500 words) in the game, and correct tone and vocabulary before I go on** |
| **0.8.5 Chapter 2** | 38,000 words | Nothing |
| **0.8.6 Chapter 3** | 63,000 words, June 1940 last and slowest | Nothing |
| **0.9.0** | Your corrections. The switch appears for everybody | Latvian |

Until 0.9.0 the unfinished translation can be opened only with `?lang=lv`, so visitors never see a half-translated game.

**Time.** For me about two to three hours of work altogether, an estimate from the amount of text. The slow part is reading: all 129,000 words take a person ten to eleven hours. **The 26,000 that matter most take about two:** labels and help (7,400), endings (4,100), May 1934 (4,300), and autumn 1939 to December 1940 (9,900).

## When it is finished

- **Nothing is missing:** every English text has a Latvian one, with the same blanks, answers and variants.
- **No English is left:** every page of the three chapters is opened in Latvian in a browser and searched for English, screen-reader texts included.
- **Same game:** 450 campaigns are identical in both languages, figure by figure. The 149 present tests still pass, and the balance is untouched.
- **There and back:** at more than 1,000 moments, switching twice changes nothing.
- **Spelling** is checked against a Latvian dictionary, and quotation marks, commas and dates against the rules above.
- **Nothing is cut** at the four widths, from 360 to 1366.
- **A person has read it,** at least the 26,000 words above. A test does not know whether something is funny.

## Not in 0.9

A third language, voices, the old orthography, other names for the newspapers, translated design documents, new events. “One door to the engine”, once meant for 0.9, moves to a later version, because nothing here needs it.

## Questions for Valdis

Answered on 27 December 2026: (1) no, the samples sound translated; (6) publish, and correct while playing; the rest as recommended.

| | Question | Recommendation | Alternative |
| --- | --- | --- | --- |
| **1** | Is this the right tone, and are the words in the table right? | Yes, with your corrections | More colloquial, or more formal |
| **2** | *Jūs* or *tu*? | *Jūs*. It suits the office and the dry humour, and the advisers would say it | *Tu*: closer, more like other games |
| **3** | Which language does a new visitor see? | Latvian if the browser is set to Latvian, otherwise English | Always English, or always Latvian |
| **4** | Which figure for the arrests of 1934? | “At least 1,080 by the end of summer” in both chapters, from Stranga’s study. It also changes the English text | Keep both, and say that sources differ |
| **5** | A small page `/lv/` that only leads to the Latvian game? Facebook and WhatsApp show the title and description of a page without running it, so any link shared in Latvia would appear in English | Yes. It is part of the translation | No, only `?lang=lv` |
| **6** | Who reads the 26,000 words, and may 0.9.0 come out before that? | You, and it waits for you | Publish, and correct as people find things |

## How this was measured

- On commit `0c3dfac`, Node 22, with scripts outside the repository. All 149 tests pass on it.
- **Words:** all texts in `docs/data/lang/en`. In the code, a parser collected everything that a player can read; about 15 messages for programmers are among the 1,214.
- **Fake language:** every letter of the language files was exchanged for a Cyrillic one. Three times 60 campaigns were compared. In Chrome, 21 situations with all their tabs still showed 741 different pieces of Latin text, names of towns included. Those come from the code.
- **Layout:** the same situations with 6% longer texts at four widths, and with the real Latvian labels for the tabs. Labels that are still in the code were not lengthened, so chapters 1 and 2 have to be looked at again after 0.8.3.
