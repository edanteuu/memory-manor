/**
 * Memory Manor — Main Application
 * Screen state machine: manor | room | walk | summary | settings
 */

import { useState, useEffect } from 'react';
import type { Fact, Mastery, StreakData, AppSettings, RoomId, Question } from './lib/types';
import {
  loadFacts, loadMastery, loadStreak, loadSettings,
  saveFacts, saveMastery, saveStreak, saveSettings,
  initializeMastery, exportDeck, importDeck,
} from './lib/store';
import { ROOMS, STARTER_DECK } from './lib/decks';
import { isRoomDue } from './lib/scheduling';
import { isDue } from './lib/mastery';
import { generateQuestion, scoreAnswer } from './lib/quiz';
import { advanceStreakWithCount } from './lib/streaks';
import './App.css';

type Screen = 'manor' | 'room' | 'walk' | 'summary' | 'settings';

interface WalkState {
  roomId: RoomId;
  facts: Fact[];
  currentIdx: number;
  question: Question | null;
  answered: boolean;
  wasCorrect: boolean;
  results: Array<{ factId: string; correct: boolean }>;
}

interface SummaryState {
  roomId: RoomId;
  results: Array<{ factId: string; correct: boolean }>;
  correctCount: number;
  exorcisedCount: number;
}

function App() {
  const [screen, setScreen] = useState<Screen>('manor');
  const [facts, setFacts] = useState<Fact[]>([]);
  const [mastery, setMastery] = useState<Map<string, Mastery>>(new Map());
  const [streak, setStreak] = useState<StreakData>({ streak: 0, lastWalkDate: null });
  const [settings, setSettings] = useState<AppSettings>({
    speechEnabled: false,
    reducedMotion: false,
  });

  const [selectedRoomId, setSelectedRoomId] = useState<RoomId | null>(null);
  const [walkState, setWalkState] = useState<WalkState | null>(null);
  const [summaryState, setSummaryState] = useState<SummaryState | null>(null);

  const [addingFact, setAddingFact] = useState(false);
  const [newPrompt, setNewPrompt] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [importError, setImportError] = useState('');

  const today = new Date().toISOString().split('T')[0];

  // Load data on mount
  useEffect(() => {
    const loadedFacts = loadFacts();
    const loadedMastery = loadMastery();
    const loadedStreak = loadStreak();
    const loadedSettings = loadSettings();
    setFacts(loadedFacts);
    setMastery(initializeMastery(loadedFacts, loadedMastery, today));
    setStreak(loadedStreak);
    setSettings(loadedSettings);
  }, [today]);

  // Apply reduced motion setting
  useEffect(() => {
    if (settings.reducedMotion) {
      document.body.classList.add('reduced-motion');
    } else {
      document.body.classList.remove('reduced-motion');
    }
  }, [settings.reducedMotion]);

  // Persist changes
  useEffect(() => {
    if (facts.length > 0) saveFacts(facts);
  }, [facts]);

  useEffect(() => {
    if (mastery.size > 0) saveMastery(mastery);
  }, [mastery]);

  useEffect(() => {
    saveStreak(streak);
  }, [streak]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Speech synthesis helper
  const speak = (text: string) => {
    if (!settings.speechEnabled) return;
    if (!('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 0.8;
    window.speechSynthesis.speak(utterance);
  };

  // Get room facts
  const getRoomFacts = (roomId: RoomId): Fact[] => {
    return facts.filter(f => f.roomId === roomId);
  };

  // Get due facts for a room
  const getDueFacts = (roomId: RoomId): Fact[] => {
    const roomFacts = getRoomFacts(roomId);
    return roomFacts.filter(f => {
      const m = mastery.get(f.id);
      return m ? isDue(m, today) : true;
    });
  };

  // Start a walk for a room
  const startWalk = (roomId: RoomId) => {
    const dueFacts = getDueFacts(roomId);
    const factsToWalk = dueFacts.length > 0 ? dueFacts : getRoomFacts(roomId);
    if (factsToWalk.length === 0) return;

    const allAnswers = facts.map(f => f.answer);
    const question = generateQuestion(factsToWalk[0], allAnswers);

    setWalkState({
      roomId,
      facts: factsToWalk,
      currentIdx: 0,
      question,
      answered: false,
      wasCorrect: false,
      results: [],
    });
    setScreen('walk');
    speak(question.prompt);
  };

  // Answer a question in the walk
  const answerQuestion = (choiceIdx: number) => {
    if (!walkState || walkState.answered) return;
    const { question, facts: walkFacts, currentIdx } = walkState;
    if (!question) return;

    const choice = question.choices[choiceIdx];
    const correct = choice.isCorrect;

    // Update mastery
    const currentFact = walkFacts[currentIdx];
    const currentMastery = mastery.get(currentFact.id);
    if (currentMastery) {
      const newMastery = scoreAnswer(currentMastery, correct, today);
      setMastery(new Map(mastery.set(currentFact.id, newMastery)));
    }

    const newResults = [...walkState.results, { factId: currentFact.id, correct }];
    speak(correct ? 'Correct!' : 'Not quite...');

    setWalkState({
      ...walkState,
      answered: true,
      wasCorrect: correct,
      results: newResults,
    });
  };

  // Continue to next question or summary
  const continueWalk = () => {
    if (!walkState) return;
    const nextIdx = walkState.currentIdx + 1;

    if (nextIdx < walkState.facts.length) {
      const allAnswers = facts.map(f => f.answer);
      const question = generateQuestion(walkState.facts[nextIdx], allAnswers);
      setWalkState({
        ...walkState,
        currentIdx: nextIdx,
        question,
        answered: false,
        wasCorrect: false,
      });
      speak(question.prompt);
    } else {
      const correctCount = walkState.results.filter(r => r.correct).length;
      const exorcisedCount = walkState.results.filter(r => {
        const m = mastery.get(r.factId);
        return m && m.level === 5;
      }).length;

      const newStreak = advanceStreakWithCount(streak.streak, streak.lastWalkDate, today);
      setStreak(newStreak);

      setSummaryState({
        roomId: walkState.roomId,
        results: walkState.results,
        correctCount,
        exorcisedCount,
      });
      setWalkState(null);
      setScreen('summary');
    }
  };

  // Add a new fact
  const addFact = (roomId: RoomId) => {
    if (!newPrompt.trim() || !newAnswer.trim()) return;
    const existingAnswers = facts.map(f => f.answer.toLowerCase());
    if (existingAnswers.includes(newAnswer.trim().toLowerCase())) return;

    const newFact: Fact = {
      id: `fact-${Date.now()}`,
      prompt: newPrompt.trim(),
      answer: newAnswer.trim(),
      roomId,
      createdAt: new Date().toISOString(),
    };

    setFacts([...facts, newFact]);
    const newMastery = new Map(mastery);
    newMastery.set(newFact.id, {
      factId: newFact.id,
      level: 0,
      correct: 0,
      missed: 0,
      lastReview: null,
      dueDate: today,
    });
    setMastery(newMastery);
    setNewPrompt('');
    setNewAnswer('');
    setAddingFact(false);
  };

  // Delete a fact
  const deleteFact = (factId: string) => {
    setFacts(facts.filter(f => f.id !== factId));
    const newMastery = new Map(mastery);
    newMastery.delete(factId);
    setMastery(newMastery);
  };

  // Export deck
  const handleExport = () => {
    const json = exportDeck(facts);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'memory-manor-deck.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import deck
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const json = evt.target?.result as string;
        const deck = importDeck(json);
        setFacts(deck.facts);
        setMastery(initializeMastery(deck.facts, new Map(), today));
        setImportError('');
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Invalid deck format');
      }
    };
    reader.readAsText(file);
  };

  // Reset to starter deck
  const handleReset = () => {
    if (!confirm('Reset to starter deck? This will erase all progress.')) return;
    setFacts([...STARTER_DECK.facts]);
    setMastery(initializeMastery(STARTER_DECK.facts, new Map(), today));
    setStreak({ streak: 0, lastWalkDate: null });
    setScreen('manor');
  };

  // Room icon helper
  const getRoomIcon = (roomId: RoomId): string => {
    const icons: Record<RoomId, string> = {
      lobby: '🏛️',
      library: '📚',
      kitchen: '🍲',
      tower: '🗼',
      greenhouse: '🌿',
      crypt: '⚰️',
    };
    return icons[roomId];
  };

  // Header component
  const renderHeader = () => (
    <header className="app-header">
      <h1>Memory Manor</h1>
      <div className="header-right">
        <div className="candle-streak" title={`${streak.streak} day streak`}>
          <span className="candle-icon">🕯️</span>
          <span className="streak-count">{streak.streak}</span>
        </div>
        <button onClick={() => setScreen('settings')} className="btn-icon" aria-label="Settings">
          ⚙️
        </button>
      </div>
    </header>
  );

  // Manor view
  const renderManor = () => {
    const totalFacts = facts.length;
    const masteredFacts = facts.filter(f => {
      const m = mastery.get(f.id);
      return m && m.level === 5;
    }).length;
    const totalDueToday = facts.filter(f => {
      const m = mastery.get(f.id);
      return m ? isDue(m, today) : true;
    }).length;

    return (
      <div className="manor-view">
        <div className="progress-strip">
          <div className="progress-stat">
            <span className="progress-label">Facts Mastered</span>
            <span className="progress-value">{masteredFacts}/{totalFacts}</span>
          </div>
          <div className="progress-stat">
            <span className="progress-label">Due Today</span>
            <span className="progress-value">{totalDueToday}</span>
          </div>
          <div className="progress-stat">
            <span className="progress-label">Day Streak</span>
            <span className="progress-value">{streak.streak}</span>
          </div>
        </div>

        <p className="manor-intro">Choose a room to begin your walk through memory...</p>
        <div className="room-grid">
          {ROOMS.map(room => {
            const roomFacts = getRoomFacts(room.id);
            const factCount = roomFacts.length;
            const due = isRoomDue(room.id, facts, mastery, today);
            const masteredCount = roomFacts.filter(f => {
              const m = mastery.get(f.id);
              return m && m.level === 5;
            }).length;

            return (
              <button
                key={room.id}
                className={`room-card ${due ? 'due' : ''} ${masteredCount === factCount && factCount > 0 ? 'mastered' : ''}`}
                onClick={() => { setSelectedRoomId(room.id); setScreen('room'); }}
              >
                <div className="room-icon">{getRoomIcon(room.id)}</div>
                <h2>{room.name}</h2>
                <p className="room-description">{room.description}</p>
                <div className="room-stats">
                  <span className="fact-count">{factCount} {factCount === 1 ? 'fact' : 'facts'}</span>
                  {due && <span className="due-badge">Due</span>}
                </div>
              </button>
            );
          })}
        </div>

        <footer className="manor-footer">
          <h3>How it works</h3>
          <ol className="how-it-works">
            <li>Place facts in rooms</li>
            <li>Walk and answer the ghosts</li>
            <li>Return when doors glow</li>
          </ol>
        </footer>
      </div>
    );
  };

  // Room view
  const renderRoom = () => {
    if (!selectedRoomId) return null;
    const room = ROOMS.find(r => r.id === selectedRoomId);
    if (!room) return null;

    const roomFacts = getRoomFacts(room.id);
    const dueFacts = getDueFacts(room.id);

    return (
      <div className="room-view">
        <div className="room-header">
          <h2>{room.name}</h2>
          <p>{room.description}</p>
        </div>

        {roomFacts.length > 0 && (
          <button className="btn-primary btn-start-walk" onClick={() => startWalk(room.id)}>
            Start Walk {dueFacts.length > 0 && `(${dueFacts.length} due)`}
          </button>
        )}

        <div className="fact-list">
          {roomFacts.map(fact => {
            const m = mastery.get(fact.id);
            const due = m ? isDue(m, today) : true;
            const level = m?.level ?? 0;

            return (
              <div key={fact.id} className="fact-item">
                <div className="fact-content">
                  <div className="fact-prompt">{fact.prompt}</div>
                  <div className="fact-answer">{fact.answer}</div>
                  <div className="fact-meta">
                    <span className="mastery-level">Level {level}/5</span>
                    {due && <span className="due-badge">Due</span>}
                  </div>
                </div>
                <button className="btn-delete" onClick={() => deleteFact(fact.id)} aria-label={`Delete ${fact.prompt}`}>×</button>
              </div>
            );
          })}
        </div>

        {addingFact ? (
          <div className="add-fact-form">
            <input type="text" placeholder="Question prompt" value={newPrompt} onChange={(e) => setNewPrompt(e.target.value)} autoFocus />
            <input type="text" placeholder="Answer (must be unique)" value={newAnswer} onChange={(e) => setNewAnswer(e.target.value)} />
            <div className="form-actions">
              <button className="btn-primary" onClick={() => addFact(room.id)} disabled={!newPrompt.trim() || !newAnswer.trim()}>Add</button>
              <button className="btn-secondary" onClick={() => { setAddingFact(false); setNewPrompt(''); setNewAnswer(''); }}>Cancel</button>
            </div>
          </div>
        ) : (
          <button className="btn-add" onClick={() => setAddingFact(true)}>+ Add Fact</button>
        )}

        <button className="btn-back" onClick={() => setScreen('manor')}>← Back to Manor</button>
      </div>
    );
  };

  // Walk view
  const renderWalk = () => {
    if (!walkState || !walkState.question) return null;
    const { question, answered, wasCorrect, currentIdx, facts: walkFacts, roomId } = walkState;
    const room = ROOMS.find(r => r.id === roomId);
    const currentFact = walkFacts[currentIdx];
    const correctAnswer = currentFact.answer;

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (answered) {
        if (e.key === 'Enter') continueWalk();
      } else {
        if (e.key === '1') answerQuestion(0);
        else if (e.key === '2') answerQuestion(1);
        else if (e.key === '3') answerQuestion(2);
        else if (e.key === '4') answerQuestion(3);
      }
    };

    return (
      <div className="walk-view" onKeyDown={handleKeyDown} tabIndex={0}>
        <div className="ghost-header">
          👻 The {room?.name || 'room'} ghost asks…
        </div>

        <div className="walk-progress">
          Question {currentIdx + 1} of {walkFacts.length}
        </div>

        <div className="candle-progress-bar">
          {Array.from({ length: walkFacts.length }).map((_, idx) => (
            <div
              key={idx}
              className={`candle-segment ${idx < currentIdx ? 'filled' : ''} ${idx === currentIdx ? 'current' : ''}`}
            />
          ))}
        </div>
        
        <div className="question-card">
          <h2 className="question-prompt">{question.prompt}</h2>
          
          <div className="choices">
            {question.choices.map((choice, idx) => (
              <button
                key={idx}
                className={`choice ${answered ? (choice.isCorrect ? 'correct' : (idx === question.choices.findIndex(c => c.text === choice.text) ? 'incorrect' : '')) : ''}`}
                onClick={() => answerQuestion(idx)}
                disabled={answered}
              >
                <span className="choice-number">{idx + 1}</span>
                <span className="choice-text">{choice.text}</span>
              </button>
            ))}
          </div>

          {answered && (
            <div className={`feedback ${wasCorrect ? 'correct' : 'incorrect'}`}>
              {wasCorrect 
                ? '✓ The ghost fades a little…' 
                : `✗ The haunting remains. The answer was: ${correctAnswer}`}
              <button className="btn-continue" onClick={continueWalk}>
                {currentIdx + 1 < walkFacts.length ? 'Continue →' : 'Finish Walk'}
              </button>
            </div>
          )}
        </div>

        <p className="walk-hint">Press 1-4 to answer{answered ? ', Enter to continue' : ''}</p>
      </div>
    );
  };

  // Summary view
  const renderSummary = () => {
    if (!summaryState) return null;
    const { roomId, results, correctCount, exorcisedCount } = summaryState;
    const room = ROOMS.find(r => r.id === roomId);
    const totalCount = results.length;

    return (
      <div className="summary-view">
        <h2>Walk Complete!</h2>
        <div className="summary-stats">
          <div className="stat">
            <span className="stat-value">{correctCount}/{totalCount}</span>
            <span className="stat-label">Correct</span>
          </div>
          <div className="stat">
            <span className="stat-value">{exorcisedCount}</span>
            <span className="stat-label">Exorcised</span>
          </div>
          <div className="stat">
            <span className="stat-value">{streak.streak}</span>
            <span className="stat-label">Day Streak</span>
          </div>
        </div>

        <div className="results-list">
          <h3>Results</h3>
          {results.map(result => {
            const fact = facts.find(f => f.id === result.factId);
            const m = mastery.get(result.factId);
            if (!fact) return null;

            return (
              <div key={result.factId} className={`result-item ${result.correct ? 'correct' : 'incorrect'}`}>
                <span className="result-icon">{result.correct ? '✓' : '✗'}</span>
                <div className="result-content">
                  <div className="result-prompt">{fact.prompt}</div>
                  <div className="result-meta">
                    <span className="result-level">Level {m?.level ?? 0}/5</span>
                    {m && m.dueDate && (
                      <span className="result-due">Next haunting: {m.dueDate}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="summary-actions">
          <button className="btn-primary" onClick={() => room && startWalk(room.id)}>Walk Again</button>
          <button className="btn-secondary" onClick={() => setScreen('manor')}>Back to Manor</button>
        </div>
      </div>
    );
  };

  // Settings view
  const renderSettings = () => (
    <div className="settings-view">
      <h2>Settings</h2>

      <div className="settings-section">
        <label className="setting-item">
          <input
            type="checkbox"
            checked={settings.speechEnabled}
            onChange={(e) => setSettings({ ...settings, speechEnabled: e.target.checked })}
          />
          <span>Enable speech synthesis</span>
        </label>

        <label className="setting-item">
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => setSettings({ ...settings, reducedMotion: e.target.checked })}
          />
          <span>Reduce motion</span>
        </label>
      </div>

      <div className="settings-section">
        <h3>Deck Management</h3>
        <button className="btn-secondary" onClick={handleExport}>Export Deck (JSON)</button>
        
        <label className="btn-secondary" style={{ display: 'inline-block', cursor: 'pointer' }}>
          Import Deck (JSON)
          <input type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
        </label>

        {importError && <div className="error-message">{importError}</div>}

        <button className="btn-danger" onClick={handleReset}>Reset to Starter Deck</button>
      </div>

      <button className="btn-back" onClick={() => setScreen('manor')}>← Back to Manor</button>
    </div>
  );

  // Main render
  return (
    <div className="app">
      {renderHeader()}
      <main className="app-main">
        {screen === 'manor' && renderManor()}
        {screen === 'room' && renderRoom()}
        {screen === 'walk' && renderWalk()}
        {screen === 'summary' && renderSummary()}
        {screen === 'settings' && renderSettings()}
      </main>
    </div>
  );
}

export default App;
