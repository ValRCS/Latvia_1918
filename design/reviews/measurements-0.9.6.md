# Measurements for the 0.9.6 review

30 December 2026 · [Read the review](2026-12-30-version-0.9.6.md) · [Game revision 8edf8ec](https://github.com/ValRCS/Latvia_1918/tree/8edf8ec30a68bfc836c77762386345cbf0a62ea5)

Use the commit that added this appendix to get the same game and the three diagnostic scripts together. The game, tests, fixtures, package and balance tools were unchanged from the reviewed revision. The source copy used for the runs included all game and test files. Historical PNGs in `design/images/` were outside the exercise.

## How to reproduce

Linux x64, Node 24.24.0, English game data for the simulations. Run these individually at the repository root. No package installation, personal saves, network access or Drive account are needed for the Node checks. The extra scripts print observations and do not write files. They are historical probes for this version, separate from the automated suite. A later fix should change some results.

```sh
node --version
npm test
npm run words
npm run balance
npm run balance:1920
npm run balance:1934
node tools/repeats.mjs 200
node design/reviews/checks-0.9.6.mjs
node design/reviews/campaigns-0.9.6.mjs linked
node design/reviews/campaigns-0.9.6.mjs information
node design/reviews/replay-0.9.6.mjs
node --test tests/golden.test.mjs
node --no-use-std-math-pow --test tests/golden.test.mjs
node --no-use-std-math-pow --test
```

The flag and the child process in [the replay probe](replay-0.9.6.mjs) are specific to the diagnostic environment. Use the given Node version. Do not change the default test command or overwrite fixtures to reproduce this comparison.

| Check | Result |
| --- | --- |
| Default full suite | 204 passed, one failed, none skipped. The failure is the archived replay assertion in [golden.test.mjs](../../tests/golden.test.mjs) |
| Golden tests alone | 4/5 default, 5/5 with the alternate power implementation |
| Full suite with alternate calculation | 205 passed, none failed or skipped |
| Translation coverage | `npm run words` reported “Nothing is owed.” No base commit was supplied for a changed-English comparison |
| Standard balance and repetition commands | All four completed successfully |
| Linked starts | 150 starts, 448 chapter runs, all compared equal to replay under `same` |
| Hidden information probe | 200 starts, 179 matched pairs of choices in the sampled decisions |

**Fingerprint comparison.** The probe checked all 30 entries of [the engine 1 archive](../../tests/golden/engine-1.json.gz), including those after the first mismatch. Default final fingerprints differed for chapter 1934 seeds `sim-501`, `sim-502`, `sim-504`, `sim-506`, `sim-508` and `sim-509`. Every turn fingerprint matched. The alternate mode matched all archived end and turn fingerprints. Comparing the two executions of the serialized states found 36 different numeric leaves, no other differences, and a maximum absolute change of 1.4210854715202004 × 10⁻¹⁴ in `sim-501.stats.trade`. All 30 pairs passed `same`. The archive stores fingerprints, so the detailed differences are between the two fresh executions. Fingerprints alone cannot identify the original values.

## Standard simulations

The three balance programs ran **8,500 chapter campaigns** in total. Extra probes and the test suite reuse some seeds. Their counts should not be added as independent evidence. Programs start their integer seeds at 1 per cell and use an upper middle score for even samples. Intervals in score columns show the tools' 10th and 90th percentile values. Percentages follow the tools' display rounding. Counts by category derived from rounded percentages may disagree with the actual totals.

These are simulations of specified policies. Within a chapter different policies can share code and encounter the same random draws until a decision changes the sequence. Treat small gaps cautiously. As a sense of scale under independent Bernoulli sampling, a 95% Wilson interval around 100/200 would span approximately 43–57%, and 0/200 would have an upper bound near 1.9%. Those figures do not resolve policy selection, fixed seeds, mixed parties or human behaviour.

### Chapter 1

[Simulator](../../tools/simulate.mjs) · [Policies](../../tools/bots.mjs) · 300 starts per row, 2,700 total. `republic` is the specific ending ID. [Eligibility to continue](../../docs/js/engine/chapters.js) is a different check.

| Party | Policy | Median (p10–p90) | Republic | Lost office at least once | Finished as PM |
| --- | --- | ---: | ---: | ---: | ---: |
| LZS | sensible | 93 (90–96) | 91% | 73% | 57% |
| LZS | history | 93 (87–96) | 89% | 71% | 58% |
| LZS | random | 75 (12–91) | 28% | 98% | 29% |
| Centre | sensible | 92 (86–95) | 90% | 79% | 59% |
| Centre | history | 92 (86–95) | 88% | 77% | 58% |
| Centre | random | 77 (12–91) | 35% | 99% | 29% |
| LSDSP | sensible | 97 (85–97) | 86% | 68% | 80% |
| LSDSP | history | 97 (86–97) | 86% | 69% | 82% |
| LSDSP | random | 89 (26–96) | 55% | 43% | 39% |

The two non-random policies take the same preference order on dispatches and share [cabinet action selection](../../docs/js/engine/ai.js), with different noise. They also share opposition logic. Similar results are expected. LZS is the Farmers' Union, Centre is `dem` and LSDSP is the Social Democratic Workers' Party.

### Chapter 2

[Simulator](../../tools/simulate-1920.mjs) · [Policies](../../tools/bots-1920.mjs) · 200 starts per row, 2,200 total. PM and minister are shares of all recorded turns, giving short and long turns equal weight. Losses are mean counts per campaign. The final column shows the `saved` career ending for ordinary starts and regional recovery for the last two rows.

| Start | Policy | Median (p10–p90) | PM | Minister | Losses | Saved / regained |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| LZS | sensible | 72 (65–77) | 83% | 4% | 2.0 | 11% |
| LZS | history | 71 (64–76) | 81% | 4% | 2.2 | 0% |
| LZS | random | 45 (35–55) | 56% | 6% | 3.1 | 9% |
| Centre | sensible | 70 (63–76) | 60% | 17% | 1.9 | 6% |
| Centre | history | 70 (63–77) | 62% | 15% | 1.9 | 0% |
| Centre | random | 49 (38–59) | 45% | 10% | 2.6 | 6% |
| LSDSP | sensible | 72 (66–78) | 73% | 4% | 1.9 | 22% |
| LSDSP | history | 73 (66–78) | 70% | 4% | 2.1 | 37% |
| LSDSP | random | 47 (36–57) | 55% | 3% | 2.3 | 10% |
| LZS without Latgale | sensible | 61 (52–69) | 85% | 4% | 2.1 | 6% |
| LZS without Latgale | devoted | 59 (51–67) | 86% | 4% | 2.0 | 14% |

The `history` policy contains special handling for `ultimatum` and `ulmanis` before the historical-option lookup. Even `random` uses a coalition search. Treat the policy names as identifiers. The selections can diverge from history, and some random decisions use structured heuristics.

### Chapter 3

[Simulator](../../tools/simulate-1934.mjs) · [Policies](../../tools/bots-1934.mjs) · 200 starts per regime and policy, 3,600 total. The leader starts as LZS. The Saeima runs rotate Centre, LSDSP and LZS by seed. The two sides are not matched by starting party.

| Policy | Leader FREE | Leader median (p10–p90) | Saeima FREE | Saeima median (p10–p90) |
| --- | ---: | ---: | ---: | ---: |
| random | 0.5% | 32 (24–43) | 0.5% | 43 (35–50) |
| history | 0% | 37 (30–42) | 0.5% | 46 (39–50) |
| sensible | 3.5% | 54 (44–57) | 8% | 58 (55–61) |
| guns | 1.5% | 38 (35–43) | 8.5% | 45 (41–53) |
| together | 41% | 49 (42–83) | 39% | 55 (47–86) |
| nobody | 28% | 47 (42–76) | 23% | 57 (49–87) |
| buyers | 20% | 47 (43–82) | 27% | 54 (48–88) |
| leashed | 4.5% | 48 (43–61) | 8% | 52 (47–64) |
| mixed | 52% | 65 (41–83) | 32% | 54 (47–86) |

Compare the [previous design targets](../version-0.9.4-plan.md#n-limits-for-the-balance). The displayed sensible results fall in 3–10%, the best observed value stays below 55%, and `together`, `nobody` and `buyers` reach at least 20% as displayed in each regime. The literal zero target for history and random misses in three of four cells. Each 0.5% is one campaign. Review those records before attempting to abolish rare exceptions. The table cannot verify targets conditional on actually refusing in October, the number of troops already inside or the relative merits of resistance in June. Those require denominators at the decision itself. The `history` bot takes a historical option when available and otherwise samples one, bypassing the separate crisis heuristic.

## Linked campaigns

[Campaign probe](campaigns-0.9.6.mjs) · Start each of the three parties 50 times. Use seed numbers 1–50 in chapter 1, 1001–1050 in chapter 2 and 2001–2050 in chapter 3. Use `sensible`, `sensible` and `mixed` respectively. Apply the actual continuation rule, result conversion, route selection and [opening function](../../docs/js/ui/thirties/sheets.js). The last chapter uses inherited conditions and the eligible successor. An independent start with the same party name is a different experiment.

| Starting party | Start | Reach 1920 | Reach 1934 | Same protagonist into 1934 | Leader / Saeima | FREE | Whole | Median final export bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| LZS | 50 | 50 | 50 | 21 | 43 / 7 | 24 | 13 | 224,460 |
| Centre | 50 | 50 | 50 | 14 | 45 / 5 | 21 | 14 | 223,893 |
| LSDSP | 50 | 49 | 49 | 14 | 35 / 14 | 27 | 15 | 225,813 |
| Total | 150 | 149 | 149 | 49 | 123 / 26 | 72 | 42 | — |

The final counts use the [game's classification](../../docs/js/engine/thirties/endings.js). The 72 consist of 42 `whole`, one `smaller`, 14 `guests` and 15 `held`. The denominator for the last chapter is 149. Results are grouped by original party even after succession. These data do not isolate a causal benefit of one opening party or inheriting a campaign. The final file is the last chapter's normal English export, including its starting result. Its size excludes separate exports of the first two chapters.

The script checks replay via `same` after each completed chapter, including any chapter that cannot continue. A pass has the limitations described in the review. The handovers here pass results in memory and do not test localStorage, clicks, reloads or Drive. Action counts are log entries of type `act`. They exclude dispatch responses and budget submissions.

## Information available at the Kremlin

[Campaign probe, information mode](campaigns-0.9.6.mjs) · 100 standard leader starts per policy, LZS, seed numbers 1–100. At each visited `kremlin`, `kremlinold` or `june16` event, decide on two disposable copies. Compare the ordinary choice with one using `sight(s,c,'mid')`. Leave the actual game on its ordinary path. Both branches use the same event, available context and policy. The script stops if either comparison needs a random policy choice.

| Policy | Starts | Kremlin choices | Bargain → refuse | Refuse → bargain | Changed |
| --- | ---: | ---: | ---: | ---: | ---: |
| sensible | 100 | 91 | 2 | 1 | 3 |
| mixed | 100 | 88 | 0 | 0 | 0 |

All matched observations were `kremlin`. The other two requested event IDs were absent. This probe cannot speak for parliamentary variants, other crisis decisions, normal action selection or a full campaign using imperfect information. Some policies have explicit priorities that resolve the decision before the estimate matters.

## Repeat play

[Repeats tool](../../tools/repeats.mjs) · 200 campaigns per chapter in 100 consecutive pairs per chapter, holding starting party and route fixed within each pair. The first two chapters use `sensible` and the last uses `mixed`. The proportions average the share of the first campaign's distinct IDs or local headlines that also appear in the second. They are directional, with empty first sets omitted.

| Chapter | Mean distinct dispatches / written | Dispatches per turn | Repeated dispatches | Mean small stories | Repeated small stories |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1918 | 43 / 61 | 2.31 | 88% | 15 | 34% |
| 1920 | 71 / 129 | 2.31 | 73% | 37 | 42% |
| 1934 | 61 / 141 | 2.55 | 82% | 33 | 67% |

A repeated ID can offer different actions. A different ID can feel identical. The quantities measure exposure and cannot establish boredom. The smaller sample inside `npm test` has slightly different results.

## Screen, storage and data probes

[Checks script](checks-0.9.6.mjs) · Chapter 2 and 3 states are the first budget and action phases captured after steps in sensible LZS campaigns with seed 1. The script uses the project's [minimal document](../../tests/fake-dom.mjs), resets the shared view as the shell does and compares a newly constructed view. Storage failures use a disposable in-memory key-value map. The tests do not alter any local or cloud player files.

| Probe | Observed on the reviewed revision |
| --- | --- |
| 1935 leader budget followed by 1921 parliamentary budget | Previous five readings and “Sign it” remain. A fresh view gives the correct five readings and “Put it to the vote” |
| Controlled winter army | Display +0.87 per six months. Actual change −0.337515 over two months with no orders or call-up |
| Change AP alone | Four to five compares equal under `same` |
| Refuse the predecessor write, then clear the current slot | Neither local copy loads |
| Refuse the current write during restore | The returned state is at budget. Both persisted slots now contain the action phase |
| Omit `budget.lines`, then parse, resume and draw | Accepted by `readText`, fails on `farms` in the header. The intact control succeeds |

**War map.** After all sensible actions and immediately before each end turn, sample every front in 50 campaigns per party, seeds 1–50. The 2,573 observations count fronts on individual turns. They can include the same region and battle repeatedly. Of 145 equal counts, one included uncertainty. Of the remaining 144, 108 had chances below 35% or above 65%. The ±15 percentage point band is an explicit criterion chosen for this review. The example in the review is the first exception encountered.

**Source volume.** Count unique [chapter paths](../../docs/js/engine/content.js) and common wording for a cold start. Latvian overlays English. The table excludes JavaScript, CSS, HTML, artwork, Drive settings, compression and caching. Measure actual network and timing separately.

| Chapter | English paths | English bytes | Latvian paths including English | Latvian bytes including English |
| --- | ---: | ---: | ---: | ---: |
| 1918 | 19 | 397,401 | 29 | 653,217 |
| 1920 | 20 | 604,603 | 30 | 1,011,988 |
| 1934 | 23 | 823,046 | 34 | 1,422,877 |
