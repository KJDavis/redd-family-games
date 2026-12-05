/**
 * Resolves a file in `public/` against Vite's base URL.
 *
 * The game is built with a relative base (`./`) so the same build works at
 * GitHub Pages (`/<repo>/`) and on the family site (`/quest-app/`). Never use
 * leading-slash paths like `/game/audio/x.ogg` — they break under a sub-path.
 */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
