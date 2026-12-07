import React, { useEffect, useRef, useState } from 'react';
import { Crown, HelpCircle, Sparkles } from 'lucide-react';
import {
  ДЖЕКПОТ_CONFIG,
  ДЖЕКПОТ_TIER_ORDER,
  type JackpotPools,
  type JackpotTier,
} from '../engines/jackpotEngine';

interface JackpotBarProps {
  pools: JackpotPools;
  variant: 'lobby' | 'aztec' | 'monkey';
  highlightedTier?: JackpotTier | null;
  onOpenRules?: () => void;
}

const useAnimatedPools = (target: JackpotPools): JackpotPools => {
  const [display, setDisplay] = useState<JackpotPools>(target);
  const currentRef = useRef<JackpotPools>(target);

  useEffect(() => {
    const start = { ...currentRef.current };
    const startTime = performance.now();
    const duration = 520;
    let frameId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next: JackpotPools = {
        mini: start.mini + (target.mini - start.mini) * eased,
        minor: start.minor + (target.minor - start.minor) * eased,
        major: start.major + (target.major - start.major) * eased,
        grand: start.grand + (target.grand - start.grand) * eased,
      };
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target.mini, target.minor, target.major, target.grand]);

  return display;
};

export const JackpotBar: React.FC<JackpotBarProps> = ({
  pools,
  variant,
  highlightedTier = null,
  onOpenRules,
}) => {
  const animated = useAnimatedPools(pools);

  const shellClasses =
    variant === 'aztec'
      ? 'border-blue-400/35 bg-[#08102e]/95'
      : variant === 'monkey'
      ? 'border-amber-500/50 bg-[#07260b]/90'
      : 'border-amber-500/30 bg-[#0d130f]/90';

  return (
    <div className={`relative rounded-xl border ${shellClasses} px-2 sm:px-3 py-1.5 shadow-lg`}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold tracking-wider text-amber-300">
          <Crown className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span>ЄДИНИЙ ДЖЕКПОТ «ДИКОГО ПОЛІССЯ»</span>
        </div>
        {onOpenRules && (
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-stone-300 hover:bg-white/10 hover:text-amber-200 transition cursor-pointer"
          >
            <HelpCircle className="h-3 w-3" />
            <span className="hidden sm:inline">Правила та ймовірності</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
        {ДЖЕКПОТ_TIER_ORDER.map((tier) => {
          const cfg = ДЖЕКПОТ_CONFIG[tier];
          const val = animated[tier];
          const isHighlighted = highlightedTier === tier;
          return (
            <div
              key={tier}
              className={`relative flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1 transition-all ${
                cfg.borderClass
              } ${
                isHighlighted
                  ? 'bg-amber-400/25 ring-2 ring-amber-300 scale-[1.03] shadow-[0_0_24px_rgba(251,191,36,0.65)]'
                  : 'bg-black/65'
              }`}
            >
              <div className="flex items-center gap-1 min-w-0">
                {tier === 'grand' && <Sparkles className="h-3 w-3 text-amber-300 shrink-0" />}
                <span className={`text-[10px] sm:text-[11px] font-black tracking-wide ${cfg.badgeTextClass}`}>
                  {cfg.shortLabel}
                </span>
              </div>
              <span className="font-mono-num text-xs sm:text-sm font-extrabold text-stone-50 truncate">
                {val.toLocaleString('uk-UA', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
