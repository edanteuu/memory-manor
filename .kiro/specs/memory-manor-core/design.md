# Design: memory-manor-core

## Overview

Memory Manor is a single-page React application built with Vite and TypeScript. The app separates pure domain logic (non-React) from presentational components, with localStorage as the only persistence layer. The core loop is: add facts → place in rooms → walk room by room answering quizzes → spaced-rep scheduling determines what's due next.

## Architecture

Memory Manor follows a **layered architecture** with clean separation of concerns:

1. **Foundation Layer** (`src/lib/`): Pure domain logic (types, store, quiz generation, scheduling) with no React imports, enabling property-based testing.
2. **UI Layer** (`src/components/`): React presentational components that render domain state and emit callbacks.
3. **State Machine** (`App.tsx`): Top-level screen router and callback handler that orchestrates the data flow.
4. **Persistence** (`localStorage`): All learner data persists to `localStorage['manor-core']` with corrupt-storage fallback to STARTER_DECK.
5. **Styling** (`src/styles/`): Design tokens, layout, and animations using plain CSS with custom properties and reduced-motion support.

**Data Flow**:
- App loads initial state from Store → passes facts/mastery to child components
- User actions emit callbacks (e.g., handleSaveFact) → App updates state → Store persists → components re-render
- Walk quiz generates Question via quiz.ts → ProgressBar visualizes progress → onAnswer updates mastery

## Components and Interfaces

### Top-Level Component: App.tsx
- **State**: screen, selectedRoomId, facts[], mastery Map, settings, walkSession, editingFact
- **Render**: Switch on screen state to conditionally render ManorMap | RoomView | WalkQuiz | FactEditor
- **Lifecycle**: useEffect on mount calls Store.load(), populates state
- **Callbacks**: handleSelectRoom, handleEditFact, handleSaveFact, handleDeleteFact, handleMoveFact, handleStartWalk, handleAnswer, handleEndWalk
- **Key Invariant**: Store.save() after every fact/mastery mutation

### Presentational Components

**ManorMap.tsx** (Requirement 1)
- Props: facts[], mastery, onSelectRoom
- Render: Six rooms (Lobby, Library, Kitchen, Tower, Greenhouse, Crypt) with name, fact count, due indicator (glow if any fact is due), "Add haunting" prompt if empty
- Interaction: Click/Tab+Enter room → onSelectRoom(roomId)

**RoomView.tsx** (Requirement 2)
- Props: roomId, facts[] (filtered), mastery, onEdit, onDelete, onMove, onWalk
- Render: Room name, fact list (prompt + answer preview), edit/delete/move buttons per fact, "Start Walk" button
- Interaction: Edit → onEdit(fact), Delete → confirm → onDelete(factId), Move → picker → onMove(factId, newRoomId), Walk → onWalk()

**FactEditor.tsx** (Requirement 2)
- Props: fact (optional), roomId, onSave, onCancel
- State: prompt, answer, selectedRoomId
- Render: Input (prompt), Input (answer), Dropdown (room), Save/Cancel buttons
- Validation: Both fields required; inline error if missing
- Interaction: Save → onSave(newFact with stable ID), Cancel → onCancel()

**WalkQuiz.tsx** (Requirement 4, 5)
- Props: walkSession, facts Map, mastery, onAnswer, onEnd
- State: currentQuestion, selectedChoiceIdx, showFeedback
- Render: Room name, ghost prompt, four shuffled choices, ProgressBar, room counter
- Speech: If enabled and available, speak prompt aloud on mount
- Interaction: Click/Arrow+Enter choice → check correctness → show feedback (mint/red) → emit onAnswer(factId, correct) → after 1.5s, advance to next room or emit onEnd()
- Keyboard: Tab/Arrow to navigate, Enter to select

**ProgressBar.tsx** (helper for WalkQuiz)
- Props: correct, missed, exorcised
- Render: Row of candles (filled/hollow), text "X correct, Y missed, Z ghosts exorcised"

## Data Models

### Fact
```typescript
interface Fact {
  id: string;        // "fact-<slug>" (stable, deterministic)
  prompt: string;    // question/cue
  answer: string;    // correct answer
  roomId: string;    // e.g., "lobby", "library", ...
  createdAt: string; // ISO 8601
}
```

### Mastery
```typescript
interface Mastery {
  factId: string;
  correct: number;    // cumulative
  missed: number;     // cumulative
  lastReview: string; // ISO 8601, null if never reviewed
}
```

### WalkSession
```typescript
interface WalkSession {
  roomOrder: string[];     // e.g., ["lobby", "library", ...]
  currentRoomIdx: number;
  currentFactIdx: number;  // within that room
  correct: number;         // this walk
  missed: number;          // this walk
  exorcised: number;       // fully learned in this walk
}
```

### Question
```typescript
interface Question {
  prompt: string;
  choices: QuestionChoice[];
}

interface QuestionChoice {
  text: string;
  isCorrect: boolean;
}
```

### StoredState (localStorage schema)
```typescript
interface StoredState {
  facts: Fact[];
  mastery: { [factId: string]: Mastery };
  settings: { reducedMotion: boolean; speechEnabled: boolean };
  schemaVersion: number;
}
```

## Correctness Properties

## Property 1: Question Generation Correctness
For any Fact and set of answer strings, generateQuestion() produces exactly 1 correct choice and 3 distinct distractors, with no distractor equal to the correct answer.
- Formally: `|{c : c.isCorrect}| === 1` ∧ `|{c : !c.isCorrect}| === 3` ∧ all choices distinct
- Tested in: src/lib/__tests__/quiz.test.ts (1000+ test cases with fast-check)

## Property 2: Export/Import Round-Trip Preservation
For any facts and mastery state, exportAll() followed by importDeck() produces identical facts and mastery.
- Formally: `import(export(facts, mastery)) ≡ (facts, mastery)`
- Tested in: src/lib/__tests__/store.test.ts (100+ cycles with fast-check)

## Property 3: Fact ID Uniqueness and Stability
Fact IDs are stable (same prompt+answer → same ID) and unique across any sequence of add/edit/move/delete operations.
- Formally: `∀ facts : unique(facts.map(f => f.id))` ∧ `hash(prompt, answer) → id (deterministic)`
- Tested in: src/lib/__tests__/quiz.test.ts (100+ CRUD sequences)

## Error Handling

**Corrupt Storage**
- On load, if localStorage JSON parse fails or required keys missing → preload STARTER_DECK, log console message, show no visual error (silent fallback).

**Invalid Deck Import**
- If imported deck JSON missing "facts" or "name" fields → importDeck returns `{ error: string }`, user sees validation error, state unchanged.

**Form Validation**
- If prompt or answer empty on save → show inline error, disable save button, focus first empty field.

## Testing Strategy

**Unit Tests** (`src/lib/__tests__/`)
- **types.test.ts**: Type safety, stable ID generation (fact-<slug> pattern)
- **quiz.test.ts**: Property 1 (1 correct + 3 distinct distractors), Property 3 (ID uniqueness), question determinism with seeded RNG
- **store.test.ts**: Property 2 (export/import round-trip), corrupt storage fallback, schema validation
- **integration.test.ts**: All 6 requirements + Properties 1/2/3 end-to-end

**Property-Based Tests** (fast-check)
- Property 1: For any fact set and answer combinations, generated questions satisfy Property 1 (1000+ test cases)
- Property 2: For any fact/mastery sequences, export/import round-trip holds (100+ cycles)
- Property 3: For any CRUD sequences, fact IDs stay unique and deterministic (100+ sequences)

---

## Implementation Phases

1. **Foundation** (types, store, decks): Enable core persistence and data types
2. **Domain Logic** (quiz, scheduling): Enable quiz generation and spaced-rep logic
3. **UI Components** (ManorMap, RoomView, FactEditor, WalkQuiz, ProgressBar): Build presentational layer
4. **State Machine** (App.tsx wiring): Connect all components via callbacks
5. **Styling** (tokens, manor, motion): Apply design system and animations
6. **Testing** (types, quiz, store, integration tests with fast-check): Verify all properties and requirements
