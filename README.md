# Memory Manor

**Turn anything you must memorize into a haunted house you can walk through.**

Memory Manor is a memory-palace learning app built for Kiroween 2026 (Costume Contest). It uses the ancient method of loci to transform facts into spatial memories within six haunted rooms. Ghosts quiz you, spaced repetition guides your study path, and mastery banishes the haunting.

## What It Is

### The Core Loop

1. **Add or import facts** — Each fact is a prompt-answer pair (e.g., "What is an AWS Region?" / "A geographic area with multiple isolated locations").
2. **Place facts in manor rooms** — Each fact becomes a haunted object in one of six rooms: Lobby, Library, Kitchen, Tower, Greenhouse, Crypt.
3. **Walk the manor** — Room by room, the ghost in each room quizzes you on its facts.
4. **Answer to progress** — Correct recalls exorcise ghosts (raise mastery); wrong recalls keep the haunting.
5. **Spaced repetition guides the walk** — Rooms are due for review on days 0, 1, 2, 4, 7, and 14 based on mastery level (0–5). Glowing doors show which rooms need a walk today.

### The Spooky System

- **Rooms** — Six spatial anchors (memory loci). Each room is a stage for facts grouped by topic.
- **Ghosts** — Quiz prompts. A ghost's visual state (clear, fading, or vanished) shows how well you know that room's facts.
- **Mastery Levels** — 0–5 scale. Each correct answer raises mastery; spaced intervals (0/1/2/4/7/14 days) determine when a fact is due for review.
- **Candle Streaks** — Visual progress bar showing consecutive successful walks and your session momentum.
- **Glowing Doors** — Rooms due today glow; dark doors mean "not yet due". Your cue for the next walk.

### Starter Deck

The app ships with **Cloud Basics**, an 18-fact deck covering AWS fundamentals (Regions, Availability Zones, elasticity, EC2, S3, RDS, Lambda, IAM, etc.). Each room has 3 facts. Fully playable from load.

## How to Play

### Add Facts
1. Open a room from the manor map.
2. Click "Add Fact" and enter a prompt and answer.
3. The fact lands in that room as a haunted object.

### Walk the Manor
1. Click "Start the Walk" (or a glowing door).
2. The ghost in each room will ask a 4-choice question.
3. Answer with your mouse or keyboard: **1–4** / **↑↓** to navigate, **Enter** to submit.
4. Correct answers raise mastery and slowly exorcise the ghost. Wrong answers keep the haunting.
5. Walk through all six rooms to complete a session. Candles increment on success; streaks reset on failure.

### Track Progress
- **Manor map** — See all six rooms and their ghost states at a glance.
- **Mastery badges** — Each fact shows a 0–5 level. Scroll the room view to see all facts and their progress.
- **Due highlight** — Glowing doors mean "review this room today" based on the spaced-repetition schedule.

## Tech Stack

**Vite + React + TypeScript (strict mode)**
- Pure domain logic in `src/lib/` (scheduling, mastery, quiz generation, localStorage store) with property-based tests.
- Presentational components in `src/components/` with keyboard-first interaction.

**Styling & Animation**
- Plain CSS with custom properties (`src/styles/tokens.css`, `src/styles/manor.css`, `src/styles/motion.css`).
- Animations use `transform` and `opacity` only; full reduced-motion support.
- Hand-built haunted aesthetic — no component library, no asset dependencies over 100 KB.

**Persistence**
- **localStorage only.** All learner data lives in `localStorage`; no backend, no network calls, no API keys.
- Full offline play after first load.

**Speech (Optional)**
- Web Speech API for ghost whispers (feature-detected; app works identically if unavailable or muted).

**Accessibility**
- Full keyboard play (1–4 / arrows for quiz, Tab for navigation).
- Visible focus states on all interactive elements.
- Reduced-motion toggle in settings.
- Text alternatives for all icon-only controls.
- WCAG 2.1 AA contrast and legibility.

## Get Started

### Prerequisites
- Node.js 18+ (npm or yarn)

### Install & Run
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. The starter deck is preloaded; reach a playable walk in under 30 seconds.

### Build & Deploy
```bash
npm run build
```
Outputs a static `dist/` folder ready for GitHub Pages. Base is relative (`./`), so builds work from any path.

```bash
npm run preview
```
Test the production build locally.

## Development

### Scripts
- **`npm run dev`** — Start Vite dev server with HMR.
- **`npm run build`** — TypeScript strict check + Vite production build.
- **`npm test`** — Run all tests (Vitest + fast-check property tests).
- **`npm run typecheck`** — TypeScript check only (no build).
- **`npm run lint`** — Oxlint static analysis.

### Testing
84 tests across 6 test files:
- **Domain logic** — Scheduling, mastery, quiz generation, store, streaks (property-based tests with fast-check).
- **Property tests** — Deterministic RNG seeding, round-trip export/import, spaced-repetition correctness.

```bash
npm test
npm run typecheck
npm run build  # Also runs typecheck
```

### Project Structure
```
src/
  lib/            # Domain logic (pure, no React)
    types.ts      # Fact, Room, Deck, Mastery, WalkSession types
    scheduling.ts # Spaced-repetition intervals + due calculation
    quiz.ts       # Question + distractor generation
    store.ts      # localStorage load/save + deck import/export
    decks.ts      # Built-in starter decks (Cloud Basics: 18 facts)
    mastery.ts    # Mastery level + history
    streaks.ts    # Streak tracking + candle progress
    __tests__/    # 84 tests (Vitest + fast-check)
  components/     # React UI
    App.tsx       # State machine (manor | room | walk | editor)
    App.css       # Layout + spooky styling
  styles/
    tokens.css    # Design tokens (palette, type, spacing)
    manor.css     # Room scenes + animations
    motion.css    # Flicker/float + reduced-motion overrides
  index.css       # Global styles
  main.tsx        # React entry point
vite.config.ts    # Build configuration
tsconfig.json     # TypeScript strict config
.kiro/            # Steering, specs, hooks, agents, MCP (committed)
package.json
```

## How Kiro Was Used

This project was developed with **Kiro CLI** using spec-driven development:

- **Specifications** — Authored EARS requirements, design, and task trackers under `.kiro/specs/`:
  - `memory-manor-core/` — Core architecture, data models, correctness properties, error handling.
  - `spaced-haunting/` — Mastery system, spaced-repetition intervals, streak tracking, candle progress.
  
- **Steering** — Stored in `.kiro/steering/`:
  - `product.md` — Product vision, core loop, spooky-must-enhance-function rule.
  - `tech.md` — Tech stack, code rules, performance & accessibility constraints.
  - `structure.md` — Directory layout, file conventions, naming rules.
  - `design-system.md` — Palette, typography, spacing, motion principles.

- **Hooks** — Git pre-commit hook (`quality.json`) runs deck validation and lint checks.

- **Custom Agent** — `ghost-quizmaster` generates fair quiz distractors and reviews walk questions for ambiguity.

- **MCP** — Server configuration under `.kiro/settings/mcp.json`.

- **Implementation** — Kiro implemented the full domain layer (`src/lib/`) with 84 tests, then the UI layer (`src/`) with property-based testing (fast-check), all validated against specs before each commit.

- **Property-based testing** — Vitest + fast-check with deterministic seeding; correctness properties include:
  - P1 (quiz): Answers always match fact content.
  - P2 (store): Export/import round-trip preserves all facts.
  - P3 (scheduling): Intervals are enforced; due date never precedes last review + interval.
  - P4 (mastery): Masteries are always 0–5; exorcised ghosts never re-haunt.
  - P5 (streaks): Candle counts are monotonic; resets happen only on walk failure.

## Starter Disclosure

This project was scaffolded from the Vite React + TypeScript template. The Cloud Basics deck contains 18 human-authored facts from AWS documentation; all other code is original.

## License

MIT
