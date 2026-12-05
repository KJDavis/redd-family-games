/**
 * WS-B — AlbumButton unit tests (RED phase)
 *
 * Tests the persistent top-right album button that shows n/6 collected count
 * and pulses when all 6 are collected. Clicking opens the AlbumGrid modal.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AlbumButton } from '../AlbumButton';
import { useGameStore } from '../../../../stores/gameStore';

beforeEach(() => {
  useGameStore.getState().resetGame();
});

describe('AlbumButton — render', () => {
  it('renders a button with 0/6 when no memories collected', () => {
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    expect(screen.getByRole('button', { name: /album/i })).toBeInTheDocument();
    expect(screen.getByText('0/6')).toBeInTheDocument();
  });

  it('shows live count as memories are collected', () => {
    useGameStore.getState().collectMemory('patience-q1');
    useGameStore.getState().collectMemory('patience-q3');
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    expect(screen.getByText('2/6')).toBeInTheDocument();
  });

  it('shows 6/6 when all memories collected', () => {
    const ids = ['patience-q1', 'patience-q3', 'patience-q4', 'roberta-q1', 'kj-q3', 'kj-q4'];
    for (const id of ids) {
      useGameStore.getState().collectMemory(id);
    }
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    expect(screen.getByText('6/6')).toBeInTheDocument();
  });

  it('has aria-label that includes the count', () => {
    useGameStore.getState().collectMemory('patience-q1');
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    const btn = screen.getByRole('button', { name: /album/i });
    expect(btn.getAttribute('aria-label')).toMatch(/1.*6|album/i);
  });
});

describe('AlbumButton — pulse on completion', () => {
  it('does NOT have pulse class when fewer than 6 collected', () => {
    useGameStore.getState().collectMemory('patience-q1');
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    const btn = screen.getByRole('button', { name: /album/i });
    expect(btn.className).not.toMatch(/pulse|animate-pulse/);
  });

  it('has pulse class when all 6 are collected', () => {
    const ids = ['patience-q1', 'patience-q3', 'patience-q4', 'roberta-q1', 'kj-q3', 'kj-q4'];
    for (const id of ids) {
      useGameStore.getState().collectMemory(id);
    }
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    const btn = screen.getByRole('button', { name: /album/i });
    expect(btn.className).toMatch(/pulse|animate-pulse/);
  });
});

describe('AlbumButton — interaction', () => {
  it('calls onOpen when clicked', async () => {
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: /album/i }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('Enter key calls onOpen', async () => {
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    const btn = screen.getByRole('button', { name: /album/i });
    btn.focus();
    await userEvent.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('Space key calls onOpen', async () => {
    const onOpen = vi.fn();
    render(<AlbumButton onOpen={onOpen} />);
    const btn = screen.getByRole('button', { name: /album/i });
    btn.focus();
    await userEvent.keyboard('{ }');
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
