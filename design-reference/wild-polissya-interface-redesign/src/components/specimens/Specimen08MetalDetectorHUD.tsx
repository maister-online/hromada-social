import React, { useState } from 'react';
import { BackdropMode, FontPairingId, FrameStyleVariant } from '../../types/design';
import {
  FairytaleButton,
  FairytaleProgressBar,
  MobileArtboard,
  ParchmentCard,
  useThemePalette,
} from '../FairytaleUI';
import { IconCoil, IconDetector, IconRelicCoin } from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

export const Specimen08MetalDetectorHUD: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [vdi, setVdi] = useState(78);
  const [showFoundModal, setShowFoundModal] = useState(false);
  const [showZoneEditor, setShowZoneEditor] = useState(false);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setShowFoundModal(false);
            setShowZoneEditor(!showZoneEditor);
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            showZoneEditor
              ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          Редактор пошукової зони
        </button>
        <button
          type="button"
          onClick={() => setShowFoundModal(!showFoundModal)}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            showFoundModal
              ? 'bg-[#8E5B34] text-[#F6EBD8] border border-[#E4BD67]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          {showFoundModal ? 'Сховати знахідку' : 'Вікно знайденого предмета'}
        </button>
      </div>

      <MobileArtboard
        scene="meadow"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Металошукач: прозорі панелі індикації сигналу VDI та глибини залишають ґрунт і галявину відкритими."
      >
        <div className="relative flex flex-col w-full h-full p-2.5 justify-between">
          {/* Top Transparent Detector Panel */}
          <div className="space-y-2">
            <div
              className="rounded-2xl p-2.5 flex items-center justify-between gap-2"
              style={{
                background: 'rgba(22, 15, 8, 0.34)',
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <IconDetector className="w-5 h-5 text-[#E4BD67] shrink-0" />
                <div className="text-xs text-[#F9EEDB] scene-text-shadow truncate">
                  <div className="font-bold truncate">Слідопит-DD · Кольорові</div>
                  <div className="text-[11px] text-[#E4BD67] tabular-nums">
                    Заряд 88% · Чутл. 7/10
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[10px] text-[#E4BD67]">Глибина</div>
                <div className="font-fairy-display text-lg font-bold text-[#FFF7E2] tabular-nums">
                  14 см
                </div>
              </div>
            </div>

            {/* Signal Arc Indicator */}
            <div
              className="rounded-2xl px-3 py-2 flex items-center justify-between gap-3"
              style={{
                background: 'rgba(22, 15, 8, 0.28)',
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              <div>
                <div className="text-[10px] font-bold text-[#E4BD67]">
                  ІНДЕКС МЕТАЛУ (VDI)
                </div>
                <div className="font-fairy-display text-2xl font-bold text-[#FFF7E2] tabular-nums leading-none mt-0.5">
                  {vdi}{' '}
                  <span className="text-xs font-fairy-body font-bold text-[#8AB56A]">
                    · Мідь / Срібло
                  </span>
                </div>
              </div>
              {/* Engraved Signal Bars */}
              <div className="flex items-end gap-1 h-8">
                {[30, 48, 66, 84, 100].map((h, i) => (
                  <div
                    key={h}
                    className="w-2 rounded-sm"
                    style={{
                      height: `${h}%`,
                      background:
                        i < 4 ? '#E4BD67' : 'rgba(228, 189, 103, 0.28)',
                      border: '1px solid #4A2D19',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Center Open Soil Scene or Found Item Card */}
          <div className="flex-1 flex flex-col items-center justify-center px-2">
            {showFoundModal && (
              <ParchmentCard variant={variant} waxSeal className="w-full p-4 space-y-2.5">
                <div className="text-center">
                  <div className="text-[11px] font-extrabold text-[#8E5B34]">
                    Знахідка з-під дерну!
                  </div>
                  <h4 className="font-fairy-display text-xl font-bold text-[#27180D]">
                    Мідний гріш 1768 р.
                  </h4>
                </div>
                <div className="flex justify-center">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center"
                    style={{
                      background: palette.ribbonGrad,
                      border: `2px solid ${palette.goldStroke}`,
                    }}
                  >
                    <IconRelicCoin className="w-9 h-9 text-[#E4BD67]" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-center border-y border-[#8E5B34]/25 py-2 tabular-nums">
                  <div>
                    <div className="text-[10px] text-[#6E492B]">Глибина</div>
                    <div className="font-bold">14 см</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#6E492B]">Вартість</div>
                    <div className="font-bold text-[#8E5B34]">320 зол.</div>
                  </div>
                </div>
                <FairytaleProgressBar
                  value={76}
                  max={100}
                  label="Збереженість"
                  tone="moss"
                  variant={variant}
                  compact
                />
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <FairytaleButton
                    kind="transparent-gold"
                    variant={variant}
                    onClick={() => setShowFoundModal(false)}
                    className="!text-[#27180D] !border-[#8E5B34]"
                  >
                    У галерею
                  </FairytaleButton>
                  <FairytaleButton
                    kind="wood-primary"
                    variant={variant}
                    onClick={() => setShowFoundModal(false)}
                  >
                    В інвентар
                  </FairytaleButton>
                </div>
              </ParchmentCard>
            )}

            {showZoneEditor && !showFoundModal && (
              <ParchmentCard variant={variant} deckled={false} className="w-full p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-fairy-display text-sm font-bold text-[#27180D]">
                    Редактор пошукової зони
                  </span>
                  <span className="text-[11px] font-bold text-[#486435] tabular-nums">
                    Радіус 12 м
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  <button
                    type="button"
                    className="py-2 rounded-lg bg-[#E2C794] font-bold text-[#27180D] cursor-pointer"
                  >
                    Межі
                  </button>
                  <button
                    type="button"
                    className="py-2 rounded-lg bg-[#486435] font-bold text-[#F9EEDB] cursor-pointer"
                  >
                    Мітка цілі
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowZoneEditor(false)}
                    className="py-2 rounded-lg bg-[#D4B57E] font-bold text-[#27180D] cursor-pointer"
                  >
                    Готово
                  </button>
                </div>
              </ParchmentCard>
            )}
          </div>

          {/* Bottom Search Controls */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setVdi((prev) => (prev === 78 ? 91 : 78))}
                className="px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-bold text-[#F9EEDB] scene-text-shadow cursor-pointer"
                style={{
                  background: 'rgba(22, 15, 8, 0.3)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                <IconCoil className="w-4 h-4 text-[#E4BD67]" />
                <span>Баланс ґрунту</span>
              </button>

              <button
                type="button"
                onClick={() => setShowZoneEditor(!showZoneEditor)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-[#F9EEDB] scene-text-shadow cursor-pointer"
                style={{
                  background: 'rgba(22, 15, 8, 0.3)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                Зона пошуку
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <FairytaleButton kind="transparent-gold" variant={variant}>
                Сканувати
              </FairytaleButton>
              <FairytaleButton kind="transparent-moss" variant={variant}>
                Пінпоінтер
              </FairytaleButton>
              <FairytaleButton
                kind="wood-primary"
                variant={variant}
                onClick={() => setShowFoundModal(true)}
              >
                Копати
              </FairytaleButton>
            </div>
          </div>
        </div>
      </MobileArtboard>
    </div>
  );
};
