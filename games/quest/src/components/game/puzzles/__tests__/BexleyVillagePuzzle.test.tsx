/**
 * BexleyVillagePuzzle.test.tsx — `patience-q4`
 * "Which town in Liberia did the Redds call home?" → Bexley (tap right house)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useGameStore } from '../../../../stores/gameStore';
import { BexleyVillagePuzzle } from '../BexleyVillagePuzzle';

const PUZZLE_ID = 'patience-q4';

function renderPuzzle(overrides: { onSolved?: () => void; onSkip?: () => void } = {}) {
  const onSolved = overrides.onSolved ?? vi.fn();
  const onSkip = overrides.onSkip ?? vi.fn();
  const result = render(
    <BexleyVillagePuzzle puzzleId={PUZZLE_ID} onSolved={onSolved} onSkip={onSkip} />
  );
  return { onSolved, onSkip, ...result };
}

describe('BexleyVillagePuzzle (patience-q4)', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('renders the puzzle prompt about the town', () => {
      renderPuzzle();
      // Use getAllByText since the AskGrownUp card also mentions town/Liberia
      const matches = screen.getAllByText(/town|home|liberia/i);
      expect(matches.length).toBeGreaterThanOrEqual(1);
    });

    it('renders 4 houses', () => {
      renderPuzzle();
      const houseBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-house') !== null);
      expect(houseBtns).toHaveLength(4);
    });

    it('renders the Bexley house', () => {
      renderPuzzle();
      expect(screen.getByRole('button', { name: /bexley/i })).toBeInTheDocument();
    });

    it('renders "Ask a Grown-up" side card', () => {
      renderPuzzle();
      // The card heading is "Ask a Grown-up!" — match at least one occurrence
      expect(screen.getAllByText(/ask a grown-up/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('correct selection (Bexley)', () => {
    it('calls onSolved with puzzleId after tapping Bexley', async () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });

      fireEvent.click(screen.getByRole('button', { name: /bexley/i }));
      expect(onSolved).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });

    it('marks Bexley house as correct', () => {
      renderPuzzle();
      const bexleyBtn = screen.getByRole('button', { name: /bexley/i });
      fireEvent.click(bexleyBtn);
      expect(bexleyBtn.className).toMatch(/correct|success|selected/i);
    });
  });

  describe('wrong selection', () => {
    it('does not call onSolved on wrong house', () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });
      const wrong = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-house') !== null &&
            !/bexley/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        )!;
      fireEvent.click(wrong);
      act(() => vi.advanceTimersByTime(1000));
      expect(onSolved).not.toHaveBeenCalled();
    });

    it('records a wrong attempt in the store', () => {
      renderPuzzle();
      const wrong = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-house') !== null &&
            !/bexley/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        )!;
      fireEvent.click(wrong);
      expect(useGameStore.getState().hintShownFor[PUZZLE_ID]).toBe(1);
    });

    it('shows shimmer on Bexley house after 2 wrong attempts', () => {
      renderPuzzle();
      const wrong = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-house') !== null &&
            !/bexley/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        )!;
      fireEvent.click(wrong);
      fireEvent.click(wrong);
      const bexleyBtn = screen.getByRole('button', { name: /bexley/i });
      expect(bexleyBtn.className).toMatch(/shimmer|hint|glow/i);
    });
  });

  describe('keyboard navigation', () => {
    it('house buttons are Tab-reachable', async () => {
      const user = userEvent.setup({ delay: null });
      renderPuzzle();
      const houseBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-house') !== null);
      // Tab multiple times to cycle past any dismiss/skip buttons
      for (let i = 0; i < 5; i++) {
        await act(async () => { await user.tab(); });
        if (houseBtns.some((b) => b === document.activeElement)) break;
      }
      expect(houseBtns.some((b) => b === document.activeElement)).toBe(true);
    });

    it('Enter on Bexley triggers solve', async () => {
      const onSolved = vi.fn();
      const user = userEvent.setup({ delay: null });
      renderPuzzle({ onSolved });
      const bexleyBtn = screen.getByRole('button', { name: /bexley/i });
      bexleyBtn.focus();
      await act(async () => { await user.keyboard('{Enter}'); });
      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });
  });

  describe('"Ask a Grown-up" card', () => {
    it('is dismissable without closing puzzle', () => {
      renderPuzzle();
      const dismissBtn = screen.getByRole('button', { name: /dismiss|close|got it/i });
      fireEvent.click(dismissBtn);
      expect(screen.queryByText(/ask a grown-up/i)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /bexley/i })).toBeInTheDocument();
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
