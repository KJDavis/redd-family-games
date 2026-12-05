import React, { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useFullscreen } from '@shared/useFullscreen';

const GameCanvas = React.lazy(() => import('./components/game/GameCanvas'));

const LoadingScreen: React.FC = () => (
  <div className="flex items-center justify-center h-full bg-surface-0">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-brand mx-auto mb-4" />
      <p className="text-text-secondary text-lg font-medium">Loading Reunion Quest...</p>
    </div>
  </div>
);

/**
 * Full-viewport game page, opened from the games launcher.
 */
const App: React.FC = () => {
  const { isFullscreen, isSupported, toggle } = useFullscreen();

  return (
    <div className="relative h-full w-full">
      <a
        href="../../index.html"
        className="absolute top-3 left-14 z-20 flex items-center gap-1.5 rounded-lg border border-border bg-surface-1/90 px-3 py-2 text-xs text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors backdrop-blur-sm"
      >
        <ArrowLeft className="w-3 h-3" />
        All games
      </a>
      <Suspense fallback={<LoadingScreen />}>
        <GameCanvas
          isFullscreen={isFullscreen}
          onToggleFullscreen={isSupported ? toggle : undefined}
        />
      </Suspense>
    </div>
  );
};

export default App;
