import React from 'react';
import { gameHref, type GameInfo } from './games';

interface LauncherProps {
  games: readonly GameInfo[];
}

export const Launcher: React.FC<LauncherProps> = ({ games }) => (
  <main className="min-h-full bg-surface-0 px-4 py-8 sm:px-8">
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-semibold text-text-primary sm:text-4xl">
        Redd Family Games
      </h1>
      <p className="mt-2 text-text-secondary">Pick a game to play.</p>

      {games.length === 0 ? (
        <p className="mt-8 text-text-tertiary">No games yet — make the first one!</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {games.map((game) => (
            <li key={game.slug}>
              <a
                href={gameHref(game.slug)}
                className="flex h-full gap-4 rounded-lg border border-border bg-surface-1 p-5 shadow-sm transition-colors hover:border-brand hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
              >
                <span className="text-4xl" aria-hidden="true">
                  {game.emoji}
                </span>
                <span className="flex flex-col">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold text-text-primary">{game.title}</span>
                    {game.draft && (
                      <span className="rounded-full bg-accent-warm-light px-2 py-0.5 text-xs font-medium text-text-secondary">
                        Work in progress
                      </span>
                    )}
                  </span>
                  {game.description && (
                    <span className="mt-1 text-sm text-text-secondary">{game.description}</span>
                  )}
                  {game.author && (
                    <span className="mt-2 text-xs font-medium text-text-tertiary">by {game.author}</span>
                  )}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  </main>
);
