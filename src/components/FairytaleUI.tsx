import React, { useId } from 'react';
import {
  BackdropMode,
  FONT_PAIRINGS,
  FontPairingId,
  FrameStyleVariant,
  VectorSceneId,
} from '../types/design';

export function useThemePalette(variant: FrameStyleVariant) {
  const isAgedMap = variant === 'oak';
  return {
    isOak: isAgedMap,
    frameOuter: isAgedMap ? '#261106' : '#181D26',
    frameMid: isAgedMap ? '#6E3C18' : '#313A4A',
    frameBorder: isAgedMap ? '#E4BD62' : '#E8C56E',
    enamelAccent: isAgedMap ? '#1D473E' : '#6A1D1D',
    mossAccent: isAgedMap ? '#345838' : '#265341',
    mossBright: isAgedMap ? '#5E8D54' : '#4E8A6C',
    woodGrad: isAgedMap
      ? 'linear-gradient(180deg, #5C3216 0%, #371B09 55%, #1D0D04 100%)'
      : 'linear-gradient(180deg, #2C3442 0%, #171C24 52%, #0D1016 100%)',
    buttonPrimaryGrad: isAgedMap
      ? 'linear-gradient(180deg, #4E7238 0%, #314C22 55%, #1F3214 100%)'
      : 'linear-gradient(180deg, #9C362E 0%, #6E211B 55%, #49130F 100%)',
    ribbonGrad: isAgedMap
      ? 'linear-gradient(180deg, #49250F 0%, #241005 100%)'
      : 'linear-gradient(180deg, #262E3B 0%, #141820 100%)',
    goldStroke: isAgedMap ? '#E4BD62' : '#EBC96E',
    ink: '#1A0D05',
    inkMuted: '#4B2E18',
  };
}

export function getFontSpec(id: FontPairingId) {
  return FONT_PAIRINGS.find((f) => f.id === id) ?? FONT_PAIRINGS[0];
}

/**
 * 100% Pure Vector Graphic Scene Backdrop (zero raster photos) — clean stylized atmospheric silhouettes
 * so the transparent Ultra HD ancient map frames shine without visual clutter.
 */
const VectorSceneBackdrop: React.FC<{ scene: VectorSceneId }> = ({ scene }) => {
  const paletteByScene: Record<
    VectorSceneId,
    { bg: string; glow: string; ridge1: string; ridge2: string }
  > = {
    forest: {
      bg: 'linear-gradient(180deg, #12191E 0%, #1A2823 52%, #0D1412 100%)',
      glow: '#4C7A62',
      ridge1: '#15221D',
      ridge2: '#0B1210',
    },
    river: {
      bg: 'linear-gradient(180deg, #111A22 0%, #192E39 54%, #0B151B 100%)',
      glow: '#53899B',
      ridge1: '#132630',
      ridge2: '#0A141B',
    },
    meadow: {
      bg: 'linear-gradient(180deg, #161C19 0%, #232D21 52%, #10150F 100%)',
      glow: '#6C8752',
      ridge1: '#1B2418',
      ridge2: '#0F140D',
    },
    tavern: {
      bg: 'linear-gradient(180deg, #1C130E 0%, #2E1E14 52%, #120B07 100%)',
      glow: '#B87C3B',
      ridge1: '#23160E',
      ridge2: '#120B07',
    },
  };
  const s = paletteByScene[scene];

  return (
    <div className="absolute inset-0" style={{ background: s.bg }}>
      <svg viewBox="0 0 375 748" className="w-full h-full">
        <defs>
          <radialGradient id={`glow-${scene}`} cx="50%" cy="32%" r="55%">
            <stop offset="0%" stopColor={s.glow} stopOpacity="0.28" />
            <stop offset="100%" stopColor={s.glow} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="375" height="748" fill={`url(#glow-${scene})`} />
        <g stroke="#E4BD62" strokeOpacity="0.08" fill="none">
          <circle cx="187.5" cy="280" r="145" strokeWidth="1" />
          <circle cx="187.5" cy="280" r="110" strokeWidth="0.7" strokeDasharray="4 6" />
          <line x1="0" y1="280" x2="375" y2="280" strokeWidth="0.6" />
          <line x1="187.5" y1="0" x2="187.5" y2="748" strokeWidth="0.6" />
        </g>
        {scene === 'river' ? (
          <>
            <path d="M0 440 Q95 415 188 438 T375 426 V748 H0 Z" fill={s.ridge1} />
            <path
              d="M35 495 H150 M195 520 H340 M75 565 H240 M140 610 H310"
              stroke={s.glow}
              strokeOpacity="0.22"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path d="M0 635 Q120 605 230 638 T375 620 V748 H0 Z" fill={s.ridge2} />
          </>
        ) : (
          <>
            <path
              d="M0 480 L55 430 L110 470 L175 412 L240 462 L305 422 L375 475 V748 H0 Z"
              fill={s.ridge1}
            />
            <path
              d="M0 570 L70 535 L145 568 L225 525 L300 562 L375 532 V748 H0 Z"
              fill={s.ridge2}
            />
          </>
        )}
      </svg>
    </div>
  );
};

interface MobileArtboardProps {
  scene: VectorSceneId;
  backdropMode: BackdropMode;
  fontPairing: FontPairingId;
  caption?: string;
  children: React.ReactNode;
}

export const MobileArtboard: React.FC<MobileArtboardProps> = ({
  scene,
  backdropMode,
  fontPairing,
  caption,
  children,
}) => {
  const font = getFontSpec(fontPairing);
  return (
    <div className="flex flex-col items-center">
      <div
        className="relative w-[375px] h-[748px] rounded-[28px] overflow-hidden shadow-[0_32px_80px_rgba(0,0,0,0.92)] border-[2px] border-[#382414] select-none shrink-0"
        style={{
          fontFamily: font.bodyFamily,
          ['--font-display' as string]: font.displayFamily,
          ['--font-body' as string]: font.bodyFamily,
        }}
      >
        {backdropMode === 'scene' ? (
          <VectorSceneBackdrop scene={scene} />
        ) : (
          <div className="absolute inset-0 transparency-checkerboard" />
        )}

        <div className="relative z-10 w-full h-full flex flex-col">
          {children}
        </div>
      </div>
      {caption && (
        <p className="mt-2.5 text-xs text-[#C8BCA6] text-center max-w-[365px]">
          {caption}
        </p>
      )}
    </div>
  );
};

interface AstrolabeCornerProps {
  position: 'tl' | 'tr' | 'bl' | 'br';
  brass: string;
  enamel: string;
}

export const CompassCornerMedallion: React.FC<AstrolabeCornerProps> = ({
  position,
  brass,
  enamel,
}) => {
  const posClass = {
    tl: 'top-0.5 left-0.5',
    tr: 'top-0.5 right-0.5',
    bl: 'bottom-0.5 left-0.5',
    br: 'bottom-0.5 right-0.5',
  }[position];

  return (
    <svg
      viewBox="0 0 48 48"
      className={`absolute w-11 h-11 pointer-events-none z-30 drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)] ${posClass}`}
    >
      <defs>
        <radialGradient id={`uhd-ring-${position}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF4C8" />
          <stop offset="50%" stopColor={brass} />
          <stop offset="100%" stopColor="#4A2D09" />
        </radialGradient>
      </defs>
      {/* Scorched iron-and-brass octagonal plate */}
      <polygon
        points="16,3 32,3 45,16 45,32 32,45 16,45 3,32 3,16"
        fill="#140A05"
        stroke={`url(#uhd-ring-${position})`}
        strokeWidth="2.3"
      />
      <circle cx="24" cy="24" r="14.5" fill={enamel} stroke={brass} strokeWidth="1.2" />
      <g stroke={brass} strokeOpacity="0.85" strokeWidth="1.1">
        <line x1="24" y1="7" x2="24" y2="10.5" />
        <line x1="24" y1="37.5" x2="24" y2="41" />
        <line x1="7" y1="24" x2="10.5" y2="24" />
        <line x1="37.5" y1="24" x2="41" y2="24" />
      </g>
      <path
        d="M15 15 L24 20.5 L33 15 L27.5 24 L33 33 L24 27.5 L15 33 L20.5 24 Z"
        fill="#8E6723"
        stroke="#160E05"
        strokeWidth="0.6"
      />
      <path
        d="M24 9 L27.2 20.8 L39 24 L27.2 27.2 L24 39 L20.8 27.2 L9 24 L20.8 20.8 Z"
        fill={`url(#uhd-ring-${position})`}
        stroke="#1A1006"
        strokeWidth="0.7"
      />
      <circle cx="24" cy="24" r="3.8" fill="#A82420" stroke={brass} strokeWidth="1" />
      <circle cx="22.8" cy="22.8" r="1.1" fill="#FFD9CC" />
    </svg>
  );
};

// Deeply torn, jagged century-old map perimeter with charred notches & micro-tears
export const SHIP_CHART_OUTER =
  'M6,11 L19,3 L34,9 L51,2 L68,8 L88,1 L108,8 L130,2 L152,7 L176,1 L198,8 L222,2 L246,7 L270,1 L294,8 L318,2 L342,9 L358,3 L370,12 L373,34 L367,58 L374,88 L366,120 L373,154 L367,192 L374,232 L366,274 L373,318 L367,364 L374,412 L366,460 L373,508 L367,556 L374,604 L366,650 L373,694 L369,736 L352,745 L330,739 L304,746 L276,739 L248,746 L218,739 L188,746 L158,739 L128,746 L98,739 L70,746 L42,739 L16,745 L4,734 L10,698 L2,654 L10,608 L3,560 L10,512 L2,462 L10,412 L3,362 L10,312 L2,262 L10,214 L3,166 L10,118 L3,72 L9,32 Z';

export const SHIP_CHART_INNER =
  'M20,64 L44,59 L68,66 L96,59 L124,65 L154,59 L184,65 L216,59 L246,66 L278,59 L310,65 L340,60 L356,66 L358,104 L352,148 L359,196 L351,248 L358,302 L352,358 L359,416 L351,474 L358,532 L352,590 L359,648 L353,700 L356,726 L326,731 L288,724 L248,731 L208,725 L168,731 L128,724 L88,731 L48,725 L22,728 L18,684 L24,630 L17,572 L25,512 L18,452 L24,392 L17,332 L25,272 L18,212 L24,154 L18,102 Z';

interface StorybookWindowShellProps {
  title: string;
  variant: FrameStyleVariant;
  showBack?: boolean;
  showClose?: boolean;
  showHeader?: boolean;
  onBack?: () => void;
  onClose?: () => void;
  topRightSlot?: React.ReactNode;
  transparentCenter?: boolean;
  children: React.ReactNode;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}

export const StorybookWindowShell: React.FC<StorybookWindowShellProps> = ({
  title,
  variant,
  showBack = true,
  showClose = true,
  showHeader = true,
  onBack,
  onClose,
  topRightSlot,
  children,
  className = '',
  onClick,
}) => {
  const palette = useThemePalette(variant);
  const rawId = useId();
  const cid = rawId.replace(/:/g, '');
  const baseGradId = `uhd-base-${cid}`;
  const fiberId = `uhd-fiber-${cid}`;
  const goldGradId = `uhd-gold-${cid}`;
  const shadowId = `uhd-shadow-${cid}`;
  const scorchTL = `uhd-stl-${cid}`;
  const scorchTR = `uhd-str-${cid}`;
  const scorchBL = `uhd-sbl-${cid}`;
  const scorchBR = `uhd-sbr-${cid}`;

  return (
    <div onClick={onClick} className={`relative flex flex-col w-full h-full p-2.5 ${className}`}>
      {/* SVG Ultra HD Torn Ancient Map / Scorched Papyrus Frame — center is 100% transparent */}
      <svg
        viewBox="0 0 375 748"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none z-20"
      >
        <defs>
          {/* Mathematical Papyrus Weave & Organic Micro-Fibers */}
          <pattern id={fiberId} width="28" height="28" patternUnits="userSpaceOnUse">
            <path
              d="M0 7 H28 M0 19 H28 M6 0 V28 M18 0 V28"
              stroke="#5E3614"
              strokeOpacity="0.22"
              strokeWidth="0.7"
            />
            <path
              d="M2 13 H26 M12 2 V26"
              stroke="#FFF2CF"
              strokeOpacity="0.2"
              strokeWidth="0.55"
            />
            <path
              d="M3 4 L9 6 M19 22 L25 20 M21 5 L23 11"
              stroke="#3B1D08"
              strokeOpacity="0.18"
              strokeWidth="0.6"
            />
          </pattern>

          <linearGradient id={baseGradId} x1="0" y1="0" x2="375" y2="748" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.isOak ? '#C79B59' : '#2C3443'} />
            <stop offset="48%" stopColor={palette.isOak ? '#E8CA8F' : '#181E28'} />
            <stop offset="100%" stopColor={palette.isOak ? '#B28242' : '#0E1218'} />
          </linearGradient>

          <linearGradient id={goldGradId} x1="0" y1="0" x2="375" y2="748" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7A5216" />
            <stop offset="30%" stopColor="#FAE094" />
            <stop offset="55%" stopColor="#C49338" />
            <stop offset="80%" stopColor="#FAE094" />
            <stop offset="100%" stopColor="#6B4611" />
          </linearGradient>

          {/* Four Fire-Scorched & Blackened Corner Gradients */}
          <radialGradient id={scorchTL} cx="0" cy="0" r="105" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#070301" stopOpacity="0.96" />
            <stop offset="42%" stopColor="#2E1305" stopOpacity="0.75" />
            <stop offset="72%" stopColor="#723711" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#723711" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={scorchTR} cx="375" cy="0" r="105" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#070301" stopOpacity="0.96" />
            <stop offset="42%" stopColor="#2E1305" stopOpacity="0.75" />
            <stop offset="72%" stopColor="#723711" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#723711" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={scorchBL} cx="0" cy="748" r="105" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#070301" stopOpacity="0.96" />
            <stop offset="42%" stopColor="#2E1305" stopOpacity="0.75" />
            <stop offset="72%" stopColor="#723711" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#723711" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={scorchBR} cx="375" cy="748" r="105" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#070301" stopOpacity="0.96" />
            <stop offset="42%" stopColor="#2E1305" stopOpacity="0.75" />
            <stop offset="72%" stopColor="#723711" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#723711" stopOpacity="0" />
          </radialGradient>

          <filter id={shadowId} x="-5%" y="-5%" width="110%" height="110%">
            <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#050201" floodOpacity="0.88" />
          </filter>
        </defs>

        {/* Base Aged Map / Forged Perimeter Cutout */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d={`${SHIP_CHART_OUTER} ${SHIP_CHART_INNER}`}
          fill={`url(#${baseGradId})`}
          stroke="#120702"
          strokeWidth="2.8"
          filter={`url(#${shadowId})`}
        />

        {/* Papyrus Fiber Overlay */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d={`${SHIP_CHART_OUTER} ${SHIP_CHART_INNER}`}
          fill={`url(#${fiberId})`}
        />

        {/* Fire-Scorched Blackened Corners */}
        <path fillRule="evenodd" clipRule="evenodd" d={`${SHIP_CHART_OUTER} ${SHIP_CHART_INNER}`} fill={`url(#${scorchTL})`} />
        <path fillRule="evenodd" clipRule="evenodd" d={`${SHIP_CHART_OUTER} ${SHIP_CHART_INNER}`} fill={`url(#${scorchTR})`} />
        <path fillRule="evenodd" clipRule="evenodd" d={`${SHIP_CHART_OUTER} ${SHIP_CHART_INNER}`} fill={`url(#${scorchBL})`} />
        <path fillRule="evenodd" clipRule="evenodd" d={`${SHIP_CHART_OUTER} ${SHIP_CHART_INNER}`} fill={`url(#${scorchBR})`} />

        {/* Dark Burnt Inner Tear Lip + Gilded Border Line */}
        <path d={SHIP_CHART_INNER} fill="none" stroke="#180A03" strokeWidth="3.6" />
        <path d={SHIP_CHART_INNER} fill="none" stroke="#6E3510" strokeWidth="2.2" strokeOpacity="0.7" />
        <path d={SHIP_CHART_INNER} fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.2" />

        {/* Realistic Vector Cracks, Burns & Scuffs along the Torn Margins */}
        <g stroke="#1C0B03" strokeOpacity="0.72" strokeWidth="0.9" strokeLinecap="round" fill="none">
          <path d="M9 112 L20 118 L15 127 M14 115 L11 124" />
          <path d="M368 238 L355 244 L360 253" />
          <path d="M10 492 L21 486 L16 476" />
          <path d="M366 575 L354 581 L359 592" />
          <path d="M104 6 L108 18 L102 25" />
          <path d="M274 742 L269 730 L276 723" />
        </g>

        {/* Cartographic Scale Ticks & Faded Ink Markings */}
        <g stroke={palette.isOak ? '#3B1E0B' : palette.goldStroke} strokeOpacity="0.58" strokeWidth="1.1">
          <line x1="6" y1="170" x2="15" y2="170" />
          <line x1="8" y1="230" x2="14" y2="230" />
          <line x1="6" y1="290" x2="15" y2="290" />
          <line x1="8" y1="350" x2="14" y2="350" />
          <line x1="6" y1="410" x2="15" y2="410" />
          <line x1="8" y1="470" x2="14" y2="470" />
          <line x1="6" y1="530" x2="15" y2="530" />
          <line x1="360" y1="170" x2="369" y2="170" />
          <line x1="361" y1="230" x2="367" y2="230" />
          <line x1="360" y1="290" x2="369" y2="290" />
          <line x1="361" y1="350" x2="367" y2="350" />
          <line x1="360" y1="410" x2="369" y2="410" />
          <line x1="361" y1="470" x2="367" y2="470" />
          <line x1="360" y1="530" x2="369" y2="530" />
        </g>
      </svg>

      {/* Four Astrolabe Corner Medallions */}
      <CompassCornerMedallion position="tl" brass={palette.goldStroke} enamel={palette.enamelAccent} />
      <CompassCornerMedallion position="tr" brass={palette.goldStroke} enamel={palette.enamelAccent} />
      <CompassCornerMedallion position="bl" brass={palette.goldStroke} enamel={palette.enamelAccent} />
      <CompassCornerMedallion position="br" brass={palette.goldStroke} enamel={palette.enamelAccent} />

      <div className="relative flex flex-col w-full h-full px-2.5 pt-1 pb-2.5">
        {showHeader && (
        <div className="relative z-30 flex items-center justify-between gap-2 pb-2.5 px-1">
          {showBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Назад"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#FCF2DE] transition-transform active:scale-95 shrink-0 cursor-pointer"
              style={{
                background: palette.ribbonGrad,
                border: `2px solid ${palette.goldStroke}`,
                boxShadow: '0 0 0 1.5px #0A0502, 0 4px 10px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255,235,180,0.32)',
              }}
            >
              <svg viewBox="0 0 20 20" fill="none" className="w-4.5 h-4.5">
                <path
                  d="M12.5 4.5L7 10L12.5 15.5"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ) : (
            <div className="w-10 shrink-0" />
          )}

          {/* Torn Scorched Title Scroll */}
          <div
            className="flex-1 min-w-0 px-4 py-1.5 torn-ribbon-clip text-center relative"
            style={{
              background: palette.ribbonGrad,
              borderTop: `2px solid ${palette.goldStroke}`,
              borderBottom: `2px solid ${palette.goldStroke}`,
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.88), inset 0 1px 0 rgba(255,238,190,0.3)',
            }}
          >
            <h3 className="font-fairy-display text-[17px] font-bold leading-tight text-[#FFF7E3] truncate tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              {title}
            </h3>
          </div>

          {topRightSlot ? (
            topRightSlot
          ) : showClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#FCF2DE] transition-transform active:scale-95 shrink-0 cursor-pointer"
              style={{
                background: palette.ribbonGrad,
                border: `2px solid ${palette.goldStroke}`,
                boxShadow: '0 0 0 1.5px #0A0502, 0 4px 10px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255,235,180,0.32)',
              }}
            >
              <svg viewBox="0 0 20 20" fill="none" className="w-4.5 h-4.5">
                <path
                  d="M5.5 5.5L14.5 14.5M14.5 5.5L5.5 14.5"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          ) : (
            <div className="w-10 shrink-0" />
          )}
        </div>

        )}

        {/* Transparent inner workspace */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col px-1.5">
          {children}
        </div>
      </div>
    </div>
  );
};

export const FairytaleFrameOverlay: React.FC<{ variant?: FrameStyleVariant }> = ({ variant = 'oak' }) => (
  <StorybookWindowShell
    title=""
    variant={variant}
    showHeader={false}
    showBack={false}
    showClose={false}
    className="absolute inset-0 z-20 pointer-events-none"
  >
    {null}
  </StorybookWindowShell>
);

/**
 * Pure Vector Royal Heraldic Wax & Gold Seal (zero raster images)
 */
export const RoyalVectorSeal: React.FC<{ gold: string }> = ({ gold }) => (
  <svg viewBox="0 0 40 40" className="w-9 h-9 drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">
    <defs>
      <radialGradient id="seal-wax-uhd" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#C93B32" />
        <stop offset="65%" stopColor="#7E1B16" />
        <stop offset="100%" stopColor="#460B09" />
      </radialGradient>
    </defs>
    <polygon
      points="20,1 24,5 29,3 31,8 36,9 35,14 39,18 36,22 39,26 34,29 35,34 30,35 27,39 22,36 18,39 14,35 9,36 8,31 3,29 5,24 1,20 5,16 3,11 8,9 9,4 14,5"
      fill="url(#seal-wax-uhd)"
      stroke={gold}
      strokeWidth="1.2"
    />
    <circle cx="20" cy="20" r="11" fill="none" stroke={gold} strokeWidth="1" strokeOpacity="0.85" />
    <path
      d="M14 23 L15 16 L18 19 L20 14 L22 19 L25 16 L26 23 Z M14.5 25 H25.5"
      fill={gold}
      stroke="#380806"
      strokeWidth="0.6"
      strokeLinejoin="round"
    />
  </svg>
);

interface ParchmentCardProps {
  children: React.ReactNode;
  variant?: FrameStyleVariant;
  className?: string;
  deckled?: boolean;
  waxSeal?: boolean;
}

export const ParchmentCard: React.FC<ParchmentCardProps> = ({
  children,
  variant = 'oak',
  className = '',
  deckled = true,
  waxSeal = false,
}) => {
  const palette = useThemePalette(variant);
  const rawId = useId();
  const cid = rawId.replace(/:/g, '');
  const cardFiberId = `card-fiber-${cid}`;

  return (
    <div className="relative drop-shadow-[0_10px_22px_rgba(0,0,0,0.82)]">
      {/* Burnt Torn Under-Sheet Offset */}
      {deckled && (
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-[2.5px] translate-y-[2.5px] deckled-card pointer-events-none"
          style={{ background: '#2A1205' }}
        />
      )}

      <div
        className={`relative overflow-hidden parchment-surface text-[#1A0D05] ${
          deckled ? 'deckled-card' : 'rounded-xl'
        } ${className}`}
        style={{
          border: `1.8px solid ${palette.frameOuter}`,
        }}
      >
        {/* SVG Ultra HD Papyrus Weave, Fire-Singed Corners, Age Stains, Cracks & Faded Ink Script */}
        <svg
          viewBox="0 0 320 200"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <pattern id={cardFiberId} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M0 5 H20 M0 14 H20 M5 0 V20 M15 0 V20" stroke="#7A4C1E" strokeOpacity="0.11" strokeWidth="0.6" />
              <path d="M2 10 H18 M10 2 V18" stroke="#FFF8E2" strokeOpacity="0.14" strokeWidth="0.45" />
            </pattern>
            <radialGradient id={`c-burn-tl-${cid}`} cx="0" cy="0" r="55" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#140702" stopOpacity="0.58" />
              <stop offset="55%" stopColor="#6E3611" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#6E3611" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`c-burn-br-${cid}`} cx="320" cy="200" r="65" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#140702" stopOpacity="0.62" />
              <stop offset="55%" stopColor="#6E3611" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#6E3611" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`c-stain-${cid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7C4618" stopOpacity="0.22" />
              <stop offset="70%" stopColor="#8E5420" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#8E5420" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="320" height="200" fill={`url(#${cardFiberId})`} />
          <rect width="320" height="200" fill={`url(#c-burn-tl-${cid})`} />
          <rect width="320" height="200" fill={`url(#c-burn-br-${cid})`} />

          {/* Dark Age & Water Stains */}
          <ellipse cx="268" cy="148" rx="42" ry="26" fill={`url(#c-stain-${cid})`} />
          <ellipse cx="44" cy="48" rx="28" ry="18" fill={`url(#c-stain-${cid})`} />

          {/* Delicate Vector Paper Cracks & Scuffs */}
          <g stroke="#2B1306" strokeOpacity="0.32" strokeWidth="0.7" fill="none" strokeLinecap="round">
            <path d="M12 0 L18 14 L13 24 M18 14 L26 19" />
            <path d="M308 200 L299 182 L305 170" />
            <path d="M0 112 L15 117 L22 113" />
            <path d="M320 68 L307 72 L302 66" />
          </g>

          {/* Faded Ink Cartographic Compass & Century-Old Script */}
          <g opacity="0.16" stroke="#241106" fill="#241106">
            <circle cx="255" cy="122" r="36" fill="none" strokeWidth="0.9" />
            <circle cx="255" cy="122" r="28" fill="none" strokeWidth="0.6" strokeDasharray="3 3" />
            <path d="M210 122 H300 M255 77 V167 M225 92 L285 152 M285 92 L225 152" fill="none" strokeWidth="0.6" />
            <path d="M255 98 L259 118 L279 122 L259 126 L255 146 L251 126 L231 122 L251 118 Z" fill="none" strokeWidth="0.9" />
            <text
              x="212"
              y="26"
              stroke="none"
              fontSize="9"
              fontStyle="italic"
              fontFamily="Kurale, Georgia, serif"
            >
              Anno 1648 · Polissya
            </text>
          </g>
        </svg>

        {/* Crisp Inner Double Ink Rule */}
        <div
          className="relative z-10 w-full h-full"
          style={{
            boxShadow: 'inset 0 0 0 1px rgba(72, 34, 10, 0.36)',
          }}
        >
          {children}
        </div>
      </div>

      {waxSeal && (
        <div className="absolute -top-3 right-2.5 z-20 pointer-events-none" title="Королівська печатка">
          <RoyalVectorSeal gold={palette.goldStroke} />
        </div>
      )}
    </div>
  );
};

export type FairytaleButtonKind =
  | 'transparent-gold'
  | 'transparent-moss'
  | 'transparent-danger'
  | 'wood-primary'
  | 'parchment-action'
  | 'disabled';

interface FairytaleButtonProps {
  children: React.ReactNode;
  kind?: FairytaleButtonKind;
  variant?: FrameStyleVariant;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export const FairytaleButton: React.FC<FairytaleButtonProps> = ({
  children,
  kind = 'transparent-gold',
  variant = 'oak',
  onClick,
  className = '',
  disabled = false,
  icon,
}) => {
  const palette = useThemePalette(variant);
  const actualKind = disabled ? 'disabled' : kind;

  const styleMap: Record<FairytaleButtonKind, React.CSSProperties> = {
    'transparent-gold': {
      background: 'rgba(18, 9, 4, 0.24)',
      border: `2px solid ${palette.goldStroke}`,
      boxShadow: `0 0 0 1px #0A0502, inset 0 0 0 1px ${palette.goldStroke}55, 0 4px 12px rgba(0, 0, 0, 0.65)`,
      color: '#FFF8E8',
    },
    'transparent-moss': {
      background: 'rgba(20, 44, 34, 0.28)',
      border: '2px solid #75C496',
      boxShadow: '0 0 0 1px #0A1812, inset 0 0 0 1px rgba(139, 214, 174, 0.4), 0 4px 12px rgba(0, 0, 0, 0.56)',
      color: '#F0FCF5',
    },
    'transparent-danger': {
      background: 'rgba(54, 14, 14, 0.28)',
      border: '2px solid #E27260',
      boxShadow: '0 0 0 1px #1F0606, inset 0 0 0 1px rgba(242, 134, 118, 0.38), 0 4px 12px rgba(0, 0, 0, 0.56)',
      color: '#FFEFE9',
    },
    'wood-primary': {
      background: palette.buttonPrimaryGrad,
      border: `2px solid ${palette.goldStroke}`,
      boxShadow: '0 0 0 1.5px #0B0502, inset 0 1px 0 rgba(255, 244, 210, 0.38), 0 6px 16px rgba(0, 0, 0, 0.72)',
      color: '#FFF7E5',
    },
    'parchment-action': {
      background: 'radial-gradient(ellipse at 50% 42%, #FAF0D8 0%, #E7CE9C 100%)',
      border: `2px solid ${palette.frameOuter}`,
      boxShadow: 'inset 0 0 12px rgba(68, 34, 10, 0.34), 0 4px 10px rgba(0, 0, 0, 0.45)',
      color: '#1A0D05',
    },
    disabled: {
      background: 'rgba(22, 18, 14, 0.22)',
      border: '1.5px dashed rgba(218, 194, 148, 0.38)',
      color: 'rgba(238, 224, 198, 0.45)',
    },
  };

  const needsShadow =
    actualKind === 'transparent-gold' ||
    actualKind === 'transparent-moss' ||
    actualKind === 'transparent-danger' ||
    actualKind === 'wood-primary';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative min-h-[44px] px-4 py-2 rounded-lg font-bold text-[13px] flex items-center justify-center gap-2 whitespace-nowrap transition-transform active:scale-[0.98] ${
        disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:brightness-110'
      } ${needsShadow ? 'scene-text-shadow' : ''} ${className}`}
      style={styleMap[actualKind]}
    >
      <span
        aria-hidden="true"
        className="w-1.5 h-1.5 rotate-45 opacity-95 shrink-0"
        style={{
          backgroundColor:
            actualKind === 'parchment-action' ? palette.frameOuter : palette.goldStroke,
        }}
      />
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="truncate tracking-[0.015em]">{children}</span>
      <span
        aria-hidden="true"
        className="w-1.5 h-1.5 rotate-45 opacity-95 shrink-0"
        style={{
          backgroundColor:
            actualKind === 'parchment-action' ? palette.frameOuter : palette.goldStroke,
        }}
      />
    </button>
  );
};

interface FairytaleProgressBarProps {
  value: number;
  max: number;
  label?: string;
  tone?: 'moss' | 'gold' | 'amber' | 'crimson';
  variant?: FrameStyleVariant;
  compact?: boolean;
}

export const FairytaleProgressBar: React.FC<FairytaleProgressBarProps> = ({
  value,
  max,
  label,
  tone = 'moss',
  variant = 'oak',
  compact = false,
}) => {
  const palette = useThemePalette(variant);
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fillGrad = {
    moss: 'linear-gradient(90deg, #275E49 0%, #58A37F 100%)',
    gold: 'linear-gradient(90deg, #9C7222 0%, #F4D27A 100%)',
    amber: 'linear-gradient(90deg, #A3551D 0%, #E89643 100%)',
    crimson: 'linear-gradient(90deg, #7A1E1E 0%, #C73E38 100%)',
  }[tone];

  return (
    <div className="w-full">
      {label && (
        <div className="flex items-center justify-between text-[11px] font-extrabold mb-1 tabular-nums">
          <span>{label}</span>
          <span>
            {value} / {max}
          </span>
        </div>
      )}
      <div
        className={`w-full rounded-full overflow-hidden p-[2px] ${
          compact ? 'h-2.5' : 'h-3.5'
        }`}
        style={{
          background: 'rgba(13, 16, 21, 0.78)',
          border: `1.2px solid ${palette.goldStroke}`,
        }}
      >
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${pct}%`, background: fillGrad }}
        />
      </div>
    </div>
  );
};

interface FairytaleToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  variant?: FrameStyleVariant;
}

export const FairytaleToggle: React.FC<FairytaleToggleProps> = ({
  checked,
  onChange,
  label,
  variant = 'oak',
}) => {
  const palette = useThemePalette(variant);
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between gap-3 w-full min-h-[44px] cursor-pointer text-left"
    >
      <span className="text-[13px] font-bold text-[#1A0D05]">{label}</span>
      <span
        className="relative w-12 h-7 rounded-full transition-colors p-0.5 shrink-0 flex items-center"
        style={{
          background: checked ? palette.mossAccent : '#6E6659',
          border: `1.8px solid ${palette.frameOuter}`,
        }}
      >
        <span
          className={`w-5 h-5 rounded-full shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
          style={{
            background: 'radial-gradient(circle at 35% 35%, #FFF2D1 0%, #CE9E42 100%)',
            border: '1.2px solid #2A1909',
          }}
        />
      </span>
    </button>
  );
};

interface FairytaleInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  variant?: FrameStyleVariant;
  lightSurface?: boolean;
}

export const FairytaleInput: React.FC<FairytaleInputProps> = ({
  value,
  onChange,
  placeholder = 'Введіть текст...',
  variant = 'oak',
  lightSurface = true,
}) => {
  const palette = useThemePalette(variant);
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full min-h-[44px] px-3.5 py-2 rounded-lg text-[13px] font-bold outline-none transition-shadow ${
        lightSurface
          ? 'bg-[#FAF0D8] text-[#1A0D05] placeholder-[#6E5035]'
          : 'bg-[#12161E]/75 text-[#FFF6E3] placeholder-[#D8C4A0]/75'
      }`}
      style={{
        border: `1.8px solid ${lightSurface ? palette.frameMid : palette.goldStroke}`,
        boxShadow: 'inset 0 2px 5px rgba(8, 10, 14, 0.28)',
      }}
    />
  );
};
