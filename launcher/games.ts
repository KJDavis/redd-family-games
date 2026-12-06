/** What a game's game.json describes. */
export interface GameInfo {
  /** Folder name under games/, e.g. "quest". */
  slug: string;
  title: string;
  description: string;
  emoji: string;
  /** Who made it, e.g. "Sariah D". Empty when game.json has no author. */
  author: string;
  /** Drafts still show up, with a "Work in progress" badge. */
  draft: boolean;
}

/**
 * Turns the game.json files Vite found into a sorted list for the launcher.
 * Keys look like "../games/quest/game.json". Bad entries are skipped rather
 * than breaking the whole launcher.
 */
export function listGames(modules: Record<string, unknown>): GameInfo[] {
  return Object.entries(modules)
    .flatMap(([path, raw]) => {
      const slug = /games\/([^/]+)\/game\.json$/.exec(path)?.[1];
      if (!slug || typeof raw !== 'object' || raw === null) return [];
      const data = raw as Record<string, unknown>;
      if (typeof data['title'] !== 'string' || data['title'].trim() === '') return [];
      return [
        {
          slug,
          title: data['title'],
          description: typeof data['description'] === 'string' ? data['description'] : '',
          emoji: typeof data['emoji'] === 'string' ? data['emoji'] : '🎮',
          author: typeof data['author'] === 'string' ? data['author'].trim() : '',
          draft: data['draft'] === true,
        },
      ];
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** Relative link so it works on GitHub Pages and inside the family site. */
export function gameHref(slug: string): string {
  return `games/${slug}/index.html`;
}
