/**
 * BoatBrunchPuzzle.test.tsx — `kj-q4`
 * "What's the brand-new thing at the 2026 reunion?" → Boat ride brunch
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useGameStore } from '../../../../stores/gameStore';
import { BoatBrunchPuzzle } from '../BoatBrunchPuzzle';

const PUZZLE_ID = 'kj-q4';

function renderPuzzle(overrides: { onSolved?: () => void; onSkip?: () => void } = {}) {
  const onSolved = overrides.onSolved ?? vi.fn();
  const onSkip = overrides.onSkip ?? vi.fn();
  const result = render(
    <BoatBrunchPuzzle puzzleId={PUZZLE_ID} onSolved={onSolved} onSkip={onSkip} />
  );
  return { onSolved, onSkip, ...result };
}

describe('BoatBrunchPuzzle (kj-q4)', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('renders the puzzle prompt', () => {
      renderPuzzle();
      expect(screen.getByText(/new|exciting|brand|2026/i)).toBeInTheDocument();
    });

    it('renders 4 event icons', () => {
      renderPuzzle();
      const iconBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-event') !== null);
      expect(iconBtns).toHaveLength(4);
    });

    it('renders the boat icon', () => {
      renderPuzzle();
      expect(
        screen.getByRole('button', { name: /boat|brunch/i })
      ).toBeInTheDocument();
    });

    it('renders 4 distinct event options (boat, basketball, tent, microphone)', () => {
      renderPuzzle();
      const icons = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-event') !== null)
        .map((b) => b.getAttribute('data-event'));
      expect(new Set(icons).size).toBe(4);
    });

    it('does NOT render an "Ask a Grown-up" card', () => {
      renderPuzzle();
      expect(screen.queryByText(/ask a grown-up/i)).not.toBeInTheDocument();
    });
  });

  describe('correct selection (boat)', () => {
    it('calls onSolved after tapping boat icon', () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });

      fireEvent.click(screen.getByRole('button', { name: /boat|brunch/i }));
      expect(onSolved).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });

    it('marks boat icon as correct', () => {
      renderPuzzle();
      const boatBtn = screen.getByRole('button', { name: /boat|brunch/i });
      fireEvent.click(boatBtn);
      expect(boatBtn.className).toMatch(/correct|success|selected/i);
    });
  });

  describe('wrong selection', () => {
    function clickWrong() {
      return screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-event') !== null &&
            !/boat|brunch/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        )!;
    }

    it('does not call onSolved on wrong icon', () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });
      fireEvent.click(clickWrong());
      act(() => vi.advanceTimersByTime(1000));
      expect(onSolved).not.toHaveBeenCalled();
    });

    it('records a wrong attempt in the store', () => {
      renderPuzzle();
      fireEvent.click(clickWrong());
      expect(useGameStore.getState().hintShownFor[PUZZLE_ID]).toBe(1);
    });

    it('shows shimmer on boat icon after 2 wrong attempts', () => {
      renderPuzzle();
      const wrong = clickWrong();
      fireEvent.click(wrong);
      fireEvent.click(wrong);
      const boatBtn = screen.getByRole('button', { name: /boat|brunch/i });
      expect(boatBtn.className).toMatch(/shimmer|hint|glow/i);
    });
  });

  describe('keyboard navigation', () => {
    it('event icons are Tab-reachable', async () => {
      const user = userEvent.setup({ delay: null });
      renderPuzzle();
      const iconBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-event') !== null);
      await act(async () => { await user.tab(); });
      expect(iconBtns.some((b) => b === document.activeElement)).toBe(true);
    });

    it('Enter on boat icon triggers solve', async () => {
      const onSolved = vi.fn();
      const user = userEvent.setup({ delay: null });
      renderPuzzle({ onSolved });
      const boatBtn = screen.getByRole('button', { name: /boat|brunch/i });
      boatBtn.focus();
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
