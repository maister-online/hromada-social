import React, { useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  History,
  Repeat,
} from 'lucide-react';
import type { AudioSettings, GameId } from '../types/slot';
import { soundEngine } from '../audio/soundEngine';

interface SlotTopHeaderProps {
  currentGame: GameId;
  balance: number;
  currencyLabel: string;
  audio: AudioSettings;
  isFullscreen: boolean;
  disabledNavigation: boolean;
  onBackToLobby: () => void;
  onSwitchGame: (target: GameId) => void;
  onAudioChange: (next: AudioSettings) => void;
  onToggleFullscreen: () => void;
  onOpenHistory: () => void;
  onOpenDemoHub?: () => void;
}

export const SlotTopHeader: React.FC<SlotTopHeaderProps> = ({
  currentGame,
  balance,
  currencyLabel,
  audio,
  isFullscreen,
  disabledNavigation,
  onBackToLobby,
  onSwitchGame,
  onAudioChange,
  onToggleFullscreen,
  onOpenHistory,
  onOpenDemoHub,
}) => {
  const [showVolume, setShowVolume] = useState(false);
  const otherGame: GameId = currentGame === 'aztec_gold' ? 'crazy_monkey' : 'aztec_gold';
  const otherLabel = otherGame === 'aztec_gold' ? 'Aztec Gold' : 'Crazy Monkey';

  return (
    <header className="relative z-30 flex items-center justify-between gap-2 sm:gap-4 border-b border-white/10 bg-black/60 backdrop-blur-md px-3 sm:px-6 py-2">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          disabled={disabledNavigation}
          onClick={() => {
            soundEngine.playUiClick();
            onBackToLobby();
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/30 bg-white/5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-amber-200 hover:bg-amber-500/15 disabled:opacity-45 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Меню ігор</span>
        </button>

        <button
          type="button"
          disabled={disabledNavigation}
          onClick={() => {
            soundEngine.playUiClick();
            onSwitchGame(otherGame);
          }}
          title={`Перемкнутися на ${otherLabel}`}
          className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-stone-200 hover:bg-white/10 disabled:opacity-45 transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Repeat className="h-3.5 w-3.5 text-amber-400" />
          <span>{otherLabel}</span>
        </button>

        {onOpenDemoHub && (
          <button
            type="button"
            disabled={disabledNavigation}
            onClick={() => {
              soundEngine.playUiClick();
              onOpenDemoHub();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-45 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="hidden sm:inline">Демо бонусів і шанси</span>
            <span className="sm:hidden">Демо</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onOpenHistory();
          }}
          className="flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-400/25 bg-black/50 px-3 py-1.5 hover:border-amber-400/50 transition"
          title="Баланс та історія операцій"
        >
          <span className="hidden sm:inline text-[11px] text-stone-400">{currencyLabel}</span>
          <span className="font-mono-num text-sm sm:text-base font-bold text-amber-300">
            {balance.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
          </span>
          <History className="h-3.5 w-3.5 text-stone-400" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowVolume((v) => !v)}
            aria-label="Налаштування звуку"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-stone-200 hover:bg-white/10 transition"
          >
            {audio.muted || audio.volume === 0 ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-300" />
            )}
          </button>

          {showVolume && (
            <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-amber-500/30 bg-[#0d120f]/95 p-4 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-stone-200">Гучність звуку</span>
                <span className="font-mono-num text-amber-300">
                  {audio.muted ? 'ВИМК' : `${Math.round(audio.volume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audio.muted ? 0 : audio.volume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onAudioChange({ volume: val, muted: val === 0 });
                }}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <button
                type="button"
                onClick={() => onAudioChange({ ...audio, muted: !audio.muted })}
                className="mt-3 w-full rounded-lg border border-white/10 bg-white/5 py-1.5 text-xs font-semibold text-stone-200 hover:bg-white/10 transition"
              >
                {audio.muted ? 'Увімкнути звук' : 'Вимкнути весь звук'}
              </button>
            </div>
          )}
        </div>

        {typeof document !== 'undefined' && document.fullscreenEnabled && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onToggleFullscreen();
            }}
            aria-label={isFullscreen ? 'Вийти з повного екрана' : 'Повноекранний режим'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-stone-200 hover:bg-white/10 transition"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        )}
      </div>
    </header>
  );
};
