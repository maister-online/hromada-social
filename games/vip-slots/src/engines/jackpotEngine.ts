import type { GameId } from '../types/slot';
import { defaultRng, type RngProvider } from './rng.ts';

export type JackpotTier = 'mini' | 'minor' | 'major' | 'grand';

export interface JackpotTierConfig {
  tier: JackpotTier;
  labelUk: string;
  shortLabel: string;
  seedAmount: number;
  contributionShare: number; // fraction of total bet added to this pool
  baseChanceAt50Bet: number; // trigger probability when totalBet == 50
  accentGradient: string;
  badgeTextClass: string;
  borderClass: string;
}

export const ДЖЕКПОТ_TIER_ORDER: readonly JackpotTier[] = ['grand'];


// Stable internal aliases used by the game modules.
export const JACKPOT_TIER_ORDER = ДЖЕКПОТ_TIER_ORDER;

export const ДЖЕКПОТ_CONFIG: Record<JackpotTier, JackpotTierConfig> = {
  mini: {
    tier: 'mini',
    labelUk: 'МІНІ',
    shortLabel: 'МІНІ',
    seedAmount: 250,
    contributionShare: 0.0035, // 0.35%
    baseChanceAt50Bet: 0.0005, // 1 in 2,000 at 50 bet -> Seed EV 0.25% + Contrib 0.35% = 0.60%
    accentGradient: 'from-emerald-400 via-teal-500 to-emerald-600',
    badgeTextClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/50',
  },
  minor: {
    tier: 'minor',
    labelUk: 'МАЛИЙ',
    shortLabel: 'МАЛИЙ',
    seedAmount: 1250,
    contributionShare: 0.003, // 0.30%
    baseChanceAt50Bet: 0.0001, // 1 in 10,000 at 50 bet -> Seed EV 0.25% + Contrib 0.30% = 0.55%
    accentGradient: 'from-sky-400 via-cyan-500 to-blue-600',
    badgeTextClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/50',
  },
  major: {
    tier: 'major',
    labelUk: 'ВЕЛИКИЙ',
    shortLabel: 'ВЕЛИКИЙ',
    seedAmount: 6500,
    contributionShare: 0.0025, // 0.25%
    baseChanceAt50Bet: 0.00001923, // ~1 in 52,000 at 50 bet -> Seed EV 0.25% + Contrib 0.25% = 0.50%
    accentGradient: 'from-fuchsia-400 via-purple-500 to-indigo-600',
    badgeTextClass: 'text-fuchsia-300',
    borderClass: 'border-fuchsia-400/55',
  },
  grand: {
    tier: 'grand',
    labelUk: 'ЄДИНИЙ ДЖЕКПОТ',
    shortLabel: 'ДЖЕКПОТ',
    seedAmount: 32500,
    contributionShare: 0.0105, // Єдиний спільний внесок 1.05% від ставки
    baseChanceAt50Bet: 0.0000067, // Єдиний великий пул: приблизно 1/149 254 при ставці 50
    accentGradient: 'from-yellow-300 via-amber-400 to-orange-500',
    badgeTextClass: 'text-amber-300',
    borderClass: 'border-amber-400/70',
  },
};

export const JACKPOT_CONFIG = ДЖЕКПОТ_CONFIG;

export type JackpotPools = Record<JackpotTier, number>;

export interface JackpotWinEvent {
  id: string;
  tier: JackpotTier;
  amount: number;
  gameId: GameId;
  roundId: string;
  stake: number;
  newPoolSeed: number;
  timestamp: number;
}

export interface JackpotState {
  pools: JackpotPools;
  lastWin: JackpotWinEvent | null;
}

export const ДЖЕКПОТ_STORAGE_KEY = 'dp_vip_slots_jackpots_v1';

export function createInitialJackpotState(): JackpotState {
  return {
    pools: {
      mini: 0,
      minor: 0,
      major: 0,
      grand: ДЖЕКПОТ_CONFIG.grand.seedAmount,
    },
    lastWin: null,
  };
}

export function loadJackpotState(): JackpotState {
  const fallback = createInitialJackpotState();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(ДЖЕКПОТ_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<JackpotState>;
    if (!parsed.pools) return fallback;
    const legacyTotal =
      (Number(parsed.pools.mini) || 0) +
      (Number(parsed.pools.minor) || 0) +
      (Number(parsed.pools.major) || 0) +
      (Number(parsed.pools.grand) || 0);
    const pools: JackpotPools = {
      mini: 0,
      minor: 0,
      major: 0,
      grand: Math.max(ДЖЕКПОТ_CONFIG.grand.seedAmount, legacyTotal),
    };
    return {
      pools,
      lastWin: parsed.lastWin ?? null,
    };
  } catch {
    return fallback;
  }
}

export function saveJackpotState(state: JackpotState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ДЖЕКПОТ_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

/**
 * Прозорий розрахунок коефіцієнта шансу залежно від ставки:
 * Пропорційне масштабування ставки від 1 до 500 ₴; без завищення шансу на мінімальній ставці.
 */
export function getJackpotStakeFactor(totalBet: number): number {
  const normalized = Math.max(0.02, Math.min(10, totalBet / 50));
  return normalized;
}

export function getTierTriggerProbability(tier: JackpotTier, totalBet: number): number {
  return ДЖЕКПОТ_CONFIG[tier].baseChanceAt50Bet * getJackpotStakeFactor(totalBet);
}

/**
 * Додає 1.05% від ставки у грі до спільного Jackpot пулу,
 * перевіряє виграш через криптографічний RNG, та у разі спрацювання скидає виграний пул на стартовий seed.
 */
export function contributeAndEvaluateJackpot(
  current: JackpotState,
  params: {
    gameId: GameId;
    roundId: string;
    totalBet: number;
    rng?: RngProvider;
    forcedTier?: JackpotTier;
  }
): { nextState: JackpotState; winEvent: JackpotWinEvent | null } {
  const { gameId, roundId, totalBet, rng = defaultRng, forcedTier } = params;
  const stake = Math.max(0, totalBet);

  // 1. Accumulate contribution into each tier
  const nextPools: JackpotPools = {
    mini: 0,
    minor: 0,
    major: 0,
    grand: Math.round((current.pools.grand + stake * ДЖЕКПОТ_CONFIG.grand.contributionShare) * 100) / 100,
  };

  if (stake <= 0 && !forcedTier) {
    return { nextState: { ...current, pools: nextPools }, winEvent: null };
  }

  // 2. Evaluate highest tier first (GRAND -> ВЕЛИКИЙ -> МАЛИЙ -> МІНІ)
  let wonTier: JackpotTier | null = forcedTier ?? null;
  if (!wonTier) {
    const roll = rng.next();
    let cumulative = 0;
    const checkOrder: JackpotTier[] = ['grand'];
    for (const tier of checkOrder) {
      cumulative += getTierTriggerProbability(tier, stake);
      if (roll < cumulative) {
        wonTier = tier;
        break;
      }
    }
  }

  if (!wonTier) {
    return {
      nextState: { ...current, pools: nextPools },
      winEvent: null,
    };
  }

  const wonAmount = Math.round(nextPools[wonTier] * 100) / 100;
  const seed = ДЖЕКПОТ_CONFIG[wonTier].seedAmount;
  nextPools[wonTier] = seed;

  const winEvent: JackpotWinEvent = {
    id: `JP-${wonTier.toUpperCase()}-${roundId}`,
    tier: wonTier,
    amount: wonAmount,
    gameId,
    roundId,
    stake,
    newPoolSeed: seed,
    timestamp: Date.now(),
  };

  return {
    nextState: {
      pools: nextPools,
      lastWin: winEvent,
    },
    winEvent,
  };
}
