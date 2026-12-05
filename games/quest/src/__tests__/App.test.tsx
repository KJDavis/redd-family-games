import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { act } from 'react';

// Mock the lazy-loaded GameCanvas to avoid importing Phaser in tests
vi.mock('../components/game/GameCanvas', () => ({
  default: () => <div data-testid="game-canvas">Game Canvas Mock</div>,
}));

import App from '../App';

describe('App', () => {
  it('shows loading spinner initially', () => {
    render(<App />);
    expect(screen.getByText('Loading Reunion Quest...')).toBeInTheDocument();
  });

  it('links back to the games launcher', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: /all games/i })).toHaveAttribute('href', '../../index.html');
  });

  it('renders the game canvas after lazy load resolves', async () => {
    await act(async () => {
      render(<App />);
    });

    await waitFor(() => {
      expect(screen.getByTestId('game-canvas')).toBeInTheDocument();
    });
  });
});
