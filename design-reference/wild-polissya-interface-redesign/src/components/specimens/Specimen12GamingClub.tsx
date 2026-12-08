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
  IconDiceClub,
  IconFish,
  IconOakLeaf,
  IconRelicCoin,
  IconTrophy,
} from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

const SYMBOLS = [
  { id: 'leaf', label: 'Дуб', icon: IconOakLeaf },
  { id: 'fish', label: 'Карась', icon: IconFish },
  { id: 'coin', label: 'Дукат', icon: IconRelicCoin },
  { id: 'trophy', label: 'Кубок', icon: IconTrophy },
];

export const Specimen12GamingClub: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [bet, setBet] = useState(25);
  const [reels, setReels] = useState([2, 2, 1]);
  const [showTable, setShowTable] = useState(false);

  const spin = () => {
    setReels([
      Math.floor(Math.random() * SYMBOLS.length),
      Math.floor(Math.random() * SYMBOLS.length),
      Math.floor(Math.random() * SYMBOLS.length),
    ]);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setShowTable(!showTable)}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer bg-[#543520] text-[#F6EBD8] border border-[#CCA046]"
        >
          {showTable ? 'Повернутись до автомата' : 'Таблиця виграшів'}
        </button>
      </div>

      <MobileArtboard
        scene="tavern"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Ігровий клуб у таверні: різьблений дерев’яно-бронзовий автомат, ставки та барабани з прозорим оточенням."
      >
        <StorybookWindowShell title="Тавернний клуб" variant={variant}>
          {/* Balance & Club Mode Strip */}
          <div className="flex items-center justify-between gap-2 px-1 mb-2">
            <div
              className="px-3 py-1 rounded-xl flex items-center gap-1.5 text-xs font-extrabold text-[#FCEFD7] tabular-nums"
              style={{
                background: 'rgba(26, 17, 9, 0.45)',
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              <IconRelicCoin className="w-4 h-4 text-[#E4BD67]" />
              <span>2 480 зол.</span>
            </div>

            <button
              type="button"
              onClick={() => setShowTable(!showTable)}
              className="px-3 py-1 rounded-xl text-xs font-bold text-[#FCEFD7] cursor-pointer"
              style={{
                background: 'rgba(26, 17, 9, 0.45)',
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              {showTable ? 'Автомат' : 'Виплати'}
            </button>
          </div>

          {showTable ? (
            <ParchmentCard variant={variant} waxSeal className="p-4 flex-1 space-y-2.5">
              <div className="font-fairy-display text-lg font-bold text-[#27180D] text-center">
                Комбінації та виплати
              </div>
              <div className="space-y-2 text-xs text-[#27180D] tabular-nums">
                {[
                  { name: 'Три Золотих Кубки', mult: '×25' },
                  { name: 'Три Дукати XVII ст.', mult: '×12' },
                  { name: 'Три Карасі Золоті', mult: '×8' },
                  { name: 'Три Дубових Листки', mult: '×4' },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between py-1.5 border-b border-[#8E5B34]/25"
                  >
                    <span className="font-bold">{row.name}</span>
                    <span className="font-extrabold text-[#486435]">{row.mult}</span>
                  </div>
                ))}
              </div>
            </ParchmentCard>
          ) : (
            <div className="flex-1 flex flex-col justify-between py-1">
              {/* Engraved Wooden Reel Box */}
              <div
                className="rounded-3xl p-3.5 space-y-3"
                style={{
                  background: palette.woodGrad,
                  border: `2.5px solid ${palette.goldStroke}`,
                  boxShadow: '0 10px 26px rgba(10, 5, 2, 0.6)',
                }}
              >
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#E4BD67]">
                  <IconDiceClub className="w-4 h-4" />
                  <span className="font-fairy-display text-base text-[#FCF2DE]">
                    Скарб Лісовика
                  </span>
                </div>

                {/* 3 Reels on Warm Parchment Drums */}
                <div className="grid grid-cols-3 gap-2">
                  {reels.map((symIdx, idx) => {
                    const sym = SYMBOLS[symIdx];
                    const Icon = sym.icon;
                    return (
                      <div
                        key={idx}
                        className="parchment-surface rounded-2xl h-28 flex flex-col items-center justify-center gap-1.5 border-2 border-[#543520]"
                      >
                        <Icon className="w-10 h-10 text-[#4A2D19]" />
                        <span className="text-[11px] font-extrabold text-[#5D4029]">
                          {sym.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="text-center text-xs font-bold text-[#F6EBD8] tabular-nums">
                  Останній виграш: <span className="text-[#E4BD67]">+120 зол.</span>
                </div>
              </div>

              {/* Bet Selector & Spin Action */}
              <div className="space-y-2.5 pt-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {[10, 25, 50, 100].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setBet(v)}
                      className="min-h-[42px] rounded-xl text-xs font-extrabold tabular-nums cursor-pointer text-[#FDF4E3]"
                      style={{
                        background:
                          bet === v ? palette.buttonPrimaryGrad : 'rgba(26, 17, 9, 0.38)',
                        border: `1.5px solid ${
                          bet === v ? '#F2D17B' : palette.goldStroke
                        }`,
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>

                <FairytaleButton
                  kind="wood-primary"
                  variant={variant}
                  onClick={spin}
                  icon={<IconDiceClub className="w-4 h-4" />}
                  className="w-full min-h-[50px] text-[15px]"
                >
                  Крутити за {bet} зол.
                </FairytaleButton>
              </div>
            </div>
          )}
        </StorybookWindowShell>
      </MobileArtboard>
    </div>
  );
};
