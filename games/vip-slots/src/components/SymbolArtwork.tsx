import React, { useState } from 'react';

export interface SymbolArtworkProps {
  symbolId: string;
  className?: string;
}

const SYMBOL_IMAGE_MAP: Record<string, { src: string; alt: string; fit?: 'cover' | 'contain' }> = {
  // Aztec Gold (Mega Jack classic 2005-2007 style)
  dragon: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_dragon.jpg`, alt: 'Золотий Дракон', fit: 'contain' },
  mask: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_mask.jpg`, alt: 'Вождь Ацтеків', fit: 'contain' },
  puma: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_puma.jpg`, alt: 'Ягуар', fit: 'contain' },
  eagle: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_eagle.jpg`, alt: 'Золотий Орел', fit: 'contain' },
  llama: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_llama.jpg`, alt: 'Священна Лама', fit: 'contain' },
  corn: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_corn.jpg`, alt: 'Кукурудза Сонця', fit: 'contain' },
  tomato: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_tomato.jpg`, alt: 'Помідор', fit: 'contain' },
  frog: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_frog.jpg`, alt: 'Нефритова Жаба', fit: 'contain' },
  wild: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_wild.jpg`, alt: 'Золотий Ідол Wild ×2', fit: 'contain' },
  scatter: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_scatter.jpg`, alt: 'Вогняний Птах Scatter', fit: 'contain' },
  bonus: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_bonus.jpg`, alt: 'Золота Піраміда Bonus', fit: 'contain' },
  chest: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_chest.jpg`, alt: 'Скриня Скарбів', fit: 'contain' },

  // Crazy Monkey (Igrosoft authentic 2005-2007 sprites)
  logo: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_logo.png`, alt: 'Crazy Monkey Лого', fit: 'contain' },
  totem: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_totem.png`, alt: 'Маска Тотему Wild', fit: 'contain' },
  lion: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_lion.jpg`, alt: 'Лев Джунглів', fit: 'contain' },
  pineapple: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_pineapple.png`, alt: 'Ананас', fit: 'contain' },
  anvil: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_anvil.png`, alt: 'Ковадло', fit: 'contain' },
  snake: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_snake.png`, alt: 'Зелена Змія', fit: 'contain' },
  bananas: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_bananas.png`, alt: 'Банани', fit: 'contain' },
  butterfly: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_butterfly.png`, alt: 'Тропічний Метелик', fit: 'contain' },
  monkey: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_monkey.png`, alt: 'Мавпа Bonus', fit: 'contain' },

  // Bonus & Super Bonus specialized artwork
  mystery_tablet: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_mystery_tablet.jpg`, alt: 'Таємна табличка ?', fit: 'cover' },
  skull_plate: { src: `${import.meta.env.BASE_URL}src/assets/images/cm_skull_curse_clean_1796626843020.jpg`, alt: 'Табличка Череп', fit: 'cover' },
  treasure_chest: { src: `${import.meta.env.BASE_URL}src/assets/images/cm_treasure_diamond_chest_1796626843602.jpg`, alt: 'Скриня Скарбів Супербонусу', fit: 'cover' },
  stone_block: { src: `${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_stone_block.jpg`, alt: 'Кам’яний блок храму', fit: 'cover' },
  shaman: { src: `${import.meta.env.BASE_URL}src/assets/images/aztec_shaman_clean_1796626844875.jpg`, alt: 'Шаман Ацтеків', fit: 'cover' },
  cobra: { src: `${import.meta.env.BASE_URL}src/assets/images/aztec_cobra_guardian_1796626845935.jpg`, alt: 'Священна Кобра', fit: 'cover' },
};

const FallbackSvgSymbol: React.FC<{ symbolId: string; className?: string }> = ({
  symbolId,
  className = 'w-full h-full',
}) => {
  switch (symbolId) {
    case 'coconut':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Кокос">
          <defs>
            <radialGradient id="cocoGrad" cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#9c5a2b" />
              <stop offset="55%" stopColor="#5c3114" />
              <stop offset="100%" stopColor="#291306" />
            </radialGradient>
          </defs>
          <ellipse cx="50" cy="52" rx="34" ry="31" fill="url(#cocoGrad)" stroke="#1e0e04" strokeWidth="3" />
          <path d="M22 44 Q34 38 40 46 M62 66 Q72 62 78 55" stroke="#3b1d0a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <ellipse cx="41" cy="36" rx="4.5" ry="5.5" fill="#1e0e04" />
          <ellipse cx="55" cy="34" rx="4.5" ry="5.5" fill="#1e0e04" />
          <ellipse cx="49" cy="46" rx="4" ry="4.8" fill="#1e0e04" />
          <ellipse cx="36" cy="28" rx="9" ry="4" transform="rotate(-22 36 28)" fill="rgba(255,220,175,0.22)" />
        </svg>
      );

    case 'brick':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Цеглина">
          <polygon points="14,44 70,44 86,28 30,28" fill="#ef5350" stroke="#7f1d1d" strokeWidth="2.2" />
          <rect x="14" y="44" width="56" height="30" rx="2" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2.2" />
          <polygon points="70,44 86,28 86,58 70,74" fill="#7f1d1d" stroke="#450a0a" strokeWidth="2.2" />
          <ellipse cx="42" cy="36" rx="6" ry="3" fill="#7f1d1d" />
          <ellipse cx="59" cy="36" rx="6" ry="3" fill="#7f1d1d" />
          <line x1="20" y1="53" x2="62" y2="53" stroke="#991b1b" strokeWidth="2" />
        </svg>
      );

    case 'cobra':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Кобра">
          <path
            d="M35 84 C35 66, 20 56, 28 36 C36 20, 64 20, 72 36 C80 56, 65 66, 65 84 Z"
            fill="#991b1b"
            stroke="#fca5a5"
            strokeWidth="2.5"
          />
          <circle cx="42" cy="38" r="4" fill="#fde047" />
          <circle cx="58" cy="38" r="4" fill="#fde047" />
          <path d="M50 50 V66 M44 62 L50 66 L56 62" stroke="#ef4444" strokeWidth="2.5" fill="none" />
        </svg>
      );

    case 'mystery_tablet':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Таємна табличка ?">
          <rect x="12" y="10" width="76" height="80" rx="10" fill="#44403c" stroke="#eab308" strokeWidth="4" />
          <text x="50" y="66" textAnchor="middle" fill="#fde047" fontSize="52" fontWeight="900">
            ?
          </text>
        </svg>
      );

    case 'skull_plate':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Табличка Череп">
          <rect x="10" y="10" width="80" height="80" rx="10" fill="#1c1917" stroke="#ef4444" strokeWidth="3.5" />
          <circle cx="50" cy="45" r="22" fill="#d6d3d1" stroke="#44403c" strokeWidth="2" />
          <circle cx="42" cy="43" r="4.5" fill="#1c1917" />
          <circle cx="58" cy="43" r="4.5" fill="#1c1917" />
          <rect x="41" y="59" width="18" height="10" rx="2" fill="#d6d3d1" />
        </svg>
      );

    case 'stone_block':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Кам’яний блок">
          <rect x="8" y="8" width="84" height="84" rx="10" fill="#92400e" stroke="#fbbf24" strokeWidth="3.5" />
          <rect x="20" y="20" width="60" height="60" rx="4" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
          <polygon points="50,28 70,70 30,70" fill="#d97706" stroke="#fef08a" strokeWidth="2" />
        </svg>
      );

    case 'shaman':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Шаман Ацтеків">
          <rect x="8" y="8" width="84" height="84" rx="12" fill="#0f766e" stroke="#fbbf24" strokeWidth="3.5" />
          <circle cx="50" cy="44" r="18" fill="#fbbf24" stroke="#78350f" strokeWidth="2.5" />
          <path d="M26 78 C28 58, 72 58, 74 78 Z" fill="#0d9488" stroke="#fef08a" strokeWidth="2" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label={symbolId}>
          <polygon points="50,12 88,50 50,88 12,50" fill="#fbbf24" stroke="#78350f" strokeWidth="3" />
        </svg>
      );
  }
};

export const SymbolArtwork: React.FC<SymbolArtworkProps> = ({
  symbolId,
  className = 'w-full h-full',
}) => {
  const [imgError, setImgError] = useState(false);
  const sprite = SYMBOL_IMAGE_MAP[symbolId];

  if (sprite && !imgError) {
    return (
      <img
        src={sprite.src}
        alt={sprite.alt}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setImgError(true)}
        className={`${className} ${
          sprite.fit === 'cover' ? 'object-cover' : 'object-contain'
        } select-none`}
      />
    );
  }

  return <FallbackSvgSymbol symbolId={symbolId} className={className} />;
};
