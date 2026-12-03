---
inclusion: always
---

# Memory Manor — tech steering

## Stack
- Vite + React + TypeScript (strict). Function components + hooks only.
- Plain CSS with custom properties in `src/styles/` — no CSS framework,
  no component library. The haunted look is hand-built so it stays coherent.
- Vitest for unit tests, fast-check for property-based tests.
- Persistence: localStorage behind a small typed store (`src/lib/store.ts`).
  No backend, no network calls at runtime, no API keys anywhere.
- Speech: Web Speech API (`speechSynthesis`) behind a feature check;
  the app must work identically with speech unavailable or muted.
- Deploy target: GitHub Pages (static). `vite.config.ts` base must stay
  relative (`./`) so the build works from any static path.

## Code rules
- Pure domain logic (scheduling, quiz generation, mastery) lives in
  `src/lib/` with no React imports, so it is property-testable.
- Every `src/lib/` module ships with tests in `src/lib/__tests__/`.
- No `any`. No non-null assertions except after an explicit guard.
- IDs are stable strings (`fact-<slug>`), never array indexes.
- Dates are ISO strings; scheduling math uses whole days in local time.
- Randomness goes through an injectable RNG so tests stay deterministic.

## Performance & size
- Keep the bundle lean: no image assets over 100 KB, prefer inline SVG/CSS.
- Animations use transform/opacity only and respect reduced motion.
