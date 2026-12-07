import React from 'react';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ArrowRight,
  Wallet,
  BarChart3,
} from 'lucide-react';
import type { AudioSettings, GameId } from '../types/slot';
import type { JackpotPools } from '../engines/jackpotEngine';
import { soundEngine } from '../audio/soundEngine';
import { ParticleAtmosphere } from './ParticleAtmosphere';

interface LobbyScreenProps {
  balance: number;
  currencyLabel: string;
  audio: AudioSettings;
  isFullscreen: boolean;
  jackpotPools: JackpotPools;
  onSelectGame: (gameId: GameId) => void;
  onAudioChange: (next: AudioSettings) => void;
  onToggleFullscreen: () => void;
  onOpenHistory: () => void;
  onOpenMathModal: (tab: 'rules' | 'math' | 'wallet' | 'jackpot') => void;
  onOpenDemoHub: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  balance,
  currencyLabel,
  audio,
  isFullscreen,
  jackpotPools,
  onSelectGame,
  onAudioChange,
  onToggleFullscreen,
  onOpenHistory,
  onOpenMathModal,
  onOpenDemoHub,
}) => {
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#080b09] text-stone-100 flex flex-col">
      {/* Cinematic VIP Hall Background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={`${import.meta.env.BASE_URL}src/assets/images/lobby_vip_backdrop_1796620078722.jpg`}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060907]/85 via-[#080b09]/70 to-[#060807]" />
        <ParticleAtmosphere variant="lobby" intensity="normal" />
      </div>

      {/* 3-Zone Top Navigation Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/wild_polissia_emblem_1796620080333.jpg`}
            alt="Емблема Дике Полісся"
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-full object-cover border border-amber-400/50 shadow-md"
          />
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-wide vip-gold-text">
            Дике Полісся
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-300">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onOpenMathModal('math');
            }}
            className="hover:text-amber-300 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Математика RTP
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onOpenHistory();
            }}
            className="hover:text-amber-300 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Історія операцій
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onOpenHistory();
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-400/35 bg-black/55 px-3.5 py-2 text-xs sm:text-sm font-semibold hover:border-amber-400/70 transition whitespace-nowrap"
          >
            <Wallet className="h-4 w-4 text-amber-300" />
            <span className="font-mono-num text-amber-300">
              {balance.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
            </span>
            <span className="hidden sm:inline text-[11px] text-stone-400">{currencyLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              onAudioChange({ ...audio, muted: !audio.muted });
            }}
            aria-label={audio.muted ? 'Увімкнути звук' : 'Вимкнути звук'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-stone-200 hover:bg-white/10 transition"
          >
            {audio.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-300" />
            )}
          </button>

          {typeof document !== 'undefined' && document.fullscreenEnabled && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onToggleFullscreen();
              }}
              aria-label="Повноекранний режим"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-stone-200 hover:bg-white/10 transition"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </header>

      {/* Main Hero & Dual VIP Machine Showcase */}
      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 sm:px-8 py-6 sm:py-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5 sm:mb-7">
          <div className="max-w-3xl">
            <p className="text-xs sm:text-sm font-semibold tracking-widest text-amber-300/90">
              ІГРОВИЙ КЛУБ · VIP SLOT COLLECTION
            </p>
            <h1
              className="font-display mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-stone-50"
              style={{ textWrap: 'balance' }}
            >
              Оберіть класичний автомат преміум-класу
            </h1>
            <p className="mt-3 text-sm sm:text-base text-stone-300/90 max-w-2xl leading-relaxed">
              Два повноцінні слоти з фізикою обертання барабанів, об’ємним освітленням, власним 4-рівневим VIP Jackpot та інтерактивними бонусними іграми.
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onOpenDemoHub();
              }}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-5 py-2.5 text-sm font-bold text-emerald-200 hover:bg-emerald-500/25 transition whitespace-nowrap cursor-pointer"
            >
              <BarChart3 className="h-4 w-4 text-emerald-300" />
              <span>Демо бонусів та тест шансів</span>
            </button>
          </div>
        </div>
{/* Two Large Interactive Game Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
          {/* CARD 1: AZTEC GOLD */}
          <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-amber-500/35 bg-[#120e09]/85 shadow-[0_24px_70px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:-translate-y-1.5">
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <img
                src={`${import.meta.env.BASE_URL}src/assets/images/aztec_gold_card_1796620079728.jpg`}
                alt="Aztec Gold — Золота піраміда і скарби"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120e09] via-[#120e09]/35 to-transparent" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-10 -top-10 h-40 bg-gradient-to-b from-amber-300/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
              <div>
                <div className="flex items-center gap-2 text-xs text-amber-300/90">
                  <span>5×3 Барабани</span>
                  <span aria-hidden="true">·</span>
                  <span>50 Ліній</span>
                  <span aria-hidden="true">·</span>
                  <span>RTP 95.57%</span>
                </div>
                <h2 className="font-display mt-2 text-2xl sm:text-3xl font-extrabold vip-gold-text">
                  AZTEC GOLD
                </h2>
                <p className="mt-2.5 text-sm text-stone-300 leading-relaxed">
                  Стародавній храм ацтеків, 6 східчастих пірамід, дикий символ Ідол (×2), вогняні скатери та Супербонус «Алмазна Кімната» з Шаманом і Драконом.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                <span className="text-xs text-stone-400">
                  Ставка від <strong className="font-mono-num text-stone-200">10</strong> до{' '}
                  <strong className="font-mono-num text-stone-200">500</strong>
                </span>
                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playCardHover()}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    onSelectGame('aztec_gold');
                  }}
                  className="vip-shimmer-btn inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-6 py-2.5 text-sm font-extrabold text-stone-950 shadow-[0_0_24px_rgba(245,158,11,0.4)] hover:brightness-110 transition whitespace-nowrap"
                >
                  <span>Грати в Aztec Gold</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </article>

          {/* CARD 2: CRAZY MONKEY */}
          <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-emerald-500/35 bg-[#09140e]/85 shadow-[0_24px_70px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:-translate-y-1.5">
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <img
                src={`${import.meta.env.BASE_URL}src/assets/images/crazy_monkey_card_1796620079205.jpg`}
                alt="Crazy Monkey — Тропічні джунглі, банани та скрині"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09140e] via-[#09140e]/35 to-transparent" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-10 -top-10 h-40 bg-gradient-to-b from-emerald-300/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
              <div>
                <div className="flex items-center gap-2 text-xs text-emerald-300/90">
                  <span>5×3 Барабани</span>
                  <span aria-hidden="true">·</span>
                  <span>9 Двосторонніх ліній</span>
                  <span aria-hidden="true">·</span>
                  <span>RTP 94.58%</span>
                </div>
                <h2 className="font-display mt-2 text-2xl sm:text-3xl font-extrabold text-emerald-300">
                  CRAZY MONKEY
                </h2>
                <p className="mt-2.5 text-sm text-stone-300 leading-relaxed">
                  Тропічні джунглі з веселою мавпою, двосторонні комбінації, ризик-гра, бонусна сцена з 5 мотузками та Супербонус із двома таємними табличками «?».
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                <span className="text-xs text-stone-400">
                  Ставка від <strong className="font-mono-num text-stone-200">9</strong> до{' '}
                  <strong className="font-mono-num text-stone-200">450</strong>
                </span>
                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playCardHover()}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    onSelectGame('crazy_monkey');
                  }}
                  className="vip-shimmer-btn inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-green-500 to-teal-500 px-6 py-2.5 text-sm font-extrabold text-stone-950 shadow-[0_0_24px_rgba(16,185,129,0.4)] hover:brightness-110 transition whitespace-nowrap"
                >
                  <span>Грати в Crazy Monkey</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </article>
        </div>

      </main>

      <footer className="relative z-10 mx-auto w-full max-w-7xl border-t border-white/10 px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-400">
        <span>Дике Полісся — VIP Slots · Демонстраційний режим ігрової економіки</span>
        <div className="flex flex-wrap items-center gap-4">
          <span>Незалежний генератор зупинок</span>
          <a
            href="/dyke-polissia-vip-slots.zip"
            download="dyke-polissia-vip-slots.zip"
            className="text-amber-300 hover:text-amber-200 underline underline-offset-4 transition"
          >
            Завантажити вихідний код (ZIP)
          </a>
        </div>
      </footer>
    </div>
  );
};
