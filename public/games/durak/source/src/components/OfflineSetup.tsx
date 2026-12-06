import { ArrowLeft, ArrowRightLeft, Check, Layers, Play, Shield, Shuffle, Users } from 'lucide-react';
import { useState } from 'react';
import { CHARACTER_PROFILES, type CharacterProfile } from '../data/characters';
import type { PlayerProfile } from '../hooks/useOnlineClient';
import type { DifficultyLevel, GameVariant } from '../shared/types';
import { soundFx } from '../utils/sound';
import { AvatarPortrait } from './AvatarPortrait';

interface OfflineSetupProps {
  profile: PlayerProfile;
  initialDifficulty: DifficultyLevel;
  initialVariant: GameVariant;
  onBack: () => void;
  onStartOffline: (
    opponents: CharacterProfile[],
    difficulty: DifficultyLevel,
    variant: GameVariant
  ) => void;
  onOpenProfile: () => void;
}

const OPPONENT_COUNT_OPTIONS: { count: 1 | 2 | 3 | 4; label: string; subtitle: string }[] = [
  { count: 1, label: '1 суперник', subtitle: 'Дуель вдвох' },
  { count: 2, label: '2 суперники', subtitle: 'Партія втрьох' },
  { count: 3, label: '3 суперники', subtitle: 'Партія вчотирьох' },
  { count: 4, label: '4 суперники', subtitle: 'Повний стіл впʼятьох' },
];

const DIFFICULTY_OPTIONS: {
  id: DifficultyLevel;
  title: string;
  bars: number;
  description: string;
}[] = [
  {
    id: 'easy',
    title: 'Легкий',
    bars: 1,
    description: 'Спокійна гра для розминки: боти грають просто й не рахують козирі.',
  },
  {
    id: 'medium',
    title: 'Середній',
    bars: 2,
    description: 'Класична тактика: економлять козирі та підкидають доречні номінали.',
  },
  {
    id: 'hard',
    title: 'Складний',
    bars: 3,
    description: 'Майстер-рівень: не відкривають зайві ранги, бережуть парні карти й тиснуть у фіналі.',
  },
];

function DifficultyBars({ level, active }: { level: number; active: boolean }) {
  return (
    <div className="flex items-end gap-1" aria-hidden="true">
      {[1, 2, 3].map((bar) => (
        <span
          key={bar}
          className={`w-1.5 rounded-xs transition-colors ${
            bar === 1 ? 'h-2.5' : bar === 2 ? 'h-3.5' : 'h-4.5'
          } ${
            bar <= level
              ? active
                ? 'bg-amber-400'
                : 'bg-emerald-400/80'
              : 'bg-white/15'
          }`}
        />
      ))}
    </div>
  );
}

const VARIANT_OPTIONS: {
  id: GameVariant;
  title: string;
  description: string;
}[] = [
  {
    id: 'podkidnoy',
    title: 'Підкидний',
    description: 'Класична гра: атакуючі підкидають карти того ж номіналу, що вже лежать на столі.',
  },
  {
    id: 'perevodnoy',
    title: 'Перевідний',
    description:
      'Захисник може перевести небиті карти таким самим номіналом на наступного гравця за столом.',
  },
];

export function OfflineSetup({
  profile,
  initialDifficulty,
  initialVariant,
  onBack,
  onStartOffline,
  onOpenProfile,
}: OfflineSetupProps) {
  const [opponentCount, setOpponentCount] = useState<1 | 2 | 3 | 4>(1);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialDifficulty);
  const [variant, setVariant] = useState<GameVariant>(initialVariant);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleCountChange = (count: 1 | 2 | 3 | 4) => {
    soundFx.playClick();
    setOpponentCount(count);
    setSelectedIds((prev) => prev.slice(0, count));
  };

  const toggleCharacter = (id: string) => {
    soundFx.playClick();
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= opponentCount) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleAutoPick = () => {
    soundFx.playClick();
    const pool = [...CHARACTER_PROFILES].sort(() => Math.random() - 0.5);
    setSelectedIds(pool.slice(0, opponentCount).map((c) => c.id));
  };

  const handleStart = () => {
    soundFx.playCardDeal();
    const chosen: CharacterProfile[] = [];
    for (const id of selectedIds) {
      const found = CHARACTER_PROFILES.find((c) => c.id === id);
      if (found && chosen.length < opponentCount) {
        chosen.push(found);
      }
    }
    const remainingPool = CHARACTER_PROFILES.filter(
      (c) => !chosen.some((picked) => picked.id === c.id)
    ).sort(() => Math.random() - 0.5);

    while (chosen.length < opponentCount && remainingPool.length > 0) {
      chosen.push(remainingPool.shift()!);
    }

    onStartOffline(chosen, difficulty, variant);
  };

  const activeDifficultyObj =
    DIFFICULTY_OPTIONS.find((d) => d.id === difficulty) ?? DIFFICULTY_OPTIONS[1];

  return (
    <div className="min-h-screen bg-[#070b09] px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-7">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-500/20 pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onBack();
              }}
              className="flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-stone-200 transition-colors hover:border-amber-400/50 hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Назад</span>
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-amber-100 sm:text-3xl">
                Налаштування офлайн-партії
              </h1>
              <p className="text-sm text-stone-400">
                Оберіть складність, кількість місць та суперників за столом
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenProfile();
            }}
            className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-black/45 px-3.5 py-2 text-sm text-stone-200 transition-colors hover:border-amber-400"
          >
            <AvatarPortrait avatarId={profile.avatarId} name={profile.name} sizeClass="h-8 w-8" />
            <span>Ви: {profile.name}</span>
          </button>
        </div>

        {/* Game Variant Selector (Підкидний / Перевідний) */}
        <section className="game-plaque space-y-3 rounded-2xl border border-amber-500/25 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <ArrowRightLeft className="h-4 w-4" />
            <span>Різновид гри «Дурень»</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {VARIANT_OPTIONS.map((opt) => {
              const active = variant === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setVariant(opt.id);
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                    active
                      ? 'velvet-table-surface border-amber-400 ring-1 ring-amber-400/60 shadow-lg'
                      : 'border-white/10 bg-black/35 hover:border-white/25'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      active
                        ? 'border-amber-300/60 bg-amber-400/15 text-amber-300'
                        : 'border-white/15 bg-white/5 text-stone-400'
                    }`}
                  >
                    {opt.id === 'podkidnoy' ? (
                      <Layers className="h-5 w-5" />
                    ) : (
                      <ArrowRightLeft className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xl font-bold text-white">
                        {opt.title} дурень
                      </span>
                      {active && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400 text-stone-950">
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-stone-300/90">
                      {opt.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Difficulty + Opponent Count Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Difficulty Selector */}
          <section className="game-plaque space-y-3 rounded-2xl border border-amber-500/25 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <Shield className="h-4 w-4" />
              <span>Рівень складності суперників</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {DIFFICULTY_OPTIONS.map((opt) => {
                const active = difficulty === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setDifficulty(opt.id);
                    }}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'velvet-table-surface border-amber-400 ring-1 ring-amber-400/60 shadow-lg'
                        : 'border-white/10 bg-black/35 hover:border-white/25'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-display text-lg font-bold text-white">{opt.title}</span>
                      <DifficultyBars level={opt.bars} active={active} />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-stone-300/90">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Opponent Count Selector */}
          <section className="game-plaque space-y-3 rounded-2xl border border-amber-500/25 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <Users className="h-4 w-4" />
              <span>Кількість суперників за столом</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {OPPONENT_COUNT_OPTIONS.map((opt) => {
                const active = opponentCount === opt.count;
                return (
                  <button
                    key={opt.count}
                    type="button"
                    onClick={() => handleCountChange(opt.count)}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'velvet-table-surface border-amber-400 ring-1 ring-amber-400/60 shadow-lg'
                        : 'border-white/10 bg-black/35 hover:border-white/25'
                    }`}
                  >
                    <span className="font-mono-num text-base font-bold text-white">
                      {opt.label}
                    </span>
                    <span className="mt-0.5 text-xs text-stone-300/85">{opt.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Character Portrait Gallery */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Галерея суперників</h2>
              <p className="text-sm text-stone-400">
                Обрано {selectedIds.length} з {opponentCount} ·{' '}
                {selectedIds.length === 0
                  ? 'Якщо не обирати вручну, суперники підберуться автоматично'
                  : 'Натисніть на портрет, щоб змінити склад столу'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleAutoPick}
              className="flex h-10 items-center gap-2 rounded-xl border border-amber-500/35 bg-black/45 px-4 text-sm font-medium text-amber-200 transition-colors hover:border-amber-400"
            >
              <Shuffle className="h-4 w-4" />
              <span>Автопідбір</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CHARACTER_PROFILES.map((char) => {
              const isSelected = selectedIds.includes(char.id);
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => toggleCharacter(char.id)}
                  className={`group relative flex items-stretch gap-4 overflow-hidden rounded-2xl border p-3.5 text-left transition-all ${
                    isSelected
                      ? 'velvet-table-surface border-amber-400 ring-1 ring-amber-400/60 shadow-xl'
                      : 'game-plaque border-white/12 hover:border-amber-500/40'
                  }`}
                >
                  <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl border border-amber-500/30 bg-stone-900">
                    <img
                      src={char.portraitUrl}
                      alt={char.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xl font-bold text-white">{char.name}</h3>
                        {isSelected && (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-stone-950 shadow">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-amber-300">{char.styleTitle}</p>
                    </div>

                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-stone-300/90">
                      {char.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom Start Plaque */}
        <div className="mahogany-rail rounded-2xl p-1.5">
          <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-amber-500/25 bg-[#0c1410] p-4 sm:flex-row sm:px-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-300">
              <span>
                Режим:{' '}
                <strong className="text-amber-300">
                  {variant === 'perevodnoy' ? 'Перевідний' : 'Підкидний'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Колода: <strong className="text-white">36 карт</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Учасників:{' '}
                <strong className="font-mono-num text-amber-300">{opponentCount + 1}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Складність: <strong className="text-emerald-300">{activeDifficultyObj.title}</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={handleStart}
              className="game-btn-gold flex h-12 w-full items-center justify-center gap-2.5 rounded-xl px-8 text-base font-bold text-stone-950 sm:w-auto"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Роздати карти</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
