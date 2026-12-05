/**
 * AskGrownUp — dismissable "Ask a Grown-up!" side card for WS-C puzzles.
 *
 * Two puzzles include this card: patience-q4 (Bexley) and roberta-q1 (motto).
 * The spec says it is non-blocking — kid can dismiss or guess freely.
 */
import React, { useState } from 'react';

export interface AskGrownUpProps {
  prompt: string;
}

export const AskGrownUp: React.FC<AskGrownUpProps> = ({ prompt }) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <aside
      className="mb-3 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm"
      aria-label="Ask a Grown-up tip"
    >
      <span className="text-lg shrink-0" aria-hidden="true">🧑‍🤝‍🧑</span>
      <div className="flex-1">
        <p className="font-semibold text-amber-800 text-xs uppercase tracking-wide mb-0.5">
          Ask a Grown-up!
        </p>
        <p className="text-amber-700 text-xs">{prompt}</p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Got it"
        className="shrink-0 rounded p-0.5 text-amber-500 hover:text-amber-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <svg viewBox="0 0 16 16" className="w-4 h-4" fill="currentColor" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </aside>
  );
};
