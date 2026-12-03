/**
 * Memory Manor — localStorage Persistence
 * 
 * Load/save app state to localStorage with corrupt-storage fallback.
 * Import/export deck JSON with schema validation.
 */

import type { Fact, Mastery, StreakData, AppSettings, Deck } from './types';
import { STARTER_DECK } from './decks';
import { createMastery } from './mastery';

const STORAGE_KEY_FACTS = 'memory-manor:facts';
const STORAGE_KEY_MASTERY = 'memory-manor:mastery';
const STORAGE_KEY_STREAK = 'memory-manor:streak';
const STORAGE_KEY_SETTINGS = 'memory-manor:settings';

// ============================================================================
// Schema Validation
// ============================================================================

function isValidFact(obj: unknown): obj is Fact {
  if (typeof obj !== 'object' || obj === null) return false;
  const f = obj as Record<string, unknown>;
  return (
    typeof f.id === 'string' &&
    typeof f.prompt === 'string' &&
    typeof f.answer === 'string' &&
    typeof f.roomId === 'string' &&
    typeof f.createdAt === 'string'
  );
}

function isValidMastery(obj: unknown): obj is Mastery {
  if (typeof obj !== 'object' || obj === null) return false;
  const m = obj as Record<string, unknown>;
  return (
    typeof m.factId === 'string' &&
    typeof m.level === 'number' &&
    typeof m.correct === 'number' &&
    typeof m.missed === 'number' &&
    (m.lastReview === null || typeof m.lastReview === 'string') &&
    typeof m.dueDate === 'string'
  );
}

function isValidStreakData(obj: unknown): obj is StreakData {
  if (typeof obj !== 'object' || obj === null) return false;
  const s = obj as Record<string, unknown>;
  return (
    typeof s.streak === 'number' &&
    (s.lastWalkDate === null || typeof s.lastWalkDate === 'string')
  );
}

function isValidDeck(obj: unknown): obj is Deck {
  if (typeof obj !== 'object' || obj === null) return false;
  const d = obj as Record<string, unknown>;
  return (
    typeof d.name === 'string' &&
    typeof d.description === 'string' &&
    Array.isArray(d.facts) &&
    d.facts.every(isValidFact) &&
    typeof d.createdAt === 'string'
  );
}

// ============================================================================
// Load Functions
// ============================================================================

/**
 * Load facts from localStorage, fallback to STARTER_DECK on error.
 */
export function loadFacts(): Fact[] {
  try {
    const json = localStorage.getItem(STORAGE_KEY_FACTS);
    if (!json) {
      return [...STARTER_DECK.facts]; // first load
    }
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.every(isValidFact)) {
      return parsed;
    }
    console.warn('Invalid facts in localStorage, falling back to starter deck');
    return [...STARTER_DECK.facts];
  } catch (err) {
    console.error('Failed to load facts, falling back to starter deck:', err);
    return [...STARTER_DECK.facts];
  }
}

/**
 * Load mastery map from localStorage, fallback to empty map.
 */
export function loadMastery(): Map<string, Mastery> {
  try {
    const json = localStorage.getItem(STORAGE_KEY_MASTERY);
    if (!json) {
      return new Map();
    }
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.every(isValidMastery)) {
      return new Map(parsed.map((m: Mastery) => [m.factId, m]));
    }
    console.warn('Invalid mastery in localStorage, using empty map');
    return new Map();
  } catch (err) {
    console.error('Failed to load mastery:', err);
    return new Map();
  }
}

/**
 * Load streak data from localStorage, fallback to initial state.
 */
export function loadStreak(): StreakData {
  try {
    const json = localStorage.getItem(STORAGE_KEY_STREAK);
    if (!json) {
      return { streak: 0, lastWalkDate: null };
    }
    const parsed = JSON.parse(json);
    if (isValidStreakData(parsed)) {
      return parsed;
    }
    console.warn('Invalid streak in localStorage, using default');
    return { streak: 0, lastWalkDate: null };
  } catch (err) {
    console.error('Failed to load streak:', err);
    return { streak: 0, lastWalkDate: null };
  }
}

/**
 * Load settings from localStorage, fallback to defaults.
 */
export function loadSettings(): AppSettings {
  try {
    const json = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!json) {
      return { speechEnabled: false, reducedMotion: false };
    }
    const parsed = JSON.parse(json);
    return {
      speechEnabled: parsed.speechEnabled ?? false,
      reducedMotion: parsed.reducedMotion ?? false,
    };
  } catch (err) {
    console.error('Failed to load settings:', err);
    return { speechEnabled: false, reducedMotion: false };
  }
}

// ============================================================================
// Save Functions
// ============================================================================

/**
 * Save facts to localStorage.
 */
export function saveFacts(facts: Fact[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_FACTS, JSON.stringify(facts));
  } catch (err) {
    console.error('Failed to save facts:', err);
  }
}

/**
 * Save mastery map to localStorage.
 */
export function saveMastery(mastery: Map<string, Mastery>): void {
  try {
    const array = Array.from(mastery.values());
    localStorage.setItem(STORAGE_KEY_MASTERY, JSON.stringify(array));
  } catch (err) {
    console.error('Failed to save mastery:', err);
  }
}

/**
 * Save streak data to localStorage.
 */
export function saveStreak(streak: StreakData): void {
  try {
    localStorage.setItem(STORAGE_KEY_STREAK, JSON.stringify(streak));
  } catch (err) {
    console.error('Failed to save streak:', err);
  }
}

/**
 * Save settings to localStorage.
 */
export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings:', err);
  }
}

// ============================================================================
// Import/Export
// ============================================================================

/**
 * Validate and import a deck from JSON.
 * @param json Deck JSON string
 * @returns Imported deck
 * @throws Error if validation fails
 */
export function importDeck(json: string): Deck {
  const parsed = JSON.parse(json);
  if (!isValidDeck(parsed)) {
    throw new Error('Invalid deck format');
  }
  return parsed;
}

/**
 * Export all facts as a deck.
 * @param facts Facts to export
 * @returns JSON string
 */
export function exportDeck(facts: Fact[]): string {
  const deck: Deck = {
    name: 'Exported Deck',
    description: 'Exported from Memory Manor',
    facts,
    createdAt: new Date().toISOString(),
  };
  return JSON.stringify(deck, null, 2);
}

/**
 * Initialize mastery for all facts that don't have mastery yet.
 * @param facts All facts
 * @param mastery Current mastery map
 * @param today ISO 8601 date string (YYYY-MM-DD)
 * @returns Updated mastery map
 */
export function initializeMastery(
  facts: Fact[],
  mastery: Map<string, Mastery>,
  today: string
): Map<string, Mastery> {
  const updated = new Map(mastery);
  for (const fact of facts) {
    if (!updated.has(fact.id)) {
      updated.set(fact.id, createMastery(fact.id, today));
    }
  }
  return updated;
}
