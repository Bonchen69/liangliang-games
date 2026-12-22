# Architecture & Maintainability Guardrails

This repository is a **pure static HTML/CSS/JS** children's game collection hosted on GitHub Pages.

## Core Principles
1. **Zero Build Tools**: No bundlers, transpilers, npm builds, or frontend frameworks. Every game must run directly on GitHub Pages and local static servers via plain `<script src="...">` tags (no ES module CORS issues on `file://`).
2. **Per-Game Separation (No Forced Shared Engine)**: `crazy-elevator/` (A2 Flyers+, dark D&D pixel theme) and `crazy-elevator-movers/` (A1 Movers, pastel storybook chibi theme) stay cleanly decoupled so theme/visual/balance edits in one game never regress the other.
3. **Separated Data, Config, Render, and Logic**: Each Crazy Elevator game is split into 5 static files loaded in order:
   - `index.html` — thin HTML markup + CSS shell loading the 4 scripts below.
   - `config.js` — concise (~70–80 lines) `SAVE_KEY`, `BALANCE` tuning table (ATK/HP/SPD curves, damage variance, heal formula, revive streak target, shop prices), gear tables, and `FLOOR_CONFIGS`.
   - `questions.js` — `ALL_UNITS`, vocabulary/grammar expansions, exam-upgrade items (`dialog`/`cloze`/`typein`), and `UK_US_PAIRS`. Isolated so routine code/balance edits never load ~170 KB of question data into context.
   - `render.js` — canvas renderer, sprites, bosses, stage props, VFX, cutscenes, and Web Audio SFX/BGM.
   - `engine.js` — game loop, ATB combat, quiz/revive state machine, story playback, shop, modals, and `localStorage` save/load.

## Compatibility Guardrails
- **Preserve Save Keys**: Never rename `SAVE_KEY` (`crazyElevatorDQ_full11_v1` / `crazyElevatorDQ_movers_v1`) or break existing `localStorage` schemas.
- **Preserve Question Keys**: Keep existing `ALL_UNITS` item keys stable so mastery tracking and wrong-question notebooks remain intact.
- **Targeted Edits**: Edit `config.js` for balance tweaks, `questions.js` for curriculum updates, `render.js` for visuals/audio, and `engine.js` for gameplay rules.
