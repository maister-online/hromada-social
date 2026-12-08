import React, { useState } from 'react';
import { BackdropMode, FontPairingId, FrameStyleVariant } from '../../types/design';
import {
  FairytaleButton,
  FairytaleProgressBar,
  MobileArtboard,
  ParchmentCard,
  StorybookWindowShell,
  useThemePalette,
} from '../FairytaleUI';
import {
  IconBackpack,
  IconBaitWorm,
  IconBobber,
  IconCoil,
  IconDetector,
  IconFish,
  IconFishingRod,
  IconGroundbait,
  IconHook,
  IconLineSpool,
  IconLure,
  IconPouch,
  IconReel,
  IconRelicCoin,
  IconTrophy,
} from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

const INVENTORY_CATEGORIES = [
  { id: 'rods', name: 'Вудилища', icon: IconFishingRod, count: 4 },
  { id: 'reels', name: 'Котушки', icon: IconReel, count: 3 },
  { id: 'lines', name: 'Волосінь', icon: IconLineSpool, count: 5 },
  { id: 'hooks', name: 'Гачки', icon: IconHook, count: 8 },
  { id: 'bobbers', name: 'Поплавці', icon: IconBobber, count: 6 },
  { id: 'lures', name: 'Приманки', icon: IconLure, count: 11 },
  { id: 'baits', name: 'Наживки', icon: IconBaitWorm, count: 7 },
  { id: 'groundbait', name: 'Прикормки', icon: IconGroundbait, count: 4 },
  { id: 'detectors', name: 'Металошукачі', icon: IconDetector, count: 2 },
  { id: 'coils', name: 'Котушки МД', icon: IconCoil, count: 3 },
  { id: 'gear', name: 'Спорядження', icon: IconBackpack, count: 6 },
  { id: 'finds', name: 'Знахідки', icon: IconRelicCoin, count: 19 },
  { id: 'fish', name: 'Садок риби', icon: IconFish, count: 9 },
  { id: 'trophies', name: 'Трофеї', icon: IconTrophy, count: 5 },
  { id: 'misc', name: 'Різне', icon: IconPouch, count: 12 },
];

const SAMPLE_ITEMS = [
  {
    id: 'rod1',
    name: 'Вудилище «Вербовий Шовк»',
    sub: 'Поплавкові',
    qty: 1,
    equipped: true,
    durability: 84,
    weight: '0.42 кг',
    icon: IconFishingRod,
  },
  {
    id: 'rod2',
    name: 'Спінінг «Болотний Іклозуб»',
    sub: 'Спінінгові',
    qty: 1,
    equipped: false,
    durability: 62,
    weight: '0.55 кг',
    icon: IconFishingRod,
  },
  {
    id: 'lure1',
    name: 'Блешня «Сонячний Окунь»',
    sub: 'Блешні',
    qty: 4,
    equipped: true,
    durability: 95,
    weight: '18 г',
    icon: IconLure,
  },
  {
    id: 'bob1',
    name: 'Поплавок «Гусяче Перо»',
    sub: 'Легкі',
    qty: 3,
    equipped: true,
    durability: 91,
    weight: '4 г',
    icon: IconBobber,
  },
  {
    id: 'bait1',
    name: 'Гнойовий черв’як',
    sub: 'Живі',
    qty: 36,
    equipped: false,
    durability: 100,
    weight: '0.12 кг',
    icon: IconBaitWorm,
  },
  {
    id: 'find1',
    name: 'Срібний дукат XVII ст.',
    sub: 'Монети',
    qty: 2,
    equipped: false,
    durability: 100,
    weight: '14 г',
    icon: IconRelicCoin,
  },
  {
    id: 'coil1',
    name: 'Котушка «Поліський Слідопит»',
    sub: 'Глибинні',
    qty: 1,
    equipped: false,
    durability: 38,
    weight: '0.68 кг',
    icon: IconCoil,
  },
  {
    id: 'gear1',
    name: 'Торба мисливця зі шкіри',
    sub: 'Сумки',
    qty: 1,
    equipped: true,
    durability: 79,
    weight: '0.9 кг',
    icon: IconBackpack,
  },
];

export const Specimen03Inventory: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [activeCategory, setActiveCategory] = useState('rods');
  const [activeSub, setActiveSub] = useState('Усі');
  const [selectedId, setSelectedId] = useState('rod1');
  const [cellVariant, setCellVariant] = useState<'parchment' | 'transparent'>('parchment');
  const [showLoadouts, setShowLoadouts] = useState(false);
  const [showAllCats, setShowAllCats] = useState(false);

  const selectedItem = SAMPLE_ITEMS.find((i) => i.id === selectedId) ?? SAMPLE_ITEMS[0];

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setCellVariant('parchment')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            cellVariant === 'parchment'
              ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          Комірки: Зістарений пергамент
        </button>
        <button
          type="button"
          onClick={() => setCellVariant('transparent')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            cellVariant === 'transparent'
              ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          Комірки: Прозорі бронзові рамки
        </button>
        <button
          type="button"
          onClick={() => setShowLoadouts(!showLoadouts)}
          className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer bg-[#543520] text-[#F6EBD8] border border-[#CCA046]"
        >
          {showLoadouts ? 'Повернутись до сітки' : 'Показати комплекти спорядження'}
        </button>
      </div>

      <MobileArtboard
        scene="forest"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Інвентар: усі 15 категорій у зручній горизонтально-розкривній стрічці, підкатегорії, зношення, екіпірування та збережені комплекти."
      >
        <StorybookWindowShell title="Інвентар" variant={variant}>
          {/* Quick Equipped Gear Summary Strip */}
          <div className="flex items-center justify-between gap-2 px-1 mb-1.5">
            <span className="text-[11px] font-bold text-[#F9EEDB] scene-text-shadow tabular-nums">
              Вага: 6.8 / 25.0 кг · 15 категорій
            </span>
            <button
              type="button"
              onClick={() => setShowLoadouts(!showLoadouts)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#FCEFD7] cursor-pointer"
              style={{
                background: 'rgba(34, 21, 11, 0.42)',
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              {showLoadouts ? 'Предмети' : 'Комплекти (3)'}
            </button>
          </div>

          {/* All 15 Categories Compact Strip + Expand Grid toggle */}
          <div className="mb-1.5">
            <div className="flex items-center gap-1.5">
              <div className="flex-1 flex items-center gap-1.5 overflow-x-auto fairy-scroll pb-1">
                {INVENTORY_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const active = cat.id === activeCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className="min-h-[42px] px-2.5 py-1 rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                      style={{
                        background: active
                          ? palette.buttonPrimaryGrad
                          : 'rgba(34, 21, 11, 0.28)',
                        border: `1.5px solid ${
                          active ? '#F0CE78' : `${palette.goldStroke}77`
                        }`,
                        color: '#FDF4E3',
                      }}
                    >
                      <Icon className="w-4 h-4 text-[#E4BD67]" />
                      <span className="text-[11px] font-bold whitespace-nowrap">
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setShowAllCats(!showAllCats)}
                className="min-h-[42px] px-2.5 rounded-xl text-[11px] font-bold text-[#F9EEDB] shrink-0 cursor-pointer"
                style={{
                  background: palette.ribbonGrad,
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                {showAllCats ? 'Згорн.' : '15 кат.'}
              </button>
            </div>

            {showAllCats && (
              <ParchmentCard variant={variant} deckled={false} className="mt-1.5 p-2">
                <div className="grid grid-cols-3 gap-1">
                  {INVENTORY_CATEGORIES.map((cat, idx) => {
                    const Icon = cat.icon;
                    const active = cat.id === activeCategory;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setActiveCategory(cat.id);
                          setShowAllCats(false);
                        }}
                        className={`px-1.5 py-1.5 rounded-lg flex items-center gap-1 text-left cursor-pointer text-[10px] font-bold ${
                          active
                            ? 'bg-[#486435] text-[#F9EEDB]'
                            : 'bg-[#E3C997]/65 text-[#27180D]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {idx + 1}. {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </ParchmentCard>
            )}
          </div>

          {/* Subcategories */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-1.5">
            {['Усі', 'Поплавкові', 'Спінінгові', 'Блешні', 'Монети'].map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setActiveSub(sub)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${
                  activeSub === sub
                    ? 'bg-[#E8D2A6] text-[#27180D] border border-[#543520]'
                    : 'text-[#F6EBD8] border border-[#CCA046]/55 bg-[#26180D]/25'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>

          {showLoadouts ? (
            /* Saved Equipment Loadouts View */
            <div className="flex-1 space-y-2 overflow-y-auto fairy-scroll pr-1">
              {[
                {
                  name: 'Комплект «На велику щуку»',
                  gear: 'Спінінг · Котушка 3000 · Блешня · Повідець',
                  active: true,
                },
                {
                  name: 'Комплект «Тихий ранок»',
                  gear: 'Вербовий Шовк · Гусяче Перо · Черв’як',
                  active: false,
                },
                {
                  name: 'Комплект «Скарби кургану»',
                  gear: 'Металошукач · Глибинна котушка · Лопатка',
                  active: false,
                },
              ].map((loadout) => (
                <ParchmentCard key={loadout.name} variant={variant} deckled={false} className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-fairy-display text-sm font-bold text-[#27180D]">
                        {loadout.name}
                      </div>
                      <p className="text-[11px] text-[#5D4029] mt-0.5">{loadout.gear}</p>
                    </div>
                    <span className="text-[10px] font-extrabold text-[#486435]">
                      {loadout.active ? 'Активний' : 'Готовий'}
                    </span>
                  </div>
                  <div className="flex gap-2 mt-2.5">
                    <FairytaleButton
                      kind={loadout.active ? 'disabled' : 'wood-primary'}
                      variant={variant}
                      disabled={loadout.active}
                      className="flex-1 min-h-[38px] text-xs"
                    >
                      {loadout.active ? 'Одягнуто' : 'Одягнути комплект'}
                    </FairytaleButton>
                  </div>
                </ParchmentCard>
              ))}
            </div>
          ) : (
            /* Item Grid + Compact Selected Item Ribbon */
            <>
              <div className="grid grid-cols-4 gap-2 py-1 overflow-y-auto fairy-scroll flex-1 content-start">
                {SAMPLE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = item.id === selectedId;
                  const durColor =
                    item.durability > 70
                      ? '#5A853E'
                      : item.durability > 40
                      ? '#C7852B'
                      : '#B5402E';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`relative aspect-square rounded-2xl p-1.5 flex flex-col items-center justify-between cursor-pointer transition-transform active:scale-95 ${
                        cellVariant === 'parchment' ? 'parchment-surface-soft' : ''
                      }`}
                      style={{
                        background:
                          cellVariant === 'transparent'
                            ? 'rgba(26, 16, 8, 0.24)'
                            : undefined,
                        border: isSelected
                          ? '2.5px solid #F0CE78'
                          : `1.5px solid ${
                              cellVariant === 'parchment' ? palette.frameMid : `${palette.goldStroke}88`
                            }`,
                        boxShadow: isSelected
                          ? '0 0 0 2px rgba(72, 100, 53, 0.85), 0 4px 12px rgba(0,0,0,0.4)'
                          : undefined,
                      }}
                    >
                      {/* Equipped ribbon mark */}
                      {item.equipped && (
                        <span
                          className="absolute -top-1.5 left-1.5 px-1.5 py-[1px] rounded text-[9px] font-extrabold text-[#FDF4E3]"
                          style={{
                            background: '#486435',
                            border: '1px solid #D9B15A',
                          }}
                        >
                          Екіп
                        </span>
                      )}

                      {/* Quantity counter */}
                      {item.qty > 1 && (
                        <span
                          className="absolute top-1 right-1 text-[10px] font-extrabold tabular-nums px-1 rounded"
                          style={{
                            color: cellVariant === 'parchment' ? '#27180D' : '#F9EEDB',
                            background:
                              cellVariant === 'parchment'
                                ? 'rgba(212, 181, 126, 0.8)'
                                : 'rgba(34, 21, 11, 0.6)',
                          }}
                        >
                          ×{item.qty}
                        </span>
                      )}

                      <div className="flex-1 flex items-center justify-center pt-1">
                        <Icon
                          className={`w-7 h-7 ${
                            cellVariant === 'parchment' ? 'text-[#4A2D19]' : 'text-[#F0CE78]'
                          }`}
                        />
                      </div>

                      {/* Durability bar */}
                      <div className="w-full h-1.5 rounded-full bg-[#2B1A0E]/40 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${item.durability}%`,
                            backgroundColor: durColor,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact Selected Item Card at Bottom */}
              <ParchmentCard variant={variant} deckled={false} className="p-2.5 mt-2">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <div className="font-fairy-display text-[15px] font-bold text-[#27180D] truncate">
                      {selectedItem.name}
                    </div>
                    <div className="text-[11px] text-[#5D4029] tabular-nums">
                      {selectedItem.sub} · Вага {selectedItem.weight} ·{' '}
                      {selectedItem.equipped ? 'Екіпіровано' : 'У торбі'}
                    </div>
                  </div>
                </div>
                <FairytaleProgressBar
                  value={selectedItem.durability}
                  max={100}
                  label="Міцність"
                  tone={selectedItem.durability > 60 ? 'moss' : 'amber'}
                  variant={variant}
                  compact
                />
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <FairytaleButton
                    kind="wood-primary"
                    variant={variant}
                    className="min-h-[40px] text-xs"
                  >
                    {selectedItem.equipped ? 'Зняти' : 'Екіпірувати'}
                  </FairytaleButton>
                  <FairytaleButton
                    kind="parchment-action"
                    variant={variant}
                    className="min-h-[40px] text-xs"
                  >
                    Детальніше
                  </FairytaleButton>
                </div>
              </ParchmentCard>
            </>
          )}
        </StorybookWindowShell>
      </MobileArtboard>
    </div>
  );
};
