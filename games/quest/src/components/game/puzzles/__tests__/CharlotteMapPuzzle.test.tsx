/**
 * CharlotteMapPuzzle.test.tsx — `kj-q3`
 * "Where is the 2026 family reunion?" → Charlotte, NC
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useGameStore } from '../../../../stores/gameStore';
import { CharlotteMapPuzzle } from '../CharlotteMapPuzzle';

const PUZZLE_ID = 'kj-q3';

function renderPuzzle(overrides: { onSolved?: () => void; onSkip?: () => void } = {}) {
  const onSolved = overrides.onSolved ?? vi.fn();
  const onSkip = overrides.onSkip ?? vi.fn();
  const result = render(
    <CharlotteMapPuzzle puzzleId={PUZZLE_ID} onSolved={onSolved} onSkip={onSkip} />
  );
  return { onSolved, onSkip, ...result };
}

describe('CharlotteMapPuzzle (kj-q3)', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('renders the puzzle prompt about the 2026 reunion', () => {
      renderPuzzle();
      expect(screen.getByText(/2026|reunion/i)).toBeInTheDocument();
    });

    it('renders Charlotte as a tappable city pin', () => {
      renderPuzzle();
      expect(
        screen.getByRole('button', { name: /charlotte/i })
      ).toBeInTheDocument();
    });

    it('renders at least 3 city pins (decoys + correct)', () => {
      renderPuzzle();
      const cityBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-city') !== null);
      expect(cityBtns.length).toBeGreaterThanOrEqual(3);
    });

    it('does NOT render an "Ask a Grown-up" card', () => {
      renderPuzzle();
      expect(screen.queryByText(/ask a grown-up/i)).not.toBeInTheDocument();
    });
  });

  describe('correct selection (Charlotte)', () => {
    it('calls onSolved after tapping Charlotte', () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });

      fireEvent.click(screen.getByRole('button', { name: /charlotte/i }));
      expect(onSolved).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });

    it('marks Charlotte pin as correct', () => {
      renderPuzzle();
      const btn = screen.getByRole('button', { name: /charlotte/i });
      fireEvent.click(btn);
      expect(btn.className).toMatch(/correct|success|selected/i);
    });
  });

  describe('wrong selection', () => {
    function clickWrong() {
      return screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-city') !== null &&
            !/charlotte/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        )!;
    }

    it('does not call onSolved on wrong city', () => {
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

    it('shows shimmer on Charlotte after 2 wrong attempts', () => {
      renderPuzzle();
      const wrong = clickWrong();
      fireEvent.click(wrong);
      fireEvent.click(wrong);
      const charlotteBtn = screen.getByRole('button', { name: /charlotte/i });
      expect(charlotteBtn.className).toMatch(/shimmer|hint|glow/i);
    });
  });

  describe('keyboard navigation', () => {
    it('city pins are Tab-reachable', async () => {
      const user = userEvent.setup({ delay: null });
      renderPuzzle();
      const cityBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-city') !== null);
      await act(async () => { await user.tab(); });
      expect(cityBtns.some((b) => b === document.activeElement)).toBe(true);
    });

    it('Enter on Charlotte triggers solve', async () => {
      const onSolved = vi.fn();
      const user = userEvent.setup({ delay: null });
      renderPuzzle({ onSolved });
      const btn = screen.getByRole('button', { name: /charlotte/i });
      btn.focus();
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
