/**
 * WS-D — useSfx hook tests
 *
 * Verifies:
 * - `play()` plays an audio when not muted
 * - `play()` is a no-op when `audioMuted` is true in the store
 * - Toggling mute via the store flips `isMuted` returned by the hook
 * - Mute persists across hook reads (via the existing Zustand persistence)
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSfx } from '../useSfx';
import { useGameStore } from '../../stores/gameStore';

// Mock the global Audio constructor so we can assert .play() invocations
// without trying to decode a real OGG in jsdom.
const audioInstances: Array<{ src: string; play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn>; currentTime: number; volume: number; preload: string }> = [];

class MockAudio {
  src: string;
  play = vi.fn().mockResolvedValue(undefined);
  pause = vi.fn();
  currentTime = 0;
  volume = 1;
  preload = '';
  loop = false;
  constructor(src?: string) {
    this.src = src ?? '';
    audioInstances.push(this);
  }
}

beforeEach(() => {
  audioInstances.length = 0;
  // Reset the store so audioMuted starts at false on each test.
  useGameStore.getState().resetGame();
  // Install the mock Audio constructor on the global.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).Audio = MockAudio as unknown as typeof Audio;
});

describe('useSfx — basic playback', () => {
  it('exposes a stable play function', () => {
    const { result } = renderHook(() => useSfx());
    expect(typeof result.current.play).toBe('function');
  });

  it('reports isMuted=false when store.audioMuted is false', () => {
    const { result } = renderHook(() => useSfx());
    expect(result.current.isMuted).toBe(false);
  });

  it('calls Audio.play() when playing a known SFX while unmuted', () => {
    const { result } = renderHook(() => useSfx());
    act(() => {
      result.current.play('puzzle-correct');
    });
    // First call unlocks every SFX (primes them), so we expect at least one
    // play() call on the puzzle-correct audio instance.
    const puzzleCorrect = audioInstances.find((a) => a.src.includes('puzzle-correct'));
    expect(puzzleCorrect).toBeDefined();
    expect(puzzleCorrect!.play).toHaveBeenCalled();
  });
});

describe('useSfx — mute toggle', () => {
  it('returns isMuted=true after setAudioMuted(true)', () => {
    const { result, rerender } = renderHook(() => useSfx());
    expect(result.current.isMuted).toBe(false);

    act(() => {
      useGameStore.getState().setAudioMuted(true);
    });
    rerender();

    expect(result.current.isMuted).toBe(true);
  });

  it('play() is a no-op while muted', () => {
    useGameStore.getState().setAudioMuted(true);
    const { result } = renderHook(() => useSfx());

    act(() => {
      result.current.play('puzzle-correct');
    });

    // Audio elements should not be created or played when muted on first call.
    const puzzleCorrect = audioInstances.find((a) => a.src.includes('puzzle-correct'));
    // It's fine if the Audio object never got created at all.
    if (puzzleCorrect) {
      expect(puzzleCorrect.play).not.toHaveBeenCalled();
    } else {
      expect(audioInstances.filter((a) => a.src.includes('puzzle-correct'))).toHaveLength(0);
    }
  });

  it('un-muting re-enables play()', () => {
    useGameStore.getState().setAudioMuted(true);
    const { result, rerender } = renderHook(() => useSfx());

    act(() => {
      useGameStore.getState().setAudioMuted(false);
    });
    rerender();

    act(() => {
      result.current.play('album-add');
    });

    const albumAdd = audioInstances.find((a) => a.src.includes('album-add'));
    expect(albumAdd).toBeDefined();
    expect(albumAdd!.play).toHaveBeenCalled();
  });
});

describe('useSfx — persistence (via gameStore)', () => {
  it('reads audioMuted from the store, not from a local copy', () => {
    // Pre-set the store before render to mimic a reload that hydrated muted.
    useGameStore.getState().setAudioMuted(true);
    const { result } = renderHook(() => useSfx());
    expect(result.current.isMuted).toBe(true);
  });
});

describe('useSfx — unknown SFX guards', () => {
  it('does not throw when an SFX name is invalid at runtime', () => {
    const { result } = renderHook(() => useSfx());
    expect(() => {
      act(() => {
        // Force-cast — represents the case where some caller passes a stale name.
        result.current.play('does-not-exist' as unknown as 'puzzle-correct');
      });
    }).not.toThrow();
  });
});
