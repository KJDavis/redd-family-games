/**
 * EightBranchesPuzzle.test.tsx — `patience-q3`
 * "How many branches grew from our family tree?" → 8
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useGameStore } from '../../../../stores/gameStore';
import { EightBranchesPuzzle } from '../EightBranchesPuzzle';

const PUZZLE_ID = 'patience-q3';

function renderPuzzle(overrides: { onSolved?: () => void; onSkip?: () => void } = {}) {
  const onSolved = overrides.onSolved ?? vi.fn();
  const onSkip = overrides.onSkip ?? vi.fn();
  const result = render(
    <EightBranchesPuzzle puzzleId={PUZZLE_ID} onSolved={onSolved} onSkip={onSkip} />
  );
  return { onSolved, onSkip, ...result };
}

describe('EightBranchesPuzzle (patience-q3)', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('renders the puzzle prompt about the family tree', () => {
      renderPuzzle();
      expect(screen.getByText(/branch|tree|family/i)).toBeInTheDocument();
    });

    it('renders a tree that can be tapped/clicked', () => {
      renderPuzzle();
      expect(screen.getByRole('button', { name: /tree|tap the tree/i })).toBeInTheDocument();
    });

    it('renders number tiles after tapping the tree', () => {
      renderPuzzle();
      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      // Number tiles should appear
      expect(screen.getByRole('button', { name: /^8$|eight/i })).toBeInTheDocument();
    });

    it('renders exactly 3 number tiles (6, 7, 8)', () => {
      renderPuzzle();
      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      const numBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-number') !== null);
      expect(numBtns).toHaveLength(3);
    });
  });

  describe('correct selection (8)', () => {
    it('calls onSolved after choosing 8', async () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });

      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      fireEvent.click(screen.getByRole('button', { name: /^8$|eight/i }));
      expect(onSolved).not.toHaveBeenCalled(); // delay

      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });

    it('shows a correct-state indicator on tile 8', () => {
      renderPuzzle();
      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      const eightBtn = screen.getByRole('button', { name: /^8$|eight/i });
      fireEvent.click(eightBtn);
      expect(eightBtn.className).toMatch(/correct|success|selected/i);
    });
  });

  describe('wrong selection', () => {
    it('does not call onSolved when 6 is tapped', () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });
      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      fireEvent.click(screen.getByRole('button', { name: /^6$|six/i }));
      act(() => vi.advanceTimersByTime(1000));
      expect(onSolved).not.toHaveBeenCalled();
    });

    it('records a wrong attempt in the store when 7 is tapped', () => {
      renderPuzzle();
      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      fireEvent.click(screen.getByRole('button', { name: /^7$|seven/i }));
      expect(useGameStore.getState().hintShownFor[PUZZLE_ID]).toBe(1);
    });

    it('shows shimmer on 8 tile after 2 wrong attempts', () => {
      renderPuzzle();
      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      const sixBtn = screen.getByRole('button', { name: /^6$|six/i });
      fireEvent.click(sixBtn);
      fireEvent.click(sixBtn);
      const eightBtn = screen.getByRole('button', { name: /^8$|eight/i });
      expect(eightBtn.className).toMatch(/shimmer|hint|glow/i);
    });
  });

  describe('keyboard navigation', () => {
    it('number tiles are reachable by Tab', async () => {
      const user = userEvent.setup({ delay: null });
      renderPuzzle();
      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      const numBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-number') !== null);
      await act(async () => { await user.tab(); });
      const focused = document.activeElement;
      expect(numBtns.some((b) => b === focused)).toBe(true);
    });

    it('Enter on 8 tile triggers solve', async () => {
      const onSolved = vi.fn();
      const user = userEvent.setup({ delay: null });
      renderPuzzle({ onSolved });
      fireEvent.click(screen.getByRole('button', { name: /tree|tap the tree/i }));
      const eightBtn = screen.getByRole('button', { name: /^8$|eight/i });
      eightBtn.focus();
      await act(async () => { await user.keyboard('{Enter}'); });
      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });
  });

  describe('skip', () => {
    it('calls onSkip', () => {
      const onSkip = vi.fn();
      renderPuzzle({ onSkip });
      fireEvent.click(screen.getByRole('button', { name: /skip/i }));
      expect(onSkip).toHaveBeenCalled();
    });
  });
});
