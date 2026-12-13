import { describe, it, expect } from 'vitest';
import { gameHref, listGames } from '../games';

describe('listGames', () => {
  it('reads slug from the folder and sorts by title', () => {
    const games = listGames({
      '../games/zoo/game.json': { title: 'Zoo Run', description: 'Run!', emoji: '🦒', author: 'Pat R' },
      '../games/quest/game.json': { title: 'Reunion Quest', draft: true },
    });
    expect(games).toEqual([
      { slug: 'quest', title: 'Reunion Quest', description: '', emoji: '🎮', author: '', draft: true },
      { slug: 'zoo', title: 'Zoo Run', description: 'Run!', emoji: '🦒', author: 'Pat R', draft: false },
    ]);
  });

  it('trims the author and ignores one that is not text', () => {
    const games = listGames({
      '../games/a/game.json': { title: 'A', author: '  Sam B  ' },
      '../games/b/game.json': { title: 'B', author: 42 },
    });
    expect(games.map((g) => g.author)).toEqual(['Sam B', '']);
  });

  it('skips entries without a usable title', () => {
    const games = listGames({
      '../games/a/game.json': { title: '' },
      '../games/b/game.json': null,
      '../games/c/game.json': { description: 'no title' },
    });
    expect(games).toEqual([]);
  });
});

describe('gameHref', () => {
  it('builds a relative link to the game page', () => {
    expect(gameHref('quest')).toBe('games/quest/index.html');
  });
});
