import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SymbolArtwork } from './SymbolArtwork';

interface SlotReelColumnProps {
  reelIndex: number;
  strip: readonly string[];
  targetStop: number;
  spinId: number;
  isSpinning: boolean;
  isFastSpin: boolean;
  slamStopSignal?: number;
  anticipationExtraMs?: number;
  theme: 'aztec' | 'monkey';
  winningRows: Set<number>;
  bonusHighlightRows?: Set<number>;
  onReelStopped: (reelIndex: number) => void;
  onTickSound?: () => void;
}

const VISIBLE_ROWS = 3;

export const SlotReelColumn: React.FC<SlotReelColumnProps> = ({
  reelIndex,
  strip,
  targetStop,
  spinId,
  isSpinning,
  isFastSpin,
  slamStopSignal = 0,
  anticipationExtraMs = 0,
  theme,
  winningRows,
  bonusHighlightRows,
  onReelStopped,
  onTickSound,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [cellHeight, setCellHeight] = useState(115);
  const [blurPx, setBlurPx] = useState(0);
  const [settledStop, setSettledStop] = useState(targetStop);
  const [phase, setPhase] = useState<'idle' | 'spinning'>('idle');

  const currentPosRef = useRef<number>(targetStop);
  const stoppedCallbackRef = useRef(onReelStopped);
  stoppedCallbackRef.current = onReelStopped;
  const tickCallbackRef = useRef(onTickSound);
  tickCallbackRef.current = onTickSound;

  const slamSignalRef = useRef<number>(slamStopSignal);
  slamSignalRef.current = slamStopSignal;
  const spinStartSlamSignalRef = useRef<number>(slamStopSignal);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 60) {
        setCellHeight(h / VISIBLE_ROWS);
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  useEffect(() => {
    if (!isSpinning && spinId === 0) {
      currentPosRef.current = targetStop;
      setSettledStop(targetStop);
    }
  }, [isSpinning, spinId, targetStop]);

  useEffect(() => {
    if (!isSpinning || spinId === 0) return;

    const len = strip.length;
    setPhase('spinning');
    spinStartSlamSignalRef.current = slamSignalRef.current;

    const startStop = ((Math.round(currentPosRef.current) % len) + len) % len;
    const speedSymbolsPerMs = isFastSpin
      ? 0.036 + reelIndex * 0.0028
      : 0.024 + reelIndex * 0.0022;

    const windupMs = isFastSpin ? 55 : 105;
    const cruiseMs = isFastSpin
      ? 240 + reelIndex * 115 + anticipationExtraMs * 0.45
      : 540 + reelIndex * 270 + anticipationExtraMs;
    const decelMs = isFastSpin ? 240 : 420;
    const totalDuration = windupMs + cruiseMs + decelMs;

    const approxCruiseDist = cruiseMs * speedSymbolsPerMs;
    const approxDecelDist = decelMs * speedSymbolsPerMs * 0.45;
    const rawTotalSymbols = Math.max(12, Math.round(approxCruiseDist + approxDecelDist));

    const currentMod = ((startStop % len) + len) % len;
    const targetMod = ((targetStop % len) + len) % len;
    const deltaForward = ((currentMod - targetMod) % len + len) % len;
    const cycles = Math.max(1, Math.floor(rawTotalSymbols / len));
    const totalStepsDown = cycles * len + deltaForward;

    let animFrame = 0;
    const t0 = performance.now();
    let lastTickStep = 0;
    const cruiseEndSteps = totalStepsDown * 0.72;

    // Slam-stop state (if player clicks SKIP while reels are spinning)
    let slamActive = false;
    let slamStartTime = 0;
    let slamStartTravelled = 0;
    let slamTargetSteps = totalStepsDown;
    const slamDecelMs = 110 + reelIndex * 32;

    const applyTransform = (virtualIndex: number, blur: number) => {
      currentPosRef.current = virtualIndex;
      const track = trackRef.current;
      if (!track) return;

      const baseIdx = Math.floor(virtualIndex);
      const frac = virtualIndex - baseIdx;
      const offsetY = -(1 + frac) * cellHeight;
      track.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;
      setBlurPx(blur);

      const newMod = ((baseIdx % len) + len) % len;
      setSettledStop((prev) => (prev !== newMod ? newMod : prev));
    };

    const finishSpin = () => {
      currentPosRef.current = targetStop;
      setSettledStop(targetStop);
      setBlurPx(0);
      setPhase('idle');
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(0, ${-cellHeight}px, 0)`;
      }
      stoppedCallbackRef.current(reelIndex);
    };

    const step = (now: number) => {
      const elapsed = now - t0;

      // Detect SKIP / slam-stop trigger
      if (!slamActive && slamSignalRef.current > spinStartSlamSignalRef.current) {
        slamActive = true;
        slamStartTime = now;
        const currentTravelled = Math.max(0, startStop - currentPosRef.current);
        slamStartTravelled = currentTravelled;
        // Snap remaining travel cleanly to exact next targetMod alignment within 1.5..4 symbols
        const curVirtual = startStop - currentTravelled;
        const curMod = ((Math.floor(curVirtual) % len) + len) % len;
        let remDelta = ((curMod - targetMod) % len + len) % len;
        if (remDelta < 2) remDelta += len;
        const fracRem = curVirtual - Math.floor(curVirtual);
        slamTargetSteps = currentTravelled + Math.min(len + 4, remDelta + fracRem);
      }

      if (slamActive) {
        const sElapsed = now - slamStartTime;
        if (sElapsed < slamDecelMs) {
          const u = Math.min(1, sElapsed / slamDecelMs);
          const s = 1.25;
          const inv = u - 1;
          const backOut = 1 + inv * inv * ((s + 1) * inv + s);
          const travelled = slamStartTravelled + (slamTargetSteps - slamStartTravelled) * backOut;
          applyTransform(startStop - travelled, Math.max(0, (1 - u) * 0.9));
          animFrame = requestAnimationFrame(step);
          return;
        }
        finishSpin();
        return;
      }

      if (elapsed < windupMs) {
        const u = elapsed / windupMs;
        const recoil = Math.sin(u * Math.PI) * 0.18;
        applyTransform(startStop + recoil, 0);
        animFrame = requestAnimationFrame(step);
        return;
      }

      if (elapsed < windupMs + cruiseMs) {
        const cElapsed = elapsed - windupMs;
        const p = cElapsed / cruiseMs;
        const eased = p < 0.25 ? 2 * p * p : p - 0.125;
        const norm = Math.min(1, eased / 0.875);
        const travelled = norm * cruiseEndSteps;
        const vPos = startStop - travelled;

        const tickInt = Math.floor(travelled);
        if (tickInt > lastTickStep && reelIndex === 0) {
          lastTickStep = tickInt;
          tickCallbackRef.current?.();
        }

        const speedFactor = Math.min(1, p * 4);
        applyTransform(vPos, speedFactor * (isFastSpin ? 1.8 : 1.3));
        animFrame = requestAnimationFrame(step);
        return;
      }

      if (elapsed < totalDuration) {
        const dElapsed = elapsed - (windupMs + cruiseMs);
        const u = Math.min(1, dElapsed / decelMs);
        const s = 1.35;
        const inv = u - 1;
        const backOut = 1 + inv * inv * ((s + 1) * inv + s);
        const travelled = cruiseEndSteps + (totalStepsDown - cruiseEndSteps) * backOut;
        const vPos = startStop - travelled;
        const remBlur = Math.max(0, (1 - u * 1.4) * 1.1);
        applyTransform(vPos, remBlur);
        animFrame = requestAnimationFrame(step);
        return;
      }

      finishSpin();
    };

    animFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animFrame);
  }, [spinId, isSpinning, isFastSpin, anticipationExtraMs, reelIndex, strip.length, targetStop, cellHeight]);

  const len = strip.length;
  const rowsToRender = [-1, 0, 1, 2, 3].map((offset) => {
    const idx = (((settledStop + offset) % len) + len) % len;
    return {
      offset,
      symbolId: strip[idx],
    };
  });

  // Seamless arcade reel backing matching cropped sprite backgrounds
  const reelContainerClass =
    theme === 'aztec'
      ? 'bg-[#1a130b] border-x-2 border-amber-500/85 shadow-[inset_0_0_12px_rgba(0,0,0,0.45)]'
      : 'bg-[#a7b9fe] border-x-2 border-stone-400 shadow-[inset_0_0_12px_rgba(0,0,0,0.35)]';

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${reelContainerClass}`}
    >
      {/* Cylindrical drum shading */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-3 bg-gradient-to-b from-black/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-3 bg-gradient-to-t from-black/35 to-transparent"
      />

      <div
        ref={trackRef}
        className="will-change-transform"
        style={{
          transform: `translate3d(0, ${-cellHeight}px, 0)`,
          filter: blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : 'none',
        }}
      >
        {rowsToRender.map(({ offset, symbolId }) => {
          const isVisibleRow = offset >= 0 && offset <= 2;
          const isWin = phase === 'idle' && isVisibleRow && winningRows.has(offset);
          const isBonus = phase === 'idle' && isVisibleRow && bonusHighlightRows?.has(offset);

          const tileBg =
            theme === 'aztec'
              ? symbolId === 'tomato' || symbolId === 'frog' || symbolId === 'scatter'
                ? 'bg-[#f8fafc]'
                : symbolId === 'llama' || symbolId === 'eagle' || symbolId === 'corn' || symbolId === 'puma'
                ? 'bg-[#bae6fd]'
                : 'bg-[#1c130a]'
              : 'bg-[#a7b9fe]';

          return (
            <div
              key={`${offset}-${symbolId}`}
              style={{ height: `${cellHeight}px` }}
              className={`relative flex items-center justify-center ${
                theme === 'aztec' ? 'p-0.5 border-b border-amber-500/60' : 'p-1 sm:p-1.5 border-b border-stone-600/45'
              } ${tileBg} select-none`}
            >
              {(isWin || isBonus) && (
                <div
                  className={`pointer-events-none absolute inset-0.5 z-20 rounded-md border-[3px] ${
                    isBonus
                      ? 'border-emerald-400 bg-emerald-400/20 shadow-[inset_0_0_18px_rgba(16,185,129,0.75)]'
                      : 'border-red-500 bg-amber-300/20 shadow-[inset_0_0_18px_rgba(245,158,11,0.75)]'
                  }`}
                />
              )}
              <div
                className={`relative z-10 h-full w-full flex items-center justify-center transition-transform duration-200 overflow-hidden ${
                  theme === 'aztec' ? 'rounded-[3px]' : ''
                } ${isWin || isBonus ? 'animate-win-symbol' : ''}`}
              >
                <SymbolArtwork symbolId={symbolId} className="h-full w-full" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
