import React, { useEffect, useState } from 'react';

export interface NpcSpeech {
  speaker: string;
  text: string;
  key: number;
}

interface NpcSpeechBubbleProps {
  speech: NpcSpeech | null;
}

/**
 * Floating non-blocking speech bubble shown when the kid talks to an NPC.
 * Fades in/out over ~3.5s; the `key` field on NpcSpeech is bumped per
 * interaction so re-talking to the same NPC restarts the timer.
 */
export const NpcSpeechBubble: React.FC<NpcSpeechBubbleProps> = ({ speech }) => {
  const [visible, setVisible] = useState(false);
  const [display, setDisplay] = useState<NpcSpeech | null>(null);

  useEffect(() => {
    if (!speech) return;
    setDisplay(speech);
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 3500);
    return () => clearTimeout(timer);
  }, [speech?.key]);

  if (!display) return null;

  return (
    <div
      className={`absolute bottom-28 left-1/2 -translate-x-1/2 z-10 pointer-events-none transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="max-w-sm rounded-2xl border border-brand/30 bg-surface-1/95 px-5 py-3 shadow-xl backdrop-blur-sm">
        <p className="text-xs font-semibold text-brand mb-1">{display.speaker}</p>
        <p className="text-sm text-text-primary leading-snug">{display.text}</p>
      </div>
    </div>
  );
};
