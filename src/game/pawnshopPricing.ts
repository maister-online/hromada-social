// Ломбард платить за колекційну цінність, а не за звичайну ринкову скупку.
export function getPawnshopOfferPrice(marketValue: number, rarity: 'epic' | 'legendary' | 'amber'): number {
  if (!Number.isFinite(marketValue) || marketValue <= 0) return 0;
  const multiplier = rarity === 'legendary' ? 3 : rarity === 'epic' ? 2 : 1;
  return Math.max(1, Math.round(marketValue * multiplier));
}
