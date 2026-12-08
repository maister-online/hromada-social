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
import { IconCoil, IconFishingRod, IconRelicCoin } from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

const ITEM_PRESETS = [
  {
    id: 'rod',
    title: 'Вудилище «Вербовий Шовк»',
    category: 'Вудилища · Поплавкові',
    rarity: 'Рідкісна снасть',
    equipped: true,
    durability: 84,
    price: '640 зол.',
    stats: [
      { label: 'Довжина', val: '4.2 м' },
      { label: 'Тест навантаження', val: 'до 6.5 кг' },
      { label: 'Чутливість клювання', val: '+18%' },
      { label: 'Вага', val: '0.42 кг' },
    ],
    lore: 'Вирізьблене старим рибалкою з гнучкої поліської верби на березі Уборту. Не боїться вранішнього туману.',
    icon: IconFishingRod,
  },
  {
    id: 'relic',
    title: 'Срібний дукат XVII ст.',
    category: 'Знахідки · Історичні монети',
    rarity: 'Цінна знахідка',
    equipped: false,
    durability: 92,
    price: '1 150 зол.',
    stats: [
      { label: 'Сигнал VDI', val: '82 (Срібло)' },
      { label: 'Глибина залягання', val: '19 см' },
      { label: 'Стан карбування', val: 'Дуже добрий' },
      { label: 'Вага', val: '14 г' },
    ],
    lore: 'На реверсі ледь помітний знак стародавнього монетного двору. Добряче дзвенить у котушці на світанку.',
    icon: IconRelicCoin,
  },
  {
    id: 'coil',
    title: 'Котушка «Поліський Слідопит»',
    category: 'Котушки МД · Глибинні',
    rarity: 'Потребує лагодження',
    equipped: false,
    durability: 34,
    price: '480 зол.',
    stats: [
      { label: 'Діаметр', val: '28 см DD' },
      { label: 'Бонус глибини', val: '+6 см' },
      { label: 'Відсік заліза', val: '+24%' },
      { label: 'Вага', val: '0.68 кг' },
    ],
    lore: 'Надійна робоча котушка для вологих лісових стежок. Час протерти роз’єм від торфу!',
    icon: IconCoil,
  },
];

export const Specimen04ItemDetails: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [itemIdx, setItemIdx] = useState(0);
  const [cardVariant, setCardVariant] = useState<'scroll' | 'transparent'>('scroll');
  const item = ITEM_PRESETS[itemIdx];
  const Icon = item.icon;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {ITEM_PRESETS.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setItemIdx(idx)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              idx === itemIdx
                ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
                : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
            }`}
          >
            {p.title.split('«')[0]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setCardVariant(cardVariant === 'scroll' ? 'transparent' : 'scroll')}
          className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer bg-[#543520] text-[#F6EBD8] border border-[#CCA046]"
        >
          Стиль: {cardVariant === 'scroll' ? 'Пергаментний сувій' : 'Прозора рамка'}
        </button>
      </div>

      <MobileArtboard
        scene="forest"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Вікно вибраного предмета: чіткі характеристики, міцність, стан екіпірування та дії."
      >
        <StorybookWindowShell title="Картка предмета" variant={variant}>
          <div className="flex-1 flex flex-col justify-between py-1">
            {/* Upper open space with centered engraved emblem */}
            <div className="flex flex-col items-center justify-center py-3">
              <div
                className="w-24 h-24 rounded-full flex items-center justify-center relative"
                style={{
                  background:
                    cardVariant === 'scroll'
                      ? 'radial-gradient(circle, #F5E6C7 0%, #D9BC86 100%)'
                      : 'rgba(26, 17, 9, 0.28)',
                  border: `2.5px solid ${palette.goldStroke}`,
                  boxShadow: '0 8px 22px rgba(10, 6, 2, 0.45)',
                }}
              >
                <Icon
                  className={`w-12 h-12 ${
                    cardVariant === 'scroll' ? 'text-[#4A2D19]' : 'text-[#F0CE78]'
                  }`}
                />
                {item.equipped && (
                  <span
                    className="absolute -bottom-2 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold text-[#FDF4E3]"
                    style={{
                      background: '#486435',
                      border: `1px solid ${palette.goldStroke}`,
                    }}
                  >
                    Екіпіровано
                  </span>
                )}
              </div>
            </div>

            {cardVariant === 'scroll' ? (
              <ParchmentCard variant={variant} waxSeal className="p-4 space-y-3">
                <div>
                  <div className="text-[11px] font-bold text-[#6E492B]">
                    {item.category} · {item.rarity}
                  </div>
                  <h4 className="font-fairy-display text-lg font-bold text-[#27180D] leading-snug mt-0.5">
                    {item.title}
                  </h4>
                </div>

                <FairytaleProgressBar
                  value={item.durability}
                  max={100}
                  label="Стан і міцність"
                  tone={item.durability > 65 ? 'moss' : item.durability > 40 ? 'amber' : 'crimson'}
                  variant={variant}
                />

                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1 border-t border-[#8E5B34]/25 text-xs">
                  {item.stats.map((s) => (
                    <div key={s.label} className="flex flex-col">
                      <span className="text-[10px] text-[#6E492B]">{s.label}</span>
                      <span className="font-bold text-[#27180D] tabular-nums">{s.val}</span>
                    </div>
                  ))}
                </div>

                <p className="text-[12px] italic text-[#4A3222] leading-snug pt-1 border-t border-[#8E5B34]/20">
                  «{item.lore}»
                </p>

                <div className="flex items-center justify-between text-xs font-bold pt-1">
                  <span className="text-[#5D4029]">Орієнтовна ціна:</span>
                  <span className="text-[#8E5B34] tabular-nums">{item.price}</span>
                </div>
              </ParchmentCard>
            ) : (
              <div
                className="rounded-2xl p-4 space-y-3"
                style={{
                  background: 'rgba(26, 17, 9, 0.34)',
                  border: `2px solid ${palette.goldStroke}`,
                }}
              >
                <div>
                  <div className="text-[11px] font-bold text-[#E4BD67]">
                    {item.category} · {item.rarity}
                  </div>
                  <h4 className="font-fairy-display text-lg font-bold text-[#F9EEDB] leading-snug scene-text-shadow">
                    {item.title}
                  </h4>
                </div>

                <div className="text-[#F9EEDB]">
                  <FairytaleProgressBar
                    value={item.durability}
                    max={100}
                    label="Стан і міцність"
                    tone={item.durability > 65 ? 'moss' : 'amber'}
                    variant={variant}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-[#F9EEDB]">
                  {item.stats.map((s) => (
                    <div key={s.label}>
                      <div className="text-[10px] text-[#D9B15A]">{s.label}</div>
                      <div className="font-bold tabular-nums">{s.val}</div>
                    </div>
                  ))}
                </div>

                <p className="text-[12px] text-[#F5E6C7] leading-snug scene-text-shadow">
                  «{item.lore}»
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <FairytaleButton kind="wood-primary" variant={variant}>
                {item.equipped ? 'Зняти снасть' : 'Екіпірувати'}
              </FairytaleButton>
              <FairytaleButton kind="transparent-moss" variant={variant}>
                Полагодити
              </FairytaleButton>
              <FairytaleButton kind="transparent-gold" variant={variant}>
                Продати ({item.price})
              </FairytaleButton>
              <FairytaleButton kind="transparent-danger" variant={variant}>
                Викинути
              </FairytaleButton>
            </div>
          </div>
        </StorybookWindowShell>
      </MobileArtboard>
    </div>
  );
};
