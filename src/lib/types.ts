/**
 * Memory Manor — Core Domain Types
 * 
 * Strict TypeScript types for facts, rooms, mastery, walks, and quizzes.
 * No `any` types; IDs are stable strings.
 */

// ============================================================================
// Core Fact & Room Types
// ============================================================================

export type RoomId = 'lobby' | 'library' | 'kitchen' | 'tower' | 'greenhouse' | 'crypt';

export interface Room {
  id: RoomId;
  name: string;
  description: string;
}

export interface Fact {
  id: string;              // stable ID: fact-<slug>
  prompt: string;          // question text
  answer: string;          // correct answer
  roomId: RoomId;          // which room this fact belongs to
  createdAt: string;       // ISO 8601 timestamp
}

// ============================================================================
// Mastery & Spaced Repetition Types
// ============================================================================

export interface Mastery {
  factId: string;
  level: number;           // 0–5 (0=new, 5=exorcised)
  correct: number;         // cumulative correct count
  missed: number;          // cumulative missed count
  lastReview: string | null; // ISO 8601 date (YYYY-MM-DD) or null
  dueDate: string;         // ISO 8601 date (YYYY-MM-DD)
}

// ============================================================================
// Quiz Types
// ============================================================================

export interface QuestionChoice {
  text: string;
  isCorrect: boolean;
}

export interface Question {
  factId: string;
  prompt: string;
  choices: QuestionChoice[]; // exactly 4: 1 correct + 3 distractors
}

// ============================================================================
// Walk Session Types
// ============================================================================

export interface WalkSession {
  roomOrder: RoomId[];      // order of rooms for this walk
  currentRoomIdx: number;   // index into roomOrder
  currentFactIdx: number;   // index into current room's facts
  correct: number;          // correct answers in this walk
  missed: number;           // missed answers in this walk
  exorcised: number;        // facts reaching level 5 in this walk
  startedAt: string;        // ISO 8601 timestamp
}

// ============================================================================
// Streak Tracking Types
// ============================================================================

export interface StreakData {
  streak: number;
  lastWalkDate: string | null; // ISO 8601 date (YYYY-MM-DD) or null
}

// ============================================================================
// Deck & Storage Types
// ============================================================================

export interface Deck {
  name: string;
  description: string;
  facts: Fact[];
  createdAt: string;        // ISO 8601 timestamp
}

export interface AppState {
  facts: Fact[];
  mastery: Map<string, Mastery>;
  streak: StreakData;
  settings: AppSettings;
}

export interface AppSettings {
  speechEnabled: boolean;
  reducedMotion: boolean;
}

// ============================================================================
// RNG Type (for deterministic testing)
// ============================================================================

export type RNG = () => number; // returns [0, 1)
