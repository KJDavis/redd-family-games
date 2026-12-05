/**
 * MottoBannerPuzzle.test.tsx — `roberta-q1`
 * "Our family motto — finish the words!" → "stays"
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useGameStore } from '../../../../stores/gameStore';
import { MottoBannerPuzzle } from '../MottoBannerPuzzle';

const PUZZLE_ID = 'roberta-q1';

function renderPuzzle(overrides: { onSolved?: () => void; onSkip?: () => void } = {}) {
  const onSolved = overrides.onSolved ?? vi.fn();
  const onSkip = overrides.onSkip ?? vi.fn();
  const result = render(
    <MottoBannerPuzzle puzzleId={PUZZLE_ID} onSolved={onSolved} onSkip={onSkip} />
  );
  return { onSolved, onSkip, ...result };
}

describe('MottoBannerPuzzle (roberta-q1)', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('renders the motto prompt with blank', () => {
      renderPuzzle();
      expect(screen.getByText(/prays together/i)).toBeInTheDocument();
    });

    it('renders 4 word option tiles', () => {
      renderPuzzle();
      const wordBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-word') !== null);
      expect(wordBtns).toHaveLength(4);
    });

    it('renders "stays" as one of the options', () => {
      renderPuzzle();
      expect(screen.getByRole('button', { name: /^stays$/i })).toBeInTheDocument();
    });

    it('renders "Ask a Grown-up" card', () => {
      renderPuzzle();
      expect(screen.getAllByText(/ask a grown-up/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('correct selection ("stays")', () => {
    it('calls onSolved after tapping "stays"', () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });

      fireEvent.click(screen.getByRole('button', { name: /^stays$/i }));
      expect(onSolved).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });

    it('marks "stays" tile as correct', () => {
      renderPuzzle();
      const staysBtn = screen.getByRole('button', { name: /^stays$/i });
      fireEvent.click(staysBtn);
      expect(staysBtn.className).toMatch(/correct|success|selected/i);
    });
  });

  describe('wrong selection', () => {
    function clickWrong() {
      const wrong = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-word') !== null &&
            !/^stays$/i.test(b.textContent ?? '')
        )!;
      fireEvent.click(wrong);
      return wrong;
    }

    it('does not call onSolved on wrong word', () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });
      clickWrong();
      act(() => vi.advanceTimersByTime(1000));
      expect(onSolved).not.toHaveBeenCalled();
    });

    it('records a wrong attempt in the store', () => {
      renderPuzzle();
      clickWrong();
      expect(useGameStore.getState().hintShownFor[PUZZLE_ID]).toBe(1);
    });

    it('shows shimmer on "stays" after 2 wrong attempts', () => {
      renderPuzzle();
      clickWrong();
      clickWrong();
      const staysBtn = screen.getByRole('button', { name: /^stays$/i });
      expect(staysBtn.className).toMatch(/shimmer|hint|glow/i);
    });
  });

  describe('keyboard navigation', () => {
    it('word tiles are Tab-reachable', async () => {
      const user = userEvent.setup({ delay: null });
      renderPuzzle();
      const wordBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-word') !== null);
      // Tab multiple times — dismiss button in AskGrownUp comes first in DOM order
      for (let i = 0; i < 5; i++) {
        await act(async () => { await user.tab(); });
        if (wordBtns.some((b) => b === document.activeElement)) break;
      }
      expect(wordBtns.some((b) => b === document.activeElement)).toBe(true);
    });

    it('Enter on "stays" triggers solve', async () => {
      const onSolved = vi.fn();
      const user = userEvent.setup({ delay: null });
      renderPuzzle({ onSolved });
      const staysBtn = screen.getByRole('button', { name: /^stays$/i });
      staysBtn.focus();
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
      expect(screen.getByRole('button', { name: /^stays$/i })).toBeInTheDocument();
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
