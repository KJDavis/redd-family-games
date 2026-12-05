import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface TouchDirection {
  readonly x: number; // -1 to 1
  readonly y: number; // -1 to 1
}

interface TouchControlsProps {
  onMove: (direction: TouchDirection) => void;
  onInteract: () => void;
  showInteract: boolean;
}

const JOYSTICK_RADIUS = 50;
const KNOB_RADIUS = 22;
const DEAD_ZONE = 0.15;

/**
 * Virtual joystick + interact button overlay for touch devices.
 * Only renders when a touch screen is detected.
 */
export const TouchControls: React.FC<TouchControlsProps> = ({
  onMove,
  onInteract,
  showInteract,
}) => {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const joystickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activeTouchRef = useRef<number | null>(null);
  const centerRef = useRef({ x: 0, y: 0 });
  const animFrameRef = useRef<number>(0);
  const lastDirectionRef = useRef<TouchDirection>({ x: 0, y: 0 });

  useEffect(() => {
    const hasTouch =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    setIsTouchDevice(hasTouch);
  }, []);

  // Reset movement when component unmounts (e.g. dialog opens mid-touch)
  useEffect(() => {
    return () => {
      onMove({ x: 0, y: 0 });
    };
  }, [onMove]);

  const emitDirection = useCallback(
    (dir: TouchDirection) => {
      // Only emit if direction actually changed (avoid spamming)
      if (
        dir.x !== lastDirectionRef.current.x ||
        dir.y !== lastDirectionRef.current.y
      ) {
        lastDirectionRef.current = dir;
        onMove(dir);
      }
    },
    [onMove]
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      if (activeTouchRef.current !== null) return;

      const touch = e.changedTouches[0];
      if (!touch || !joystickRef.current) return;

      activeTouchRef.current = touch.identifier;

      const rect = joystickRef.current.getBoundingClientRect();
      centerRef.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    },
    []
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      if (activeTouchRef.current === null) return;

      let touch: React.Touch | undefined;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t && t.identifier === activeTouchRef.current) {
          touch = t;
          break;
        }
      }
      if (!touch) return;

      const dx = touch.clientX - centerRef.current.x;
      const dy = touch.clientY - centerRef.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const clampedDist = Math.min(dist, JOYSTICK_RADIUS);

      // Normalize direction
      const angle = Math.atan2(dy, dx);
      const normX = clampedDist / JOYSTICK_RADIUS;
      const dirX = Math.cos(angle) * normX;
      const dirY = Math.sin(angle) * normX;

      // Move knob visually
      if (knobRef.current) {
        const knobX = Math.cos(angle) * clampedDist;
        const knobY = Math.sin(angle) * clampedDist;
        knobRef.current.style.transform = `translate(${knobX}px, ${knobY}px)`;
      }

      // Apply dead zone
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = requestAnimationFrame(() => {
        const magnitude = Math.sqrt(dirX * dirX + dirY * dirY);
        if (magnitude < DEAD_ZONE) {
          emitDirection({ x: 0, y: 0 });
        } else {
          emitDirection({ x: dirX, y: dirY });
        }
      });
    },
    [emitDirection]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      let found = false;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t && t.identifier === activeTouchRef.current) {
          found = true;
          break;
        }
      }
      if (!found) return;

      activeTouchRef.current = null;

      // Reset knob position
      if (knobRef.current) {
        knobRef.current.style.transform = 'translate(0px, 0px)';
      }

      cancelAnimationFrame(animFrameRef.current);
      emitDirection({ x: 0, y: 0 });
    },
    [emitDirection]
  );

  if (!isTouchDevice) return null;

  return (
    <>
      {/* Virtual Joystick — bottom-left */}
      <div
        ref={joystickRef}
        className="absolute z-10 touch-none"
        style={{
          bottom: 32,
          left: 32,
          width: JOYSTICK_RADIUS * 2,
          height: JOYSTICK_RADIUS * 2,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        {/* Base ring */}
        <div
          className="absolute inset-0 rounded-full border-2 border-white/30 bg-black/20 backdrop-blur-sm"
        />
        {/* Knob */}
        <div
          ref={knobRef}
          className="absolute rounded-full bg-white/60 border-2 border-white/80 shadow-lg transition-none"
          style={{
            width: KNOB_RADIUS * 2,
            height: KNOB_RADIUS * 2,
            left: JOYSTICK_RADIUS - KNOB_RADIUS,
            top: JOYSTICK_RADIUS - KNOB_RADIUS,
          }}
        />
      </div>

      {/* Interact Button — bottom-right */}
      <button
        className={`absolute z-10 touch-none rounded-full border-2 flex items-center justify-center text-sm font-semibold transition-opacity ${
          showInteract
            ? 'border-white/80 bg-brand/80 text-white shadow-lg'
            : 'border-white/20 bg-black/10 text-white/30 pointer-events-none'
        }`}
        style={{
          bottom: 48,
          right: 32,
          width: 64,
          height: 64,
        }}
        onTouchStart={(e) => {
          e.preventDefault();
          if (showInteract) onInteract();
        }}
      >
        Talk
      </button>
    </>
  );
};
