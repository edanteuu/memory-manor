/**
 * Tests for types.ts — Type safety and structure validation
 */

import { describe, it, expect } from 'vitest';
import type { Fact, Mastery, Question, RoomId, StreakData } from '../types';

describe('types.ts', () => {
  describe('Fact', () => {
    it('should have stable ID format', () => {
      const fact: Fact = {
        id: 'fact-aws-region',
        prompt: 'What is an AWS Region?',
        answer: 'A geographic area',
        roomId: 'lobby',
        createdAt: '2026-01-15T00:00:00.000Z',
      };
      expect(fact.id).toMatch(/^fact-[a-z0-9-]+$/);
    });

    it('should require all fields', () => {
      const fact: Fact = {
        id: 'fact-test',
        prompt: 'Test prompt',
        answer: 'Test answer',
        roomId: 'lobby',
        createdAt: new Date().toISOString(),
      };
      expect(fact.id).toBeDefined();
      expect(fact.prompt).toBeDefined();
      expect(fact.answer).toBeDefined();
      expect(fact.roomId).toBeDefined();
      expect(fact.createdAt).toBeDefined();
    });
  });

  describe('Mastery', () => {
    it('should have required fields', () => {
      const mastery: Mastery = {
        factId: 'fact-test',
        level: 0,
        correct: 0,
        missed: 0,
        lastReview: null,
        dueDate: '2026-01-15',
      };
      expect(mastery.factId).toBeDefined();
      expect(mastery.level).toBeGreaterThanOrEqual(0);
      expect(mastery.level).toBeLessThanOrEqual(5);
      expect(mastery.correct).toBeGreaterThanOrEqual(0);
      expect(mastery.missed).toBeGreaterThanOrEqual(0);
    });

    it('should allow null lastReview', () => {
      const mastery: Mastery = {
        factId: 'fact-test',
        level: 0,
        correct: 0,
        missed: 0,
        lastReview: null,
        dueDate: '2026-01-15',
      };
      expect(mastery.lastReview).toBeNull();
    });
  });

  describe('Question', () => {
    it('should have exactly 4 choices', () => {
      const question: Question = {
        factId: 'fact-test',
        prompt: 'Test?',
        choices: [
          { text: 'A', isCorrect: true },
          { text: 'B', isCorrect: false },
          { text: 'C', isCorrect: false },
          { text: 'D', isCorrect: false },
        ],
      };
      expect(question.choices).toHaveLength(4);
    });

    it('should have exactly 1 correct choice', () => {
      const question: Question = {
        factId: 'fact-test',
        prompt: 'Test?',
        choices: [
          { text: 'A', isCorrect: false },
          { text: 'B', isCorrect: true },
          { text: 'C', isCorrect: false },
          { text: 'D', isCorrect: false },
        ],
      };
      const correctCount = question.choices.filter(c => c.isCorrect).length;
      expect(correctCount).toBe(1);
    });
  });

  describe('RoomId', () => {
    it('should accept valid room IDs', () => {
      const rooms: RoomId[] = ['lobby', 'library', 'kitchen', 'tower', 'greenhouse', 'crypt'];
      expect(rooms).toHaveLength(6);
    });
  });

  describe('StreakData', () => {
    it('should have required fields', () => {
      const streak: StreakData = {
        streak: 5,
        lastWalkDate: '2026-01-15',
      };
      expect(streak.streak).toBeGreaterThanOrEqual(0);
      expect(streak.lastWalkDate).toBeDefined();
    });

    it('should allow null lastWalkDate', () => {
      const streak: StreakData = {
        streak: 0,
        lastWalkDate: null,
      };
      expect(streak.lastWalkDate).toBeNull();
    });
  });
});
