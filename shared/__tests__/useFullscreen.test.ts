import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useFullscreen } from '../useFullscreen';

function setFullscreenEnabled(enabled: boolean) {
  Object.defineProperty(document, 'fullscreenEnabled', { value: enabled, configurable: true });
}

function setFullscreenElement(el: Element | null) {
  Object.defineProperty(document, 'fullscreenElement', { value: el, configurable: true });
}

describe('useFullscreen', () => {
  afterEach(() => {
    setFullscreenEnabled(false);
    setFullscreenElement(null);
    vi.restoreAllMocks();
  });

  it('reports unsupported when the Fullscreen API is unavailable', () => {
    setFullscreenEnabled(false);
    setFullscreenElement(null);
    const { result } = renderHook(() => useFullscreen());
    expect(result.current.isSupported).toBe(false);
    expect(result.current.isFullscreen).toBe(false);
  });

  it('requests fullscreen on the document when not fullscreen', () => {
    setFullscreenEnabled(true);
    setFullscreenElement(null);
    const request = vi.fn().mockResolvedValue(undefined);
    document.documentElement.requestFullscreen = request;

    const { result } = renderHook(() => useFullscreen());
    act(() => result.current.toggle());

    expect(request).toHaveBeenCalledTimes(1);
  });

  it('exits fullscreen when already fullscreen', () => {
    setFullscreenEnabled(true);
    setFullscreenElement(document.documentElement);
    const exit = vi.fn().mockResolvedValue(undefined);
    document.exitFullscreen = exit;

    const { result } = renderHook(() => useFullscreen());
    act(() => result.current.toggle());

    expect(exit).toHaveBeenCalledTimes(1);
  });

  it('tracks fullscreenchange events', () => {
    setFullscreenEnabled(true);
    setFullscreenElement(null);
    const { result } = renderHook(() => useFullscreen());

    act(() => {
      setFullscreenElement(document.documentElement);
      document.dispatchEvent(new Event('fullscreenchange'));
    });

    expect(result.current.isFullscreen).toBe(true);
  });
});
