# Browser hosting, content and saved games

Status: initial direction, 25 December 2026. These are plans for discussion, not implemented features.

## Hosting and application

- Aim for a static browser-based single-page application, eventually served and tested from the repository's `docs/` directory, potentially using GitHub Pages.
- A simple single HTML entry point is the initial preference. It can load separate JavaScript, styles, images and other assets as the implementation develops; the exact file layout and build process remain open.
- No application server or user account is assumed for the initial version. A desktop version remains a possible later direction.
- Use relative asset and data URLs so the game can work under a repository subpath as well as a local static server. Test a deployed preview when hosting is configured. Opening the HTML file directly using `file://` may not reliably load JSON; use a local HTTP server during development.
- The repository is currently private. GitHub Pages availability and visibility depend on the account and plan; confirm these before selecting a deployment setup or making anything public.

## External game content

Keep structured content separate from the page, likely as JSON files: historical and fictional newspaper items, events, scenarios and configuration. The browser would load this content as needed. The schema, content organization, validation and loading strategy remain to be designed.

Historical claims need references; simulated headlines and alternative events should be identifiable as game content. Check rights and attribution before distributing external material.

## Local saved games

The intended initial approach is to store the current game state in the player's browser, likely using `localStorage`. No server-side save or synchronization is planned for the initial version.

The save format should capture enough state to resume a campaign, such as the date or turn, relevant political and economic values, prior decisions, event flags and, if used, random generator state. The exact fields depend on the simulation design.

Points to address during implementation:

- Define when saving occurs, how a player resumes or starts a new game, and whether multiple save slots are useful.
- Version the save format and handle missing, outdated or invalid saves gracefully.
- Handle unavailable or full browser storage without silently losing progress; browser storage can be cleared or removed, and is tied to a browser and origin.
- Consider a user-initiated export/import of a save file for backups or moving between devices.
- Test save and reload, a fresh game, malformed data and storage failures.

These are design considerations; no persistence or deployment has been implemented.
