---
inclusion: fileMatch
fileMatchPattern: ["src/**/*.css", "src/components/**/*.tsx"]
---

# Memory Manor — design system steering

## Palette (CSS custom properties in tokens.css)
- `--ink`: #17131f (page background, near-black violet)
- `--wall`: #241b33 (room walls)
- `--parchment`: #f3e9d2 (primary text on dark)
- `--candle`: #ffb84d (warm accent: progress, focus, due glow)
- `--ghost`: #9fd8c9 (ghost mint: prompts, correct feedback)
- `--blood`: #e4572e (sparingly: wrong feedback, danger only)
- `--mist`: #8d84a8 (secondary text)

## Typography
- Display: Georgia, "Times New Roman", serif (manor signage feel).
- Body/UI: system-ui stack. Base 16px/1.5. Headings letter-spaced slightly.

## Scene rules
- Each room is a framed "scene card" with a distinct silhouette (inline SVG):
  Lobby (chandelier), Library (shelves), Kitchen (cauldron), Tower (window),
  Greenhouse (plants), Crypt (arch). Silhouettes are simple shapes, not images.
- Due rooms: candle-glow border + pulsing door light. Mastered rooms:
  calm mint frame. Rooms with no facts: dimmed with an "Add a haunting" invite.
- Ghosts float with a slow transform animation; portraits are simple SVG
  faces whose mouth/eyes change with mastery.

## Motion & accessibility
- Flicker/float animations: transform + opacity only, 2–6s ease-in-out loops.
- `@media (prefers-reduced-motion: reduce)` and the in-app toggle both
  disable looping motion; state changes still occur instantly.
- Focus ring: 2px solid `--candle`, offset 2px, never removed.
- Touch targets at least 44px. Text contrast: parchment on ink/wall only.
