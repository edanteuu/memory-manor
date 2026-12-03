/**
 * Memory Manor — Mastery Logic
 * 
 * Pure functions for spaced repetition mastery:
 * - Level advancement (0–5)
 * - Interval table: [0, 1, 2, 4, 7, 14] days
 * - Due date calculation
 * - Due checking
 */

import type { Mastery } from './types';

/**
 * Interval table: days until next review for each mastery level.
 * Level 0 (new): 0 days (due immediately)
 * Level 1: 1 day
 * Level 2: 2 days
 * Level 3: 4 days
 * Level 4: 7 days
 * Level 5 (exorcised): 14 days
 */
const INTERVALS = [0, 1, 2, 4, 7, 14];

/**
 * Advance or regress mastery level based on correctness.
 * @param level Current level (0–5)
 * @param correct Whether the answer was correct
 * @returns New level (bounded to 0–5)
 */
export function advanceLevel(level: number, correct: boolean): number {
  if (correct) {
    return Math.min(level + 1, 5);
  } else {
    return Math.max(level - 1, 0);
  }
}

/**
 * Get the interval in days for a given mastery level.
 * @param level Mastery level (0–5)
 * @returns Days until next review
 */
export function intervalForLevel(level: number): number {
  if (level < 0 || level > 5) {
    throw new Error(`Invalid level: ${level}. Must be 0–5.`);
  }
  return INTERVALS[level];
}

/**
 * Calculate the next due date for a fact.
 * @param today ISO 8601 date string (YYYY-MM-DD)
 * @param level Current mastery level
 * @returns ISO 8601 date string for next review
 */
export function nextDueDate(today: string, level: number): string {
  const interval = intervalForLevel(level);
  const date = new Date(today);
  date.setDate(date.getDate() + interval);
  return date.toISOString().split('T')[0]; // return YYYY-MM-DD
}

/**
 * Check if a fact is due for review.
 * @param mastery Mastery record for the fact
 * @param today ISO 8601 date string (YYYY-MM-DD)
 * @returns true if the fact is due for review
 */
export function isDue(mastery: Mastery, today: string): boolean {
  if (mastery.lastReview === null) {
    return true; // never reviewed
  }
  return mastery.dueDate <= today;
}

/**
 * Create initial mastery state for a new fact.
 * @param factId Fact ID
 * @param today ISO 8601 date string (YYYY-MM-DD)
 * @returns Initial mastery record
 */
export function createMastery(factId: string, today: string): Mastery {
  return {
    factId,
    level: 0,
    correct: 0,
    missed: 0,
    lastReview: null,
    dueDate: today, // new facts are due immediately
  };
}
