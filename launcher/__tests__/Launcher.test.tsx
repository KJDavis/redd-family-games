import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Launcher } from '../Launcher';

describe('Launcher', () => {
  it('links each game and badges drafts', () => {
    render(
      <Launcher
        games={[
          { slug: 'quest', title: 'Reunion Quest', description: 'Explore', emoji: '🗺️', draft: true },
          { slug: 'stars', title: 'Star Catcher', description: '', emoji: '⭐', draft: false },
        ]}
      />
    );
    expect(screen.getByRole('link', { name: /reunion quest/i })).toHaveAttribute(
      'href',
      'games/quest/index.html'
    );
    expect(screen.getAllByText('Work in progress')).toHaveLength(1);
  });

  it('shows an empty state when there are no games', () => {
    render(<Launcher games={[]} />);
    expect(screen.getByText(/no games yet/i)).toBeInTheDocument();
  });
});
