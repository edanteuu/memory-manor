/**
 * Tests for scheduling.ts — Due set computation
 * Property-based tests using fast-check for P4.
 */

import { describe, expect } from 'vitest';
import { it, fc } from '@fast-check/vitest';
import { dueSet, dueSetByRoom, isRoomDue } from '../scheduling';
import { createMastery } from '../mastery';
import type { Fact, Mastery } from '../types';

describe('scheduling.ts', () => {
  const TODAY = '2026-01-15';

  const createTestFact = (id: string, roomId: 'lobby' | 'library' | 'kitchen' = 'lobby'): Fact => ({
    id,
    prompt: `Prompt ${id}`,
    answer: `Answer ${id}`,
    roomId,
    createdAt: '2026-01-01T00:00:00.000Z',
  });

  describe('dueSet', () => {
    it('should return empty set for empty mastery', () => {
      const mastery = new Map<string, Mastery>();
      const due = dueSet(mastery, TODAY);
      expect(due.size).toBe(0);
    });

    it('should include facts with null lastReview', () => {
      const mastery = new Map<string, Mastery>();
      mastery.set('fact-1', createMastery('fact-1', TODAY));
      const due = dueSet(mastery, TODAY);
      expect(due.has('fact-1')).toBe(true);
    });

    it('should include facts with dueDate <= today', () => {
      const mastery = new Map<string, Mastery>();
      mastery.set('fact-1', {
        factId: 'fact-1',
        level: 1,
        correct: 1,
        missed: 0,
        lastReview: '2026-01-10',
        dueDate: '2026-01-14', // past due
      });
      const due = dueSet(mastery, TODAY);
      expect(due.has('fact-1')).toBe(true);
    });

    it('should exclude facts with dueDate > today', () => {
      const mastery = new Map<string, Mastery>();
      mastery.set('fact-1', {
        factId: 'fact-1',
        level: 1,
        correct: 1,
        missed: 0,
        lastReview: '2026-01-10',
        dueDate: '2026-01-20', // future
      });
      const due = dueSet(mastery, TODAY);
      expect(due.has('fact-1')).toBe(false);
    });

    // Property P4: dueSet exactness
    it.prop([
      fc.array(
        fc.record({
          factId: fc.string({ minLength: 1, maxLength: 20 }),
          level: fc.integer({ min: 0, max: 5 }),
          correct: fc.nat({ max: 10 }),
          missed: fc.nat({ max: 10 }),
          lastReview: fc.oneof(
            fc.constant(null),
            fc.date({ min: new Date('2026-01-01'), max: new Date('2026-01-20'), noInvalidDate: true })
              .map(d => d.toISOString().split('T')[0])
          ),
          dueDate: fc.date({ min: new Date('2026-01-01'), max: new Date('2026-01-30'), noInvalidDate: true })
            .map(d => d.toISOString().split('T')[0]),
        }),
        { minLength: 0, maxLength: 100 }
      ),
    ])(
      'should return exactly the facts with dueDate <= today',
      (masteryRecords) => {
        const mastery = new Map<string, Mastery>();
        const expectedDue = new Set<string>();
        
        for (const record of masteryRecords) {
          const m: Mastery = {
            factId: record.factId,
            level: record.level,
            correct: record.correct,
            missed: record.missed,
            lastReview: record.lastReview,
            dueDate: record.dueDate,
          };
          mastery.set(record.factId, m);
          
          // Manual due check
          if (m.lastReview === null || m.dueDate <= TODAY) {
            expectedDue.add(m.factId);
          }
        }
        
        const actualDue = dueSet(mastery, TODAY);
        expect(actualDue).toEqual(expectedDue);
      }
    );
  });

  describe('dueSetByRoom', () => {
    it('should group due facts by room', () => {
      const facts: Fact[] = [
        createTestFact('fact-1', 'lobby'),
        createTestFact('fact-2', 'library'),
        createTestFact('fact-3', 'lobby'),
      ];
      const mastery = new Map<string, Mastery>();
      mastery.set('fact-1', createMastery('fact-1', TODAY));
      mastery.set('fact-2', createMastery('fact-2', TODAY));
      mastery.set('fact-3', { ...createMastery('fact-3', TODAY), lastReview: '2026-01-10', dueDate: '2026-01-20' });
      
      const byRoom = dueSetByRoom(facts, mastery, TODAY);
      expect(byRoom.get('lobby')).toHaveLength(1); // only fact-1
      expect(byRoom.get('library')).toHaveLength(1); // fact-2
    });

    it('should return empty map for no due facts', () => {
      const facts: Fact[] = [createTestFact('fact-1')];
      const mastery = new Map<string, Mastery>();
      mastery.set('fact-1', { ...createMastery('fact-1', TODAY), lastReview: '2026-01-10', dueDate: '2026-01-20' });
      
      const byRoom = dueSetByRoom(facts, mastery, TODAY);
      expect(byRoom.size).toBe(0);
    });
  });

  describe('isRoomDue', () => {
    it('should return true if any fact in room is due', () => {
      const facts: Fact[] = [
        createTestFact('fact-1', 'lobby'),
        createTestFact('fact-2', 'lobby'),
      ];
      const mastery = new Map<string, Mastery>();
      mastery.set('fact-1', createMastery('fact-1', TODAY)); // due
      mastery.set('fact-2', { ...createMastery('fact-2', TODAY), lastReview: '2026-01-10', dueDate: '2026-01-20' }); // not due
      
      expect(isRoomDue('lobby', facts, mastery, TODAY)).toBe(true);
    });

    it('should return false if no facts in room are due', () => {
      const facts: Fact[] = [
        createTestFact('fact-1', 'lobby'),
        createTestFact('fact-2', 'lobby'),
      ];
      const mastery = new Map<string, Mastery>();
      mastery.set('fact-1', { ...createMastery('fact-1', TODAY), lastReview: '2026-01-10', dueDate: '2026-01-20' });
      mastery.set('fact-2', { ...createMastery('fact-2', TODAY), lastReview: '2026-01-10', dueDate: '2026-01-20' });
      
      expect(isRoomDue('lobby', facts, mastery, TODAY)).toBe(false);
    });

    it('should return false for empty room', () => {
      const facts: Fact[] = [];
      const mastery = new Map<string, Mastery>();
      expect(isRoomDue('lobby', facts, mastery, TODAY)).toBe(false);
    });
  });
});
