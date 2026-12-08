import React, { useState } from 'react';
import { BackdropMode, FontPairingId, FrameStyleVariant } from '../../types/design';
import {
  FairytaleButton,
  FairytaleProgressBar,
  MobileArtboard,
  ParchmentCard,
  useThemePalette,
} from '../FairytaleUI';
import {
  IconBaitWorm,
  IconBobber,
  IconFish,
  IconFishingRod,
  IconSonar,
} from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

export const Specimen07FishingHUD: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [showSonar, setShowSonar] = useState(true);
  const [showCaught, setShowCaught] = useState(false);
  const [showBaitPicker, setShowBaitPicker] = useState(false);
  const [tension, setTension] = useState(64);
  const [selectedBait, setSelectedBait] = useState('Гнойовий черв’як');

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setShowCaught(false);
            setShowSonar(!showSonar);
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            showSonar
              ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          Ехолот {showSonar ? 'Увімк.' : 'Вимк.'}
        </button>
        <button
          type="button"
          onClick={() => {
            setShowCaught(false);
            setShowBaitPicker(!showBaitPicker);
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            showBaitPicker
              ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          Вибір наживки
        </button>
        <button
          type="button"
          onClick={() => setShowCaught(!showCaught)}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            showCaught
              ? 'bg-[#8E5B34] text-[#F6EBD8] border border-[#E4BD67]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          {showCaught ? 'Сховати улов' : 'Вікно спійманої риби'}
        </button>
      </div>

      <MobileArtboard
        scene="river"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Риболовля: лише інтерфейсні панелі керування. Водойма, поплавок і вудилище по центру повністю відкриті."
      >
        <div className="relative flex flex-col w-full h-full p-2.5 justify-between">
          {/* Top Compact Transparent Tackle & Depth HUD */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div
                className="flex-1 px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs text-[#F9EEDB] scene-text-shadow"
                style={{
                  background: 'rgba(22, 15, 8, 0.28)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                <span className="flex items-center gap-1.5 font-bold truncate">
                  <IconFishingRod className="w-4 h-4 text-[#E4BD67] shrink-0" />
                  <span className="truncate">Вербовий Шовк</span>
                </span>
                <span className="tabular-nums font-bold text-[#E4BD67] shrink-0">
                  Глиб. 1.8 м
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowSonar(!showSonar)}
                aria-label="Ехолот"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-[#F9EEDB] cursor-pointer shrink-0"
                style={{
                  background: showSonar ? palette.buttonPrimaryGrad : 'rgba(22, 15, 8, 0.3)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                <IconSonar className="w-5 h-5" />
              </button>
            </div>

            {/* Bite Notification Ribbon (Non-blocking) */}
            <div className="flex justify-center">
              <div
                className="px-4 py-1 rounded-xl text-xs font-extrabold text-[#FFF7E2] scene-text-shadow flex items-center gap-2"
                style={{
                  background: 'rgba(72, 100, 53, 0.72)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                <IconBobber className="w-4 h-4 text-[#F2D17B]" />
                <span>Клює! Поплавок пірнув — підсікай!</span>
              </div>
            </div>
          </div>

          {/* Middle Area: 100% Open Water Scene + Side Edge Tension & Floating Echo-Sounder */}
          <div className="relative flex-1 flex items-center justify-between py-2">
            {/* Floating Echo-Sounder Widget on Top-Left */}
            {showSonar && !showCaught && (
              <div
                className="self-start rounded-2xl p-2.5 w-40"
                style={{
                  background: 'rgba(24, 17, 10, 0.42)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-[#E4BD67] mb-1">
                  <span>ЕХОЛОТ</span>
                  <span className="tabular-nums">2.4 м</span>
                </div>
                <svg viewBox="0 0 120 46" className="w-full h-11">
                  <path
                    d="M0 32 Q30 38 60 30 T120 34 L120 46 L0 46 Z"
                    fill="rgba(142, 91, 52, 0.45)"
                    stroke="#CCA046"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M28 19 C33 15 41 15 46 19 C41 23 33 23 28 19 Z"
                    fill="#E4BD67"
                  />
                  <path
                    d="M78 24 C82 21 88 21 92 24 C88 27 82 27 78 24 Z"
                    fill="#8AB56A"
                  />
                </svg>
                <div className="text-[10px] text-[#F9EEDB] tabular-nums">
                  Риба на 1.6 м · Дно мулисте
                </div>
              </div>
            )}

            {/* Caught Fish Modal Preview */}
            {showCaught && (
              <div className="w-full px-2">
                <ParchmentCard variant={variant} waxSeal className="p-4 space-y-2.5">
                  <div className="text-center">
                    <div className="text-[11px] font-extrabold text-[#486435]">
                      Спіймана риба!
                    </div>
                    <h4 className="font-fairy-display text-xl font-bold text-[#27180D]">
                      Линь золотистий
                    </h4>
                  </div>

                  <div className="flex items-center justify-center py-1">
                    <div
                      className="w-16 h-16 rounded-full flex items-center justify-center"
                      style={{
                        background: palette.ribbonGrad,
                        border: `2px solid ${palette.goldStroke}`,
                      }}
                    >
                      <IconFish className="w-9 h-9 text-[#E4BD67]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center border-y border-[#8E5B34]/25 py-2 text-xs tabular-nums">
                    <div>
                      <div className="text-[10px] text-[#6E492B]">Вага</div>
                      <div className="font-extrabold text-[#27180D]">1.42 кг</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#6E492B]">Довжина</div>
                      <div className="font-extrabold text-[#27180D]">41 см</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#6E492B]">Ціна</div>
                      <div className="font-extrabold text-[#8E5B34]">185 зол.</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <FairytaleButton
                      kind="transparent-moss"
                      variant={variant}
                      onClick={() => setShowCaught(false)}
                      className="min-h-[42px] !text-[#27180D] !border-[#486435]"
                    >
                      Відпустити
                    </FairytaleButton>
                    <FairytaleButton
                      kind="wood-primary"
                      variant={variant}
                      onClick={() => setShowCaught(false)}
                      className="min-h-[42px]"
                    >
                      У садок
                    </FairytaleButton>
                  </div>
                </ParchmentCard>
              </div>
            )}

            {/* Right Edge Line Tension Vertical Gauge */}
            {!showCaught && (
              <div
                className="ml-auto flex flex-col items-center gap-1.5 p-1.5 rounded-2xl"
                style={{
                  background: 'rgba(20, 13, 6, 0.34)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                <span className="text-[10px] font-extrabold text-[#F9EEDB] tabular-nums">
                  {tension}%
                </span>
                <div className="w-3.5 h-36 rounded-full bg-[#1C120A]/75 border border-[#CCA046]/60 p-0.5 flex flex-col justify-end overflow-hidden">
                  <div
                    className="w-full rounded-full transition-all"
                    style={{
                      height: `${tension}%`,
                      background:
                        tension > 80
                          ? 'linear-gradient(180deg, #D9533F 0%, #D99B38 100%)'
                          : 'linear-gradient(180deg, #E4BD67 0%, #5A873D 100%)',
                    }}
                  />
                </div>
                <span className="text-[9px] font-bold text-[#E4BD67]">Натяг</span>
              </div>
            )}
          </div>

          {/* Bottom Controls: Optional Bait Drawer + Transparent Thumb Buttons */}
          <div className="space-y-2">
            {showBaitPicker && (
              <ParchmentCard variant={variant} deckled={false} className="p-2.5">
                <div className="text-[11px] font-bold text-[#5D4029] mb-1.5">
                  Оснащення і наживка:
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {['Гнойовий черв’як', 'Кукурудза', 'Опариш'].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => {
                        setSelectedBait(b);
                        setShowBaitPicker(false);
                      }}
                      className={`px-2 py-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                        selectedBait === b
                          ? 'bg-[#486435] text-[#F9EEDB]'
                          : 'bg-[#E2C794] text-[#27180D]'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </ParchmentCard>
            )}

            {/* Line Tension interactive strip + Bait selector button */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowBaitPicker(!showBaitPicker)}
                className="px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-bold text-[#F9EEDB] scene-text-shadow cursor-pointer"
                style={{
                  background: 'rgba(24, 15, 7, 0.28)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                <IconBaitWorm className="w-4 h-4 text-[#E4BD67]" />
                <span>{selectedBait}</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTension((t) => Math.max(20, t - 15))}
                  className="px-2.5 py-2 rounded-xl text-[11px] font-bold text-[#F9EEDB] cursor-pointer"
                  style={{
                    background: 'rgba(24, 15, 7, 0.28)',
                    border: `1px solid ${palette.goldStroke}`,
                  }}
                >
                  Послабити
                </button>
                <button
                  type="button"
                  onClick={() => setTension((t) => Math.min(95, t + 15))}
                  className="px-2.5 py-2 rounded-xl text-[11px] font-bold text-[#F9EEDB] cursor-pointer"
                  style={{
                    background: 'rgba(24, 15, 7, 0.28)',
                    border: `1px solid ${palette.goldStroke}`,
                  }}
                >
                  Натяг +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <FairytaleButton kind="transparent-gold" variant={variant}>
                Закинути
              </FairytaleButton>
              <FairytaleButton kind="transparent-moss" variant={variant}>
                Підсікти
              </FairytaleButton>
              <FairytaleButton kind="wood-primary" variant={variant}>
                Тягнути
              </FairytaleButton>
            </div>
          </div>
        </div>
      </MobileArtboard>
    </div>
  );
};
