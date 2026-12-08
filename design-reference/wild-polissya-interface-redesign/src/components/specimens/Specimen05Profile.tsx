import React, { useState } from 'react';
import {
  BackdropMode,
  FontPairingId,
  FrameStyleVariant,
} from '../../types/design';
import {
  FairytaleButton,
  FairytaleProgressBar,
  MobileArtboard,
  ParchmentCard,
  StorybookWindowShell,
  useThemePalette,
} from '../FairytaleUI';
import {
  IconFish,
  IconOakLeaf,
  IconQuillChat,
  IconRelicCoin,
  IconTrophy,
} from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

/**
 * Pure Vector Heraldic Knight / Ranger Bust Medallion (zero raster images)
 */
const VectorHeroMedallion: React.FC<{ gold: string; enamel: string }> = ({
  gold,
  enamel,
}) => (
  <svg viewBox="0 0 84 84" className="w-20 h-20 shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)]">
    <defs>
      <linearGradient id="hero-gold" x1="0" y1="0" x2="84" y2="84" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F5D782" />
        <stop offset="50%" stopColor={gold} />
        <stop offset="100%" stopColor="#7C5618" />
      </linearGradient>
    </defs>
    <polygon
      points="24,3 60,3 81,24 81,60 60,81 24,81 3,60 3,24"
      fill="#12161E"
      stroke="url(#hero-gold)"
      strokeWidth="2.6"
    />
    <circle cx="42" cy="42" r="30" fill={enamel} stroke={gold} strokeWidth="1.2" />
    {/* Stylized Armored Cloak & Ranger Silhouette */}
    <path
      d="M19 67 C21 53 31 47 42 47 C53 47 63 53 65 67 Z"
      fill="#1A222D"
      stroke="url(#hero-gold)"
      strokeWidth="1.4"
    />
    <path d="M42 47 V67 M28 56 L42 52 L56 56" stroke="url(#hero-gold)" strokeWidth="1.2" />
    {/* Head & Crowned Hood */}
    <circle cx="42" cy="34" r="10.5" fill="#E8CFA0" stroke="#19120B" strokeWidth="1.4" />
    <path
      d="M29 33 C29 22 35 17 42 17 C49 17 55 22 55 33 C51 28 46 27 42 27 C38 27 33 28 29 33 Z"
      fill="#222C3A"
      stroke="url(#hero-gold)"
      strokeWidth="1.2"
    />
    {/* Beard vector cut */}
    <path d="M33 37 C34 45 38 49 42 49 C46 49 50 45 51 37 L46 40 L42 39 L38 40 Z" fill="#463222" />
  </svg>
);

export const Specimen05Profile: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [subView, setSubView] = useState<'my' | 'gallery' | 'other'>('my');

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {[
          { id: 'my', label: 'Мій профіль і персонаж' },
          { id: 'gallery', label: 'Зала трофеїв (Галерея)' },
          { id: 'other', label: 'Вікно іншого гравця' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubView(tab.id as 'my' | 'gallery' | 'other')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              subView === tab.id
                ? 'bg-[#265341] text-[#F6EBD8] border border-[#E8C366]'
                : 'bg-[#1B2029] text-[#C8BCA6] border border-[#353F50]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <MobileArtboard
        scene="forest"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Профіль персонажа: чистий векторний геральдичний медальйон, домашня галерея та вікно сусіда."
      >
        <StorybookWindowShell
          title={
            subView === 'my'
              ? 'Профіль гравця'
              : subView === 'gallery'
              ? 'Домашня галерея'
              : 'Гравець Олесь'
          }
          variant={variant}
        >
          {/* Compact Sub-View Tabs */}
          <div className="grid grid-cols-3 gap-1.5 mb-2">
            {[
              { id: 'my', label: 'Персонаж' },
              { id: 'gallery', label: 'Галерея' },
              { id: 'other', label: 'Сусід' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id as 'my' | 'gallery' | 'other')}
                className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                  subView === t.id
                    ? 'text-[#FDF4E3]'
                    : 'text-[#F6EBD8] bg-[#131820]/55'
                }`}
                style={{
                  background:
                    subView === t.id ? palette.buttonPrimaryGrad : undefined,
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subView === 'my' && (
            <div className="flex-1 flex flex-col justify-between space-y-2.5">
              {/* Vector Portrait + Character Header over transparent backdrop */}
              <div className="flex items-center gap-3 px-1">
                <VectorHeroMedallion
                  gold={palette.goldStroke}
                  enamel={palette.enamelAccent}
                />
                <div className="min-w-0 flex-1 text-[#F9EEDB] scene-text-shadow">
                  <div className="text-[11px] font-bold text-[#E8C366]">
                    Титул: Вартовий Полісся
                  </div>
                  <h4 className="font-fairy-display text-xl leading-tight truncate">
                    Михайло Лісовик
                  </h4>
                  <div className="text-xs tabular-nums mt-0.5">
                    Рівень 18 · Стаж: 42 дні
                  </div>
                </div>
              </div>

              <ParchmentCard variant={variant} waxSeal className="p-3.5 space-y-2.5">
                <FairytaleProgressBar
                  value={3420}
                  max={4500}
                  label="Досвід до 19-го рівня"
                  tone="gold"
                  variant={variant}
                />

                <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-[#8E5B34]/25 text-xs">
                  <div>
                    <div className="text-[10px] text-[#5C3D22]">Впіймано риби</div>
                    <div className="font-bold text-[#19120B] tabular-nums">318 шт.</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5C3D22]">Знайдено реліквій</div>
                    <div className="font-bold text-[#19120B] tabular-nums">94 шт.</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5C3D22]">Найбільша риба</div>
                    <div className="font-bold text-[#19120B] tabular-nums">Щука · 6.4 кг</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5C3D22]">Найрідкісніша знахідка</div>
                    <div className="font-bold text-[#19120B]">Перстень князя</div>
                  </div>
                </div>
              </ParchmentCard>

              <ParchmentCard variant={variant} deckled={false} className="p-3">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <IconOakLeaf className="w-4 h-4 text-[#265341]" />
                    Здоров’я та наснага
                  </span>
                  <span className="tabular-nums text-[#265341]">Бадьорий</span>
                </div>
                <div className="space-y-2">
                  <FairytaleProgressBar
                    value={86}
                    max={100}
                    label="Сила духу"
                    tone="moss"
                    variant={variant}
                    compact
                  />
                  <FairytaleProgressBar
                    value={64}
                    max={100}
                    label="Витривалість"
                    tone="amber"
                    variant={variant}
                    compact
                  />
                </div>
              </ParchmentCard>

              <div className="grid grid-cols-2 gap-2">
                <FairytaleButton kind="transparent-gold" variant={variant}>
                  Змінити спорядження
                </FairytaleButton>
                <FairytaleButton kind="wood-primary" variant={variant}>
                  Домашня галерея
                </FairytaleButton>
              </div>
            </div>
          )}

          {subView === 'gallery' && (
            <div className="flex-1 flex flex-col space-y-2.5 overflow-y-auto fairy-scroll pr-1">
              <div className="text-xs font-bold text-[#F9EEDB] scene-text-shadow px-1">
                Зала трофеїв і знахідок (вікна з рибою та реліквіями)
              </div>
              {[
                {
                  title: 'Трофейний сом «Вусатий Дід»',
                  meta: '12.4 кг · 118 см · Річка Уборть',
                  icon: IconFish,
                  badge: 'Трофей №1',
                },
                {
                  title: 'Козацька люлька з бронзи',
                  meta: 'XVIII ст. · Глибина 18 см · Урочище Дубки',
                  icon: IconRelicCoin,
                  badge: 'Експонат',
                },
                {
                  title: 'Карась золотистий (Альбінос)',
                  meta: '1.85 кг · 39 см · Тихе озеро',
                  icon: IconTrophy,
                  badge: 'Рідкісний',
                },
              ].map((entry) => {
                const Icon = entry.icon;
                return (
                  <ParchmentCard
                    key={entry.title}
                    variant={variant}
                    deckled={false}
                    className="p-3 flex items-center gap-3"
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: palette.ribbonGrad,
                        border: `1.5px solid ${palette.goldStroke}`,
                      }}
                    >
                      <Icon className="w-6 h-6 text-[#F4D27A]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-extrabold text-[#265341]">
                        {entry.badge}
                      </div>
                      <div className="font-fairy-display text-sm font-bold text-[#19120B] truncate">
                        {entry.title}
                      </div>
                      <div className="text-[11px] text-[#4B301B] tabular-nums">
                        {entry.meta}
                      </div>
                    </div>
                  </ParchmentCard>
                );
              })}
              <div className="mt-auto pt-2">
                <FairytaleButton kind="transparent-gold" variant={variant} className="w-full">
                  Закріпити новий трофей
                </FairytaleButton>
              </div>
            </div>
          )}

          {subView === 'other' && (
            <div className="flex-1 flex flex-col justify-between space-y-3">
              <div className="flex items-center gap-3 px-1">
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center font-fairy-display text-2xl text-[#F9EEDB] shrink-0"
                  style={{
                    background: palette.ribbonGrad,
                    border: `2px solid ${palette.goldStroke}`,
                  }}
                >
                  О
                </div>
                <div className="text-[#F9EEDB] scene-text-shadow">
                  <div className="text-[11px] font-bold text-[#E8C366]">
                    Майстер металопошуку · 24 р.
                  </div>
                  <h4 className="font-fairy-display text-xl">Олесь Копач</h4>
                  <div className="text-xs">Зараз на березі Случі</div>
                </div>
              </div>

              <ParchmentCard variant={variant} waxSeal className="p-3.5 space-y-2">
                <div className="font-fairy-display text-sm font-bold text-[#19120B]">
                  Досягнення мандрівника
                </div>
                <div className="text-xs text-[#4B301B] space-y-1 tabular-nums">
                  <div className="flex justify-between">
                    <span>• Колекція монет:</span>
                    <span className="font-bold text-[#19120B]">28 / 35</span>
                  </div>
                  <div className="flex justify-between">
                    <span>• Види риб у садку:</span>
                    <span className="font-bold text-[#19120B]">19 / 24</span>
                  </div>
                  <div className="flex justify-between">
                    <span>• Репутація серед родів:</span>
                    <span className="font-bold text-[#265341]">Поважний гість</span>
                  </div>
                </div>
              </ParchmentCard>

              <div className="space-y-2">
                <FairytaleButton
                  kind="wood-primary"
                  variant={variant}
                  icon={<IconQuillChat className="w-4 h-4" />}
                  className="w-full"
                >
                  Написати повідомлення
                </FairytaleButton>
                <div className="grid grid-cols-2 gap-2">
                  <FairytaleButton kind="transparent-moss" variant={variant}>
                    Запропонувати обмін
                  </FairytaleButton>
                  <FairytaleButton kind="transparent-gold" variant={variant}>
                    Додати у друзі
                  </FairytaleButton>
                </div>
              </div>
            </div>
          )}
        </StorybookWindowShell>
      </MobileArtboard>
    </div>
  );
};
