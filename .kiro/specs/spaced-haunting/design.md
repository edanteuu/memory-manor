# Design: spaced-haunting

## Overview

The spaced-haunting system extends Memory Manor with mastery tracking and spaced-repetition scheduling. Each fact has a mastery level (0–5) that changes with correct/incorrect recalls; intervals grow with mastery so due facts space out. Rooms with due facts glow, and a streak counter rewards consecutive daily walks. This design formalizes the scheduling math and properties that enable learners to build retention through spatial memory cues.

## Architecture

Memory Manor's spaced-haunting extension follows a **layered architecture** with clean separation:

1. **Mastery State Layer** (`src/lib/mastery.ts`): Pure domain logic for level advancement and interval calculation
2. **Due Set Logic** (`src/lib/scheduling.ts` extend): Build the set of facts due on any date
3. **Streak Tracking** (`src/lib/streaks.ts`): Track consecutive daily walks
4. **Quiz/Mastery Integration** (`src/lib/quiz.ts` extend): Wire quiz answers to mastery updates via scoreAnswer()
5. **App State** (`App.tsx` extend): Manage masteryMap, streakData, and dueToday computed state
6. **UI Components** (extend existing): Glow due rooms, display mastery levels, track streaks, show candle progress

**Data Flow**:
- App loads masteryMap + streakData from store on mount
- User answers quiz → handleAnswer() calls scoreAnswer() → updates masteryMap → recomputes dueToday
- Walk ends → handleEndWalk() calls advanceStreak() → updates streakData
- Components re-render with updated mastery levels and glow indicators

## Components and Interfaces

### Mastery State Layer (`src/lib/mastery.ts`)
Pure functions with no side effects or React imports:

**Key functions:**
- `advanceLevel(level: number, correct: boolean) → number`: Increment level on correct (max 5), decrement on incorrect (min 0)
- `intervalForLevel(level: number) → number`: Return days [0, 1, 2, 4, 7, 14] for levels [0–5]
- `nextDueDate(today: ISO8601, level: number) → ISO8601`: Add interval days to today, return new ISO date
- `isDue(mastery: Mastery, today: ISO8601) → boolean`: Check if mastery.lastReview is null or ≤ today

### Streak Tracking Layer (`src/lib/streaks.ts`)
Pure functions for consecutive day tracking:

**Key functions:**
- `advanceStreak(lastWalkDate: ISO8601 | null, today: ISO8601) → { streak: number; lastWalkDate: ISO8601 }`: Increment streak if today is immediately after lastWalkDate; else reset to 1
- `isConsecutiveDay(date1: ISO8601, date2: ISO8601) → boolean`: Check if date2 is exactly 1 day after date1

### Due Set Logic (`src/lib/scheduling.ts` extend)
Compute which facts are due on a given date:

**Key functions:**
- `dueSet(masteryMap: Map<factId, Mastery>, today: ISO8601) → Set<factId>`: Return all factIds where isDue(mastery, today) is true
- `dueSetByRoom(facts: Fact[], masteryMap: Map<factId, Mastery>, today: ISO8601) → Map<roomId, Fact[]>`: Group due facts by room for glowing rooms

### Quiz/Mastery Integration (`src/lib/quiz.ts` extend)
Score quiz answers and update mastery:

**Key function:**
- `scoreAnswer(mastery: Mastery, correct: boolean, today: ISO8601) → Mastery`:
  - Call advanceLevel() to update level
  - Set lastReview = today
  - Recompute dueDate via nextDueDate(today, newLevel)
  - Increment correct or missed count
  - Return updated Mastery

### App.tsx Extensions
Top-level state and callbacks:

**New state:**
- `masteryMap: Map<factId, Mastery>` — all mastery records, persisted to store
- `streakData: StreakData` — { streak, lastWalkDate }, persisted to store
- `dueToday: Set<factId>` — computed on mount and after each walk via dueSet()

**New callbacks:**
- `handleAnswer(factId, correct)` → scoreAnswer() → update masteryMap → save → recompute dueToday
- `handleEndWalk()` → advanceStreak() → update streakData → save

### UI Component Extensions
- **ManorMap.tsx**: Accept dueToday prop, glow rooms with any due facts
- **RoomView.tsx**: Accept masteryMap prop, display mastery level per fact (0–5 or "Exorcised")
- **WalkQuiz.tsx**: Accept onAnswer callback, call it after each quiz choice with (factId, correct)
- **ProgressBar.tsx**: Accept streak prop, display candle progress and streak count

## Data Models

### Mastery (new/extend)
```typescript
interface Mastery {
  factId: string;
  level: number;          // 0–5; 0 = "New", 5 = "Exorcised"
  correct: number;        // cumulative correct answers
  missed: number;         // cumulative misses
  lastReview: string | null; // ISO 8601 or null if never reviewed
  dueDate: string;        // ISO 8601; next review date
}
```

### StreakData (new)
```typescript
interface StreakData {
  streak: number;         // current consecutive day count
  lastWalkDate: string | null; // ISO 8601 of last completed walk
}
```

### StoredState (extend)
```typescript
interface StoredState {
  facts: Fact[];
  mastery: { [factId: string]: Mastery };
  streakData: StreakData;
  settings: { reducedMotion: boolean; speechEnabled: boolean };
  schemaVersion: number;
}
```

## Correctness Properties

### Property 1: Level Bounds
**Validates: Requirement 1.1, Requirement 1.2, Requirement 1.3**

After any sequence of answers, `level ∈ [0, 5]`.
- **Formal**: `∀ answers : advanceLevel(...correct) ∈ [0, 5]`
- **Test**: fast-check generates random answer sequences, verifies bounds hold

### Property 2: Non-Decreasing Intervals
**Validates: Requirement 2.1**

Interval is non-decreasing with mastery level.
- **Formal**: `intervalForLevel(n) ≤ intervalForLevel(n+1)` ∀ n ∈ [0, 4]`
- **Test**: Check intervals [0, 1, 2, 4, 7, 14] in increasing order

### Property 3: Correct ≥ Miss in Due Date
**Validates: Requirement 2.1**

A correct answer never schedules a review sooner than a miss would.
- **Formal**: `nextDueDate(correct) ≥ nextDueDate(miss)` for same starting mastery
- **Test**: For each level, compare due dates after correct vs. miss

### Property 4: Due Set Exactness
**Validates: Requirement 2.2**

The due set on a date equals exactly the facts whose dueDate ≤ today.
- **Formal**: `dueSet(today) = { f : mastery(f).dueDate ≤ today }`
- **Test**: Generate random mastery states, verify due set membership

### Property 5: Streak Continuity
**Validates: Requirement 3.1**

After walks on consecutive days, streak equals the consecutive day count.
- **Formal**: `streak([d, d+1, d+2, ...]) = count of consecutive days at end`
- **Test**: Generate walk date sequences, verify streak increment/reset

## Interval Table

| Level | Days Until Next Review |
|-------|------------------------|
| 0     | 0 (review immediately) |
| 1     | 1 day                  |
| 2     | 2 days                 |
| 3     | 4 days                 |
| 4     | 7 days                 |
| 5     | 14 days (exorcised)    |

## Error Handling

**Mastery Initialization**
- On new fact creation → initialize Mastery with level=0, correct=0, missed=0, lastReview=null, dueDate=today

**Corrupt Mastery Data**
- On load, if mastery.level ∉ [0, 5] → reset to level=0
- If mastery.dueDate is invalid ISO → reset to today
- Log warning to console

**Streak Data Restoration**
- On load, if streakData.lastWalkDate is null or more than 2 days ago → reset streak to 0

## Testing Strategy

**Unit Tests** (`src/lib/__tests__/`)
- **mastery.test.ts**: 
  - Property 1: advanceLevel produces level ∈ [0, 5] (100+ cases)
  - Property 2: intervals [0,1,2,4,7,14] (direct check)
  - Property 3: correct due ≥ miss due (100+ cases per level)
- **scheduling.test.ts**:
  - Property 4: dueSet exactness (100+ mastery states)
- **streaks.test.ts**:
  - Property 5: streak continuity (50+ date sequences)
- **integration.test.ts** (extend):
  - Full walk with score updates, verify mastery and due set changes
  - Streak advance across consecutive days

**Property-Based Tests** (fast-check)
- Use `fc.array(fc.boolean())` to generate answer sequences
- Use `fc.date()` to generate calendar dates
- Verify P1–P5 hold across 100+ randomized sequences

