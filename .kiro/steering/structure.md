---
inclusion: always
---

# Memory Manor — structure steering

```
src/
  lib/            pure domain logic (no React)
    types.ts      Fact, Room, Deck, Mastery, WalkSession types
    scheduling.ts spaced-repetition intervals + due calculation
    quiz.ts       question + distractor generation
    store.ts      localStorage load/save + deck import/export validation
    decks.ts      built-in starter decks
    __tests__/    Vitest + fast-check suites mirroring lib modules
  components/     presentational + interactive UI
    ManorMap.tsx  the six-room manor overview
    RoomView.tsx  one room: its facts, ghost, and walk entry
    WalkQuiz.tsx  the room-by-room recall walk
    FactEditor.tsx add / edit / place facts
    ProgressBar.tsx candles, streak, exorcised count
  styles/
    tokens.css    palette, type, spacing custom properties
    manor.css     layout + room scenes
    motion.css    flicker/float animations + reduced-motion overrides
  App.tsx         screen state machine: manor | room | walk | editor
scripts/
  validate-decks.mjs  deck JSON schema check used by the Kiro hook
.kiro/            steering, specs, hooks, agents, MCP settings (committed)
```

## Conventions
- One component per file; props typed with an exported interface.
- Screen state lives in `App.tsx`; domain state lives in the store.
- New features start as a spec under `.kiro/specs/<feature>/` before code.
- Deck JSON files live in `src/lib/decks.ts` as typed constants; external
  deck files are validated by `scripts/validate-decks.mjs` before import.
