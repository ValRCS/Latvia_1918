# The public version of a private story

Status: **built** in version 0.7.0, on 26 December 2026. 70 decisions of chapter 3 and 24 of chapter 2 have a public version. What was planned, and what came out differently, is in the [plan for 0.7](version-0.7-plan.md).

## The idea

Valdis, 26 December 2026: when something private happens, the newspaper should be able to carry a public version of it. The player recognises what it refers to and knows the fuller story. The paper knows only that something happened. That is more realistic than printing the secret, and better than silence.

## Where it starts from

- Up to 0.5.1 a decision without a headline of its own was printed with its confidential result, word for word.
- Since 0.5.2 it is not printed at all. That is correct, but the paper reacts to fewer of the player’s decisions.
- Decisions without any public trace in 0.6.1: 141 of 354 in chapter 3, 49 of 213 in chapter 2.

## What a public version can be

| Kind | What the paper has |
| --- | --- |
| Something seen | A light, a motor car, a closed door |
| An official statement | What the ministry would like to be believed |
| A denial | Of something that nobody had asked about |
| A rumour | Wrong in the details, right in the direction |
| A side effect | A price, a delay, a missing colonel |

## Examples

| What the player knows | What the paper could print |
| --- | --- |
| Full powers for the envoy in London, sent secretly in a hollow book | **LIGHTS AT THE FOREIGN MINISTRY.** They were on until two. The Ministry says that somebody had forgotten to put them out. |
| “Promise to come”, by telephone to Tallinn, September 1939 | **THE LINE TO TALLINN.** It was engaged for some time last night. The exchange apologises to its other subscribers. |
| A visit to the plotters in their villa, with a bottle | **GARDENERS MEET IN MEŽAPARKS.** A guest brought a bottle. The club has decided not to meet again. |

## Rules

1. The paper never prints what only the people in the room could know, and never says “you”.
2. The player must be able to recognise the story. A reader who does not know it must not be able to work it out.
3. **Who controls the press matters.** Under the regime: statements, denials and gaps. With a Saeima and a free press: more rumours, and better ones. Censorship and candour already exist as values and can decide which version appears.
4. Not every secret gets one. Silence is sometimes the right answer.
5. No jokes about arrests, deportations or the dead. The humour stops in June 1940, as everywhere else.
6. The full text stays where it is, on the result page of the decision.

## How it is built

| What | Where |
| --- | --- |
| The text | `public: { head, body }` in an option, where `headline` stands for open news. `{ regime: …, free: … }` if it matters who controls the press, a list if the same thing can happen more than once. A gamble may have one of its own in `win` and `lose` |
| Allowed in a war | `quiet: true` in the text |
| What is private | `keepPrivate()` in `docs/js/engine/press.js` is called for every decision without a headline. It remembers the confidential text (`s.kept`) and offers the public one to the newspaper |
| What is printed | `onePublic()`: at most one in a number, never as the lead, none in the number in which Rīga falls and none under occupation. Each headline once in a campaign (`s.flags.rumours`) |
| Old numbers | `bind()` puts every number into `s.papers`, with the private decisions of that turn. The screen shows them as “What the paper did not know” |

`tests/press.test.mjs` insists that no public text says “you” or shares six words in a row with the confidential one, that both kinds of press exist where one of them does, and that the rules for printing hold in whole campaigns.

To add one: write a `public` beside the option, in `docs/data/1920/events.json`, or for chapter 3 in `docs/data/lang/en/1934/events.json`, and run `npm test`.

## Should it have consequences?

Should Moscow read about the lights? No, not for now. It is there for the reader, and the player could not see such a consequence coming.
