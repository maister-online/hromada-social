import { useEffect } from 'react';
import type { DetectorHudState } from './PolissyaViewport';
import { TouchJoystick } from './TouchJoystick';

interface ControlOverlayProps {
  detector: DetectorHudState;
  emptyDigNotice: boolean;
  onJoystickChange: (dx: number, dz: number) => void;
  onDig: () => void;
}

export function ControlOverlay({
  detector,
  emptyDigNotice,
  onJoystickChange,
  onDig,
}: ControlOverlayProps) {
  const signalPct = Math.max(0, Math.min(100, Math.round(detector.signal * 100)));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.code === 'KeyE' || event.code === 'Space') && !event.repeat) {
        event.preventDefault();
        onDig();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDig]);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {/* Мінімальний індикатор металошукача: тільки тонка вертикальна шкала. */}
      <div
        className="absolute right-[max(13px,env(safe-area-inset-right))] top-1/2 h-28 w-[2px] -translate-y-1/2 overflow-hidden rounded-full bg-white/25"
        role="meter"
        aria-label="Сила сигналу металошукача"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={signalPct}
      >
        <div
          className="absolute bottom-0 left-0 w-full rounded-full transition-[height] duration-100"
          style={{
            height: `${signalPct}%`,
            background: detector.canDig ? '#f2c963' : detector.signal > 0.45 ? '#8cf075' : '#5c9466',
          }}
        />
      </div>

      {/* Ігрове керування без редакторських меню та зайвих піктограм. */}
      <div className="absolute bottom-[max(16px,env(safe-area-inset-bottom))] left-3 right-4 flex items-end justify-between">
        <div className="pointer-events-auto">
          <TouchJoystick onChange={onJoystickChange} />
        </div>
        <button
          type="button"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={onDig}
          className={`pointer-events-auto flex h-[68px] w-[68px] items-center justify-center rounded-full border text-[11px] font-black tracking-wide shadow-xl active:scale-95 ${
            detector.canDig
              ? 'border-amber-100 bg-amber-400 text-[#1b170c]'
              : 'border-white/30 bg-[#111713]/75 text-white backdrop-blur-sm'
          }`}
          aria-label="Копати"
        >
          КОПАТИ
        </button>
      </div>

      {emptyDigNotice && (
        <div className="absolute bottom-[max(104px,calc(env(safe-area-inset-bottom)+104px))] left-1/2 -translate-x-1/2 rounded-md bg-black/65 px-3 py-1.5 text-xs font-semibold text-white/90">
          Тут нічого не знайдено
        </div>
      )}
    </div>
  );
}
