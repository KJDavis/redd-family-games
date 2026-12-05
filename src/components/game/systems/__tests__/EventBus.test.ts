import { describe, it, expect, vi } from 'vitest';
import { EventBus } from '../EventBus';

describe('EventBus', () => {
  describe('on / off / emit', () => {
    it('calls registered callbacks when event emitted', () => {
      const bus = new EventBus();
      const cb = vi.fn();
      bus.on('test', cb);
      bus.emit('test', 'arg1');
      expect(cb).toHaveBeenCalledWith('arg1');
    });

    it('does not call callback after off()', () => {
      const bus = new EventBus();
      const cb = vi.fn();
      bus.on('test', cb);
      bus.off('test', cb);
      bus.emit('test');
      expect(cb).not.toHaveBeenCalled();
    });

    it('supports multiple listeners on the same event', () => {
      const bus = new EventBus();
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      bus.on('x', cb1);
      bus.on('x', cb2);
      bus.emit('x');
      expect(cb1).toHaveBeenCalledTimes(1);
      expect(cb2).toHaveBeenCalledTimes(1);
    });

    it('removeAll() stops all listeners', () => {
      const bus = new EventBus();
      const cb = vi.fn();
      bus.on('a', cb);
      bus.on('b', cb);
      bus.removeAll();
      bus.emit('a');
      bus.emit('b');
      expect(cb).not.toHaveBeenCalled();
    });

    it('emitting unknown event does not throw', () => {
      const bus = new EventBus();
      expect(() => bus.emit('noop')).not.toThrow();
    });
  });

  describe('WS-C puzzle event contract', () => {
    it('emits puzzle:open with { puzzleId }', () => {
      const bus = new EventBus();
      const cb = vi.fn();
      bus.on('puzzle:open', cb);
      bus.emit('puzzle:open', { puzzleId: 'patience-q1' });
      expect(cb).toHaveBeenCalledWith({ puzzleId: 'patience-q1' });
    });

    it('emits puzzle:solved with { puzzleId }', () => {
      const bus = new EventBus();
      const cb = vi.fn();
      bus.on('puzzle:solved', cb);
      bus.emit('puzzle:solved', { puzzleId: 'kj-q3' });
      expect(cb).toHaveBeenCalledWith({ puzzleId: 'kj-q3' });
    });

    it('emits puzzle:skipped with { puzzleId }', () => {
      const bus = new EventBus();
      const cb = vi.fn();
      bus.on('puzzle:skipped', cb);
      bus.emit('puzzle:skipped', { puzzleId: 'roberta-q1' });
      expect(cb).toHaveBeenCalledWith({ puzzleId: 'roberta-q1' });
    });

    it('emits album:unlocked with { puzzleId, total }', () => {
      const bus = new EventBus();
      const cb = vi.fn();
      bus.on('album:unlocked', cb);
      bus.emit('album:unlocked', { puzzleId: 'kj-q4', total: 3 });
      expect(cb).toHaveBeenCalledWith({ puzzleId: 'kj-q4', total: 3 });
    });

    it('all 6 keeper puzzle IDs round-trip through EventBus', () => {
      const KEEPER_IDS = [
        'patience-q1',
        'patience-q3',
        'patience-q4',
        'roberta-q1',
        'kj-q3',
        'kj-q4',
      ] as const;
      const bus = new EventBus();
      const received: string[] = [];
      bus.on('puzzle:solved', (payload) => {
        received.push((payload as { puzzleId: string }).puzzleId);
      });
      for (const id of KEEPER_IDS) {
        bus.emit('puzzle:solved', { puzzleId: id });
      }
      expect(received).toEqual(KEEPER_IDS);
    });
  });
});
