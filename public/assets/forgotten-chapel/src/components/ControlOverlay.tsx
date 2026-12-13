import type { DetectorHudState } from './PolissyaViewport';
import { TouchJoystick } from './TouchJoystick';

interface ControlOverlayProps {
  detector: DetectorHudState;
  emptyDigNotice: boolean;
  onJoystickChange: (dx: number, dz: number) => void;
  onDig: () => void;
}

export function ControlOverlay({ detector, emptyDigNotice, onJoystickChange, onDig }: ControlOverlayProps) {
  const signalPct = Math.max(0, Math.min(100, Math.round(detector.signal * 100)));
  const hasTarget = detector.signal > 0.08 && detector.vdi > 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      <div className="absolute right-[max(14px,env(safe-area-inset-right))] top-[max(76px,calc(env(safe-area-inset-top)+68px))] w-[126px] rounded-xl border border-emerald-300/25 bg-[#06110c]/90 p-2.5 text-emerald-100 shadow-xl backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2 border-b border-emerald-200/15 pb-1.5">
          <span className="text-[8px] font-black tracking-[.16em] text-emerald-300">DETECTOR</span>
          <span className="font-mono-num text-[9px] text-emerald-200">{signalPct}%</span>
        </div>
        <div className="mt-1.5 flex items-end justify-between">
          <span className="text-[9px] text-emerald-100/65">VDI / TARGET</span>
          <strong className={hasTarget ? "font-mono-num text-2xl leading-none text-amber-300" : "font-mono-num text-2xl leading-none text-emerald-100/40"}>{hasTarget ? detector.vdi : '--'}</strong>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 border-t border-emerald-200/15 pt-1.5">
          <span className="text-[8px] uppercase text-emerald-100/55">Метал</span>
          <span className="truncate text-right text-[9px] font-bold">{hasTarget ? detector.metal ?? '—' : '—'}</span>
          <span className="text-[8px] uppercase text-emerald-100/55">Глибина</span>
          <span className="text-right font-mono-num text-[9px] font-bold">{hasTarget && detector.depthCm !== null ? detector.depthCm + ' см' : '—'}</span>
          <span className="text-[8px] uppercase text-emerald-100/55">Відстань</span>
          <span className="text-right font-mono-num text-[9px] font-bold">{hasTarget && Number.isFinite(detector.distanceMeters) ? detector.distanceMeters.toFixed(1) + ' м' : '—'}</span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-emerald-100/15">
          <div className="h-full rounded-full transition-[width] duration-100" style={{ width: signalPct + '%', background: detector.canDig ? '#f2c963' : '#69d58b' }} />
        </div>
      </div>

      <div className="absolute right-[max(13px,env(safe-area-inset-right))] top-1/2 h-24 w-[2px] -translate-y-1/2 overflow-hidden rounded-full bg-white/25" role="meter" aria-label="Сила сигналу металошукача" aria-valuemin={0} aria-valuemax={100} aria-valuenow={signalPct}>
        <div className="absolute bottom-0 left-0 w-full rounded-full transition-[height] duration-100" style={{ height: signalPct + '%', background: detector.canDig ? '#f2c963' : detector.signal > 0.45 ? '#8cf075' : '#5c9466' }} />
      </div>

      <div className="absolute bottom-[max(16px,env(safe-area-inset-bottom))] left-3 right-4 flex items-end justify-between">
        <div className="pointer-events-auto"><TouchJoystick onChange={onJoystickChange} /></div>
        <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={onDig}
          className={"pointer-events-auto flex h-[68px] w-[68px] items-center justify-center rounded-full border text-[11px] font-black tracking-wide shadow-xl active:scale-95 " + (detector.canDig ? 'border-amber-100 bg-amber-400 text-[#1b170c]' : 'border-white/30 bg-[#111713]/75 text-white backdrop-blur-sm')}
          aria-label="Копати">КОПАТИ</button>
      </div>

      {emptyDigNotice && <div className="absolute bottom-[max(104px,calc(env(safe-area-inset-bottom)+104px))] left-1/2 -translate-x-1/2 rounded-md bg-black/65 px-3 py-1.5 text-xs font-semibold text-white/90">Тут нічого не знайдено</div>}
    </div>
  );
}
