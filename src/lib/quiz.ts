/**
 * Memory Manor — Quiz Generation & Scoring
 * 
 * Pure functions for quiz question generation with distractors,
 * and mastery scoring after answer submission.
 */

import type { Fact, Question, QuestionChoice, RNG, Mastery } from './types';
import { advanceLevel, nextDueDate } from './mastery';

/**
 * Default RNG using Math.random (non-deterministic).
 */
const defaultRNG: RNG = () => Math.random();

/**
 * Shuffle an array using Fisher-Yates algorithm with injectable RNG.
 * @param array Array to shuffle (not mutated)
 * @param rng Random number generator
 * @returns New shuffled array
 */
function shuffle<T>(array: T[], rng: RNG): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Generate a quiz question with 1 correct answer + 3 distinct distractors.
 * Property P1: Exactly 4 choices, exactly 1 correct, 3 distinct distractors.
 * 
 * @param fact The fact to quiz
 * @param allAnswers Pool of all possible answers (must include fact.answer)
 * @param rng Random number generator (injectable for deterministic tests)
 * @returns Question with 4 shuffled choices
 */
export function generateQuestion(
  fact: Fact,
  allAnswers: string[],
  rng: RNG = defaultRNG
): Question {
  const correctAnswer = fact.answer;
  
  // Filter out the correct answer to get distractor candidates
  const distractorCandidates = allAnswers.filter(a => a !== correctAnswer);
  
  if (distractorCandidates.length < 3) {
    throw new Error(
      `Not enough distractors: need at least 3, got ${distractorCandidates.length}`
    );
  }
  
  // Shuffle distractors and take first 3
  const shuffledDistractors = shuffle(distractorCandidates, rng);
  const distractors = shuffledDistractors.slice(0, 3);
  
  // Verify distinctness
  const distinctDistractors = new Set(distractors);
  if (distinctDistractors.size !== 3) {
    throw new Error('Distractors must be distinct');
  }
  
  // Build choices: 1 correct + 3 distractors
  const choices: QuestionChoice[] = [
    { text: correctAnswer, isCorrect: true },
    ...distractors.map(d => ({ text: d, isCorrect: false })),
  ];
  
  // Shuffle choices so correct answer is not always first
  const shuffledChoices = shuffle(choices, rng);
  
  return {
    factId: fact.id,
    prompt: fact.prompt,
    choices: shuffledChoices,
  };
}

/**
 * Score an answer and update mastery state.
 * @param mastery Current mastery state
 * @param correct Whether the answer was correct
 * @param today ISO 8601 date string (YYYY-MM-DD)
 * @returns Updated mastery state
 */
export function scoreAnswer(
  mastery: Mastery,
  correct: boolean,
  today: string
): Mastery {
  const newLevel = advanceLevel(mastery.level, correct);
  const newDueDate = nextDueDate(today, newLevel);
  
  return {
    ...mastery,
    level: newLevel,
    correct: correct ? mastery.correct + 1 : mastery.correct,
    missed: correct ? mastery.missed : mastery.missed + 1,
    lastReview: today,
    dueDate: newDueDate,
  };
}
