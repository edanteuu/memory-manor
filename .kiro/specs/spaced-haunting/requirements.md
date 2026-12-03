# Spec: spaced-haunting

## Introduction
Mastery and spaced repetition for Memory Manor: each fact carries a haunting
level that rises with correct recalls and falls with misses; intervals grow
with level; due facts make their rooms glow. This spec also defines the
property-based tests that guard the scheduling math.

## Requirements

### Requirement 1 — Mastery levels
**User Story:** As a learner, I want each fact's ghost to fade as I master
it, so I can see progress inside the manor.

#### Acceptance Criteria
1. WHEN a fact is created THEN the system SHALL set its level to 0 ("New")
   and mark it due immediately.
2. WHEN the learner recalls a fact correctly THEN the system SHALL raise its
   level by 1, up to a maximum of 5 ("Exorcised").
3. WHEN the learner misses a fact THEN the system SHALL lower its level by
   1, down to a minimum of 0.
4. WHEN a fact reaches level 5 THEN the system SHALL show its ghost as
   exorcised and its portrait at peace.

### Requirement 2 — Review intervals
**User Story:** As a learner, I want reviews to space out as I improve, so
walks stay short and retention stays high.

#### Acceptance Criteria
1. WHEN a fact's level changes THEN the system SHALL set its next due date
   using the interval table for the new level: L0 0d, L1 1d, L2 2d, L3 4d,
   L4 7d, L5 14d.
2. WHEN the current date reaches a fact's due date THEN the system SHALL
   include the fact in walks and light its room's due indicator.
3. WHEN a fact is not yet due THEN the system SHALL exclude it from default
   walks but include it in "walk everywhere".

### Requirement 3 — Streaks and session progress
**User Story:** As a learner, I want my candle streak to reward daily walks,
so I come back tomorrow.

#### Acceptance Criteria
1. WHEN the learner completes a walk on a new calendar day THEN the system
   SHALL extend the streak by 1 if yesterday had a completed walk, else
   reset the streak to 1.
2. WHEN a walk is in progress THEN the system SHALL show candle progress as
   answered questions over total walk questions.

## Correctness Properties (for property-based tests)
- P1: Level is always an integer in [0, 5] after any answer sequence.
- P2: Interval is non-decreasing in level (higher level never reviews sooner).
- P3: A correct answer never moves the due date earlier than a miss would.
- P4: Due set on a date equals exactly the facts whose due date is on or
  before that date.
- P5: Streak after walks on consecutive days equals the number of
  consecutive days walked.
