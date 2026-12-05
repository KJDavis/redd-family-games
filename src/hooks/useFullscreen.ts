import { useCallback, useEffect, useState } from 'react';
import { logger } from '../utils/logger';

export interface UseFullscreenApi {
  isFullscreen: boolean;
  /** False on browsers without the Fullscreen API (e.g. iPhone Safari). */
  isSupported: boolean;
  toggle: () => void;
}

/**
 * Real browser fullscreen for the whole page. Works when the game is embedded
 * in the family site too, as long as the <iframe> has `allow="fullscreen"`.
 */
export function useFullscreen(): UseFullscreenApi {
  const isSupported = typeof document !== 'undefined' && document.fullscreenEnabled === true;
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && document.fullscreenElement !== null
  );

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = useCallback(() => {
    const request = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    request.catch((err: unknown) => {
      logger.warn('[useFullscreen] Fullscreen request failed:', err);
    });
  }, []);

  return { isFullscreen, isSupported, toggle };
}
