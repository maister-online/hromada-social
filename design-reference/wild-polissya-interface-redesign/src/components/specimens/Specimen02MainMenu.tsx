import React, { useId, useState } from 'react';
import {
  BackdropMode,
  FontPairingId,
  FrameStyleVariant,
} from '../../types/design';
import {
  CompassCornerMedallion,
  FairytaleButton,
  MobileArtboard,
  ParchmentCard,
  SHIP_CHART_OUTER,
  useThemePalette,
} from '../FairytaleUI';
import {
  IconBackpack,
  IconDetector,
  IconDiceClub,
  IconFishingRod,
  IconOakLeaf,
  IconQuillChat,
  IconRelicCoin,
  IconScroll,
  IconShopStall,
} from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

const MENU_TORN_INNER =
  'M20,21 L54,17 L92,22 L134,16 L176,21 L220,16 L264,22 L308,16 L342,21 L356,23 L358,76 L352,138 L359,202 L351,272 L358,338 L352,404 L359,472 L351,540 L358,608 L352,672 L356,726 L322,732 L280,726 L236,733 L192,727 L146,733 L102,726 L58,732 L22,727 L18,682 L24,618 L17,550 L25,480 L18,410 L24,340 L17,270 L25,200 L19,134 Z';

export const Specimen02MainMenu: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [menuLayout, setMenuLayout] = useState<'arch' | 'book'>('arch');
  const rawId = useId();
  const cid = rawId.replace(/:/g, '');
  const baseGradId = `menu-uhd-base-${cid}`;
  const fiberId = `menu-uhd-fiber-${cid}`;
  const goldGradId = `menu-uhd-gold-${cid}`;
  const scorchTL = `menu-stl-${cid}`;
  const scorchBR = `menu-sbr-${cid}`;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setMenuLayout('arch')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
            menuLayout === 'arch'
              ? 'bg-[#345838] text-[#F6EBD8] border border-[#E4BD62]'
              : 'bg-[#1B1815] text-[#C8BCA6] border border-[#3E2C1E]'
          }`}
        >
          Варіант А: Рвана арка карти
        </button>
        <button
          type="button"
          onClick={() => setMenuLayout('book')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
            menuLayout === 'book'
              ? 'bg-[#345838] text-[#F6EBD8] border border-[#E4BD62]'
              : 'bg-[#1B1815] text-[#C8BCA6] border border-[#3E2C1E]'
          }`}
        >
          Варіант Б: Обпалений сувій
        </button>
      </div>

      <MobileArtboard
        scene="forest"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Головне меню: SVG Ultra HD рвана обпалена карта по краях із повністю прозорим центром."
      >
        <div className="relative flex flex-col w-full h-full p-3.5">
          {/* Pure SVG Ultra HD Scorched & Torn Map Perimeter */}
          <svg
            viewBox="0 0 375 748"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
          >
            <defs>
              <pattern id={fiberId} width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M0 7 H28 M0 19 H28 M6 0 V28 M18 0 V28" stroke="#5E3614" strokeOpacity="0.22" strokeWidth="0.7" />
                <path d="M2 13 H26 M12 2 V26" stroke="#FFF2CF" strokeOpacity="0.2" strokeWidth="0.55" />
              </pattern>
              <linearGradient id={baseGradId} x1="0" y1="0" x2="375" y2="748" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={palette.isOak ? '#C79B59' : '#2C3443'} />
                <stop offset="50%" stopColor={palette.isOak ? '#E8CA8F' : '#181E28'} />
                <stop offset="100%" stopColor={palette.isOak ? '#B28242' : '#0E1218'} />
              </linearGradient>
              <linearGradient id={goldGradId} x1="0" y1="0" x2="375" y2="748" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7A5216" />
                <stop offset="50%" stopColor="#FAE094" />
                <stop offset="100%" stopColor="#6B4611" />
              </linearGradient>
              <radialGradient id={scorchTL} cx="0" cy="0" r="110" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#070301" stopOpacity="0.96" />
                <stop offset="50%" stopColor="#3B1907" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#3B1907" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={scorchBR} cx="375" cy="748" r="110" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#070301" stopOpacity="0.96" />
                <stop offset="50%" stopColor="#3B1907" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#3B1907" stopOpacity="0" />
              </radialGradient>
            </defs>
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d={`${SHIP_CHART_OUTER} ${MENU_TORN_INNER}`}
              fill={`url(#${baseGradId})`}
              stroke="#120702"
              strokeWidth="2.8"
            />
            <path fillRule="evenodd" clipRule="evenodd" d={`${SHIP_CHART_OUTER} ${MENU_TORN_INNER}`} fill={`url(#${fiberId})`} />
            <path fillRule="evenodd" clipRule="evenodd" d={`${SHIP_CHART_OUTER} ${MENU_TORN_INNER}`} fill={`url(#${scorchTL})`} />
            <path fillRule="evenodd" clipRule="evenodd" d={`${SHIP_CHART_OUTER} ${MENU_TORN_INNER}`} fill={`url(#${scorchBR})`} />
            <path d={MENU_TORN_INNER} fill="none" stroke="#180A03" strokeWidth="3.4" />
            <path d={MENU_TORN_INNER} fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.2" />
          </svg>

          <CompassCornerMedallion position="tl" brass={palette.goldStroke} enamel={palette.enamelAccent} />
          <CompassCornerMedallion position="tr" brass={palette.goldStroke} enamel={palette.enamelAccent} />
          <CompassCornerMedallion position="bl" brass={palette.goldStroke} enamel={palette.enamelAccent} />
          <CompassCornerMedallion position="br" brass={palette.goldStroke} enamel={palette.enamelAccent} />

          {/* Top Crest & Player Currency Strip */}
          <div className="relative z-10 flex items-center justify-between gap-2 pt-3 px-6">
            <div
              className="px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs font-extrabold text-[#FFF7E5] tabular-nums scene-text-shadow"
              style={{
                background: 'rgba(18, 9, 4, 0.5)',
                border: `1.8px solid ${palette.goldStroke}`,
                boxShadow: '0 0 0 1px #0A0502',
              }}
            >
              <IconRelicCoin className="w-4 h-4 text-[#FAE094]" />
              <span>2 480</span>
            </div>

            <div
              className="px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-extrabold text-[#FFF7E5] scene-text-shadow"
              style={{
                background: 'rgba(18, 9, 4, 0.5)',
                border: `1.8px solid ${palette.goldStroke}`,
                boxShadow: '0 0 0 1px #0A0502',
              }}
            >
              <IconOakLeaf className="w-4 h-4 text-[#75C496]" />
              <span>Блукач · 18 р.</span>
            </div>
          </div>

          {/* Pure Vector Heraldic Crown & Crossed Swords Crest */}
          <div className="relative z-10 mt-5 flex flex-col items-center text-center px-2">
            <svg viewBox="0 0 160 64" className="w-36 h-14 mb-1 drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]">
              <defs>
                <linearGradient id="menu-crest-gold" x1="0" y1="0" x2="160" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#8C6420" />
                  <stop offset="50%" stopColor="#FAE094" />
                  <stop offset="100%" stopColor="#8C6420" />
                </linearGradient>
              </defs>
              <path d="M38 56 L122 10 M122 56 L38 10" stroke="#9AA5B8" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M44 45 L53 54 M116 45 L107 54" stroke="url(#menu-crest-gold)" strokeWidth="2.8" strokeLinecap="round" />
              <path
                d="M62 18 H98 V34 C98 46 80 56 80 56 C80 56 62 46 62 34 Z"
                fill="#1D120B"
                stroke="url(#menu-crest-gold)"
                strokeWidth="2.4"
              />
              <path
                d="M68 20 L71 10 L76 15 L80 8 L84 15 L89 10 L92 20 Z"
                fill="url(#menu-crest-gold)"
                stroke="#18120B"
                strokeWidth="1"
              />
              <path d="M80 25 V45 M72 33 H88" stroke="url(#menu-crest-gold)" strokeWidth="2" strokeLinecap="round" />
            </svg>

            <div
              className="px-8 py-2.5 torn-ribbon-clip relative"
              style={{
                background: palette.ribbonGrad,
                borderTop: `2px solid ${palette.goldStroke}`,
                borderBottom: `2px solid ${palette.goldStroke}`,
                boxShadow: '0 10px 26px rgba(0, 0, 0, 0.88)',
              }}
            >
              <div className="text-[10px] font-extrabold tracking-widest text-[#E4BD62] uppercase">
                Старовинна карта краю
              </div>
              <h2 className="font-fairy-display text-[28px] font-bold leading-tight text-[#FFF7E4] drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]">
                Дике Полісся
              </h2>
            </div>
          </div>

          <div className="flex-1" />

          <div className="relative z-10 pb-2 px-1.5">
            {menuLayout === 'arch' ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <FairytaleButton
                    kind="wood-primary"
                    variant={variant}
                    icon={<IconFishingRod className="w-4 h-4" />}
                    className="col-span-2 min-h-[50px] text-[15px]"
                  >
                    Вирушити на Полісся
                  </FairytaleButton>
                  <FairytaleButton
                    kind="transparent-gold"
                    variant={variant}
                    icon={<IconBackpack className="w-4 h-4" />}
                  >
                    Інвентар
                  </FairytaleButton>
                  <FairytaleButton
                    kind="transparent-gold"
                    variant={variant}
                    icon={<IconScroll className="w-4 h-4" />}
                  >
                    Журнал і квести
                  </FairytaleButton>
                  <FairytaleButton
                    kind="transparent-moss"
                    variant={variant}
                    icon={<IconDetector className="w-4 h-4" />}
                  >
                    Металошукач
                  </FairytaleButton>
                  <FairytaleButton
                    kind="transparent-gold"
                    variant={variant}
                    icon={<IconShopStall className="w-4 h-4" />}
                  >
                    Магазин
                  </FairytaleButton>
                  <FairytaleButton
                    kind="transparent-gold"
                    variant={variant}
                    icon={<IconDiceClub className="w-4 h-4" />}
                  >
                    Ігровий клуб
                  </FairytaleButton>
                  <FairytaleButton
                    kind="transparent-gold"
                    variant={variant}
                    icon={<IconQuillChat className="w-4 h-4" />}
                  >
                    Міський чат
                  </FairytaleButton>
                </div>
              </div>
            ) : (
              <ParchmentCard variant={variant} waxSeal className="p-4 space-y-2">
                <div className="font-fairy-display text-base font-bold text-center text-[#1A0D05]">
                  Путівник мандрівника
                </div>
                <FairytaleButton
                  kind="wood-primary"
                  variant={variant}
                  icon={<IconFishingRod className="w-4 h-4" />}
                  className="w-full"
                >
                  У гру: берег та ліс
                </FairytaleButton>
                <div className="grid grid-cols-2 gap-2">
                  <FairytaleButton kind="parchment-action" variant={variant}>
                    Інвентар
                  </FairytaleButton>
                  <FairytaleButton kind="parchment-action" variant={variant}>
                    Профіль
                  </FairytaleButton>
                  <FairytaleButton kind="parchment-action" variant={variant}>
                    Журнал
                  </FairytaleButton>
                  <FairytaleButton kind="parchment-action" variant={variant}>
                    Магазин
                  </FairytaleButton>
                  <FairytaleButton kind="parchment-action" variant={variant}>
                    Ігровий клуб
                  </FairytaleButton>
                  <FairytaleButton kind="parchment-action" variant={variant}>
                    Чат
                  </FairytaleButton>
                </div>
              </ParchmentCard>
            )}
          </div>
        </div>
      </MobileArtboard>
    </div>
  );
};
