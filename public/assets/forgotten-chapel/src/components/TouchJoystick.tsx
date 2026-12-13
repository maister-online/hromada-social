import { useRef, useState } from 'react';

interface TouchJoystickProps {
  onChange: (dx: number, dz: number) => void;
}

export function TouchJoystick({ onChange }: TouchJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 40;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnob({ x: dx, y: dy });
    onChange(dx / maxRadius, dy / maxRadius);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (pointerIdRef.current === null) {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClient(e.clientX, e.clientY);
        }
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current === e.pointerId) {
          e.stopPropagation();
          updateFromClient(e.clientX, e.clientY);
        }
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current === e.pointerId) {
          e.stopPropagation();
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          reset();
        }
      }}
      onPointerCancel={reset}
      className="pointer-events-auto relative w-[124px] h-[124px] rounded-full bg-[#111713]/75 border border-white/15 flex items-center justify-center touch-none select-none shadow-xl"
      aria-label="Сенсорний джойстик руху"
    >
      {/* Subtle crosshairs */}
      <div className="absolute inset-4 rounded-full border border-white/10 pointer-events-none" />
      <div
        className="w-[52px] h-[52px] rounded-full bg-[#c59b49]/90 border-2 border-[#f4e2b8] shadow-lg pointer-events-none transition-transform duration-75"
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
      />
    </div>
  );
}
