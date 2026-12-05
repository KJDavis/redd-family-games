# Reunion Quest

A family-history adventure game for the Redd Family. Walk around the reunion
grounds, talk to the elders, solve puzzles, and fill your photo album.

Built with [Phaser](https://phaser.io/) (the game world) and
[React](https://react.dev/) (the buttons, puzzles, and pop-ups on top).

## Getting started

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install      # first time only
npm run dev      # start the game at http://localhost:3090
```

Leave `npm run dev` running. Every time you save a file, the browser updates.

## Checking your work

```bash
npm test         # run the tests
npm run build    # make sure it builds (this also checks types)
```

## Where things live

| Folder | What's in it |
|---|---|
| `src/components/game/scenes/` | The Phaser scenes — loading screen and the main map |
| `src/components/game/data/` | NPCs, zones, collectibles — the easiest place to add content |
| `src/components/game/puzzles/` | The mini-puzzles (one file each) |
| `src/components/game/ui/` | Buttons and overlays drawn on top of the game |
| `src/stores/gameStore.ts` | Saved progress (score, album, avatar) |
| `public/assets/game/` | Map, tiles, and sprite images |
| `public/game/audio/` | Sound effects and music |

Images and sounds in `public/` must be loaded with `assetUrl('game/...')`
(from `src/utils/assetUrl.ts`), never a path starting with `/`. The game runs
inside a sub-folder on the family site, and leading-slash paths break there.

## Ideas to start with

- Search the code for `TODO(avatar-art)` and `TODO(album-art)`: the avatars and
  album photos are still emoji placeholders waiting for real artwork.
- Add a new NPC in `src/components/game/data/npcs.ts`.
- Make a new puzzle by copying one in `src/components/game/puzzles/`.

## How changes reach people

1. Make a branch, commit, and open a pull request. CI runs the tests.
2. When it's merged to `main`, the game is published to **GitHub Pages**
   (see the repo's *Settings → Pages* for the link). Share that link with
   anyone to show off the latest version.
3. When a version is ready for the family site, tag a release:
   ```bash
   git tag v1.1.0
   git push origin v1.1.0
   ```
   A grown-up then updates the family site to that version.
