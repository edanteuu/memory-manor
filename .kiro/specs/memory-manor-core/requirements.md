# Spec: memory-manor-core

## Introduction
The core Memory Manor experience: a six-room manor where learners place facts
as haunted objects, then walk room to room answering ghost prompts. This spec
covers rooms, facts, decks, the walk quiz, and persistence. Scheduling and
mastery progression live in the `spaced-haunting` spec.

## Requirements

### Requirement 1 — Manor overview
**User Story:** As a learner, I want to see my whole manor at a glance, so I
know where my facts live and where to walk next.

#### Acceptance Criteria
1. WHEN the app loads THEN the system SHALL show six rooms: Lobby, Library,
   Kitchen, Tower, Greenhouse, and Crypt, each with its name, fact count, and
   mastery summary.
2. WHEN a room contains at least one due fact THEN the system SHALL mark the
   room with a candle-glow "due" indicator.
3. WHEN a room contains no facts THEN the system SHALL show an "Add a
   haunting" invitation for that room.
4. WHEN the learner selects a room THEN the system SHALL open that room's view.

### Requirement 2 — Facts and placement
**User Story:** As a learner, I want to add my own facts and place each one in
a room, so the place itself helps me remember.

#### Acceptance Criteria
1. WHEN the learner submits a prompt, an answer, and a room THEN the system
   SHALL store the fact in that room with a stable unique ID.
2. WHEN prompt or answer is empty THEN the system SHALL reject the fact and
   explain what is missing.
3. WHEN the learner edits or deletes a fact THEN the system SHALL apply the
   change immediately and persist it.
4. WHEN the learner moves a fact to another room THEN the system SHALL keep
   its mastery history.

### Requirement 3 — Starter decks and import/export
**User Story:** As a new learner, I want a ready-made deck and a way to bring
my own, so I can start walking in under a minute.

#### Acceptance Criteria
1. WHEN the app runs for the first time THEN the system SHALL preload the
   "Cloud Basics" starter deck across the six rooms.
2. WHEN the learner imports a deck JSON file THEN the system SHALL validate
   it against the deck schema and either add all facts or reject the file
   with a specific error.
3. WHEN the learner exports THEN the system SHALL download all facts and
   mastery as one JSON file that re-imports losslessly.

### Requirement 4 — The walk
**User Story:** As a learner, I want to walk room by room while ghosts quiz
me, so recall happens inside the place I built.

#### Acceptance Criteria
1. WHEN the learner starts a walk THEN the system SHALL visit rooms in a
   fixed manor order, skipping rooms with no due facts unless the learner
   chose "walk everywhere".
2. WHEN a ghost asks a question THEN the system SHALL show the fact prompt
   with four answer choices: the correct answer plus three distractors drawn
   from other facts' answers, shuffled.
3. WHEN the learner answers correctly THEN the system SHALL show mint
   feedback, advance the candle progress, and record a correct recall.
4. WHEN the learner answers incorrectly THEN the system SHALL show the
   correct answer with its room anchor and record a missed recall.
5. WHEN the walk ends THEN the system SHALL show a summary: rooms visited,
   correct count, missed count, and ghosts exorcised this walk.
6. WHEN speech is enabled and available THEN the system SHALL read each
   prompt aloud; WHEN speech is unavailable THEN the walk SHALL behave
   identically without it.

### Requirement 5 — Keyboard and motion access
**User Story:** As a keyboard or motion-sensitive learner, I want the full
walk without a mouse and without looping animation.

#### Acceptance Criteria
1. WHEN the learner uses Tab/Enter/arrow keys THEN the system SHALL allow
   completing a full walk, including answering, by keyboard alone.
2. WHEN reduced motion is on (system preference or in-app toggle) THEN the
   system SHALL disable looping animations while keeping all state changes.

### Requirement 6 — Persistence
**User Story:** As a learner, I want my manor to survive reloads, so my
hauntings accumulate.

#### Acceptance Criteria
1. WHEN any fact or mastery change occurs THEN the system SHALL persist it
   to localStorage before the next render completes.
2. WHEN stored data is missing or corrupt THEN the system SHALL fall back to
   the starter deck without crashing and tell the learner what happened.

## Correctness Properties (for property-based tests)
- P1: Every generated question contains exactly one correct choice and three
  distinct distractors, none equal to the correct answer.
- P2: Export followed by import yields the same facts and mastery.
- P3: Fact IDs remain unique after any sequence of add/edit/move/delete.
