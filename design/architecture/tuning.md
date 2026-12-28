# Tuning the game

Where the weights are, how to change them safely, and which ones make a difference. Back to the [overview](README.md).

Nothing here is hidden or locked. Copy the repository, change a number, reload the page.

## 1. How to change a weight

1. Run `npm start` and open http://localhost:8080/Latvia_1918/.
2. Change the number in `docs/data/…` or `docs/js/engine/…` and save.
3. Reload the page. There is nothing to compile. A campaign in progress continues under the new rule at once. Starting values, of course, only affect new campaigns.
4. Run `npm run balance` (chapter 1), `npm run balance:1920` or `npm run balance:1934` before and after, and compare. Each plays over 2,000 campaigns.
5. Run `npm test`. It catches misspelt names, and it fails if the balance leaves the range we agreed on. If that was the intention, change the range in the test.
6. If the score of a campaign that follows history has moved, correct `history` in the chapter’s `endings.json`. The last page shows it to the player.

**Chance alone** moves the figures below by about 1 point of score and 2 to 4 percentage points. Smaller differences mean nothing.

## 2. Which weights matter

One weight was changed at a time, and 600 campaigns were played by the sensible automatic player, 200 with each party. **Bold** marks differences larger than chance.

**Chapter 2**

| Change | In | Median score | In office | Loses office | Projects finished |
| --- | --- | --- | --- | --- | --- |
| *As it is* | | *70* | *68%* | *2.1 times* | *8.5 of 10* |
| Every step of a project costs one coin more | data | **47** | 67% | 2.3 | **5.6** |
| Income: one coin less a year | data | **60** | 67% | 2.2 | 8.5 |
| Income: one coin more a year | data | **75** | 68% | 2.1 | 8.5 |
| World crisis half as deep again | data | **62** | 68% | 2.1 | 8.5 |
| Budget lines react more strongly (2.5 → 3.5) | code | **65** | 67% | 2.2 | 8.5 |
| Basic risk of a vote (3.5% → 10%) | code | 69 | **61%** | **2.9** | 8.6 |
| Decisions as head of government (3 → 2) | code | 68 | 65% | 2.2 | 8.4 |
| Partners ask for 2 coins, not 3 | data | 68 | 67% | 2.2 | 8.6 |
| Bills per half-year (2 → 1) | code | 69 | 68% | 2.1 | 8.4 |
| Missing seats weigh more (2.1% → 3.5% each) | code | 70 | 68% | 2.1 | 8.5 |
| Goodwill needed to accept one price (45 → 55) | code | 69 | 68% | 2.1 | 8.5 |

**Chapter 1**

| Change | In | Median score | Whole country kept | Ends in office | Lost office at least once |
| --- | --- | --- | --- | --- | --- |
| *As it is* | | *93* | *88%* | *66%* | *75%* |
| Red Army a quarter stronger | data | 92 | **77%** | 69% | **67%** |
| Decisions as head of government (3 → 2) | code | 91 | **79%** | **58%** | 70% |
| Share of the army that can attack (0.65 → 0.5) | data | 92 | **81%** | 67% | 72% |
| Strength counts for less in battle (2.2 → 1.5) | code | 92 | **82%** | 67% | 77% |
| Upkeep per thousand men (0.46 → 0.6) | data | 93 | 85% | 69% | 71% |
| Council tires faster (3.2 → 4.5 a month) | code | 93 | 89% | 69% | 74% |

What this suggests:

- **Money is the strong lever in chapter 2.** If projects turn out to be too easy, raise their cost before anything else.
- **Time in office hardly moves**, because the automatic player always finds another coalition. To shorten it, raise the basic risk. The price of partners has little effect.
- **Several rules that feel important barely register**, such as the limit on bills. Either they rarely bind, or this player does not run into them. A person may.
- The median score in chapter 1 is close to its ceiling and says little. Watch the share that keeps the whole country.

This is one tireless player who never misreads the screen. The table shows which numbers have leverage, not how hard the game is for people.

## 3. Weights in the data files

These need no knowledge of the code.

**Both chapters**

| File | Weights |
| --- | --- |
| `events.json` | `window`, `priority`, `chance`, `weight` (place in the newspaper). In each option: `public` (what the paper makes of it, see [public versions](../newspaper-public-versions.md)), `effects`, `odds` (`base`, `mods`, `min`, `max`), `cost` (chapter 2), `lean` (how much a rival cabinet likes it) |
| `actions.json` | `ap` (decisions), `cost`, `cool` (months before it can be repeated), `from`, `to`, `once`, `effects`, `odds`. In chapter 3 also `war` (may it be done in a war?) and `variants` |
| `endings.json` | The score each rank needs, and `history` |

**Chapter 1**, `docs/data/1918/`

| Where | What |
| --- | --- |
| `scenario.json` → `stats`, `rel`, `forces` | The position in November 1918 |
| → `parties.<id>` | `baseline` support, starting office and advantages |
| → `economy` | `baseIncome` 1.5, `baseCost` 0.6, `costPerThousand` 0.46, `costPerRegion` 0.35, `season` (harvest by month) |
| → `tables.red` `ger` `est` | Strength of the outside armies by month |
| → `tables.redCommit` … | How much of each army attacks, and `redTargets`, on how many fronts |
| → `tables.attackShare` 0.65, `occupierShare`, `redReserves` | How much of an army can attack or defend at once. `redReserves` was 1.9 and 1.8 before 0.9.1, now 1.5 until December 1919 |
| → `tables.attackCurve` 4 | How steep the odds of an own offensive are: `1 / (1 + (theirs / ours)^4)`. Without it, the rules before 0.9.1 apply. Attacks on the player keep the old formula |
| → `signs.worth` 3 | How many thousand men one sign on the map stands for. It changes the picture, not the odds |
| → `election.baseline` | The real result of 1920 |
| `regions.json` | `income`, `food`, `mouths`, `recruits`, `terrain`, `flagShare` for each region |

**Chapter 2**, `docs/data/1920/`

| Where | What |
| --- | --- |
| `scenario.json` → `economy` | `base` 4, `perTrade` 0.07, `perFarms` 0.045, months of inflation and crisis, `trend` (what the world does to trade, farms and towns each half-year) |
| → `projects.<id>` | `steps`, `cost` per step, `from`, who `likes` and `dislikes` it, effects of `each` step and of the `finish`. `show`: a condition for its being listed at all |
| → `projects.readings.vote` | A law that needs more than a majority: `share` of the house, the `goodwill` that each party asks for (the first list whose `if` holds), how much less a partner asks (`inside` 10), and what a vote costs (`favour` 7). A party that is not in the list never votes for it |
| → `projects.<id>.rivals` | How far (`most`), from when (`from`) and how readily (`weight`) other cabinets push it |
| → `score` | Points on the last page for each finished `project`, `first` and `second` work, at most 16 together |
| → `blocs.<id>` | `prices`, `never` (will not sit with), `wary` (wants more goodwill), `leads` |
| → `leadWeight` | How likely each bloc is to head a rival cabinet, per seat |
| → `elections` | Real results, by bloc, and turnout |
| → `politics.kept` | `chance` 0.92 that the President first asks a head of government whose cabinet kept its majority in an election, if every partner has goodwill of `mood` 45 or more. Also in chapter 3 |
| → `politics.habit` 0.4, `record` 0.04 | How much of the party’s habit is its own last result and not history’s, and what a point of public mood above or below 50 is worth to it in half a year. Also in chapter 3 |
| → `opening` | What chapter 1 does to trust (`conf`), farms (`food`) and the army (`armed`, `morale`). Each has the value that history had and the weight of a point more or less |
| → `envoyBase` 0.5, `envoyRest` 12 | Chance of a successful envoy, and months between them |
| `regions.json` → `work`, `second` | Earliest date and effects of what can be built there first, and after that. The second has its own number of `steps` |
| `start.json` | The historical position of September 1920 |

**Chapter 3**, `docs/data/1934/`

| Where | What |
| --- | --- |
| `rules.json` → `sum` | What draws Moscow and what it would cost. **`coast`, `moment` and `army` decide nearly everything.** Change them by one or two points at a time |
| → `sum.relations` | After a peace: where a treaty puts relations with Moscow, points for each step, and the most that they can be worth |
| → `sum.unfinished` | How much more dangerous the autumn is after a war and a peace, whatever one does. The answers of that summer (`flag.given`, `flag.refused`) stand in `events.json` |
| → `army`, `neighbours`, `war` | What unity does to guns, when Estonia refuses, battles. `war.concentrated`: what a second attack on the only way in is worth. `war.signs` belongs to the picture only: points for one sign (10), and how much of the Red Army is drawn as tanks (0.35). `war.effort`: what a government is expected to add each month, for the chance that Rīga would be held; it changes the line on the screen, not the war |
| → `summer` | The war of June to October 1940: `attack` by blow, `inside` and `kurzeme` (what garrisons add: none, a few, 25,000), `settle` (when Moscow would rather sign; **`most` is the ceiling for a peace**), `lithuania`. `effort` changes the line on the screen, not the war. Without this section June is decided by one roll, as before 0.9.5 |
| `events.json` → `shows`, `also` | The one or two chances printed beside an answer |
| → `leash` | When Berlin’s friendship protects, and when it becomes a leash |
| → `reports`, `regime`, `palace` | How wide the ranges are, what ministers and pillars do, what endangers the chair |
| → `season`, `opening`, `conduct`, `score` | Half a year, the start, the last page |
| `scenario.json` → `projects`, `blocs`, `elections`, `economy` | As in chapter 2 |
| `start.json`, `start-saeima.json` | The two openings from history |

Measured results are in [chapter-3-1934-1940.md](../chapter-3-1934-1940.md#odds).

## 4. Weights still in the code

About 650 numbers in chapters 1 and 2. These are the ones most likely to be wanted. “Where” names the function to search for.

**Chapter 2**, `docs/js/engine/republic/`

| What | Now | Where |
| --- | --- | --- |
| Decisions a turn | 3 as head of government, otherwise 2 | `turn.js` `maxActions` |
| National bills a turn | 2 | `turn.js` `BILLS` |
| Goodwill at which a party asks for one price, or for both | 45, 25; ten more between Farmers’ Union and Social Democrats | `parliament.js` `ONE_PRICE`, `BOTH_PRICES`, `offers` |
| Seats the President wants to see | 40% | `parliament.js` `floorSeats` |
| Risk of losing office in half a year | 3.5% always; 9% and 2.1% a seat without a majority; 2% for each partner after the first; 3% for each half-year from the third, at most 20%; 0.6% for each point of public mood below 48; 4.5% in the crisis | `parliament.js` `riskParts` |
| A partner may walk out | Goodwill below 26 | `parliament.js` `walkChance` |
| A partner complains | Goodwill below 40, with a chance of 75% | `turn.js` `unhappyPartner`, `beginTurn` |
| Budget promise kept or broken | Goodwill +11 or −17, and trust −1.5 | `turn.js` `budget` |
| Promise about a law kept or broken | Goodwill +7 or −12, and trust −1 | `turn.js` `auditProjects` |
| Goodwill of partners wears off | Towards 42, less another 2.6 each half-year | `parliament.js` `driftMoods` |
| Coins a figure needs to stand still | 1 + figure ÷ 50 | `economy.js` `need` |
| Effect of one coin more or less | 2.5 points each half-year | `economy.js` `STEP` |
| Coins that may be taken from the reserve in a budget | 3 | `economy.js` `ceiling` |
| Public mood follows living conditions | 24% of the gap each half-year; farms 28%, towns 28%, trade 24%, schools 20% | `economy.js` `runSeason` |
| Prices before the lats | Mood −3, trade −1.5, later half a coin, each half-year | `economy.js` `runSeason` |
| Your party | Moves 20% of the way towards its habit each half-year, −0.5 in office, ± public mood. Without `politics` in the data the habit is history’s result alone, and the mood counts 0.022 | `economy.js` `partyParts` |
| Chance that the President asks you, unless `politics.kept` applies | 20%, +12% as largest party, +12% for each half-year out, +35% after your own motion … | `parliament.js` `askChance` |
| How elections react to the country | A factor for each bloc | `parliament.js` `holdElection` |
| What chapter 1 leaves behind | Some 50 numbers | `start.js` `settleOpening` |
| Points | 11 for farms, schools and parliament, 16 for things finished … | `endings.js` `tally` |

**Chapter 1**, `docs/js/engine/`

| What | Now | Where |
| --- | --- | --- |
| Decisions a turn | 3, at sea or in opposition 2, one more in a quarterly turn as head of government | `turn.js` `maxActions` |
| Outcome of a battle | 50% + 2.2 × (A − D) ÷ (A + D), from 3% to 97% | `war.js` `winChance` |
| Men without rifles | Worth 30% | `war.js` `armyPower` |
| Morale | Multiplies strength by 0.55 + morale ÷ 110 | `war.js` `armyPower` |
| Trenches, ships | +15% a level; +30% in defence, +15% in attack on the coast | `war.js` `defence`, `assault` |
| Main front | 2.2 times its share of the army | `war.js` `allocation` |
| Outside armies return to their tables | 40% to 50% of the gap a month | `war.js` `driftForces` |
| Volunteers, conscription | Per region held, by its `recruits` | `special.js` `recruit`, `conscript` |
| Printing money | 15 million, less each time; prices +9 | `special.js` `print` |
| An empty treasury, hunger | Morale −6 and 3% desert; mood −4 below 18 food, twice below 6 | `economy.js` `runMonth` |
| Moods drift back | Public mood to 43, morale to 50, council −3.2 a month | `economy.js` `runMonth` |
| The council votes you out | Below 24: 25% to 95% | `turn.js` `runPolitics` |
| A region won or lost | Mood, council, standing and party; Rīga counts double | `turn.js` `endTurn`, `WORTH` |
| What a rival cabinet prefers | A score for each action | `ai.js` `scoreAction` |
| Points | Rīga 16, other regions 9 each, treaty 12 … | `endings.js` `score` |

**Both chapters:** the diminishing return on moods is `soften` in `dsl.js`. Lobbying, denouncing and motions of no confidence are in `respond`, `lobbyChance` and `motionChance` in each `turn.js`.

How these could move into a settings file is in [evolution.md](evolution.md#2-weights-in-a-settings-file).
