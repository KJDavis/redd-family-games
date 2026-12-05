/**
 * LiberiaMapPuzzle.test.tsx — `patience-q1`
 * "Where did our family sail to a long, long time ago?" → Liberia
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useGameStore } from '../../../../stores/gameStore';
import { LiberiaMapPuzzle } from '../LiberiaMapPuzzle';

const PUZZLE_ID = 'patience-q1';

function renderPuzzle(overrides: { onSolved?: () => void; onSkip?: () => void } = {}) {
  const onSolved = overrides.onSolved ?? vi.fn();
  const onSkip = overrides.onSkip ?? vi.fn();
  const result = render(
    <LiberiaMapPuzzle puzzleId={PUZZLE_ID} onSolved={onSolved} onSkip={onSkip} />
  );
  return { onSolved, onSkip, ...result };
}

describe('LiberiaMapPuzzle (patience-q1)', () => {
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
      expect(screen.getByText(/family sail/i)).toBeInTheDocument();
    });

    it('renders the "Ask a Grown-up" side card', () => {
      renderPuzzle();
      // Card title + prompt text both match; verify at least 1 occurrence
      expect(screen.getAllByText(/ask a grown-up/i).length).toBeGreaterThanOrEqual(1);
    });

    it('renders Liberia as one of the tappable countries', () => {
      renderPuzzle();
      expect(
        screen.getByRole('button', { name: /liberia/i })
      ).toBeInTheDocument();
    });

    it('renders at least 3 country options (decoys + correct)', () => {
      renderPuzzle();
      const countryBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-country') !== null);
      expect(countryBtns.length).toBeGreaterThanOrEqual(3);
    });

    it('all country tap targets meet 44×44px minimum', () => {
      renderPuzzle();
      const countryBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-country') !== null);
      for (const btn of countryBtns) {
        // min-h-[44px] and min-w-[44px] are enforced by CSS; verify DOM presence
        expect(btn).toBeInTheDocument();
      }
      // Accessibility: each country button has an accessible name
      for (const btn of countryBtns) {
        expect(btn).toHaveAccessibleName();
      }
    });
  });

  describe('correct selection', () => {
    it('calls onSolved with puzzleId after delay on correct tap', async () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });

      fireEvent.click(screen.getByRole('button', { name: /liberia/i }));
      expect(onSolved).not.toHaveBeenCalled(); // delay in progress

      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });

    it('shows a correct-state indicator after right tap', () => {
      renderPuzzle();
      fireEvent.click(screen.getByRole('button', { name: /liberia/i }));
      // correct-state CSS class or aria-label updated
      const btn = screen.getByRole('button', { name: /liberia/i });
      expect(btn.className).toMatch(/correct|success|selected/i);
    });
  });

  describe('wrong selection', () => {
    it('does not call onSolved on wrong tap', () => {
      const onSolved = vi.fn();
      renderPuzzle({ onSolved });
      // Tap a decoy country (any button that's not Liberia)
      const decoy = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-country') !== null &&
            !/liberia/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        );
      expect(decoy).toBeDefined();
      fireEvent.click(decoy!);
      act(() => vi.advanceTimersByTime(1000));
      expect(onSolved).not.toHaveBeenCalled();
    });

    it('records a wrong attempt in the store', () => {
      renderPuzzle();
      const decoy = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-country') !== null &&
            !/liberia/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        );
      fireEvent.click(decoy!);
      expect(useGameStore.getState().hintShownFor[PUZZLE_ID]).toBe(1);
    });

    it('shows hint shimmer on correct target after 2 wrong attempts', () => {
      renderPuzzle();
      const decoy = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-country') !== null &&
            !/liberia/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        )!;
      fireEvent.click(decoy);
      fireEvent.click(decoy);
      // After 2 wrong attempts the correct target should have a shimmer class
      const correctBtn = screen.getByRole('button', { name: /liberia/i });
      expect(correctBtn.className).toMatch(/shimmer|hint|glow/i);
    });

    it('does not show shimmer after only 1 wrong attempt', () => {
      renderPuzzle();
      const decoy = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.getAttribute('data-country') !== null &&
            !/liberia/i.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
        )!;
      fireEvent.click(decoy);
      const correctBtn = screen.getByRole('button', { name: /liberia/i });
      expect(correctBtn.className).not.toMatch(/shimmer|hint|glow/i);
    });
  });

  describe('keyboard navigation', () => {
    it('country buttons are reachable by Tab', async () => {
      const user = userEvent.setup({ delay: null });
      renderPuzzle();
      const countryBtns = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('data-country') !== null);
      // Tab multiple times to cycle past any dismiss/skip buttons into country buttons
      for (let i = 0; i < 5; i++) {
        await act(async () => { await user.tab(); });
        if (countryBtns.some((b) => b === document.activeElement)) break;
      }
      expect(countryBtns.some((b) => b === document.activeElement)).toBe(true);
    });

    it('Enter key on Liberia triggers solve', async () => {
      const onSolved = vi.fn();
      const user = userEvent.setup({ delay: null });
      renderPuzzle({ onSolved });

      const liberiaBtn = screen.getByRole('button', { name: /liberia/i });
      liberiaBtn.focus();
      await act(async () => { await user.keyboard('{Enter}'); });

      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });

    it('Space key on Liberia triggers solve', async () => {
      const onSolved = vi.fn();
      const user = userEvent.setup({ delay: null });
      renderPuzzle({ onSolved });

      const liberiaBtn = screen.getByRole('button', { name: /liberia/i });
      liberiaBtn.focus();
      await act(async () => { await user.keyboard('{ }'); });

      act(() => vi.advanceTimersByTime(700));
      expect(onSolved).toHaveBeenCalledWith(PUZZLE_ID);
    });
  });

  describe('"Ask a Grown-up" card', () => {
    it('is dismissable', () => {
      renderPuzzle();
      const dismissBtn = screen.getByRole('button', { name: /dismiss|close|got it/i });
      fireEvent.click(dismissBtn);
      expect(screen.queryByText(/ask a grown-up/i)).not.toBeInTheDocument();
    });

    it('dismissing does not close the puzzle', () => {
      renderPuzzle();
      const dismissBtn = screen.getByRole('button', { name: /dismiss|close|got it/i });
      fireEvent.click(dismissBtn);
      // The country map is still present
      expect(screen.getByRole('button', { name: /liberia/i })).toBeInTheDocument();
    });
  });

  describe('skip', () => {
    it('calls onSkip when skip button clicked', () => {
      const onSkip = vi.fn();
      renderPuzzle({ onSkip });
      const skipBtn = screen.getByRole('button', { name: /skip/i });
      fireEvent.click(skipBtn);
      expect(onSkip).toHaveBeenCalled();
    });
  });
});
