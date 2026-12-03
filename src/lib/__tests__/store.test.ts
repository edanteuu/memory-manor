/**
 * Tests for store.ts — localStorage persistence and import/export
 * Coverage: corrupt-storage fallback, save/load round-trip, import validation,
 * export/import round-trip property test with fast-check.
 */

import { describe, expect, beforeEach, vi } from 'vitest';
import { it, fc } from '@fast-check/vitest';
import {
  loadFacts,
  saveFacts,
  loadMastery,
  saveMastery,
  loadStreak,
  saveStreak,
  loadSettings,
  saveSettings,
  importDeck,
  exportDeck,
  initializeMastery,
} from '../store';
import type { Fact, Mastery, StreakData, AppSettings, Deck } from '../types';
import { STARTER_DECK } from '../decks';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

describe('store.ts', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  describe('loadFacts', () => {
    it('should return STARTER_DECK when localStorage is empty', () => {
      const facts = loadFacts();
      expect(facts).toEqual(STARTER_DECK.facts);
    });

    it('should load valid facts from localStorage', () => {
      const mockFacts: Fact[] = [
        {
          id: 'fact-test',
          prompt: 'Test prompt',
          answer: 'Test answer',
          roomId: 'library',
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      ];
      localStorage.setItem('memory-manor:facts', JSON.stringify(mockFacts));
      
      const loaded = loadFacts();
      expect(loaded).toEqual(mockFacts);
    });

    it('should fallback to STARTER_DECK on corrupt JSON', () => {
      localStorage.setItem('memory-manor:facts', 'not-valid-json{');
      
      const facts = loadFacts();
      expect(facts).toEqual(STARTER_DECK.facts);
    });

    it('should fallback to STARTER_DECK on invalid fact schema', () => {
      const invalid = [{ id: 'test', prompt: 'missing answer field' }];
      localStorage.setItem('memory-manor:facts', JSON.stringify(invalid));
      
      const facts = loadFacts();
      expect(facts).toEqual(STARTER_DECK.facts);
    });
  });

  describe('saveFacts and loadFacts round-trip', () => {
    it('should save and load facts correctly', () => {
      const mockFacts: Fact[] = [
        {
          id: 'fact-1',
          prompt: 'What is TypeScript?',
          answer: 'A typed superset of JavaScript',
          roomId: 'library',
          createdAt: '2024-01-01T00:00:00.000Z',
        },
        {
          id: 'fact-2',
          prompt: 'What is Vite?',
          answer: 'A build tool',
          roomId: 'tower',
          createdAt: '2024-01-02T00:00:00.000Z',
        },
      ];

      saveFacts(mockFacts);
      const loaded = loadFacts();
      
      expect(loaded).toEqual(mockFacts);
    });
  });

  describe('loadMastery', () => {
    it('should return empty Map when localStorage is empty', () => {
      const mastery = loadMastery();
      expect(mastery.size).toBe(0);
    });

    it('should load valid mastery from localStorage', () => {
      const mockMastery: Mastery[] = [
        {
          factId: 'fact-1',
          level: 2,
          correct: 3,
          missed: 1,
          lastReview: '2024-01-01',
          dueDate: '2024-01-04',
        },
      ];
      localStorage.setItem('memory-manor:mastery', JSON.stringify(mockMastery));
      
      const loaded = loadMastery();
      expect(loaded.size).toBe(1);
      expect(loaded.get('fact-1')).toEqual(mockMastery[0]);
    });

    it('should fallback to empty Map on corrupt data', () => {
      localStorage.setItem('memory-manor:mastery', 'invalid-json');
      
      const mastery = loadMastery();
      expect(mastery.size).toBe(0);
    });
  });

  describe('saveMastery and loadMastery round-trip', () => {
    it('should save and load mastery correctly', () => {
      const mockMastery = new Map<string, Mastery>([
        [
          'fact-1',
          {
            factId: 'fact-1',
            level: 3,
            correct: 5,
            missed: 2,
            lastReview: '2024-01-01',
            dueDate: '2024-01-08',
          },
        ],
        [
          'fact-2',
          {
            factId: 'fact-2',
            level: 1,
            correct: 1,
            missed: 0,
            lastReview: '2024-01-02',
            dueDate: '2024-01-03',
          },
        ],
      ]);

      saveMastery(mockMastery);
      const loaded = loadMastery();
      
      expect(loaded).toEqual(mockMastery);
    });
  });

  describe('loadStreak', () => {
    it('should return initial streak when localStorage is empty', () => {
      const streak = loadStreak();
      expect(streak).toEqual({ streak: 0, lastWalkDate: null });
    });

    it('should load valid streak from localStorage', () => {
      const mockStreak: StreakData = { streak: 5, lastWalkDate: '2024-01-01' };
      localStorage.setItem('memory-manor:streak', JSON.stringify(mockStreak));
      
      const loaded = loadStreak();
      expect(loaded).toEqual(mockStreak);
    });

    it('should fallback to initial state on corrupt data', () => {
      localStorage.setItem('memory-manor:streak', 'not-valid');
      
      const streak = loadStreak();
      expect(streak).toEqual({ streak: 0, lastWalkDate: null });
    });
  });

  describe('saveStreak and loadStreak round-trip', () => {
    it('should save and load streak correctly', () => {
      const mockStreak: StreakData = { streak: 10, lastWalkDate: '2024-01-15' };

      saveStreak(mockStreak);
      const loaded = loadStreak();
      
      expect(loaded).toEqual(mockStreak);
    });
  });

  describe('loadSettings', () => {
    it('should return defaults when localStorage is empty', () => {
      const settings = loadSettings();
      expect(settings).toEqual({ speechEnabled: false, reducedMotion: false });
    });

    it('should load valid settings from localStorage', () => {
      const mockSettings: AppSettings = { speechEnabled: true, reducedMotion: true };
      localStorage.setItem('memory-manor:settings', JSON.stringify(mockSettings));
      
      const loaded = loadSettings();
      expect(loaded).toEqual(mockSettings);
    });

    it('should fallback to defaults on corrupt data', () => {
      localStorage.setItem('memory-manor:settings', '{invalid}');
      
      const settings = loadSettings();
      expect(settings).toEqual({ speechEnabled: false, reducedMotion: false });
    });
  });

  describe('saveSettings and loadSettings round-trip', () => {
    it('should save and load settings correctly', () => {
      const mockSettings: AppSettings = { speechEnabled: true, reducedMotion: false };

      saveSettings(mockSettings);
      const loaded = loadSettings();
      
      expect(loaded).toEqual(mockSettings);
    });
  });

  describe('importDeck', () => {
    it('should import a valid deck', () => {
      const validDeck: Deck = {
        name: 'Test Deck',
        description: 'A test deck',
        facts: [
          {
            id: 'fact-test',
            prompt: 'Test?',
            answer: 'Answer',
            roomId: 'library',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      const imported = importDeck(JSON.stringify(validDeck));
      expect(imported).toEqual(validDeck);
    });

    it('should throw on invalid JSON', () => {
      expect(() => importDeck('not-json{')).toThrow();
    });

    it('should throw on invalid deck schema (missing name)', () => {
      const invalid = {
        description: 'Missing name',
        facts: [],
        createdAt: '2024-01-01T00:00:00.000Z',
      };
      expect(() => importDeck(JSON.stringify(invalid))).toThrow('Invalid deck format');
    });

    it('should throw on invalid deck schema (missing description)', () => {
      const invalid = {
        name: 'Test',
        facts: [],
        createdAt: '2024-01-01T00:00:00.000Z',
      };
      expect(() => importDeck(JSON.stringify(invalid))).toThrow('Invalid deck format');
    });

    it('should throw on invalid fact in deck', () => {
      const invalid = {
        name: 'Test',
        description: 'Has invalid fact',
        facts: [{ id: 'test', prompt: 'missing answer' }],
        createdAt: '2024-01-01T00:00:00.000Z',
      };
      expect(() => importDeck(JSON.stringify(invalid))).toThrow('Invalid deck format');
    });
  });

  describe('exportDeck', () => {
    it('should export facts as a valid deck', () => {
      const facts: Fact[] = [
        {
          id: 'fact-1',
          prompt: 'Question?',
          answer: 'Answer',
          roomId: 'library',
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      ];

      const exported = exportDeck(facts);
      const parsed = JSON.parse(exported);

      expect(parsed.name).toBe('Exported Deck');
      expect(parsed.description).toBe('Exported from Memory Manor');
      expect(parsed.facts).toEqual(facts);
      expect(typeof parsed.createdAt).toBe('string');
    });
  });

  describe('Property P2: export/import round-trip preserves facts', () => {
    // Arbitrary for Fact
    const factArbitrary = fc.record({
      id: fc.string({ minLength: 1 }),
      prompt: fc.string({ minLength: 1 }),
      answer: fc.string({ minLength: 1 }),
      roomId: fc.constantFrom('lobby', 'library', 'kitchen', 'tower', 'greenhouse', 'crypt'),
      createdAt: fc.date({ min: new Date('2000-01-01'), max: new Date('2099-12-31') }).filter(d => !isNaN(d.getTime())).map(d => d.toISOString()),
    });

    it.prop([fc.array(factArbitrary, { minLength: 1, maxLength: 20 })])(
      'export then import should preserve all facts',
      (facts) => {
        const exported = exportDeck(facts);
        const imported = importDeck(exported);
        
        expect(imported.facts).toEqual(facts);
      }
    );
  });

  describe('initializeMastery', () => {
    it('should create mastery for facts without existing mastery', () => {
      const facts: Fact[] = [
        {
          id: 'fact-1',
          prompt: 'Q1',
          answer: 'A1',
          roomId: 'library',
          createdAt: '2024-01-01T00:00:00.000Z',
        },
        {
          id: 'fact-2',
          prompt: 'Q2',
          answer: 'A2',
          roomId: 'tower',
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      ];
      const existing = new Map<string, Mastery>();
      const today = '2024-01-15';

      const updated = initializeMastery(facts, existing, today);

      expect(updated.size).toBe(2);
      expect(updated.get('fact-1')?.factId).toBe('fact-1');
      expect(updated.get('fact-2')?.factId).toBe('fact-2');
      expect(updated.get('fact-1')?.level).toBe(0);
      expect(updated.get('fact-1')?.dueDate).toBe(today);
    });

    it('should not overwrite existing mastery', () => {
      const facts: Fact[] = [
        {
          id: 'fact-1',
          prompt: 'Q1',
          answer: 'A1',
          roomId: 'library',
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      ];
      const existing = new Map<string, Mastery>([
        [
          'fact-1',
          {
            factId: 'fact-1',
            level: 3,
            correct: 5,
            missed: 1,
            lastReview: '2024-01-10',
            dueDate: '2024-01-17',
          },
        ],
      ]);
      const today = '2024-01-15';

      const updated = initializeMastery(facts, existing, today);

      expect(updated.get('fact-1')?.level).toBe(3); // preserved
      expect(updated.get('fact-1')?.correct).toBe(5); // preserved
    });
  });
});
