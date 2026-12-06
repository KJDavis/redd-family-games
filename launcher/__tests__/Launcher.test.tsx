import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Launcher } from '../Launcher';

describe('Launcher', () => {
  it('links each game and badges drafts', () => {
    render(
      <Launcher
        games={[
          { slug: 'quest', title: 'Reunion Quest', description: 'Explore', emoji: '🗺️', author: '', draft: true },
          { slug: 'stars', title: 'Star Catcher', description: '', emoji: '⭐', author: '', draft: false },
        ]}
      />
    );
    expect(screen.getByRole('link', { name: /reunion quest/i })).toHaveAttribute(
      'href',
      'games/quest/index.html'
    );
    expect(screen.getAllByText('Work in progress')).toHaveLength(1);
  });

  it('shows who made a game, and nothing when there is no author', () => {
    render(
      <Launcher
        games={[
          { slug: 'town', title: 'Tiny Town', description: 'Dollhouse', emoji: '🏡', author: 'Sam B', draft: false },
          { slug: 'stars', title: 'Star Catcher', description: '', emoji: '⭐', author: '', draft: false },
        ]}
      />
    );
    expect(screen.getByText('by Sam B')).toBeInTheDocument();
    expect(screen.getAllByText(/^by /)).toHaveLength(1);
  });

  it('shows an empty state when there are no games', () => {
    render(<Launcher games={[]} />);
    expect(screen.getByText(/no games yet/i)).toBeInTheDocument();
  });
});
