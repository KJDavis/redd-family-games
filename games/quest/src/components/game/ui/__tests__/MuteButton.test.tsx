/**
 * WS-D — MuteButton tests
 *
 * Toggles audioMuted in the gameStore and swaps the speaker on/off icon.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MuteButton } from '../MuteButton';
import { useGameStore } from '../../../../stores/gameStore';

beforeEach(() => {
  useGameStore.getState().resetGame();
});

describe('MuteButton — render', () => {
  it('renders a button with the speaker-on icon when not muted', () => {
    render(<MuteButton />);
    expect(screen.getByTestId('mute-button')).toBeInTheDocument();
    expect(screen.getByTestId('mute-icon-on')).toBeInTheDocument();
    expect(screen.queryByTestId('mute-icon-off')).not.toBeInTheDocument();
  });

  it('renders the speaker-off icon when muted', () => {
    act(() => {
      useGameStore.getState().setAudioMuted(true);
    });
    render(<MuteButton />);
    expect(screen.getByTestId('mute-icon-off')).toBeInTheDocument();
    expect(screen.queryByTestId('mute-icon-on')).not.toBeInTheDocument();
  });

  it('aria-label reflects the current state', () => {
    const { rerender } = render(<MuteButton />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Mute sound');

    act(() => {
      useGameStore.getState().setAudioMuted(true);
    });
    rerender(<MuteButton />);

    expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Unmute sound');
  });

  it('aria-pressed mirrors muted state', () => {
    render(<MuteButton />);
    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('MuteButton — interaction', () => {
  it('clicking toggles audioMuted in the store', async () => {
    render(<MuteButton />);
    expect(useGameStore.getState().audioMuted).toBe(false);

    await userEvent.click(screen.getByRole('button'));
    expect(useGameStore.getState().audioMuted).toBe(true);

    await userEvent.click(screen.getByRole('button'));
    expect(useGameStore.getState().audioMuted).toBe(false);
  });

  it('clicking while muted unmutes and swaps the icon', async () => {
    act(() => {
      useGameStore.getState().setAudioMuted(true);
    });
    render(<MuteButton />);
    expect(screen.getByTestId('mute-icon-off')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button'));

    expect(useGameStore.getState().audioMuted).toBe(false);
    expect(screen.getByTestId('mute-icon-on')).toBeInTheDocument();
    expect(screen.queryByTestId('mute-icon-off')).not.toBeInTheDocument();
  });
});
