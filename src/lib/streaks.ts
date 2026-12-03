/**
 * Memory Manor — Streak Tracking
 * 
 * Pure functions for daily walk streak logic:
 * - Consecutive day checking
 * - Streak advancement
 */

import type { StreakData } from './types';

/**
 * Check if date2 is exactly 1 calendar day after date1.
 * @param date1 ISO 8601 date string (YYYY-MM-DD)
 * @param date2 ISO 8601 date string (YYYY-MM-DD)
 * @returns true if date2 is the day after date1
 */
export function isConsecutiveDay(date1: string, date2: string): boolean {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  const nextDay = new Date(d1);
  nextDay.setDate(d1.getDate() + 1);
  return nextDay.toISOString().split('T')[0] === d2.toISOString().split('T')[0];
}

/**
 * Advance the streak based on walk date.
 * @param lastWalkDate ISO 8601 date of last walk, or null if first walk
 * @param today ISO 8601 date of today's walk (YYYY-MM-DD)
 * @returns Updated streak data
 */
export function advanceStreak(
  lastWalkDate: string | null,
  today: string
): StreakData {
  if (lastWalkDate === null) {
    // first walk ever
    return { streak: 1, lastWalkDate: today };
  }

  if (lastWalkDate === today) {
    // same day, no change
    return { streak: 1, lastWalkDate: today };
  }

  if (isConsecutiveDay(lastWalkDate, today)) {
    // consecutive day: increment streak
    return { streak: 1 + 1, lastWalkDate: today };
  }

  // gap: reset streak
  return { streak: 1, lastWalkDate: today };
}

/**
 * Advance streak with current streak value preserved.
 * @param currentStreak Current streak count
 * @param lastWalkDate ISO 8601 date of last walk, or null
 * @param today ISO 8601 date of today's walk (YYYY-MM-DD)
 * @returns Updated streak data
 */
export function advanceStreakWithCount(
  currentStreak: number,
  lastWalkDate: string | null,
  today: string
): StreakData {
  if (lastWalkDate === null) {
    return { streak: 1, lastWalkDate: today };
  }

  if (lastWalkDate === today) {
    // same day: keep current streak
    return { streak: currentStreak, lastWalkDate: today };
  }

  if (isConsecutiveDay(lastWalkDate, today)) {
    // consecutive: increment
    return { streak: currentStreak + 1, lastWalkDate: today };
  }

  // gap: reset
  return { streak: 1, lastWalkDate: today };
}
