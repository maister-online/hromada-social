import React from 'react';
import {
  Minus,
  Plus,
  Zap,
  BookOpen,
  HelpCircle,
  History,
  Flame,
  Play,
  Shield,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface SlotControlDeckProps {
  theme: 'aztec' | 'monkey';
  balance: number;
  totalBet: number;
  lineBet: number;
  linesCount: number;
  lastWin: number;
  isSpinning: boolean;
  isFastSpin: boolean;
  freeSpinsLeft?: number;
  canRisk?: boolean;
  helmetActive?: boolean;
  onDecreaseBet: () => void;
  onIncreaseBet: () => void;
  onMaxBet: () => void;
  onSpin: () => void;
  onToggleFastSpin: () => void;
  onOpenPaytable: () => void;
  onOpenHelp: () => void;
  onOpenHistory: () => void;
  onOpenRisk?: () => void;
  onCollectWin?: () => void;
}

export const SlotControlDeck: React.FC<SlotControlDeckProps> = ({
  theme,
  balance,
  totalBet,
  lineBet,
  linesCount,
  lastWin,
  isSpinning,
  isFastSpin,
  freeSpinsLeft = 0,
  canRisk = false,
  helmetActive = false,
  onDecreaseBet,
  onIncreaseBet,
  onMaxBet,
  onSpin,
  onToggleFastSpin,
  onOpenPaytable,
  onOpenHelp,
  onOpenHistory,
  onOpenRisk,
  onCollectWin,
}) => {
  const isAztec = theme === 'aztec';
  const deckBorder = isAztec ? 'border-amber-500/30' : 'border-emerald-500/30';
  const spinGradient = isAztec
    ? 'from-amber-400 via-amber-500 to-orange-600 text-stone-950 shadow-[0_0_28px_rgba(245,158,11,0.5)]'
    : 'from-emerald-400 via-green-500 to-teal-600 text-stone-950 shadow-[0_0_28px_rgba(16,185,129,0.5)]';

  return (
    <section
      aria-label="Панель керування автоматом"
      className={`relative z-20 w-full rounded-2xl border ${deckBorder} bg-black/75 backdrop-blur-md p-2.5 sm:p-4 shadow-2xl`}
    >
      {/* Top Readout Strip: Balance · Bet · Win */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-2.5 sm:mb-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 sm:px-3.5 sm:py-2">
          <div className="text-[10px] sm:text-xs text-stone-400">БАЛАНС</div>
          <div className="font-mono-num text-sm sm:text-lg font-bold text-stone-100 truncate">
            {balance.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] sm:text-xs text-stone-400">
            <span>СТАВКА ({linesCount} ЛІН.)</span>
            {helmetActive && (
              <Shield
                className="h-3.5 w-3.5 text-amber-300"
                aria-label="Захисна каска активна"
              />
            )}
          </div>
          <div className="font-mono-num text-sm sm:text-lg font-bold text-amber-300 truncate">
            {totalBet.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
            <span className="hidden sm:inline text-xs text-stone-400 font-normal ml-1">
              ({lineBet}/лін)
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-right">
          <div className="text-[10px] sm:text-xs text-stone-400">ВИГРАШ</div>
          <div
            className={`font-mono-num text-sm sm:text-lg font-bold truncate ${
              lastWin > 0 ? 'text-emerald-400' : 'text-stone-400'
            }`}
          >
            {lastWin.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Main Action Controls */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3">
        {/* Left: Bet & Max Bet & Info */}
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2">
          <div className="flex items-center rounded-xl border border-white/15 bg-white/5 p-0.5">
            <button
              type="button"
              disabled={isSpinning || freeSpinsLeft > 0}
              onClick={() => {
                soundEngine.playUiClick();
                onDecreaseBet();
              }}
              aria-label="Зменшити ставку"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-stone-200 hover:bg-white/10 disabled:opacity-35 transition"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="px-2.5 text-xs font-bold text-stone-200 select-none">СТАВКА</span>
            <button
              type="button"
              disabled={isSpinning || freeSpinsLeft > 0}
              onClick={() => {
                soundEngine.playUiClick();
                onIncreaseBet();
              }}
              aria-label="Збільшити ставку"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-stone-200 hover:bg-white/10 disabled:opacity-35 transition"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={isSpinning || freeSpinsLeft > 0}
            onClick={() => {
              soundEngine.playUiClick();
              onMaxBet();
            }}
            className="min-h-[44px] rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 transition whitespace-nowrap"
          >
            МАКС. СТАВКА
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onToggleFastSpin();
            }}
            aria-pressed={isFastSpin}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition whitespace-nowrap ${
              isFastSpin
                ? 'border-amber-400 bg-amber-400 text-stone-950'
                : 'border-white/15 bg-white/5 text-stone-300 hover:bg-white/10'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Швидко</span>
          </button>
        </div>

        {/* Center/Right: Risk + SPIN */}
        <div className="flex items-center gap-2 sm:gap-3">
          {canRisk && onOpenRisk && !isSpinning && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDoubleButton();
                  onOpenRisk();
                }}
                className="flex-1 lg:flex-none min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/50 bg-gradient-to-r from-rose-600 to-orange-600 px-4 text-xs sm:text-sm font-extrabold text-white shadow-lg hover:brightness-110 transition whitespace-nowrap"
              >
                <Flame className="h-4 w-4" />
                <span>ПОДВОЇТИ ×2</span>
              </button>
              {onCollectWin && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onCollectWin();
                  }}
                  className="min-h-[48px] rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30 transition whitespace-nowrap"
                >
                  Забрати
                </button>
              )}
            </>
          )}

          <button
            type="button"
            disabled={isSpinning || (freeSpinsLeft === 0 && balance < totalBet)}
            onClick={() => {
              soundEngine.playStartButton();
              onSpin();
            }}
            className={`cabinet-start-btn vip-shimmer-btn flex-1 lg:flex-none min-h-[66px] min-w-[190px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b ${spinGradient} px-8 text-lg font-black tracking-[0.12em] active:translate-y-1 disabled:opacity-45 disabled:cursor-not-allowed transition`}
          >
            <Play className="h-5 w-5 fill-current" />
            <span>
              {isSpinning
                ? 'ОБЕРТАННЯ...'
                : freeSpinsLeft > 0
                ? `ФРІСПІН (${freeSpinsLeft})`
                : 'СТАРТ'}
            </span>
          </button>
        </div>

        {/* Utility Info Row */}
        <div className="flex items-center justify-between lg:justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onOpenPaytable();
            }}
            className="flex-1 lg:flex-none min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-stone-200 hover:bg-white/10 transition whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 text-amber-300" />
            <span>ТАБЛИЦЯ ВИГРАШІВ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onOpenHelp();
            }}
            className="flex-1 lg:flex-none min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-stone-200 hover:bg-white/10 transition whitespace-nowrap"
          >
            <HelpCircle className="h-3.5 w-3.5 text-amber-300" />
            <span>ДОВІДКА</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onOpenHistory();
            }}
            className="flex-1 lg:flex-none min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-stone-200 hover:bg-white/10 transition whitespace-nowrap"
          >
            <History className="h-3.5 w-3.5 text-amber-300" />
            <span>ІСТОРІЯ</span>
          </button>
        </div>
      </div>
    </section>
  );
};
