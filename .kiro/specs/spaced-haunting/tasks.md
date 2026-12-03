# Implementation Plan: spaced-haunting

## Overview

This plan breaks the spaced-haunting spec into 15 small, ordered, traceable implementation tasks organized in dependency layers: Mastery State (level, intervals, streaks) → Due Set Logic (compute due facts) → Quiz/Mastery Integration (score answers) → App State Extension (store and retrieve mastery) → UI Extensions (glow due rooms, show levels, track streaks) → Testing (property-based tests for P1–P5). Each task is 1–2 hours of focused work and includes clear acceptance criteria tied to requirements (Req 1–3) and correctness properties (P1–P5).

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": []
    }
  ]
}
```

**Wave 0 (Mastery Logic)**: Tasks 1.1, 1.2, 1.3 — Create mastery state, streak tracking, and type definitions

**Wave 1 (Due Set)**: Task 2.1 — Compute due facts per day [depends on Wave 0]

**Wave 2 (Quiz Integration)**: Task 3.1 — Wire quiz answers to mastery updates [depends on Wave 1]

**Wave 3 (App State)**: Tasks 4.1, 4.2 — Add mastery and streak state to App.tsx [depends on Wave 2]

**Wave 4 (UI Extension)**: Tasks 5.1, 5.2, 5.3, 5.4 — Glow due rooms, show levels, track streaks [depends on Wave 3]

**Wave 5 (Testing)**: Tasks 6.1, 6.2, 6.3, 6.4 — Property-based tests for P1–P5 [depends on Wave 4]

## Tasks

### Wave 0: Mastery Logic Layer

#### **1.1. Create src/lib/mastery.ts**
**Traceability**: Req 1, P1, P2, P3  
**Effort**: 1.5 hours

Implement pure mastery state functions:
- `advanceLevel(level: number, correct: boolean) → number`: Increment level on correct (max 5), decrement on incorrect (min 0)
- `intervalForLevel(level: number) → number`: Return days [0, 1, 2, 4, 7, 14] for levels [0–5]
- `nextDueDate(today: ISO8601, level: number) → ISO8601`: Add interval days to today in local time, return ISO string
- `isDue(mastery: Mastery, today: ISO8601) → boolean`: Check if lastReview is null or ≤ today

**Acceptance Criteria**:
- advanceLevel bounds: level ∈ [0, 5] after any input
- Intervals [0, 1, 2, 4, 7, 14] in increasing order
- nextDueDate respects local calendar days (no timezone confusion)
- isDue returns true for unreviewed or expired facts
- No compilation errors, strict TypeScript

#### **1.2. Create src/lib/streaks.ts**
**Traceability**: Req 3, P5  
**Effort**: 1 hour

Implement streak tracking:
- `advanceStreak(lastWalkDate: ISO8601 | null, today: ISO8601) → { streak: number; lastWalkDate: ISO8601 }`: 
  - If today is exactly 1 day after lastWalkDate, increment streak and return new lastWalkDate
  - Else reset streak to 1 and set lastWalkDate to today
- `isConsecutiveDay(date1: ISO8601, date2: ISO8601) → boolean`: Check if date2 is exactly 1 day after date1

**Acceptance Criteria**:
- Streak increments on consecutive days
- Streak resets on gap > 1 day
- lastWalkDate updates to today after each walk
- No timezone bugs (all dates in ISO 8601 local calendar)

#### **1.3. Extend src/lib/types.ts**
**Traceability**: Req 1, Req 3  
**Effort**: 0.5 hours

Add Mastery and StreakData interfaces to types.ts (or extend if already exists):
```typescript
interface Mastery {
  factId: string;
  level: number;          // 0–5
  correct: number;        // cumulative
  missed: number;         // cumulative
  lastReview: string | null; // ISO 8601
  dueDate: string;        // ISO 8601
}

interface StreakData {
  streak: number;
  lastWalkDate: string | null; // ISO 8601
}
```

**Acceptance Criteria**:
- Types exported and importable
- Compile without errors
- Mastery.level type enforced as number (can test bounds at runtime)

### Wave 1: Due Set Layer

#### **2.1. Create src/lib/scheduling.ts (extend existing)**
**Traceability**: Req 2, P4  
**Effort**: 1 hour

Add or extend due set logic (may already exist as isDue, expand it):
- `dueSet(masteryMap: Map<factId, Mastery>, today: ISO8601) → Set<factId>`: Return all factIds where isDue(mastery, today) is true
- `dueSetByRoom(facts: Fact[], masteryMap: Map<factId, Mastery>, today: ISO8601) → Map<roomId, Fact[]>`: Group due facts by room

**Acceptance Criteria**:
- dueSet returns correct set for mixed mastery states
- dueSetByRoom groups correctly
- Functions are pure (no side effects)
- Works with empty mastery map (all facts due)

### Wave 2: Quiz Integration Layer

#### **3.1. Create src/lib/quiz.ts scoreAnswer (extend existing)**
**Traceability**: Req 1, Req 4, P1, P3  
**Effort**: 1.5 hours

Extend quiz.ts (from core) with mastery scoring:
- `scoreAnswer(mastery: Mastery, correct: boolean, today: ISO8601) → Mastery`:
  - Call advanceLevel() to update level
  - Set lastReview = today
  - Recompute dueDate via nextDueDate(today, newLevel)
  - Increment correct or missed count
  - Return updated Mastery

**Acceptance Criteria**:
- Correct answers raise level, incorrect lower it
- Returned mastery has updated level, lastReview, dueDate
- Bounds preserved (level ∈ [0, 5])
- Round-trip tests verify correct > miss due date property (P3)

### Wave 3: App State Extension

#### **4.1. Extend App.tsx state for mastery**
**Traceability**: Req 1, Req 3  
**Effort**: 2 hours

Add state to App.tsx:
- `masteryMap: Map<factId, Mastery>` — load from store on mount
- `streakData: StreakData` — load from store, initialize with { streak: 0, lastWalkDate: null }
- `dueToday: Set<factId>` — computed on mount and after each walk

**Changes**:
- useEffect on mount: load masteryMap and streakData from store
- Add computeDueToday() helper: call dueSet(masteryMap, today)
- Pass masteryMap and dueToday to child components via props

**Acceptance Criteria**:
- App compiles and loads without errors
- masteryMap persists across page reloads
- streakData persists
- dueToday updates after store load

#### **4.2. Extend App.tsx callbacks for mastery updates**
**Traceability**: Req 1, Req 3  
**Effort**: 2 hours

Add callbacks to App.tsx:
- `handleAnswer(factId: string, correct: boolean)`:
  - Get current mastery for factId (create if missing)
  - Call scoreAnswer(mastery, correct, today)
  - Update masteryMap
  - Save to store
  - Recompute dueToday
  - Pass to WalkQuiz.tsx
- `handleEndWalk()`:
  - Call advanceStreak(streakData.lastWalkDate, today)
  - Update streakData
  - Save to store
  - Update streak display

**Acceptance Criteria**:
- handleAnswer fires when WalkQuiz emits choice
- Mastery updates and persists
- handleEndWalk increments streak on consecutive days
- dueToday reflects mastery changes

### Wave 4: UI Extension Layer

#### **5.1. Extend src/components/ManorMap.tsx — due indicators**
**Traceability**: Req 2, P4  
**Effort**: 1 hour

Update ManorMap to glow rooms with due facts:
- Add prop: `dueToday: Set<factId>`
- For each room, check if any of its facts are in dueToday
- If true, add CSS class (e.g., "due" or "glowing") to room card
- Apply glow animation in styles

**Acceptance Criteria**:
- Rooms with due facts have visible "glowing" appearance
- Rooms without due facts do not glow
- Glow updates after walk when dueToday changes
- Fully keyboard accessible (outline visible on focus)

#### **5.2. Extend src/components/RoomView.tsx — mastery level indicator**
**Traceability**: Req 1  
**Effort**: 1 hour

Update RoomView to show mastery levels:
- Add prop: `masteryMap: Map<factId, Mastery>`
- For each fact, display its level (0–5) or label ("New", "Learned", ..., "Exorcised")
- Render as small badge or icon next to fact prompt
- Level 5 facts show special visual (e.g., portrait at peace, dimmed)

**Acceptance Criteria**:
- Each fact shows its current mastery level
- Level 5 facts visually distinct (exorcised)
- Levels update after walk
- No layout shift when levels change

#### **5.3. Extend src/components/WalkQuiz.tsx — mastery updates**
**Traceability**: Req 4, Req 1  
**Effort**: 1.5 hours

Update WalkQuiz to call handleAnswer on each quiz choice:
- Add prop: `onAnswer(factId: string, correct: boolean)` callback
- After showing feedback, call onAnswer(currentFactId, correct)
- Pass handleAnswer from App as onAnswer prop
- Verify mastery is updated before advancing to next room

**Acceptance Criteria**:
- onAnswer fires when user selects correct/incorrect
- Mastery updates reflected in next room (via updated level display)
- Full walk completes with mastery tracking
- No race conditions (avoid calling onAnswer multiple times per choice)

#### **5.4. Extend src/components/ProgressBar.tsx — streak display**
**Traceability**: Req 3  
**Effort**: 0.5 hours

Update ProgressBar to display streak:
- Add prop: `streak: number`
- Render streak count near candles (e.g., "🔥 Streak: 5 days")
- Show in WalkQuiz after walk completion or in manor overview

**Acceptance Criteria**:
- Streak displays correctly during walk
- Streak updates after walk completes
- Accessible text alternative for streak indicator

### Wave 5: Testing Layer

#### **6.1. Create src/lib/__tests__/mastery.test.ts**
**Traceability**: Req 1, P1, P2, P3  
**Effort**: 1.5 hours

Property-based tests for mastery logic:
- **Property 1**: advanceLevel produces level ∈ [0, 5] after 100+ random answer sequences
- **Property 2**: intervalForLevel non-decreasing (direct check: [0,1,2,4,7,14])
- **Property 3**: nextDueDate(correct) ≥ nextDueDate(miss) for each level (100+ per level)
- Use fast-check: `fc.array(fc.boolean())` for answer sequences

**Acceptance Criteria**:
- P1 passes 100+ cases
- P2 passes directCheck
- P3 passes 100+ cases per level
- All tests deterministic (no flakes)

#### **6.2. Create src/lib/__tests__/scheduling.test.ts**
**Traceability**: Req 2, P4  
**Effort**: 1 hour

Property-based tests for due set logic:
- **Property 4**: dueSet exactness — for 100+ random mastery states, verify dueSet(today) = { f : lastReview(f) ≤ today }
- Use fast-check: generate random Mastery objects with varied lastReview dates

**Acceptance Criteria**:
- P4 passes 100+ randomized mastery states
- Edge cases: all due, none due, mixed

#### **6.3. Create src/lib/__tests__/streaks.test.ts**
**Traceability**: Req 3, P5  
**Effort**: 1 hour

Property-based tests for streak tracking:
- **Property 5**: After walks on consecutive days, streak = consecutive count. Generate 50+ date sequences (e.g., [day 1, day 2, day 3, gap, day 5]), verify streak resets/increments correctly
- Use fast-check: `fc.array(fc.date())` to generate date sequences, mock advanceStreak calls

**Acceptance Criteria**:
- P5 passes 50+ date sequences
- Streak increments on consecutive days
- Streak resets on gap

#### **6.4. Extend src/lib/__tests__/integration.test.ts**
**Traceability**: Req 1–3, P1–P5  
**Effort**: 2 hours

End-to-end integration tests for spaced-haunting:
- Full walk: start walk with due facts → answer each → mastery updates → streak advances
- Verify Req 1: mastery levels rise/fall correctly
- Verify Req 2: due indicators glow after mastery change
- Verify Req 3: streak increments on consecutive walks
- Verify P1–P5 hold end-to-end

**Acceptance Criteria**:
- Req 1–3 all pass end-to-end
- P1–P5 verified in full walk scenario
- No data loss or corruption after walk

---

## Notes

- **Small, focused tasks**: Each task is 0.5–2 hours, targeting one module or test suite.
- **Ordered execution**: Mastery Logic → Due Set → Quiz Integration → App State → UI → Testing enables smooth dependency flow.
- **Testable acceptance**: Each task has clear, verifiable acceptance criteria.
- **Property-driven design**: Tasks 6.1–6.4 use fast-check to verify formal correctness properties (P1–P5).
- **No implementation code yet**: This file defines *what* to build; implementation happens in a separate phase.

