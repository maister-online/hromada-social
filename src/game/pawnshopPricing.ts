import { LootRarity } from './types';

// Ломбард платить за колекційну цінність, а не за звичайну ринкову скупку.
export function getPawnshopOfferPrice(marketValue: number, rarity: LootRarity | 'amber'): number {
  if (!Number.isFinite(marketValue) || marketValue <= 0) return 0;
  const multiplier = rarity === 'legendary' ? 6 : rarity === 'epic' ? 4 : 3;
  return Math.max(1, Math.round(marketValue * multiplier));
}
