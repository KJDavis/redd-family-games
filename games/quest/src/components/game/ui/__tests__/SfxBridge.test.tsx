/**
 * WS-D — SfxBridge tests
 *
 * Verifies the EventBus → useSfx wiring:
 *   puzzle:solved          → sfx.play('puzzle-correct') exactly once
 *   puzzle:incorrect       → sfx.play('puzzle-incorrect') exactly once
 *   album:unlocked total<6 → sfx.play('album-add')
 *   album:unlocked total=6 → sfx.play('album-unlock-final')
 *   quest:avatar-confirmed → sfx.play('avatar-confirm')
 *   frame:approached       → sfx.play('frame-approach')
 *   footstep               → sfx.play('footstep')
 *
 * Mocks `useSfx` so we never touch real audio.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { SfxBridge } from '../SfxBridge';
import { EventBus } from '../../systems/EventBus';

const playMock = vi.fn();

vi.mock('../../../../hooks/useSfx', () => ({
  useSfx: () => ({ play: playMock, isMuted: false }),
}));

beforeEach(() => {
  playMock.mockReset();
});

describe('SfxBridge — puzzle:solved', () => {
  it('fires sfx.play("puzzle-correct") exactly once per event', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('puzzle:solved', { puzzleId: 'patience-q1' });
    });

    expect(playMock).toHaveBeenCalledTimes(1);
    expect(playMock).toHaveBeenCalledWith('puzzle-correct');
  });

  it('fires once per emit (no duplicate subscriptions)', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('puzzle:solved', { puzzleId: 'patience-q1' });
      eventBus.emit('puzzle:solved', { puzzleId: 'patience-q3' });
      eventBus.emit('puzzle:solved', { puzzleId: 'kj-q4' });
    });

    expect(playMock).toHaveBeenCalledTimes(3);
    expect(playMock).toHaveBeenNthCalledWith(1, 'puzzle-correct');
    expect(playMock).toHaveBeenNthCalledWith(2, 'puzzle-correct');
    expect(playMock).toHaveBeenNthCalledWith(3, 'puzzle-correct');
  });
});

describe('SfxBridge — album:unlocked', () => {
  it('plays "album-add" when total is less than 6', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('album:unlocked', { puzzleId: 'patience-q1', total: 1 });
    });

    expect(playMock).toHaveBeenCalledTimes(1);
    expect(playMock).toHaveBeenCalledWith('album-add');
  });

  it('plays "album-add" when total is 5', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('album:unlocked', { puzzleId: 'kj-q3', total: 5 });
    });

    expect(playMock).toHaveBeenCalledWith('album-add');
  });

  it('plays "album-unlock-final" when total is 6', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('album:unlocked', { puzzleId: 'kj-q4', total: 6 });
    });

    expect(playMock).toHaveBeenCalledTimes(1);
    expect(playMock).toHaveBeenCalledWith('album-unlock-final');
  });
});

describe('SfxBridge — other events', () => {
  it('plays "avatar-confirm" on quest:avatar-confirmed', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('quest:avatar-confirmed', { avatarId: 'avatar-1' });
    });

    expect(playMock).toHaveBeenCalledWith('avatar-confirm');
  });

  it('plays "frame-approach" on frame:approached', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('frame:approached', { puzzleId: 'kj-q4' });
    });

    expect(playMock).toHaveBeenCalledWith('frame-approach');
  });

  it('plays "footstep" on footstep event', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('footstep');
    });

    expect(playMock).toHaveBeenCalledWith('footstep');
  });

  it('plays "puzzle-incorrect" on puzzle:incorrect', () => {
    const eventBus = new EventBus();
    render(<SfxBridge eventBus={eventBus} />);

    act(() => {
      eventBus.emit('puzzle:incorrect', { puzzleId: 'roberta-q1' });
    });

    expect(playMock).toHaveBeenCalledWith('puzzle-incorrect');
  });
});

describe('SfxBridge — cleanup', () => {
  it('unsubscribes on unmount', () => {
    const eventBus = new EventBus();
    const { unmount } = render(<SfxBridge eventBus={eventBus} />);

    unmount();

    act(() => {
      eventBus.emit('puzzle:solved', { puzzleId: 'patience-q1' });
    });

    expect(playMock).not.toHaveBeenCalled();
  });
});
