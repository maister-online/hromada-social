import { BookOpen, Cpu, Globe, User, Users, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { PlayerProfile } from '../hooks/useOnlineClient';
import type { Card } from '../shared/types';
import { soundFx } from '../utils/sound';
import { AvatarPortrait } from './AvatarPortrait';
import { CardBack, PlayingCard, SuitIcon } from './PlayingCard';

interface MainMenuProps {
  profile: PlayerProfile;
  muted: boolean;
  onToggleMute: () => void;
  onOpenOffline: () => void;
  onOpenOnline: () => void;
  onOpenProfile: () => void;
  onOpenRules: () => void;
}

const HERO_FAN_CARDS: { card: Card; rotate: number; x: number; y: number }[] = [
  { card: { id: 'fan-1', suit: 'hearts', rank: 12 }, rotate: -14, x: -34, y: 6 },
  { card: { id: 'fan-2', suit: 'spades', rank: 14 }, rotate: 0, x: 0, y: -4 },
  { card: { id: 'fan-3', suit: 'diamonds', rank: 13 }, rotate: 14, x: 34, y: 6 },
];

const SHOWCASE_CARDS: { card: Card; x: string; y: string; rotate: number; delay: number }[] = [
  { card: { id: 'spades-13', suit: 'spades', rank: 13 }, x: '6%', y: '20%', rotate: -16, delay: 0 },
  { card: { id: 'hearts-14', suit: 'hearts', rank: 14 }, x: '84%', y: '18%', rotate: 14, delay: 0.7 },
  { card: { id: 'clubs-12', suit: 'clubs', rank: 12 }, x: '10%', y: '68%', rotate: 11, delay: 1.3 },
  { card: { id: 'diamonds-11', suit: 'diamonds', rank: 11 }, x: '81%', y: '67%', rotate: -12, delay: 0.4 },
];

export function MainMenu({
  profile,
  muted,
  onToggleMute,
  onOpenOffline,
  onOpenOnline,
  onOpenProfile,
  onOpenRules,
}: MainMenuProps) {
  const [onlineCount, setOnlineCount] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/online-stats');
        if (!res.ok) return;
        const data = (await res.json()) as { onlineCount?: number };
        if (mounted && typeof data.onlineCount === 'number') {
          setOnlineCount(data.onlineCount);
        }
      } catch {
        // Ignore transient fetch errors
      }
    };
    void fetchStats();
    const timer = setInterval(() => {
      void fetchStats();
    }, 8000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#060a08]">
      {/* Animated Gaming Club & Velvet Table Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <img
          src="/assets/aistudio/Gaming_club_with_card_games_f1fd2929_2K_aeaae875.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover object-center opacity-30 blur-[2px]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060b08]/88 via-[#092316]/78 to-[#050807]/96" />

        {/* Overhead warm club chandelier & emerald spotlight */}
        <motion.div
          animate={{ opacity: [0.4, 0.62, 0.4], scale: [1, 1.07, 1] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1/3 left-1/2 h-[560px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-600/22 blur-[120px]"
        />
        <motion.div
          animate={{ opacity: [0.22, 0.38, 0.22] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
          className="absolute top-1/4 left-1/2 h-[340px] w-[460px] -translate-x-1/2 rounded-full bg-amber-500/15 blur-[100px]"
        />

        {/* Floating 3D playing cards */}
        <div className="hidden lg:block">
          {SHOWCASE_CARDS.map((item) => (
            <motion.div
              key={item.card.id}
              style={{ left: item.x, top: item.y }}
              initial={{ opacity: 0, y: 20, rotate: item.rotate }}
              animate={{
                opacity: 0.48,
                y: [0, -14, 0],
                rotate: [item.rotate - 2, item.rotate + 2, item.rotate - 2],
              }}
              transition={{
                opacity: { duration: 0.9, delay: item.delay * 0.3 },
                y: { duration: 6 + item.delay, repeat: Infinity, ease: 'easeInOut' },
                rotate: { duration: 8 + item.delay, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="perspective-1000 absolute drop-shadow-2xl"
            >
              <PlayingCard card={item.card} size="lg" />
            </motion.div>
          ))}
          <motion.div
            style={{ left: '90%', top: '44%' }}
            animate={{ y: [0, 12, 0], rotate: [16, 20, 16] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute opacity-40"
          >
            <CardBack size="md" />
          </motion.div>
        </div>
      </div>

      {/* Top Navigation Bar (3-zone contract) */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-8 sm:py-5">
        <span className="font-display text-xl font-bold tracking-tight text-amber-200 whitespace-nowrap shrink-0 sm:text-2xl">
          Підкидний Дурень
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-200">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenOffline();
            }}
            className="transition-colors hover:text-amber-300 whitespace-nowrap shrink-0"
          >
            Офлайн
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenOnline();
            }}
            className="transition-colors hover:text-amber-300 whitespace-nowrap shrink-0"
          >
            Онлайн
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenRules();
            }}
            className="transition-colors hover:text-amber-300 whitespace-nowrap shrink-0"
          >
            Правила
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenProfile();
            }}
            className="transition-colors hover:text-amber-300 whitespace-nowrap shrink-0"
          >
            Профіль
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Увімкнути звук' : 'Вимкнути звук'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-black/45 text-amber-200 transition-colors hover:border-amber-400"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenProfile();
            }}
            className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-black/55 px-3 py-1.5 text-sm font-medium text-stone-100 transition-colors hover:border-amber-400 whitespace-nowrap shrink-0"
          >
            <AvatarPortrait avatarId={profile.avatarId} name={profile.name} sizeClass="h-7 w-7" />
            <span className="max-w-[110px] truncate">{profile.name}</span>
          </button>
        </div>
      </header>

      {/* Main Hero & Game Mode Plaques */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8">
        {/* Royal 3-Card Fan Emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative mb-5 flex h-32 w-56 items-center justify-center sm:h-36"
        >
          {HERO_FAN_CARDS.map((item, idx) => (
            <motion.div
              key={item.card.id}
              initial={{ rotate: 0, x: 0 }}
              animate={{ rotate: item.rotate, x: item.x, y: item.y }}
              transition={{ type: 'spring', stiffness: 210, damping: 20, delay: 0.1 + idx * 0.06 }}
              style={{ zIndex: idx === 1 ? 10 : 5 }}
              className="absolute"
            >
              <PlayingCard card={item.card} isTrump={idx === 1} size="sm" />
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="mb-8 text-center sm:mb-10"
        >
          <p className="mb-2 text-xs font-semibold tracking-widest text-amber-400 uppercase sm:text-sm">
            Класична колода · 36 карт · Від 2 до 5 гравців
          </p>
          <h1 className="font-display text-balance text-4xl font-bold tracking-tight text-white drop-shadow-lg sm:text-6xl">
            Картковий клуб «Дурень»
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-stone-300 sm:text-base">
            Справжній оксамитовий стіл, три рівні складності суперників, чесна механіка
            підкидного дурня та живі онлайн-столи з реальними гравцями.
          </p>
        </motion.div>

        {/* Two Large Tactile Game Mode Cards */}
        <div className="grid w-full max-w-4xl grid-cols-1 gap-5 md:grid-cols-2 md:gap-7">
          {/* OFFLINE MODE */}
          <motion.div
            whileHover={{ y: -4 }}
            className="mahogany-rail rounded-[24px] p-2"
          >
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenOffline();
              }}
              className="group velvet-table-surface relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[18px] border border-amber-400/40 p-6 text-left transition-colors hover:border-amber-300 sm:p-7"
            >
              {/* Decorative card suit backdrop */}
              <SuitIcon
                suit="spades"
                className="pointer-events-none absolute -right-4 -bottom-4 h-36 w-36 text-emerald-300/10 transition-transform duration-300 group-hover:scale-110"
              />

              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-amber-400/45 bg-black/45 text-amber-300 shadow-inner">
                  <Cpu className="h-7 w-7" />
                </div>
                <span className="font-mono-num text-xs font-semibold text-amber-200/90">
                  1–4 суперники · 3 рівні
                </span>
              </div>

              <div className="relative z-10 mt-6">
                <h2 className="font-display text-3xl font-bold tracking-tight text-white group-hover:text-amber-200 sm:text-4xl">
                  ОФЛАЙН
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-emerald-50/85">
                  Партія проти компʼютерних персонажів: обирайте складність від новачка до майстра
                  й тестуйте свою тактику.
                </p>
              </div>

              <div className="relative z-10 mt-6">
                <span className="game-btn-gold inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-stone-950">
                  <span>Грати офлайн</span>
                  <span className="transition-transform group-hover:translate-x-1">→</span>
                </span>
              </div>
            </button>
          </motion.div>

          {/* ONLINE MODE */}
          <motion.div
            whileHover={{ y: -4 }}
            className="mahogany-rail rounded-[24px] p-2"
          >
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenOnline();
              }}
              className="group game-plaque relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[18px] border border-emerald-400/40 p-6 text-left transition-colors hover:border-emerald-300 sm:p-7"
            >
              <SuitIcon
                suit="hearts"
                className="pointer-events-none absolute -right-4 -bottom-4 h-36 w-36 text-rose-500/10 transition-transform duration-300 group-hover:scale-110"
              />

              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 shadow-inner">
                  <Globe className="h-7 w-7" />
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-black/45 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  <Users className="h-3.5 w-3.5" />
                  <span className="font-mono-num">
                    {onlineCount === null ? 'Онлайн' : `${onlineCount} онлайн`}
                  </span>
                </div>
              </div>

              <div className="relative z-10 mt-6">
                <h2 className="font-display text-3xl font-bold tracking-tight text-white group-hover:text-emerald-200 sm:text-4xl">
                  ОНЛАЙН
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  Спільні столи з реальними людьми, приватні кімнати з паролем, чат та миттєва
                  синхронізація ходів.
                </p>
              </div>

              <div className="relative z-10 mt-6">
                <span className="game-btn-emerald inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-stone-950">
                  <span>Відкрити лобі столів</span>
                  <span className="transition-transform group-hover:translate-x-1">→</span>
                </span>
              </div>
            </button>
          </motion.div>
        </div>

        {/* Mobile Quick Actions */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-sm text-stone-200 md:hidden">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenRules();
            }}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/50 px-4 py-2.5"
          >
            <BookOpen className="h-4 w-4 text-amber-300" />
            <span>Правила</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenProfile();
            }}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/50 px-4 py-2.5"
          >
            <User className="h-4 w-4 text-amber-300" />
            <span>Профіль</span>
          </button>
        </div>
      </main>
    </div>
  );
}
