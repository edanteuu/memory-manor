/**
 * Tests for quiz.ts — Question generation and answer scoring
 * Property-based tests using fast-check for P1.
 */

import { describe, expect } from 'vitest';
import { it, fc } from '@fast-check/vitest';
import { generateQuestion, scoreAnswer } from '../quiz';
import { createMastery } from '../mastery';
import type { Fact, RNG } from '../types';

describe('quiz.ts', () => {
  const TODAY = '2026-01-15';

  const createTestFact = (id: string, answer: string): Fact => ({
    id,
    prompt: `What is ${answer}?`,
    answer,
    roomId: 'lobby',
    createdAt: '2026-01-01T00:00:00.000Z',
  });

  // Deterministic seeded RNG for testing
  const createSeededRNG = (seed: number): RNG => {
    let state = seed;
    return () => {
      state = (state * 1103515245 + 12345) & 0x7fffffff;
      return state / 0x7fffffff;
    };
  };

  describe('generateQuestion', () => {
    it('should generate 4 choices', () => {
      const fact = createTestFact('fact-1', 'Answer A');
      const allAnswers = ['Answer A', 'Answer B', 'Answer C', 'Answer D'];
      const question = generateQuestion(fact, allAnswers, createSeededRNG(42));
      expect(question.choices).toHaveLength(4);
    });

    it('should have exactly 1 correct choice', () => {
      const fact = createTestFact('fact-1', 'Answer A');
      const allAnswers = ['Answer A', 'Answer B', 'Answer C', 'Answer D'];
      const question = generateQuestion(fact, allAnswers, createSeededRNG(42));
      const correctCount = question.choices.filter(c => c.isCorrect).length;
      expect(correctCount).toBe(1);
    });

    it('should have 3 distinct distractors', () => {
      const fact = createTestFact('fact-1', 'Answer A');
      const allAnswers = ['Answer A', 'Answer B', 'Answer C', 'Answer D'];
      const question = generateQuestion(fact, allAnswers, createSeededRNG(42));
      const distractors = question.choices.filter(c => !c.isCorrect).map(c => c.text);
      expect(distractors).toHaveLength(3);
      expect(new Set(distractors).size).toBe(3); // all distinct
    });

    it('should include the correct answer in choices', () => {
      const fact = createTestFact('fact-1', 'Answer A');
      const allAnswers = ['Answer A', 'Answer B', 'Answer C', 'Answer D'];
      const question = generateQuestion(fact, allAnswers, createSeededRNG(42));
      const correctChoice = question.choices.find(c => c.isCorrect);
      expect(correctChoice?.text).toBe('Answer A');
    });

    it('should shuffle choices (not always first)', () => {
      const fact = createTestFact('fact-1', 'Answer A');
      const allAnswers = ['Answer A', 'Answer B', 'Answer C', 'Answer D'];
      
      // Generate multiple questions with different seeds
      const positions = new Set<number>();
      for (let seed = 0; seed < 10; seed++) {
        const question = generateQuestion(fact, allAnswers, createSeededRNG(seed));
        const correctIdx = question.choices.findIndex(c => c.isCorrect);
        positions.add(correctIdx);
      }
      
      // Should have at least 2 different positions (randomness check)
      expect(positions.size).toBeGreaterThan(1);
    });

    it('should throw if not enough distractors', () => {
      const fact = createTestFact('fact-1', 'Answer A');
      const allAnswers = ['Answer A', 'Answer B']; // only 1 distractor
      expect(() => generateQuestion(fact, allAnswers, createSeededRNG(42))).toThrow();
    });

    // Property P1: 1 correct + 3 distinct distractors for 1000+ cases
    it.prop([
      fc.string({ minLength: 1, maxLength: 50 }),
      fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 10, maxLength: 50 }),
      fc.integer({ min: 0, max: 1000000 }),
    ])(
      'should always produce 1 correct + 3 distinct distractors',
      (correctAnswer, distractorPool, seed) => {
        // Ensure correct answer is in pool
        const allAnswers = [correctAnswer, ...distractorPool].slice(0, 20);
        
        // Need at least 4 distinct answers total
        if (new Set(allAnswers).size < 4) {
          return; // skip this case
        }
        
        const fact = createTestFact('fact-test', correctAnswer);
        const question = generateQuestion(fact, allAnswers, createSeededRNG(seed));
        
        // P1a: exactly 4 choices
        expect(question.choices).toHaveLength(4);
        
        // P1b: exactly 1 correct
        const correctChoices = question.choices.filter(c => c.isCorrect);
        expect(correctChoices).toHaveLength(1);
        expect(correctChoices[0].text).toBe(correctAnswer);
        
        // P1c: 3 distinct distractors
        const distractors = question.choices.filter(c => !c.isCorrect).map(c => c.text);
        expect(distractors).toHaveLength(3);
        expect(new Set(distractors).size).toBe(3);
        
        // P1d: no distractor equals correct answer
        for (const d of distractors) {
          expect(d).not.toBe(correctAnswer);
        }
      }
    );
  });

  describe('scoreAnswer', () => {
    it('should increment level on correct answer', () => {
      const mastery = createMastery('fact-1', TODAY);
      const updated = scoreAnswer(mastery, true, TODAY);
      expect(updated.level).toBe(1);
      expect(updated.correct).toBe(1);
      expect(updated.missed).toBe(0);
    });

    it('should decrement level on incorrect answer', () => {
      const mastery = { ...createMastery('fact-1', TODAY), level: 2 };
      const updated = scoreAnswer(mastery, false, TODAY);
      expect(updated.level).toBe(1);
      expect(updated.correct).toBe(0);
      expect(updated.missed).toBe(1);
    });

    it('should update lastReview and dueDate', () => {
      const mastery = createMastery('fact-1', TODAY);
      const updated = scoreAnswer(mastery, true, TODAY);
      expect(updated.lastReview).toBe(TODAY);
      expect(updated.dueDate).toBe('2026-01-16'); // level 1 -> +1 day
    });

    it('should cap level at 5', () => {
      const mastery = { ...createMastery('fact-1', TODAY), level: 5 };
      const updated = scoreAnswer(mastery, true, TODAY);
      expect(updated.level).toBe(5);
    });

    it('should floor level at 0', () => {
      const mastery = createMastery('fact-1', TODAY);
      const updated = scoreAnswer(mastery, false, TODAY);
      expect(updated.level).toBe(0);
    });

    // Property P3: correct answers yield later due dates
    it.prop([fc.integer({ min: 0, max: 4 })])(
      'should produce later due date after correct than after miss',
      (startLevel) => {
        const mastery = { ...createMastery('fact-test', TODAY), level: startLevel };
        const correctUpdate = scoreAnswer(mastery, true, TODAY);
        const missUpdate = scoreAnswer(mastery, false, TODAY);
        expect(correctUpdate.dueDate >= missUpdate.dueDate).toBe(true);
      }
    );
  });
});
