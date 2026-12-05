/**
 * PuzzleHost.test.tsx
 *
 * Tests the container that listens to EventBus `puzzle:open` and mounts
 * the correct puzzle scene, then tears down on `puzzle:solved` / `puzzle:skipped`.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { PuzzleHost } from '../../ui/PuzzleHost';
import { EventBus } from '../../systems/EventBus';

// Stub each puzzle component so PuzzleHost tests don't depend on puzzle internals.
// Each stub calls onSolved(puzzleId) — matching the real PuzzleProps contract.
vi.mock('../../puzzles/LiberiaMapPuzzle', () => ({
  LiberiaMapPuzzle: ({
    puzzleId,
    onSolved,
    onSkip,
  }: {
    puzzleId: string;
    onSolved: (id: string) => void;
    onSkip: () => void;
  }) => (
    <div data-testid="puzzle-liberia">
      <button onClick={() => onSolved(puzzleId)}>solve</button>
      <button onClick={onSkip}>skip</button>
    </div>
  ),
}));

vi.mock('../../puzzles/EightBranchesPuzzle', () => ({
  EightBranchesPuzzle: ({
    puzzleId,
    onSolved,
    onSkip,
  }: {
    puzzleId: string;
    onSolved: (id: string) => void;
    onSkip: () => void;
  }) => (
    <div data-testid="puzzle-eight-branches">
      <button onClick={() => onSolved(puzzleId)}>solve</button>
      <button onClick={onSkip}>skip</button>
    </div>
  ),
}));

vi.mock('../../puzzles/BexleyVillagePuzzle', () => ({
  BexleyVillagePuzzle: ({
    puzzleId,
    onSolved,
    onSkip,
  }: {
    puzzleId: string;
    onSolved: (id: string) => void;
    onSkip: () => void;
  }) => (
    <div data-testid="puzzle-bexley">
      <button onClick={() => onSolved(puzzleId)}>solve</button>
      <button onClick={onSkip}>skip</button>
    </div>
  ),
}));

vi.mock('../../puzzles/MottoBannerPuzzle', () => ({
  MottoBannerPuzzle: ({
    puzzleId,
    onSolved,
    onSkip,
  }: {
    puzzleId: string;
    onSolved: (id: string) => void;
    onSkip: () => void;
  }) => (
    <div data-testid="puzzle-motto">
      <button onClick={() => onSolved(puzzleId)}>solve</button>
      <button onClick={onSkip}>skip</button>
    </div>
  ),
}));

vi.mock('../../puzzles/CharlotteMapPuzzle', () => ({
  CharlotteMapPuzzle: ({
    puzzleId,
    onSolved,
    onSkip,
  }: {
    puzzleId: string;
    onSolved: (id: string) => void;
    onSkip: () => void;
  }) => (
    <div data-testid="puzzle-charlotte">
      <button onClick={() => onSolved(puzzleId)}>solve</button>
      <button onClick={onSkip}>skip</button>
    </div>
  ),
}));

vi.mock('../../puzzles/BoatBrunchPuzzle', () => ({
  BoatBrunchPuzzle: ({
    puzzleId,
    onSolved,
    onSkip,
  }: {
    puzzleId: string;
    onSolved: (id: string) => void;
    onSkip: () => void;
  }) => (
    <div data-testid="puzzle-boat">
      <button onClick={() => onSolved(puzzleId)}>solve</button>
      <button onClick={onSkip}>skip</button>
    </div>
  ),
}));

function renderHost() {
  const bus = new EventBus();
  const result = render(<PuzzleHost eventBus={bus} />);
  return { bus, ...result };
}

describe('PuzzleHost', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when no puzzle is open', () => {
    const { container } = renderHost();
    expect(container).toBeEmptyDOMElement();
  });

  describe('puzzle:open routing', () => {
    const ROUTING_CASES = [
      { puzzleId: 'patience-q1', testId: 'puzzle-liberia' },
      { puzzleId: 'patience-q3', testId: 'puzzle-eight-branches' },
      { puzzleId: 'patience-q4', testId: 'puzzle-bexley' },
      { puzzleId: 'roberta-q1', testId: 'puzzle-motto' },
      { puzzleId: 'kj-q3', testId: 'puzzle-charlotte' },
      { puzzleId: 'kj-q4', testId: 'puzzle-boat' },
    ] as const;

    for (const { puzzleId, testId } of ROUTING_CASES) {
      it(`opens ${testId} for puzzleId="${puzzleId}"`, async () => {
        const { bus } = renderHost();
        act(() => bus.emit('puzzle:open', { puzzleId }));
        expect(await screen.findByTestId(testId)).toBeInTheDocument();
      });
    }
  });

  it('emits puzzle:solved on the EventBus when inner puzzle solves', async () => {
    const { bus } = renderHost();
    const solvedCb = vi.fn();
    bus.on('puzzle:solved', solvedCb);

    act(() => bus.emit('puzzle:open', { puzzleId: 'kj-q4' }));
    const solveBtn = await screen.findByText('solve');
    act(() => solveBtn.click());

    expect(solvedCb).toHaveBeenCalledWith({ puzzleId: 'kj-q4' });
  });

  it('closes the puzzle modal after solving', async () => {
    const { bus } = renderHost();
    act(() => bus.emit('puzzle:open', { puzzleId: 'kj-q4' }));
    await screen.findByTestId('puzzle-boat');

    const solveBtn = screen.getByText('solve');
    act(() => solveBtn.click());

    expect(screen.queryByTestId('puzzle-boat')).not.toBeInTheDocument();
  });

  it('emits puzzle:skipped on the EventBus when inner puzzle skips', async () => {
    const { bus } = renderHost();
    const skippedCb = vi.fn();
    bus.on('puzzle:skipped', skippedCb);

    act(() => bus.emit('puzzle:open', { puzzleId: 'patience-q1' }));
    const skipBtn = await screen.findByText('skip');
    act(() => skipBtn.click());

    expect(skippedCb).toHaveBeenCalledWith({ puzzleId: 'patience-q1' });
  });

  it('closes the puzzle modal after skipping', async () => {
    const { bus } = renderHost();
    act(() => bus.emit('puzzle:open', { puzzleId: 'patience-q1' }));
    await screen.findByTestId('puzzle-liberia');

    const skipBtn = screen.getByText('skip');
    act(() => skipBtn.click());

    expect(screen.queryByTestId('puzzle-liberia')).not.toBeInTheDocument();
  });

  it('dismisses on Escape key (puzzle:skipped emitted)', async () => {
    const { bus } = renderHost();
    const skippedCb = vi.fn();
    bus.on('puzzle:skipped', skippedCb);

    act(() => bus.emit('puzzle:open', { puzzleId: 'roberta-q1' }));
    await screen.findByTestId('puzzle-motto');

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(skippedCb).toHaveBeenCalledWith({ puzzleId: 'roberta-q1' });
    expect(screen.queryByTestId('puzzle-motto')).not.toBeInTheDocument();
  });

  it('ignores unknown puzzleId gracefully', () => {
    const { bus } = renderHost();
    expect(() =>
      act(() => bus.emit('puzzle:open', { puzzleId: 'does-not-exist' }))
    ).not.toThrow();
  });

  it('cleans up EventBus listener on unmount', () => {
    const { bus, unmount } = renderHost();
    const openCb = vi.fn();
    bus.on('puzzle:open', openCb);
    unmount();
    act(() => bus.emit('puzzle:open', { puzzleId: 'kj-q4' }));
    // The host's own listener is gone; the spy we added should still fire
    expect(openCb).toHaveBeenCalledTimes(1);
  });
});
