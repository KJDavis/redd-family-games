import React, { useEffect, useState } from 'react';

interface ZoneAnnouncementProps {
  zoneName: string | null;
}

/**
 * Brief zone name pop-up displayed when the player enters a new zone.
 * Fades in and out over 2 seconds with heritage serif styling.
 */
export const ZoneAnnouncement: React.FC<ZoneAnnouncementProps> = ({ zoneName }) => {
  const [visible, setVisible] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);

  useEffect(() => {
    if (!zoneName) return;

    setDisplayName(zoneName);
    setVisible(true);

    const timer = setTimeout(() => {
      setVisible(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, [zoneName]);

  if (!displayName) return null;

  return (
    <div
      className={`absolute top-16 left-1/2 -translate-x-1/2 z-10 pointer-events-none transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="rounded-lg border border-brand/30 bg-surface-1/90 px-6 py-3 shadow-lg backdrop-blur-sm">
        <p className="text-lg font-display font-semibold text-brand text-center">
          {displayName}
        </p>
      </div>
    </div>
  );
};
