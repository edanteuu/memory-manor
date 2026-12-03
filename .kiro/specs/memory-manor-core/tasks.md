# Implementation Plan: memory-manor-core

## Overview

This plan breaks the memory-manor-core spec into 19 small, ordered, traceable implementation tasks organized in dependency layers: Foundation (types, store, decks) → Domain Logic (quiz, scheduling) → UI Components (ManorMap, RoomView, FactEditor, WalkQuiz, ProgressBar) → State Machine (App.tsx wiring) → Styling (tokens, manor, motion) → Testing (unit, integration, property-based). Each task is 1–2 hours of focused work and includes clear acceptance criteria tied to requirements (Req 1–6) and correctness properties (P1–P3).

## Task Dependency Graph

**Foundation Layer (Wave 0)**: Tasks 1–3 (types, decks, store)

**Domain Logic Layer (Wave 1)**: Tasks 4–6 (quiz, scheduling, App skeleton)

**UI Components Layer (Wave 2)**: Tasks 7–11 (ManorMap, RoomView, FactEditor, WalkQuiz, ProgressBar)

**Integration Layer (Wave 3)**: Task 12 (App.tsx wiring)

**Styling & Accessibility (Wave 4)**: Tasks 13–15 (tokens, manor, motion)

**Testing Layer (Wave 5)**: Tasks 16–19 (types, quiz, store, integration)

## Tasks

---

### **1. Create src/lib/types.ts**
**Traceability**: Req 2  
**Effort**: 1 hour

Define core domain types with TypeScript interfaces: Fact (id, prompt, answer, roomId, createdAt), Room, Mastery (factId, correct, missed, lastReview), Deck, WalkSession (roomOrder, currentRoomIdx, currentFactIdx, correct, missed, exorcised), QuestionChoice, Question, RNG type. No `any` types; strict TypeScript.

**Acceptance Criteria**: All types exported, Fact.id is stable `fact-<slug>`, no compilation errors

---

### **2. Create src/lib/decks.ts**
**Traceability**: Req 3  
**Effort**: 1 hour

Define STARTER_DECK constant with 24–30 "Cloud Basics" facts distributed: Lobby (5), Library (4), Kitchen (4), Tower (4), Greenhouse (4), Crypt (4). Each fact has stable ID, prompt, answer, roomId (slug), createdAt (ISO).

**Acceptance Criteria**: Deck loads, facts assigned to valid rooms, IDs unique, total >= 24

---

### **3. Create src/lib/store.ts**
**Traceability**: Req 6, Req 3, P2  
**Effort**: 2 hours

Implement localStorage persistence: load() (read + validate, fallback to STARTER_DECK on corrupt), save(), importDeck(json), exportAll(), validateDeckSchema().

**Acceptance Criteria**: Fresh app loads STARTER_DECK, save/load round-trip preserves fields, corrupt JSON triggers fallback, import validates

---

### **4. Create src/lib/quiz.ts**
**Traceability**: Req 4, P1  
**Effort**: 1.5 hours

Implement generateQuestion(fact, allAnswers, rng) with P1 correctness: exactly 1 correct choice + 3 distinct distractors. Support injectable RNG.

**Acceptance Criteria**: 4 choices, exactly 1 correct, 3 distinct, no distractor equals correct, deterministic with seeded RNG

---

### **5. Create src/lib/scheduling.ts**
**Traceability**: Req 1  
**Effort**: 1 hour

Implement isDue(mastery, today) → boolean, nextReviewDate(mastery) → ISO string. Interval: 7 days if correct > missed, else 1 day.

**Acceptance Criteria**: isDue returns true for new/expired facts, nextReviewDate returns valid ISO string

---

### **6. Create App.tsx skeleton**
**Traceability**: Req 1–6  
**Effort**: 2 hours

Top-level screen state machine: Store.load() on mount, state (screen, facts[], mastery, settings, walkSession), callback handlers, render switch on screen state.

**Acceptance Criteria**: App compiles, callbacks fire, screen transitions work via console logs

---

### **7. Create src/components/ManorMap.tsx**
**Traceability**: Req 1  
**Effort**: 1.5 hours

Render six rooms with names, fact counts, due indicators (glow if any fact due), "Add haunting" if empty. Click/Tab+Enter room → onSelectRoom(roomId).

**Acceptance Criteria**: 6 rooms with correct counts, due indicator shows, click/keyboard select fires callback

---

### **8. Create src/components/RoomView.tsx**
**Traceability**: Req 2  
**Effort**: 1.5 hours

Display one room's facts with edit/delete/move/walk options. Room name, fact list (prompt + answer preview), buttons per fact, "Start Walk" button. Full keyboard navigation.

**Acceptance Criteria**: Fact list correct, callbacks fire, keyboard navigation works

---

### **9. Create src/components/FactEditor.tsx**
**Traceability**: Req 2  
**Effort**: 1 hour

Form to add/edit facts: Inputs for prompt (required), answer (required), room dropdown, Save/Cancel buttons. Validation shows inline error if either field empty.

**Acceptance Criteria**: Form accepts valid prompt+answer, rejects if empty, callbacks include all fields, keyboard works

---

### **10. Create src/components/WalkQuiz.tsx**
**Traceability**: Req 4, Req 5  
**Effort**: 2 hours

Room-by-room quiz: ghost prompts, four shuffled choices, speech (if enabled), keyboard play. Render room name, prompt, choices, ProgressBar, room counter. On choice: check correctness, show feedback (mint/red), advance or end after 1.5s.

**Acceptance Criteria**: 4 choices display, correct/incorrect works, feedback shows, speech enabled works, full keyboard play

---

### **11. Create src/components/ProgressBar.tsx**
**Traceability**: Req 4  
**Effort**: 0.5 hours

Visual progress: row of candles (filled/hollow), text "X correct, Y missed, Z ghosts exorcised". Text alternatives for icons.

**Acceptance Criteria**: Progress bar displays correct/missed/exorcised accurately

---

### **12. Wire all components into App.tsx**
**Traceability**: Req 1–5  
**Effort**: 2 hours

Connect child components via render switch (manor/room/walk/editor), implement all callbacks, ensure Store.save() after every fact/mastery change, test all transitions.

**Acceptance Criteria**: All screen transitions work, callbacks persist to localStorage, full user loop works

---

### **13. Create src/styles/tokens.css**
**Traceability**: —  
**Effort**: 1 hour

Define CSS custom properties: colors (spooky purple, ghostly white, mint green, pale red, grays), typography (serif, font-sizes), spacing (8px grid), shadows, borders, transitions.

**Acceptance Criteria**: CSS variables defined and importable, AA color contrast

---

### **14. Create src/styles/manor.css**
**Traceability**: —  
**Effort**: 1.5 hours

Layout: 6-room grid (2×3 or 3×2), room cards (name, count, due indicator, hover/focus), RoomView sidebar+main, FactEditor form, WalkQuiz center. Use tokens.css properties.

**Acceptance Criteria**: 6 rooms in readable grid, all components have clear layout, hover/focus visible

---

### **15. Create src/styles/motion.css**
**Traceability**: Req 5  
**Effort**: 1 hour

Animations (transform/opacity): candle flicker (0.8–1.0, 0.5s), ghost float (translateY, 2s), feedback pulse (scale, 0.4s). Media query `prefers-reduced-motion: reduce`: disable animations.

**Acceptance Criteria**: Animations play smoothly, reduced-motion disables all looping, no layout shifts

---

### **16. Create src/lib/__tests__/types.test.ts**
**Traceability**: —  
**Effort**: 0.5 hours

Unit tests: type safety, stable ID format (`fact-<slug>` pattern), required fields (Fact: id/prompt/answer/roomId/createdAt, Mastery: factId/correct/missed/lastReview).

**Acceptance Criteria**: All tests pass, types enforced at compile time

---

### **17. Create src/lib/__tests__/quiz.test.ts**
**Traceability**: Req 4, P1, P3  
**Effort**: 2 hours

Property-based tests: P1 (1000+ cases: 1 correct + 3 distinct), P3 (100+ CRUD: IDs unique). Use fast-check, deterministic RNG.

**Acceptance Criteria**: P1 holds for 1000+ questions, P3 holds for 100+ CRUD sequences, deterministic

---

### **18. Create src/lib/__tests__/store.test.ts**
**Traceability**: Req 6, Req 3, P2  
**Effort**: 1.5 hours

Tests: P2 (100+ cycles: export → import identical), corrupt storage (invalid JSON → fallback), save/load round-trip, schema validation. Use fast-check.

**Acceptance Criteria**: P2 holds for 100+ cycles, corrupt storage falls back gracefully, save/load perfect, validation works

---

### **19. Create src/lib/__tests__/integration.test.ts**
**Traceability**: Req 1–6, P1, P2, P3  
**Effort**: 2 hours

End-to-end integration: Req 1 (manor overview, 6 rooms), Req 2 (add/edit/delete/move facts), Req 3 (STARTER_DECK, export/import), Req 4 (walk quiz, 4 choices), Req 5 (keyboard, reduced-motion), Req 6 (persistence, fallback). Verify P1/P2/P3.

**Acceptance Criteria**: All 6 requirements have passing tests, P1/P2/P3 verified end-to-end, full walk works

---

## Notes

- **Small, focused tasks**: Each task is 0.5–2 hours of work, targeting one module, component, or test suite.
- **Ordered execution**: Foundation → Domain Logic → UI Components → Integration → Styling → Testing enables smooth dependency flow.
- **Testable acceptance**: Each task has clear, verifiable acceptance criteria.
- **Property-driven design**: Tasks 17–19 use fast-check to verify formal correctness properties (P1, P2, P3).
- **No implementation code yet**: This file defines *what* to build; implementation happens in a separate phase.
