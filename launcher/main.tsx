import React from 'react';
import ReactDOM from 'react-dom/client';
import '@shared/theme.css';
import { Launcher } from './Launcher';
import { listGames } from './games';

// Vite finds every games/*/game.json at build time.
const games = listGames(import.meta.glob('../games/*/game.json', { eager: true, import: 'default' }));

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <Launcher games={games} />
  </React.StrictMode>
);
