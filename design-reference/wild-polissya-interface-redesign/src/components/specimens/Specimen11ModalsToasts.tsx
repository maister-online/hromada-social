import React, { useState } from 'react';
import { BackdropMode, FontPairingId, FrameStyleVariant } from '../../types/design';
import {
  FairytaleButton,
  MobileArtboard,
  ParchmentCard,
  useThemePalette,
} from '../FairytaleUI';
import { IconOakLeaf, IconRelicCoin, IconTrophy } from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

export const Specimen11ModalsToasts: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [modalStyle, setModalStyle] = useState<'parchment' | 'transparent'>('parchment');

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setModalStyle('parchment')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            modalStyle === 'parchment'
              ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          Варіант А: Пергаментний сувій
        </button>
        <button
          type="button"
          onClick={() => setModalStyle('transparent')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            modalStyle === 'transparent'
              ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          Варіант Б: Прозора бронзова рамка
        </button>
      </div>

      <MobileArtboard
        scene="river"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Спливаючі тости, підказка та вікно підтвердження поверх гри без суцільного затемнення."
      >
        <div className="relative flex flex-col w-full h-full p-3 justify-between">
          {/* Top Toast Stack */}
          <div className="space-y-2">
            {/* Success Toast */}
            <ParchmentCard variant={variant} deckled={false} className="p-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#486435] text-[#F9EEDB] flex items-center justify-center shrink-0">
                <IconTrophy className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-[#27180D]">
                  Новий рівень рибалки — 18!
                </div>
                <div className="text-[11px] text-[#5D4029]">
                  Відкрито доступ до блешень майстра.
                </div>
              </div>
            </ParchmentCard>

            {/* Transparent Warning Ribbon */}
            <div
              className="rounded-xl p-2.5 flex items-center gap-2.5 text-[#FFF5DF] scene-text-shadow"
              style={{
                background: 'rgba(92, 32, 20, 0.58)',
                border: '1.5px solid #D97E5B',
              }}
            >
              <IconOakLeaf className="w-4 h-4 text-[#F3B59B] shrink-0" />
              <div className="text-xs font-bold">
                Увага: котушка зношена на 85%. Потрібне лагодження!
              </div>
            </div>
          </div>

          {/* Center Confirmation Modal */}
          <div className="px-1">
            {modalStyle === 'parchment' ? (
              <ParchmentCard variant={variant} waxSeal className="p-4 space-y-3">
                <div className="text-center">
                  <div className="text-[11px] font-bold text-[#8E5B34]">
                    Підтвердження дії
                  </div>
                  <h4 className="font-fairy-display text-lg font-bold text-[#27180D] mt-0.5">
                    Продати срібний дукат?
                  </h4>
                  <p className="text-xs text-[#4A3222] mt-1 leading-snug">
                    Ви отримаєте{' '}
                    <span className="font-extrabold text-[#486435] tabular-nums">
                      1 150 золотих монет
                    </span>
                    , але реліквія зникне з вашої торби.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <FairytaleButton
                    kind="transparent-gold"
                    variant={variant}
                    className="!text-[#27180D] !border-[#8E5B34]"
                  >
                    Скасувати
                  </FairytaleButton>
                  <FairytaleButton kind="wood-primary" variant={variant}>
                    Продати
                  </FairytaleButton>
                </div>
              </ParchmentCard>
            ) : (
              <div
                className="rounded-2xl p-4 space-y-3"
                style={{
                  background: 'rgba(24, 15, 7, 0.34)',
                  border: `2.5px solid ${palette.goldStroke}`,
                  boxShadow: `inset 0 0 0 1px ${palette.goldStroke}66`,
                }}
              >
                <div className="text-center text-[#FFF6E5] scene-text-shadow">
                  <div className="text-[11px] font-bold text-[#E4BD67]">
                    Підтвердження дії
                  </div>
                  <h4 className="font-fairy-display text-lg font-bold mt-0.5">
                    Продати срібний дукат?
                  </h4>
                  <p className="text-xs text-[#F5E6C7] mt-1 leading-snug">
                    Ви отримаєте 1 150 золотих монет, але реліквія зникне з торби.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <FairytaleButton kind="transparent-gold" variant={variant}>
                    Скасувати
                  </FairytaleButton>
                  <FairytaleButton kind="wood-primary" variant={variant}>
                    Продати
                  </FairytaleButton>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Tooltip Popover */}
          <ParchmentCard variant={variant} deckled={false} className="p-3 flex items-center gap-2.5">
            <IconRelicCoin className="w-5 h-5 text-[#8E5B34] shrink-0" />
            <div className="text-[11px] text-[#27180D] leading-snug">
              <span className="font-extrabold">Підказка:</span> Рідкісні монети краще показати в домашній галереї перед продажем.
            </div>
          </ParchmentCard>
        </div>
      </MobileArtboard>
    </div>
  );
};
