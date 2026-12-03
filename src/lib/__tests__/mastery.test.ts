/**
 * Tests for mastery.ts — Spaced repetition logic
 * Property-based tests using fast-check for P1, P2, P3.
 */

import { describe, expect } from 'vitest';
import { it, fc } from '@fast-check/vitest';
import {
  advanceLevel,
  intervalForLevel,
  nextDueDate,
  isDue,
  createMastery,
} from '../mastery';
import type { Mastery } from '../types';

describe('mastery.ts', () => {
  describe('advanceLevel', () => {
    it('should increment level on correct answer', () => {
      expect(advanceLevel(0, true)).toBe(1);
      expect(advanceLevel(3, true)).toBe(4);
    });

    it('should decrement level on incorrect answer', () => {
      expect(advanceLevel(3, false)).toBe(2);
      expect(advanceLevel(1, false)).toBe(0);
    });

    it('should cap level at 5', () => {
      expect(advanceLevel(5, true)).toBe(5);
    });

    it('should floor level at 0', () => {
      expect(advanceLevel(0, false)).toBe(0);
    });

    // Property P1: level bounds [0, 5] after any answer sequence
    it.prop([fc.array(fc.boolean(), { minLength: 1, maxLength: 100 })])(
      'should keep level in bounds [0, 5] for any answer sequence',
      (answers) => {
        let level = 0;
        for (const correct of answers) {
          level = advanceLevel(level, correct);
          expect(level).toBeGreaterThanOrEqual(0);
          expect(level).toBeLessThanOrEqual(5);
        }
      }
    );
  });

  describe('intervalForLevel', () => {
    it('should return correct intervals', () => {
      expect(intervalForLevel(0)).toBe(0);
      expect(intervalForLevel(1)).toBe(1);
      expect(intervalForLevel(2)).toBe(2);
      expect(intervalForLevel(3)).toBe(4);
      expect(intervalForLevel(4)).toBe(7);
      expect(intervalForLevel(5)).toBe(14);
    });

    it('should throw on invalid level', () => {
      expect(() => intervalForLevel(-1)).toThrow();
      expect(() => intervalForLevel(6)).toThrow();
    });

    // Property P2: intervals non-decreasing
    it('should have non-decreasing intervals', () => {
      const intervals = [0, 1, 2, 3, 4, 5].map(intervalForLevel);
      for (let i = 1; i < intervals.length; i++) {
        expect(intervals[i]).toBeGreaterThanOrEqual(intervals[i - 1]);
      }
    });
  });

  describe('nextDueDate', () => {
    it('should add interval days to today', () => {
      expect(nextDueDate('2026-01-15', 0)).toBe('2026-01-15'); // +0 days
      expect(nextDueDate('2026-01-15', 1)).toBe('2026-01-16'); // +1 day
      expect(nextDueDate('2026-01-15', 2)).toBe('2026-01-17'); // +2 days
      expect(nextDueDate('2026-01-15', 3)).toBe('2026-01-19'); // +4 days
      expect(nextDueDate('2026-01-15', 4)).toBe('2026-01-22'); // +7 days
      expect(nextDueDate('2026-01-15', 5)).toBe('2026-01-29'); // +14 days
    });

    it('should handle month boundaries', () => {
      expect(nextDueDate('2026-01-30', 2)).toBe('2026-02-01'); // +2 days
      expect(nextDueDate('2026-12-30', 3)).toBe('2027-01-03'); // +4 days
    });

    // Property P3: correct answers yield later due dates than misses
    it.prop([fc.integer({ min: 0, max: 4 })])(
      'should produce later due date after correct than after miss',
      (startLevel) => {
        const today = '2026-01-15';
        const correctLevel = advanceLevel(startLevel, true);
        const missLevel = advanceLevel(startLevel, false);
        const correctDue = nextDueDate(today, correctLevel);
        const missDue = nextDueDate(today, missLevel);
        expect(correctDue >= missDue).toBe(true);
      }
    );
  });

  describe('isDue', () => {
    it('should return true for never-reviewed facts', () => {
      const mastery: Mastery = {
        factId: 'fact-test',
        level: 0,
        correct: 0,
        missed: 0,
        lastReview: null,
        dueDate: '2026-01-15',
      };
      expect(isDue(mastery, '2026-01-15')).toBe(true);
    });

    it('should return true when dueDate <= today', () => {
      const mastery: Mastery = {
        factId: 'fact-test',
        level: 1,
        correct: 1,
        missed: 0,
        lastReview: '2026-01-10',
        dueDate: '2026-01-15',
      };
      expect(isDue(mastery, '2026-01-15')).toBe(true);
      expect(isDue(mastery, '2026-01-16')).toBe(true);
    });

    it('should return false when dueDate > today', () => {
      const mastery: Mastery = {
        factId: 'fact-test',
        level: 1,
        correct: 1,
        missed: 0,
        lastReview: '2026-01-10',
        dueDate: '2026-01-20',
      };
      expect(isDue(mastery, '2026-01-15')).toBe(false);
    });
  });

  describe('createMastery', () => {
    it('should create initial mastery state', () => {
      const mastery = createMastery('fact-test', '2026-01-15');
      expect(mastery.factId).toBe('fact-test');
      expect(mastery.level).toBe(0);
      expect(mastery.correct).toBe(0);
      expect(mastery.missed).toBe(0);
      expect(mastery.lastReview).toBeNull();
      expect(mastery.dueDate).toBe('2026-01-15');
    });
  });
});
