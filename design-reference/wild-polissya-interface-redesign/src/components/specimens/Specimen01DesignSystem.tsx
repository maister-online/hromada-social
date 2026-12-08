import React, { useState } from 'react';
import {
  BackdropMode,
  FONT_PAIRINGS,
  FontPairingId,
  FrameStyleVariant,
} from '../../types/design';
import {
  CompassCornerMedallion,
  FairytaleButton,
  FairytaleInput,
  FairytaleProgressBar,
  FairytaleToggle,
  MobileArtboard,
  ParchmentCard,
  RoyalVectorSeal,
  StorybookWindowShell,
  useThemePalette,
} from '../FairytaleUI';
import {
  IconBackpack,
  IconBaitWorm,
  IconBobber,
  IconCoil,
  IconDetector,
  IconDiceClub,
  IconFish,
  IconFishingRod,
  IconGroundbait,
  IconHook,
  IconLineSpool,
  IconLure,
  IconOakLeaf,
  IconPouch,
  IconQuillChat,
  IconReel,
  IconRelicCoin,
  IconScroll,
  IconShieldAdmin,
  IconShopStall,
  IconSonar,
  IconTrophy,
} from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
  onSelectVariant: (v: FrameStyleVariant) => void;
  onSelectFont: (f: FontPairingId) => void;
}

const PALETTE_SWATCHES = [
  { name: 'Зістарений папірус', hex: '#E7C992', role: 'Фактура карти й грамот' },
  { name: 'Обпалений край', hex: '#261106', role: 'Сліди вогню, кути й тріщини' },
  { name: 'Імперська сталь', hex: '#181D26', role: 'Ковані борти в стилі трону' },
  { name: 'Античне золото', hex: '#E4BD62', role: 'Астролябії, фаски й герби' },
  { name: 'Смарагд емалі', hex: '#1D473E', role: 'Головні дії й кутові вставки' },
  { name: 'Сургуч печатки', hex: '#7E1D1D', role: 'Королівські печатки й тривога' },
  { name: 'Чорнило манускрипту', hex: '#1A0D05', role: 'Чітка кирилиця й написи 1648 р.' },
];

export const Specimen01DesignSystem: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
  onSelectVariant,
  onSelectFont,
}) => {
  const palette = useThemePalette(variant);
  const [sampleInput, setSampleInput] = useState('Короп дзеркальний');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'equip' | 'relics'>('all');
  const [showTooltip, setShowTooltip] = useState(true);

  return (
    <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left/Main column: Palette, Materials, Typography Comparison, Buttons & States, Icons */}
      <div className="xl:col-span-7 space-y-6">
        {/* Pure Vector SVG Ultra HD Graphic Elements (Zero Raster Pictures) */}
        <section className="rounded-2xl p-5 bg-[#16100B]/95 border border-[#E4BD62]/35 shadow-lg">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h3 className="font-fairy-display text-xl text-[#F6EBD8]">
              SVG Ultra HD графіка (100% вектор без картинок)
            </h3>
            <span className="text-xs text-[#C8BCA6]">
              Обпалений папірус, плями часу, тріщини, чорнило 1648 р. та королівські печатки
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl p-3 border border-[#E4BD62]/40 bg-[#0E0906] flex flex-col items-center text-center gap-2">
              <div className="w-full h-12 rounded-lg overflow-hidden border border-[#261106] relative">
                <svg viewBox="0 0 120 48" preserveAspectRatio="none" className="w-full h-full">
                  <defs>
                    <pattern id="uhd-swatch-weave" width="12" height="12" patternUnits="userSpaceOnUse">
                      <path d="M0 3 H12 M0 9 H12 M3 0 V12 M9 0 V12" stroke="#6E3C18" strokeOpacity="0.24" strokeWidth="0.6" />
                    </pattern>
                    <radialGradient id="uhd-swatch-scorch" cx="0" cy="0" r="54" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#070301" stopOpacity="0.95" />
                      <stop offset="50%" stopColor="#4A2109" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#4A2109" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <rect width="120" height="48" fill="#E6C78E" />
                  <rect width="120" height="48" fill="url(#uhd-swatch-weave)" />
                  <rect width="120" height="48" fill="url(#uhd-swatch-scorch)" />
                  <ellipse cx="92" cy="34" rx="18" ry="10" fill="#6E3A14" fillOpacity="0.22" />
                  <path d="M16 0 L22 14 L15 24 M22 14 L30 19 M102 48 L95 34 L103 24" stroke="#1E0B03" strokeWidth="0.9" fill="none" />
                  <text x="58" y="20" fontSize="8" fontStyle="italic" fill="#2A1205" fillOpacity="0.45" fontFamily="Kurale, serif">
                    1648 · Map
                  </text>
                </svg>
              </div>
              <div>
                <div className="text-xs font-bold text-[#F6EBD8]">Папірус і опіки</div>
                <div className="text-[11px] text-[#C8BCA6]">Волокна, плями, тріщини</div>
              </div>
            </div>

            <div className="rounded-xl p-3 border border-[#E4BD62]/40 bg-[#0E0906] flex flex-col items-center text-center gap-2">
              <div className="relative w-12 h-12 flex items-center justify-center">
                <CompassCornerMedallion position="tl" brass={palette.goldStroke} enamel={palette.enamelAccent} />
              </div>
              <div>
                <div className="text-xs font-bold text-[#F6EBD8]">Астролябія кута</div>
                <div className="text-[11px] text-[#C8BCA6]">Емаль і зірка з рубіном</div>
              </div>
            </div>

            <div className="rounded-xl p-3 border border-[#E4BD62]/40 bg-[#0E0906] flex flex-col items-center text-center gap-2">
              <div className="h-12 flex items-center justify-center">
                <RoyalVectorSeal gold={palette.goldStroke} />
              </div>
              <div>
                <div className="text-xs font-bold text-[#F6EBD8]">Тронна печатка</div>
                <div className="text-[11px] text-[#C8BCA6]">Корона й меч у сургучі</div>
              </div>
            </div>

            <div className="rounded-xl p-3 border border-[#E4BD62]/40 bg-[#0E0906] flex flex-col items-center text-center gap-2">
              <div
                className="w-full h-12 rounded-lg flex items-center justify-center text-[11px] font-bold text-[#F6EBD8]"
                style={{
                  background: palette.woodGrad,
                  border: `1.5px solid ${palette.goldStroke}`,
                  boxShadow: 'inset 0 1px 0 rgba(255,240,195,0.35)',
                }}
              >
                SVG Ultra HD
              </div>
              <div>
                <div className="text-xs font-bold text-[#F6EBD8]">Фаска без пікселів</div>
                <div className="text-[11px] text-[#C8BCA6]">Чіткість на будь-якому DPI</div>
              </div>
            </div>
          </div>
        </section>

        {/* Color Palette */}
        <section className="rounded-2xl p-5 bg-[#2A241E]/85 border border-[#CCA046]/35 shadow-lg">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h3 className="font-fairy-display text-xl text-[#F6EBD8]">
              Палітра «Дике Полісся»
            </h3>
            <span className="text-xs text-[#C8BCA6]">
              Столітній папірус, обпалена бронза, сталь і прозорі контури без суцільної чорноти
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {PALETTE_SWATCHES.map((swatch) => (
              <div key={swatch.hex} className="flex flex-col">
                <div
                  className="h-14 rounded-xl border border-[#CCA046]/50 shadow-inner mb-2"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span className="text-xs font-bold text-[#F6EBD8] leading-tight">
                  {swatch.name}
                </span>
                <span className="text-[11px] text-[#CCA046] tabular-nums mt-0.5">
                  {swatch.hex}
                </span>
                <span className="text-[10px] text-[#B5A892] leading-snug mt-0.5">
                  {swatch.role}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Typography Variants Comparison */}
        <section className="rounded-2xl p-5 bg-[#2A241E]/85 border border-[#CCA046]/35 shadow-lg">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h3 className="font-fairy-display text-xl text-[#F6EBD8]">
              Варіанти шрифтового оформлення (кирилиця)
            </h3>
            <span className="text-xs text-[#C8BCA6]">
              Натисніть на картку, щоб застосувати пару до всіх 12 екранів
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {FONT_PAIRINGS.map((pair) => {
              const selected = pair.id === fontPairing;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => onSelectFont(pair.id)}
                  className={`text-left rounded-2xl p-4 transition-all cursor-pointer parchment-surface text-[#27180D] ${
                    selected
                      ? 'ring-3 ring-[#E4BD67] scale-[1.01]'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold text-[#5D4029]">
                      {pair.displayLabel} + {pair.bodyLabel}
                    </span>
                    {selected && (
                      <span className="text-[11px] font-extrabold text-[#3B5230]">
                        Активний
                      </span>
                    )}
                  </div>
                  <div
                    className="text-xl font-bold leading-snug mb-1.5 text-[#27180D]"
                    style={{ fontFamily: pair.displayFamily }}
                  >
                    Дике Полісся · Скарби лісу
                  </div>
                  <p
                    className="text-[13px] leading-snug text-[#4A3222] mb-2"
                    style={{ fontFamily: pair.bodyFamily }}
                  >
                    Вудилище «Вербовий Шовк» · Їжак-хворост, ґудзик, єнот.
                  </p>
                  <div
                    className="text-[13px] font-bold tabular-nums text-[#27180D] pt-1.5 border-t border-[#8E5B34]/25"
                    style={{ fontFamily: pair.bodyFamily }}
                  >
                    1 420 г · 48.5 см · 12 850 зол.
                  </div>
                  <p className="text-[11px] text-[#5D4029] mt-2 leading-snug">
                    {pair.note}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Frame Style Variants + General Controls */}
        <section className="rounded-2xl p-5 bg-[#2A241E]/85 border border-[#CCA046]/35 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-fairy-display text-xl text-[#F6EBD8]">
              Варіанти рамок, кнопок та загальних елементів
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectVariant('oak')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  variant === 'oak'
                    ? 'bg-[#265341] text-[#F6EBD8] border border-[#E4BD62]'
                    : 'bg-[#151922] text-[#C8BCA6] border border-[#353F50]'
                }`}
              >
                Варіант А: Столітня Карта
              </button>
              <button
                type="button"
                onClick={() => onSelectVariant('bronze')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  variant === 'bronze'
                    ? 'bg-[#7E1D1D] text-[#F6EBD8] border border-[#E4BD62]'
                    : 'bg-[#151922] text-[#C8BCA6] border border-[#353F50]'
                }`}
              >
                Варіант Б: Імперська Сталь
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Transparent Buttons Showcase */}
            <div className="rounded-xl p-4 border border-[#CCA046]/35 bg-[#1B1813]/45 space-y-3">
              <div className="text-xs font-bold text-[#D9B15A]">
                Кнопки дій (прозорі контурні + різьблені)
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <FairytaleButton kind="wood-primary" variant={variant}>
                  Закинути
                </FairytaleButton>
                <FairytaleButton kind="transparent-gold" variant={variant}>
                  Огляд сцени
                </FairytaleButton>
                <FairytaleButton kind="transparent-moss" variant={variant}>
                  Екіпірувати
                </FairytaleButton>
                <FairytaleButton kind="transparent-danger" variant={variant}>
                  Викинути
                </FairytaleButton>
                <FairytaleButton kind="parchment-action" variant={variant}>
                  На пергаменті
                </FairytaleButton>
                <FairytaleButton kind="disabled" variant={variant} disabled>
                  Неактивна
                </FairytaleButton>
              </div>
            </div>

            {/* Interactive Controls on Parchment */}
            <ParchmentCard variant={variant} deckled={false} className="p-4 space-y-3">
              <div className="text-xs font-bold text-[#5D4029]">
                Поля введення, вкладки, перемикачі та шкали
              </div>
              <FairytaleInput
                value={sampleInput}
                onChange={setSampleInput}
                variant={variant}
              />
              <div className="flex items-center gap-1.5">
                {(['all', 'equip', 'relics'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveTab(t)}
                    className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      activeTab === t
                        ? 'bg-[#486435] text-[#F9EEDB] border border-[#CCA046]'
                        : 'bg-[#D4B57E]/50 text-[#3B2616] border border-[#8E5B34]/40'
                    }`}
                  >
                    {t === 'all' ? 'Усе' : t === 'equip' ? 'Снасті' : 'Знахідки'}
                  </button>
                ))}
              </div>
              <FairytaleToggle
                checked={soundEnabled}
                onChange={setSoundEnabled}
                label="Звук дзвіночка при клюванні"
                variant={variant}
              />
              <FairytaleProgressBar
                value={78}
                max={100}
                label="Міцність вудилища"
                tone="moss"
                variant={variant}
              />
            </ParchmentCard>
          </div>
        </section>

        {/* Handcrafted Icon Library */}
        <section className="rounded-2xl p-5 bg-[#2A241E]/85 border border-[#CCA046]/35 shadow-lg">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h3 className="font-fairy-display text-xl text-[#F6EBD8]">
              Іконографія у стилі гравюри та бронзи
            </h3>
            <span className="text-xs text-[#C8BCA6]">
              Єдина товщина штриха 1.75px · Масштабовані SVG-вектори для Figma
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 md:grid-cols-11 gap-2">
            {[
              { icon: IconFishingRod, label: 'Вудка' },
              { icon: IconReel, label: 'Котушка' },
              { icon: IconLineSpool, label: 'Волосінь' },
              { icon: IconHook, label: 'Гачок' },
              { icon: IconBobber, label: 'Поплавок' },
              { icon: IconLure, label: 'Приманка' },
              { icon: IconBaitWorm, label: 'Наживка' },
              { icon: IconGroundbait, label: 'Прикорм' },
              { icon: IconDetector, label: 'МД' },
              { icon: IconCoil, label: 'Котушка МД' },
              { icon: IconBackpack, label: 'Спорядж.' },
              { icon: IconRelicCoin, label: 'Знахідка' },
              { icon: IconFish, label: 'Риба' },
              { icon: IconTrophy, label: 'Трофей' },
              { icon: IconPouch, label: 'Різне' },
              { icon: IconSonar, label: 'Ехолот' },
              { icon: IconScroll, label: 'Журнал' },
              { icon: IconQuillChat, label: 'Чат' },
              { icon: IconShopStall, label: 'Магазин' },
              { icon: IconDiceClub, label: 'Клуб' },
              { icon: IconShieldAdmin, label: 'Адмін' },
              { icon: IconOakLeaf, label: 'Полісся' },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex flex-col items-center justify-center p-2 rounded-xl border border-[#CCA046]/30 bg-[#1B1712]/50 text-[#E8D2A6]"
              >
                <Icon className="w-5 h-5 text-[#E4BD67]" />
                <span className="text-[10px] mt-1 text-center leading-tight text-[#D7C8AE] truncate w-full">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Right column: Live Mobile Specimen showing all general elements in-situ over transparent backdrop */}
      <div className="xl:col-span-5 flex justify-center">
        <MobileArtboard
          scene="forest"
          backdropMode={backdropMode}
          fontPairing={fontPairing}
          caption="Зразок 01: Усі базові елементи разом поверх прозорого вікна (перемкніть «Сітка прозорості» згори для перевірки)."
        >
          <StorybookWindowShell
            title="Зразок елементів"
            variant={variant}
          >
            {/* Top counters */}
            <div className="flex items-center justify-between px-1 mb-2">
              <div
                className="px-3 py-1 rounded-lg text-xs font-bold text-[#FCEFD7] tabular-nums flex items-center gap-1.5"
                style={{
                  background: 'rgba(34, 21, 11, 0.35)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                <IconRelicCoin className="w-4 h-4 text-[#E4BD67]" />
                <span>2 480 зол.</span>
              </div>
              <button
                type="button"
                onClick={() => setShowTooltip(!showTooltip)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#F9EEDB] cursor-pointer"
                style={{
                  background: 'rgba(34, 21, 11, 0.25)',
                  border: `1px solid ${palette.goldStroke}`,
                }}
              >
                {showTooltip ? 'Сховати підказку' : 'Показати підказку'}
              </button>
            </div>

            {/* Transparent center showing forest + optional tooltip */}
            <div className="flex-1 flex flex-col justify-center items-center px-2">
              {showTooltip && (
                <ParchmentCard variant={variant} waxSeal className="w-full p-3.5">
                  <div className="font-fairy-display text-base text-[#27180D] mb-1">
                    Інформаційна підказка
                  </div>
                  <p className="text-xs text-[#4A3222] leading-snug">
                    Простір навколо цієї картки залишається повністю прозорим, щоб гравець бачив ігровий світ Полісся.
                  </p>
                </ParchmentCard>
              )}
            </div>

            {/* Bottom parchment & scrollbar sample */}
            <div className="space-y-2.5 mt-auto">
              <ParchmentCard variant={variant} deckled={false} className="p-3">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span>Смуга прокручування й лічильники</span>
                  <span className="tabular-nums text-[#486435]">Рівень 18</span>
                </div>
                <div className="max-h-20 overflow-y-auto fairy-scroll pr-2 space-y-1.5 text-xs text-[#4A3222]">
                  <div className="flex justify-between tabular-nums">
                    <span>• Карась золотистий</span>
                    <span className="font-bold">14 шт.</span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>• Мідна монета 1748 р.</span>
                    <span className="font-bold">3 шт.</span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>• Листя дубове сушене</span>
                    <span className="font-bold">29 шт.</span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>• Поплавок гусячий</span>
                    <span className="font-bold">2 шт.</span>
                  </div>
                </div>
              </ParchmentCard>

              <div className="grid grid-cols-2 gap-2">
                <FairytaleButton kind="transparent-gold" variant={variant}>
                  Прозора дія
                </FairytaleButton>
                <FairytaleButton kind="wood-primary" variant={variant}>
                  Прийняти
                </FairytaleButton>
              </div>
            </div>
          </StorybookWindowShell>
        </MobileArtboard>
      </div>
    </div>
  );
};
