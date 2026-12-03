---
inclusion: always
---

# Memory Manor — product steering

Memory Manor is a memory-palace learning app built for Kiroween 2026
(Costume Contest). Hook: "Turn anything you must memorize into a haunted
house you can walk through."

## Who it serves
Students and self-learners memorizing vocabulary, cloud/AWS facts, and exam
material who forget plain flashcard decks because the cards have no place
attached to them.

## Core loop (never break this)
1. Add or import facts (prompt + answer).
2. Place each fact in a manor room as a haunted object (the locus).
3. Walk the manor room by room; the room's ghost quizzes you.
4. Correct recalls exorcise ghosts; wrong recalls keep the haunting.
5. Spaced repetition makes due rooms glow so the learner knows where to walk next.

## Spooky must enhance function (Costume Contest rule)
Every spooky element is a functional signal, never decoration alone:
- Rooms are memory loci (spatial anchors), not backgrounds.
- Ghosts are quiz prompts; a ghost's state shows mastery.
- Candles show session progress and streak.
- Glowing doors mean "due for review"; dark doors mean "not due".
- Portraits change expression when their fact is mastered.
If a proposed visual does not carry information, cut it.

## Product rules
- English UI copy. Friendly-spooky tone, never horror-gore.
- Works fully offline after load; no accounts, no backend, no paid APIs.
- A first-time visitor must reach a playable walk in under 30 seconds
  (starter deck preloaded, one clear "Start the Walk" action).
- Accessibility is a feature: full keyboard play, visible focus, reduced-motion
  toggle, text alternatives for every icon-only control, contrast-safe text.
- All learner data stays in localStorage; export/import is plain JSON.
