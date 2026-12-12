import type { AmberFractionId, AmberPiece } from './types';

export const AMBER_CURRENCY_UAH = 10_000;
export const AMBER_GAME_USD_RATE = 40;

// Базові ігрові ставки за 1 кг. Взято за орієнтиром опублікованої таблиці
// цін за фракціями (група якості 2), перерахованої за фіксованим курсом гри.
export const AMBER_MARKET_UAH_PER_KG: Record<AmberFractionId, number> = {
  minus: 1_600,
  two: 5_200,
  five: 10_000,
  ten: 22_400,
  twenty: 47_400,
  fifty: 62_600,
  hundred: 77_200,
  large: 97_600,
};

export const AMBER_FRACTION_LABELS: Record<AmberFractionId, string> = {
  minus: 'Мінус',
  two: 'Двоєчка',
  five: 'П’ятірка',
  ten: 'Десятка',
  twenty: 'Двадцятка',
  fifty: 'П’ятдесятка',
  hundred: 'Сотка',
  large: 'Крупний камінь',
};

export type AmberCraftSpec = {
  recipeId: string;
  name: string;
  category: string;
  durationMs: number;
  valueMultiplier: number;
};

export const AMBER_CRAFT_SPECS: Record<AmberFractionId, AmberCraftSpec> = {
  minus: { recipeId: 'amber_mosaic', name: 'Бурштиновий мозаїчний сувенір', category: 'Сувеніри', durationMs: 30 * 60_000, valueMultiplier: 3 },
  two: { recipeId: 'amber_bracelet', name: 'Браслет із поліського бурштину', category: 'Прикраси', durationMs: 60 * 60_000, valueMultiplier: 3.5 },
  five: { recipeId: 'amber_pendant', name: 'Бурштиновий кулон', category: 'Прикраси', durationMs: 2 * 60 * 60_000, valueMultiplier: 4 },
  ten: { recipeId: 'amber_necklace', name: 'Намисто з добірного бурштину', category: 'Прикраси', durationMs: 4 * 60 * 60_000, valueMultiplier: 5 },
  twenty: { recipeId: 'amber_figurine', name: 'Різьблена бурштинова фігурка', category: 'Авторські вироби', durationMs: 8 * 60 * 60_000, valueMultiplier: 6 },
  fifty: { recipeId: 'amber_exclusive', name: 'Ексклюзивна бурштинова прикраса', category: 'Ексклюзив', durationMs: 12 * 60 * 60_000, valueMultiplier: 7 },
  hundred: { recipeId: 'amber_vip', name: 'Колекційна бурштинова скульптура', category: 'Колекційні вироби', durationMs: 24 * 60 * 60_000, valueMultiplier: 8 },
  large: { recipeId: 'amber_unique', name: 'Унікальна авторська скульптура', category: 'Колекційні вироби', durationMs: 48 * 60 * 60_000, valueMultiplier: 10 },
};

export function getAmberRawValueUah(piece: Pick<AmberPiece, 'fraction' | 'weightG'>): number {
  const weight = Number(piece.weightG);
  if (!Number.isFinite(weight) || weight <= 0) return 0;
  return Math.max(0.01, Math.round((weight / 1000) * AMBER_MARKET_UAH_PER_KG[piece.fraction] * 100) / 100);
}

export function getAmberCurrencyValue(piece: Pick<AmberPiece, 'fraction' | 'weightG'>): number {
  return Math.round((getAmberRawValueUah(piece) / AMBER_CURRENCY_UAH) * 1_000_000) / 1_000_000;
}

export function getAmberCraftSpec(piece: Pick<AmberPiece, 'fraction'>): AmberCraftSpec {
  return AMBER_CRAFT_SPECS[piece.fraction] ?? AMBER_CRAFT_SPECS.minus;
}

export function getAmberFinishedValueUah(piece: Pick<AmberPiece, 'fraction' | 'weightG'>): number {
  const spec = getAmberCraftSpec(piece);
  return Math.max(1, Math.round(getAmberRawValueUah(piece) * spec.valueMultiplier));
}

export function formatAmberCurrency(value: number): string {
  return value.toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
}
