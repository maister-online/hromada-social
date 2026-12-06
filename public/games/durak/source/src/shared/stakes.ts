import type { StakeCategory } from './types.ts';

export interface StakeCategoryConfig {
  id: StakeCategory;
  label: string;
  title: string;
  subtitle: string;
  min: number;
  max: number;
  step: number;
  presets: number[];
}

export const STAKE_CATEGORIES: StakeCategoryConfig[] = [
  {
    id: '0-100',
    label: '0–100',
    title: 'Початкова',
    subtitle: 'Дружня гра або малі ставки',
    min: 0,
    max: 100,
    step: 5,
    presets: [0, 25, 50, 100],
  },
  {
    id: '100-1000',
    label: '100–1 000',
    title: 'Клубна',
    subtitle: 'Класичні клубні партії',
    min: 100,
    max: 1000,
    step: 50,
    presets: [100, 250, 500, 1000],
  },
  {
    id: '1000-10000',
    label: '1 000–10 000',
    title: 'Висока',
    subtitle: 'Великий банк для сміливців',
    min: 1000,
    max: 10000,
    step: 250,
    presets: [1000, 2500, 5000, 10000],
  },
];

export function getStakeCategoryConfig(category: StakeCategory): StakeCategoryConfig {
  return STAKE_CATEGORIES.find((c) => c.id === category) ?? STAKE_CATEGORIES[0];
}

export function isValidStakeCategory(raw: unknown): raw is StakeCategory {
  return raw === '0-100' || raw === '100-1000' || raw === '1000-10000';
}

export function validateStake(
  category: unknown,
  amount: unknown
): { ok: true; category: StakeCategory; amount: number } | { ok: false; error: string } {
  if (!isValidStakeCategory(category)) {
    return { ok: false, error: 'Некоректна категорія ставки.' };
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount) || !Number.isInteger(amount)) {
    return { ok: false, error: 'Ставка має бути цілим числом.' };
  }
  const cfg = getStakeCategoryConfig(category);
  if (amount < cfg.min || amount > cfg.max) {
    return {
      ok: false,
      error: `Ставка для категорії ${cfg.label} має бути від ${cfg.min} до ${cfg.max}.`,
    };
  }
  return { ok: true, category, amount };
}

export function formatChips(amount: number): string {
  return amount.toLocaleString('uk-UA');
}

export function calculatePotPayouts(
  playerIds: string[],
  stakePerPlayer: number,
  durakId: string | null,
  isDraw: boolean,
  finishedOrder: string[]
): Record<string, number> {
  const payouts: Record<string, number> = {};
  const totalPot = stakePerPlayer * playerIds.length;

  if (stakePerPlayer <= 0 || playerIds.length === 0) {
    for (const id of playerIds) payouts[id] = 0;
    return payouts;
  }

  if (isDraw || !durakId) {
    for (const id of playerIds) payouts[id] = stakePerPlayer;
    return payouts;
  }

  const winners = playerIds.filter((id) => id !== durakId);
  if (winners.length === 0) {
    for (const id of playerIds) payouts[id] = stakePerPlayer;
    return payouts;
  }

  // Order winners by finish order so any odd remainder chip goes to 1st place
  const orderedWinners = [...winners].sort((a, b) => {
    const ia = finishedOrder.indexOf(a);
    const ib = finishedOrder.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  const baseShare = Math.floor(totalPot / orderedWinners.length);
  let remainder = totalPot % orderedWinners.length;

  for (const id of playerIds) {
    payouts[id] = 0;
  }
  for (const wId of orderedWinners) {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder--;
    payouts[wId] = baseShare + extra;
  }

  return payouts;
}
