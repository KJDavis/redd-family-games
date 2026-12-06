---
name: new-game
description: Start a brand-new game in this repo from the Star Catcher template. Use when they say things like "make a new game", "start a game about X", or "I have an idea for a game".
---

# Make a new game

1. **Get the idea.** If they haven't said, ask what the game is about and what
   to call it (one question at a time, keep it fun). Turn the name into a
   folder name: lowercase with dashes, e.g. "Space Dodge" → `space-dodge`.
   Also ask **who's making it**, for the "by ___" line on the home page.
   The site is public, so use a first name and last initial (like
   "Sariah D") or a nickname, never a full name.

2. **Create it:**
   ```bash
   npm run new-game -- <folder-name> "<Game Title>" --author "<Name>"
   ```

3. **Personalize `games/<folder-name>/game.json`:** pick an emoji that fits and
   write a one-sentence description in their words.

4. **Show it running.** Start `npm run dev` (in the background if it isn't
   already running) and tell them to open
   `http://localhost:3090/games/<folder-name>/`. Right now it plays exactly
   like Star Catcher — that's expected.

5. **Tour the files** in a few short lines:
   - `src/main.ts` — starts the game
   - `src/PlayScene.ts` — what's on screen and what happens each moment
   - `src/rules.ts` — the numbers and rules (easiest place to experiment)
   - `src/__tests__/rules.test.ts` — checks the rules still work

6. **Suggest a first small change** that moves toward their idea, like
   changing colors or speeds in `rules.ts`, or swapping the star for a
   different shape. Offer 2–3 choices and let them pick. Don't build the
   whole idea at once.
