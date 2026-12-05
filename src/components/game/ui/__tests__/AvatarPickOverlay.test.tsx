import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AvatarPickOverlay } from '../AvatarPickOverlay';
import { useGameStore } from '../../../../stores/gameStore';
import { EventBus } from '../../systems/EventBus';

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────

function makeEventBus(): EventBus {
  return new EventBus();
}

beforeEach(() => {
  useGameStore.getState().resetGame();
});

// ────────────────────────────────────────────────────────────
// Render tests
// ────────────────────────────────────────────────────────────

describe('AvatarPickOverlay — render', () => {
  it('renders a heading', () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    expect(
      screen.getByRole('heading', { name: /choose your avatar/i })
    ).toBeInTheDocument();
  });

  it('renders exactly 6 avatar tiles', () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const tiles = screen.getAllByRole('button', { name: /avatar/i });
    // One of the buttons is "Start" — filter to just avatar tiles
    const avatarTiles = tiles.filter((btn) =>
      btn.getAttribute('data-avatar-id') !== null
    );
    expect(avatarTiles).toHaveLength(6);
  });

  it('renders a Start button', () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    expect(screen.getByRole('button', { name: /start/i })).toBeInTheDocument();
  });

  it('Start button is disabled when no avatar is selected', () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    expect(screen.getByRole('button', { name: /start/i })).toBeDisabled();
  });

  it('overlay has aria-modal and role="dialog"', () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });
});

// ────────────────────────────────────────────────────────────
// Selection behaviour
// ────────────────────────────────────────────────────────────

describe('AvatarPickOverlay — selection', () => {
  it('selecting a tile enables the Start button', async () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const firstTile = screen.getAllByRole('button').find(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    )!;
    await userEvent.click(firstTile);
    expect(screen.getByRole('button', { name: /start/i })).toBeEnabled();
  });

  it('confirming (Start) updates avatarId in the store with the selected tile', async () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );
    const target = tiles[2]!;
    const avatarId = target.getAttribute('data-avatar-id')!;

    await userEvent.click(target);
    await userEvent.click(screen.getByRole('button', { name: /start/i }));

    expect(useGameStore.getState().avatarId).toBe(avatarId);
  });

  it('selected tile receives aria-pressed="true"', async () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );
    const target = tiles[1]!;

    await userEvent.click(target);

    expect(target).toHaveAttribute('aria-pressed', 'true');
  });

  it('only one tile is selected at a time', async () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );

    await userEvent.click(tiles[0]!);
    await userEvent.click(tiles[3]!);

    const pressed = tiles.filter(
      (btn) => btn.getAttribute('aria-pressed') === 'true'
    );
    expect(pressed).toHaveLength(1);
    expect(pressed[0]).toBe(tiles[3]);
  });

  it('last selected tile wins when Start is clicked', async () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );

    await userEvent.click(tiles[0]!);
    await userEvent.click(tiles[4]!);
    const lastId = tiles[4]!.getAttribute('data-avatar-id');

    await userEvent.click(screen.getByRole('button', { name: /start/i }));

    expect(useGameStore.getState().avatarId).toBe(lastId);
  });
});

// ────────────────────────────────────────────────────────────
// Confirm / emit behaviour
// ────────────────────────────────────────────────────────────

describe('AvatarPickOverlay — confirm', () => {
  it('clicking Start emits quest:avatar-confirmed on the EventBus', async () => {
    const eventBus = makeEventBus();
    const handler = vi.fn();
    eventBus.on('quest:avatar-confirmed', handler);

    render(<AvatarPickOverlay eventBus={eventBus} />);

    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );
    await userEvent.click(tiles[0]!);
    await userEvent.click(screen.getByRole('button', { name: /start/i }));

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ avatarId: tiles[0]!.getAttribute('data-avatar-id') });
  });

  it('clicking Start while disabled does NOT emit the event', () => {
    const eventBus = makeEventBus();
    const handler = vi.fn();
    eventBus.on('quest:avatar-confirmed', handler);

    render(<AvatarPickOverlay eventBus={eventBus} />);
    fireEvent.click(screen.getByRole('button', { name: /start/i }));

    expect(handler).not.toHaveBeenCalled();
  });

  it('calls onConfirm callback after confirming', async () => {
    const onConfirm = vi.fn();
    render(<AvatarPickOverlay eventBus={makeEventBus()} onConfirm={onConfirm} />);

    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );
    await userEvent.click(tiles[0]!);
    await userEvent.click(screen.getByRole('button', { name: /start/i }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

// ────────────────────────────────────────────────────────────
// Keyboard navigation
// ────────────────────────────────────────────────────────────

describe('AvatarPickOverlay — keyboard', () => {
  it('avatar tiles are Tab-reachable (not tabIndex=-1)', () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );
    for (const tile of tiles) {
      expect(tile).not.toHaveAttribute('tabindex', '-1');
    }
  });

  it('Enter key on a tile selects it', async () => {
    render(<AvatarPickOverlay eventBus={makeEventBus()} />);
    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );
    const target = tiles[0]!;
    target.focus();
    await userEvent.keyboard('{Enter}');
    expect(target).toHaveAttribute('aria-pressed', 'true');
  });

  it('Enter on Start while an avatar is selected confirms', async () => {
    const onConfirm = vi.fn();
    render(<AvatarPickOverlay eventBus={makeEventBus()} onConfirm={onConfirm} />);

    const tiles = screen.getAllByRole('button').filter(
      (btn) => btn.getAttribute('data-avatar-id') !== null
    );
    await userEvent.click(tiles[0]!);

    const startBtn = screen.getByRole('button', { name: /start/i });
    startBtn.focus();
    await userEvent.keyboard('{Enter}');

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

// ────────────────────────────────────────────────────────────
// Skip-on-return-visit behaviour
// ────────────────────────────────────────────────────────────

describe('AvatarPickOverlay — skip on return', () => {
  it('does not render when avatarId is already set in the store', async () => {
    useGameStore.getState().setAvatar('avatar-1');
    const onConfirm = vi.fn();

    render(<AvatarPickOverlay eventBus={makeEventBus()} onConfirm={onConfirm} />);

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog')
      ).not.toBeInTheDocument();
    });
  });

  it('calls onConfirm immediately when avatarId is already set', async () => {
    useGameStore.getState().setAvatar('avatar-2');
    const onConfirm = vi.fn();

    render(<AvatarPickOverlay eventBus={makeEventBus()} onConfirm={onConfirm} />);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });
});
