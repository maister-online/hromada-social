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
  minus: { recipeId: 'amber_mosaic', name: 'Бурштиновий мозаїчний сувенір', category: 'Сувеніри', durationMs: 30 * 60_000, valueMultiplier: 2 },
  two: { recipeId: 'amber_bracelet', name: 'Браслет із поліського бурштину', category: 'Прикраси', durationMs: 60 * 60_000, valueMultiplier: 2.2 },
  five: { recipeId: 'amber_pendant', name: 'Бурштиновий кулон', category: 'Прикраси', durationMs: 2 * 60 * 60_000, valueMultiplier: 2.5 },
  ten: { recipeId: 'amber_necklace', name: 'Намисто з добірного бурштину', category: 'Прикраси', durationMs: 4 * 60 * 60_000, valueMultiplier: 2.8 },
  twenty: { recipeId: 'amber_figurine', name: 'Різьблена бурштинова фігурка', category: 'Авторські вироби', durationMs: 8 * 60 * 60_000, valueMultiplier: 3 },
  fifty: { recipeId: 'amber_exclusive', name: 'Ексклюзивна бурштинова прикраса', category: 'Ексклюзив', durationMs: 12 * 60 * 60_000, valueMultiplier: 3.2 },
  hundred: { recipeId: 'amber_vip', name: 'Колекційна бурштинова скульптура', category: 'Колекційні вироби', durationMs: 24 * 60 * 60_000, valueMultiplier: 3.5 },
  large: { recipeId: 'amber_unique', name: 'Монументальна авторська скульптура з поліського бурштину', category: 'Унікальні колекційні вироби', durationMs: 120 * 60 * 60_000, valueMultiplier: 8 },
};

export function getAmberRawValueUah(piece: Pick<AmberPiece, 'fraction' | 'weightG'>): number {
  const weight = Number(piece.weightG);
  if (!Number.isFinite(weight) || weight <= 0) return 0;
  return Math.max(0.01, Math.round((weight / 1000) * AMBER_MARKET_UAH_PER_KG[piece.fraction] * 100) / 100);
}

export function getAmberBatchRawValueUah(fraction: AmberFractionId, weightG: number): number {
  const weight = Number(weightG);
  if (!Number.isFinite(weight) || weight <= 0) return 0;
  return Math.round((weight / 1000) * AMBER_MARKET_UAH_PER_KG[fraction] * 100) / 100;
}

export function getAmberCurrencyValue(piece: Pick<AmberPiece, 'fraction' | 'weightG'>): number {
  return Math.round((getAmberRawValueUah(piece) / AMBER_CURRENCY_UAH) * 1_000_000) / 1_000_000;
}

export function getAmberCraftSpec(piece: Pick<AmberPiece, 'fraction'>): AmberCraftSpec {
  return AMBER_CRAFT_SPECS[piece.fraction] ?? AMBER_CRAFT_SPECS.minus;
}

export const AMBER_WORKSHOP_CAPACITY_G = 1_000;
export const AMBER_WORKSHOP_GRAMS_PER_HOUR = 20;

export function getAmberCraftDurationMs(weightG: number): number {
  const safeWeight = Math.max(0, Number(weightG) || 0);
  return Math.ceil((safeWeight / AMBER_WORKSHOP_GRAMS_PER_HOUR) * 60 * 60_000);
}

export function getAmberFinishedValueUah(piece: Pick<AmberPiece, 'fraction' | 'weightG'>): number {
  const spec = getAmberCraftSpec(piece);
  return Math.max(1, Math.round(getAmberRawValueUah(piece) * spec.valueMultiplier));
}

export function getAmberFinishedBatchValueUah(fraction: AmberFractionId, weightG: number): number {
  return getAmberFinishedValueUah({ fraction, weightG });
}

export function consumeAmberBatch(
  pieces: AmberPiece[],
  fraction: AmberFractionId,
  requestedWeightG: number,
): { remainingPieces: AmberPiece[]; consumedPieces: AmberPiece[]; consumedUids: string[]; consumedWeightG: number } {
  const requested = Math.max(0, Number(requestedWeightG) || 0);
  const available = pieces.filter(piece => piece.fraction === fraction).reduce((sum, piece) => sum + Math.max(0, piece.weightG), 0);
  if (requested <= 0 || requested > available + 0.000001) {
    return { remainingPieces: pieces, consumedPieces: [], consumedUids: [], consumedWeightG: 0 };
  }
  let left = requested;
  const remainingPieces: AmberPiece[] = [];
  const consumedPieces: AmberPiece[] = [];
  const consumedUids: string[] = [];
  for (const piece of pieces) {
    if (piece.fraction !== fraction || left <= 0.000001) {
      remainingPieces.push(piece);
      continue;
    }
    const take = Math.min(piece.weightG, left);
    if (take > 0.000001) {
      consumedPieces.push({ ...piece, weightG: take });
      consumedUids.push(piece.uid);
      left -= take;
    }
    const remainder = piece.weightG - take;
    if (remainder > 0.000001) {
      remainingPieces.push({ ...piece, uid: `${piece.uid}-rem-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, weightG: remainder });
    }
  }
  const consumedWeightG = consumedPieces.reduce((sum, piece) => sum + piece.weightG, 0);
  if (left > 0.0001) return { remainingPieces: pieces, consumedPieces: [], consumedUids: [], consumedWeightG: 0 };
  return { remainingPieces, consumedPieces, consumedUids, consumedWeightG };
}

export function formatAmberCurrency(value: number): string {
  return value.toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
}
