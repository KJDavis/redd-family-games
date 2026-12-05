/**
 * WS-B — AlbumGrid unit tests (RED phase)
 *
 * Tests the album grid modal content: silhouettes for uncollected cards,
 * illustrated cards for collected, completion state, and accessibility.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AlbumGrid } from '../AlbumGrid';
import { useGameStore } from '../../../../stores/gameStore';

const PUZZLE_IDS = [
  'patience-q1',
  'patience-q3',
  'patience-q4',
  'roberta-q1',
  'kj-q3',
  'kj-q4',
] as const;

beforeEach(() => {
  useGameStore.getState().resetGame();
});

describe('AlbumGrid — render: empty state', () => {
  it('renders 6 cards total (all silhouettes when nothing collected)', () => {
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    // All 6 uncollected cards should show silhouette
    const silhouettes = screen.getAllByLabelText(/not yet collected/i);
    expect(silhouettes).toHaveLength(6);
  });

  it('renders the modal heading', () => {
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    expect(screen.getByText(/photo album/i)).toBeInTheDocument();
  });

  it('shows the 0/6 count', () => {
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    // The modal title contains "Photo Album — 0/6"
    expect(screen.getAllByText(/0\/6|0 of 6/i).length).toBeGreaterThanOrEqual(1);
  });
});

describe('AlbumGrid — render: partial collection', () => {
  it('shows collected cards for collected memories', () => {
    useGameStore.getState().collectMemory('patience-q1');
    useGameStore.getState().collectMemory('roberta-q1');
    render(<AlbumGrid isOpen onClose={vi.fn()} />);

    // 4 silhouettes remain
    const silhouettes = screen.getAllByLabelText(/not yet collected/i);
    expect(silhouettes).toHaveLength(4);
  });

  it('collected card has caption text (≤120 chars)', () => {
    useGameStore.getState().collectMemory('patience-q1');
    render(<AlbumGrid isOpen onClose={vi.fn()} />);

    // The patience-q1 card should have visible caption text
    // Caption is short (<= 120 chars per spec)
    const captionEl = screen.getByTestId('album-card-caption-patience-q1');
    expect(captionEl.textContent!.length).toBeLessThanOrEqual(120);
    expect(captionEl.textContent!.length).toBeGreaterThan(0);
  });

  it('collected card shows the frame title', () => {
    useGameStore.getState().collectMemory('patience-q1');
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    // patience-q1 title from collectibles data should appear
    expect(screen.getByTestId('album-card-title-patience-q1')).toBeInTheDocument();
  });

  it('shows correct count when some collected', () => {
    useGameStore.getState().collectMemory('patience-q1');
    useGameStore.getState().collectMemory('kj-q3');
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    // Modal title shows "Photo Album — 2/6"
    expect(screen.getAllByText(/2\/6|2 of 6/i).length).toBeGreaterThanOrEqual(1);
  });
});

describe('AlbumGrid — render: completion state', () => {
  beforeEach(() => {
    for (const id of PUZZLE_IDS) {
      useGameStore.getState().collectMemory(id);
    }
  });

  it('shows 0 silhouettes when all 6 collected', () => {
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    const silhouettes = screen.queryAllByLabelText(/not yet collected/i);
    expect(silhouettes).toHaveLength(0);
  });

  it('shows "Print / Screenshot" hint in completion state', () => {
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    expect(screen.getByText(/print|screenshot/i)).toBeInTheDocument();
  });

  it('shows "Show your album!" call-to-action in completion state', () => {
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    expect(screen.getByText(/show your album/i)).toBeInTheDocument();
  });

  it('shows the count as 6/6', () => {
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    expect(screen.getAllByText(/6\/6|6 of 6/i).length).toBeGreaterThanOrEqual(1);
  });
});

describe('AlbumGrid — accessibility', () => {
  it('is closed when isOpen=false', () => {
    render(<AlbumGrid isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders as a dialog with aria-modal when open', () => {
    render(<AlbumGrid isOpen onClose={vi.fn()} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('Escape key calls onClose', () => {
    const onClose = vi.fn();
    render(<AlbumGrid isOpen onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('overlay click calls onClose', async () => {
    const onClose = vi.fn();
    render(<AlbumGrid isOpen onClose={onClose} />);
    const dialog = screen.getByRole('dialog');
    // Click the overlay (the dialog backdrop itself, not its content)
    fireEvent.mouseDown(dialog);
    fireEvent.mouseUp(dialog);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('close button is present and calls onClose', async () => {
    const onClose = vi.fn();
    render(<AlbumGrid isOpen onClose={onClose} />);
    const closeBtn = screen.getByLabelText(/close modal/i);
    await userEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalled();
  });
});

describe('AlbumGrid — contract: collectible IDs match puzzle IDs', () => {
  it('all 6 collectible IDs are represented in the grid', () => {
    // Collect all to see all cards rendered
    for (const id of PUZZLE_IDS) {
      useGameStore.getState().collectMemory(id);
    }
    render(<AlbumGrid isOpen onClose={vi.fn()} />);

    for (const id of PUZZLE_IDS) {
      expect(screen.getByTestId(`album-card-title-${id}`)).toBeInTheDocument();
    }
  });
});
