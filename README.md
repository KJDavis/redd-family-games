# Redd Family Games

Games made for the Redd Family. Every folder in `games/` is one game, and the
home page lists them all.

**Play them:** https://kjdavis.github.io/redd-family-games/

## Getting started

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install      # first time only
npm run dev      # open http://localhost:3090
```

Leave `npm run dev` running. Every time you save a file, the browser updates.

## Make a new game

```bash
npm run new-game -- space-dodge "Space Dodge"
```

That copies the starter game (Star Catcher) into `games/space-dodge/`. It
shows up on the home page right away. Or in Claude Code, just say
*"make a new game"*.

## Checking your work

```bash
npm test         # run the tests
npm run build    # make sure everything builds (this also checks types)
```

## Where things live

| Folder | What's in it |
|---|---|
| `games/<name>/` | One game: `index.html`, `src/` (code), `assets/` (images and sounds), `game.json` (title, emoji, description) |
| `templates/phaser-starter/` | The starter game every new game is copied from |
| `launcher/` | The home page that lists the games |
| `shared/` | Things every game can use (colors, fullscreen, pop-up window) |

Games use [Phaser](https://phaser.io/) for the game world.
[Phaser's examples](https://labs.phaser.io/) are a great place to find ideas.

## Adding images and sounds

Put the file in your game's `assets/` folder and import it:

```ts
import starUrl from '../assets/star.png';
// in your scene's preload():
this.load.image('star', starUrl);
```

Don't use paths that start with `/`. The games run inside sub-folders, and
those paths break there.

## How changes reach people

1. Commit your work and push to `main`. In a couple of minutes, the
   [games site](https://kjdavis.github.io/redd-family-games/) updates. Share
   that link with anyone.
2. When the games are ready for the family website, tag a release:
   ```bash
   git tag v2.1.0
   git push origin v2.1.0
   ```
   A grown-up then updates the family website to that version. Until then,
   nothing you do here changes the family website.

This repo is **public**: never put real addresses, phone numbers, passwords,
or photos of people in it.
