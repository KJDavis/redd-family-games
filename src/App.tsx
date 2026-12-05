import React, { Suspense } from 'react';
import { useFullscreen } from './hooks/useFullscreen';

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
 * Full-viewport game page. This is the whole app — it runs on its own
 * (npm run dev, GitHub Pages) and inside the family site's /quest iframe.
 */
const App: React.FC = () => {
  const { isFullscreen, isSupported, toggle } = useFullscreen();

  return (
    <div className="h-full w-full">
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
