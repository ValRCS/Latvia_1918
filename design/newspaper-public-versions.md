# The public version of a private story

Status: **planned for 0.7**, noted on 26 December 2026. Nothing is built yet. The choice of stories, the first texts and the order of work are in the [plan for 0.7](version-0.7-plan.md).

## The idea

Valdis, 26 December 2026: when something private happens, the newspaper should be able to carry a public version of it. The player recognises what it refers to and knows the fuller story. The paper knows only that something happened. That is more realistic than printing the secret, and better than silence.

## Where it starts from

- Up to 0.5.1 a decision without a headline of its own was printed with its confidential result, word for word.
- Since 0.5.2 it is not printed at all. That is correct, but the paper reacts to fewer of the player’s decisions.
- Options without any public trace: 136 of 322 in chapter 3, 49 of 213 in chapter 2.

## What a public version can be

| Kind | What the paper has |
| --- | --- |
| Something seen | A light, a motor car, a closed door |
| An official statement | What the ministry would like to be believed |
| A denial | Of something that nobody had asked about |
| A rumour | Wrong in the details, right in the direction |
| A side effect | A price, a delay, a missing colonel |

## Examples (drafts)

| What the player knows | What the paper could print |
| --- | --- |
| Full powers for the envoy in London, sent secretly in a hollow book | **LIGHTS AT THE FOREIGN MINISTRY.** They were on until two. The Ministry says that somebody had forgotten to put them out. |
| “Promise to come”, by telephone to Tallinn, September 1939 | **THE LINE TO TALLINN.** It was engaged for some time last night. The exchange apologises to its other subscribers. |
| A plot among officers, talked out of them over a bottle | **NO UNREST IN THE ARMY.** The Ministry of War denies it. Nobody had asked. |

## Rules

1. The paper never prints what only the people in the room could know, and never says “you”.
2. The player must be able to recognise the story. A reader who does not know it must not be able to work it out.
3. **Who controls the press matters.** Under the regime: statements, denials and gaps. With a Saeima and a free press: more rumours, and better ones. Censorship and candour already exist as values and can decide which version appears.
4. Not every secret gets one. Silence is sometimes the right answer.
5. No jokes about arrests, deportations or the dead. The humour stops in June 1940, as everywhere else.
6. The full text stays where it is, on the result page of the decision.

## How it could be built

A field `public` with `head` and `body` in the wording of an option, where `headline` now stands for open news. `cycle.js` prints it with a low weight, so that it seldom leads. Variants by `s.way` and candour use what 0.5.2 introduced. A test insists that no `public` text says “you” or repeats the confidential result.

Begin with the decisions that players remember: autumn 1939, the war, the plots, the letters. About 40 texts in chapter 3 and 15 in chapter 2 would be noticed. All of them are not needed.

## Open question

Should a public version ever have consequences, such as Moscow reading about the lights? Recommended: no, not at first. It is there for the reader.
