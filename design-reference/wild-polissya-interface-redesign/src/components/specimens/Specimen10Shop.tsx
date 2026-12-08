import React, { useState } from 'react';
import { BackdropMode, FontPairingId, FrameStyleVariant } from '../../types/design';
import {
  FairytaleButton,
  MobileArtboard,
  ParchmentCard,
  StorybookWindowShell,
  useThemePalette,
} from '../FairytaleUI';
import {
  IconBaitWorm,
  IconBobber,
  IconLure,
  IconRelicCoin,
} from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

const SHOP_ITEMS = [
  {
    id: 's1',
    name: 'Блешня «Лисячий Хвіст»',
    desc: 'Приваблює хижу щуку та великого окуня.',
    price: 280,
    icon: IconLure,
  },
  {
    id: 's2',
    name: 'Набір черв’яків (25 шт.)',
    desc: 'Свіжа наживка для вранішньої риболовлі.',
    price: 45,
    icon: IconBaitWorm,
  },
  {
    id: 's3',
    name: 'Поплавок «Болотний Маяк»',
    desc: 'Світиться в сутінках, не тоне на течії.',
    price: 160,
    icon: IconBobber,
  },
];

export const Specimen10Shop: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [qty, setQty] = useState(1);

  return (
    <div className="flex flex-col items-center gap-4">
      <MobileArtboard
        scene="tavern"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Крамниця «У діда Панаса»: купівля та продаж, зручний лічильник кількості для великих пальців."
      >
        <StorybookWindowShell title="Крамниця Полісся" variant={variant}>
          {/* Merchant Greeting & Coin Pouch */}
          <div className="flex items-center justify-between gap-2 px-1 mb-2">
            <span className="text-xs font-bold text-[#F9EEDB] scene-text-shadow">
              Товари лісової лавки
            </span>
            <div
              className="px-3 py-1 rounded-xl flex items-center gap-1.5 text-xs font-extrabold text-[#FCEFD7] tabular-nums"
              style={{
                background: 'rgba(26, 17, 9, 0.48)',
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              <IconRelicCoin className="w-4 h-4 text-[#E4BD67]" />
              <span>2 480 зол.</span>
            </div>
          </div>

          {/* Buy / Sell Tabs */}
          <div className="grid grid-cols-2 gap-2 mb-2.5">
            <button
              type="button"
              onClick={() => setMode('buy')}
              className="min-h-[42px] rounded-xl text-xs font-bold cursor-pointer text-[#FDF4E3]"
              style={{
                background:
                  mode === 'buy' ? palette.buttonPrimaryGrad : 'rgba(26, 17, 9, 0.34)',
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              Купити товари
            </button>
            <button
              type="button"
              onClick={() => setMode('sell')}
              className="min-h-[42px] rounded-xl text-xs font-bold cursor-pointer text-[#FDF4E3]"
              style={{
                background:
                  mode === 'sell' ? palette.buttonPrimaryGrad : 'rgba(26, 17, 9, 0.34)',
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              Продати здобич
            </button>
          </div>

          {/* Goods List */}
          <div className="flex-1 space-y-2.5 overflow-y-auto fairy-scroll pr-1">
            {SHOP_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <ParchmentCard
                  key={item.id}
                  variant={variant}
                  deckled={false}
                  className="p-3 space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: palette.ribbonGrad,
                        border: `1.5px solid ${palette.goldStroke}`,
                      }}
                    >
                      <Icon className="w-6 h-6 text-[#E4BD67]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-fairy-display text-[15px] font-bold text-[#27180D] leading-tight">
                        {item.name}
                      </div>
                      <p className="text-[11px] text-[#5D4029] leading-snug mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#8E5B34]/25">
                    {idx === 1 ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          className="w-8 h-8 rounded-lg bg-[#D4B57E] border border-[#543520] font-extrabold text-[#27180D] cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-6 text-center text-xs font-extrabold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty((q) => q + 1)}
                          className="w-8 h-8 rounded-lg bg-[#D4B57E] border border-[#543520] font-extrabold text-[#27180D] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-extrabold text-[#8E5B34] tabular-nums">
                        Ціна: {item.price} зол.
                      </span>
                    )}

                    <FairytaleButton
                      kind="wood-primary"
                      variant={variant}
                      className="min-h-[38px] px-3.5 text-xs"
                    >
                      {mode === 'buy'
                        ? `Купити (${idx === 1 ? item.price * qty : item.price})`
                        : `Продати (${Math.round(item.price * 0.6)})`}
                    </FairytaleButton>
                  </div>
                </ParchmentCard>
              );
            })}
          </div>
        </StorybookWindowShell>
      </MobileArtboard>
    </div>
  );
};
