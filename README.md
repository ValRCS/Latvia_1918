# Latvia 1918

A proposed turn-based historical political simulation set in Latvia from independence in 1918 to 1940. The working game title is *Republic: Latvia 1918–1940*.

## The idea

Guide the young republic through domestic politics, economic pressures and a changing international environment. The player might begin as an adviser or aspiring politician and gain influence over time; the exact role remains open. Parliamentary democracy, the 1934 authoritarian turn and the crisis of 1939–1940 provide important historical contexts, not a predetermined script.

The design draws inspiration from *Conflict* (1990), especially its political interface and newspaper reports, and from *The Oregon Trail* for difficult choices and unpredictable events. The goal is an original game with its own interface, writing and assets.

## Proposed gameplay

- Make political, economic, diplomatic and defense decisions each turn.
- Respond to historical developments, conditional events and chance.
- Read newspaper-style reports that reflect decisions and their consequences, potentially from different political perspectives.
- Balance sovereignty, public support, economic conditions and democratic institutions, among other possible measures.

Historical research should inform starting conditions, choices and constraints. Alternative outcomes are possible but should be plausible and clearly distinguished from documented events. Fictional headlines and simulated events should be identified as such.

## Direction

A browser-based JavaScript game is the initial direction, with structured data such as JSON and a possible desktop edition later. The framework, turn length, player role, victory conditions and simulation mechanics are undecided. This repository contains planning scaffolding; there is no playable game yet.

## Repository guide

- [Game design](docs/game-design/) — mechanics, player roles and scenarios.
- [Historical research](docs/historical-research/) — chronology, sources and interpretations.
- [Simulation model](docs/simulation-model/) — events, state and rules.
- [Architecture](docs/architecture/) — technical decisions.
- [Data](data/) — future structured historical and game data.
- [Assets](assets/) — future visual and other media.
- [Source code](src/) and [tests](tests/) — implementation and verification.

## Research and assets

Potential starting points include [Periodika.lv](https://periodika.lv/) for contemporary newspapers and the [Latvian National Encyclopedia](https://enciklopedija.lv/) for historical context. *Jaunākās Ziņas* is an inspiration for the newspaper presentation. Record source details and distinguish evidence from interpretation and fictional game material. Check rights, attribution and reuse conditions for each text, image, map or other asset before including it.

## Initial milestones

1. Define the player role and a small playable scenario.
2. Research a short historical period and document sources.
3. Prototype a turn, a decision, its consequences and a newspaper report.
4. Iterate on historical plausibility, usability and game balance.

License and publication plans are undecided.
