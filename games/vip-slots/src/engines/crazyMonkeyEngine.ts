import type { LineWin, SpinEvaluation } from '../types/slot';
import { defaultRng, type RngProvider } from './rng.ts';

export type MonkeySymbolId =
  | 'logo'
  | 'totem'
  | 'lion'
  | 'pineapple'
  | 'anvil'
  | 'snake'
  | 'bananas'
  | 'butterfly'
  | 'monkey';

export interface MonkeySymbolMeta {
  id: MonkeySymbolId;
  nameUk: string;
  payouts: { 3: number; 4: number; 5: number }; // Multipliers of lineBet
  isWild?: boolean;
  isBonus?: boolean;
}

export const MONKEY_SYMBOLS: Record<MonkeySymbolId, MonkeySymbolMeta> = {
  logo: {
    id: 'logo',
    nameUk: 'Логотип Crazy Monkey',
    payouts: { 3: 200, 4: 1000, 5: 5000 },
  },
  totem: {
    id: 'totem',
    nameUk: 'Маска Тотему (Wild)',
    payouts: { 3: 100, 4: 500, 5: 2000 },
    isWild: true,
  },
  lion: {
    id: 'lion',
    nameUk: 'Лев Джунглів',
    payouts: { 3: 30, 4: 100, 5: 500 },
  },
  pineapple: {
    id: 'pineapple',
    nameUk: 'Ананас',
    payouts: { 3: 18, 4: 45, 5: 180 },
  },
  anvil: {
    id: 'anvil',
    nameUk: 'Ковадло',
    payouts: { 3: 9, 4: 28, 5: 90 },
  },
  snake: {
    id: 'snake',
    nameUk: 'Зелена Змія',
    payouts: { 3: 5, 4: 15, 5: 50 },
  },
  bananas: {
    id: 'bananas',
    nameUk: 'Банани',
    payouts: { 3: 3, 4: 10, 5: 20 },
  },
  butterfly: {
    id: 'butterfly',
    nameUk: 'Тропічний Метелик',
    payouts: { 3: 2, 4: 5, 5: 10 },
  },
  monkey: {
    id: 'monkey',
    nameUk: 'Мавпа (Bonus)',
    payouts: { 3: 0, 4: 0, 5: 0 },
    isBonus: true,
  },
};

/**
 * Класичні 9 ліній Crazy Monkey (Igrosoft).
 * Виплати рахуються у ДВОХ напрямках: зліва направо та справа наліво.
 */
export const MONKEY_PAYLINES: readonly number[][] = [
  [1, 1, 1, 1, 1], // 1: центр
  [0, 0, 0, 0, 0], // 2: верх
  [2, 2, 2, 2, 2], // 3: низ
  [0, 1, 2, 1, 0], // 4: V
  [2, 1, 0, 1, 2], // 5: Λ
  [0, 0, 1, 0, 0], // 6
  [2, 2, 1, 2, 2], // 7
  [1, 2, 2, 2, 1], // 8
  [1, 0, 0, 0, 1], // 9
];

/**
 * Чесні барабанні стрічки (48 позицій на барабан) для Crazy Monkey.
 */
export const MONKEY_REEL_STRIPS: readonly MonkeySymbolId[][] = [
  // Reel 1 (50 stops)
  [
    'butterfly', 'bananas', 'snake', 'anvil', 'pineapple', 'lion', 'butterfly', 'bananas',
    'snake', 'monkey', 'anvil', 'totem', 'butterfly', 'pineapple', 'bananas', 'snake',
    'lion', 'butterfly', 'anvil', 'logo', 'bananas', 'snake', 'butterfly', 'pineapple',
    'anvil', 'bananas', 'snake', 'butterfly', 'lion', 'bananas', 'snake', 'anvil',
    'butterfly', 'pineapple', 'monkey', 'bananas', 'snake', 'totem', 'butterfly', 'anvil',
    'bananas', 'snake', 'butterfly', 'pineapple', 'lion', 'bananas', 'snake', 'anvil',
    'butterfly', 'bananas',
  ],
  // Reel 2 (50 stops)
  [
    'bananas', 'butterfly', 'snake', 'totem', 'pineapple', 'anvil', 'lion', 'bananas',
    'butterfly', 'snake', 'monkey', 'anvil', 'bananas', 'pineapple', 'butterfly', 'snake',
    'anvil', 'lion', 'bananas', 'butterfly', 'logo', 'snake', 'pineapple', 'bananas',
    'butterfly', 'anvil', 'snake', 'totem', 'bananas', 'butterfly', 'pineapple', 'snake',
    'lion', 'bananas', 'anvil', 'monkey', 'snake', 'bananas', 'pineapple', 'butterfly',
    'anvil', 'snake', 'bananas', 'butterfly', 'pineapple', 'lion', 'snake', 'bananas',
    'butterfly', 'anvil',
  ],
  // Reel 3 (50 stops)
  [
    'snake', 'butterfly', 'bananas', 'anvil', 'pineapple', 'lion', 'totem', 'bananas',
    'snake', 'butterfly', 'monkey', 'anvil', 'pineapple', 'bananas', 'snake', 'butterfly',
    'lion', 'bananas', 'anvil', 'snake', 'logo', 'pineapple', 'butterfly', 'bananas',
    'snake', 'totem', 'anvil', 'butterfly', 'bananas', 'pineapple', 'snake', 'lion',
    'butterfly', 'bananas', 'anvil', 'snake', 'monkey', 'pineapple', 'butterfly', 'bananas',
    'snake', 'anvil', 'butterfly', 'bananas', 'pineapple', 'snake', 'lion', 'butterfly',
    'bananas', 'anvil',
  ],
  // Reel 4 (50 stops)
  [
    'butterfly', 'snake', 'bananas', 'pineapple', 'anvil', 'lion', 'totem', 'butterfly',
    'bananas', 'snake', 'anvil', 'pineapple', 'butterfly', 'monkey', 'bananas', 'snake',
    'lion', 'anvil', 'butterfly', 'bananas', 'logo', 'snake', 'pineapple', 'butterfly',
    'bananas', 'anvil', 'snake', 'totem', 'butterfly', 'pineapple', 'bananas', 'snake',
    'lion', 'butterfly', 'anvil', 'butterfly', 'snake', 'pineapple', 'butterfly', 'bananas',
    'anvil', 'snake', 'butterfly', 'lion', 'bananas', 'pineapple', 'snake', 'butterfly',
    'anvil', 'bananas',
  ],
  // Reel 5 (50 stops)
  [
    'bananas', 'snake', 'butterfly', 'anvil', 'pineapple', 'lion', 'totem', 'bananas',
    'snake', 'butterfly', 'anvil', 'pineapple', 'bananas', 'snake', 'monkey', 'butterfly',
    'lion', 'anvil', 'bananas', 'snake', 'logo', 'pineapple', 'butterfly', 'bananas',
    'snake', 'anvil', 'butterfly', 'pineapple', 'bananas', 'lion', 'snake', 'totem',
    'butterfly', 'bananas', 'anvil', 'snake', 'pineapple', 'butterfly', 'bananas', 'snake',
    'anvil', 'butterfly', 'lion', 'bananas', 'pineapple', 'snake', 'butterfly', 'bananas',
    'anvil', 'snake',
  ],
];

export const MONKEY_LINE_BET_OPTIONS = [1, 2, 5, 10, 20, 50] as const;
export const MONKEY_LINE_PRESETS = [1, 3, 5, 7, 9] as const;
export type MonkeyActiveLines = (typeof MONKEY_LINE_PRESETS)[number];
export const MONKEY_LINES_COUNT = 9;
export const MONKEY_HELMET_MIN_TOTAL_BET = 45; // Від 45 загальна ставка мавпа отримує захисну каску

export function buildMonkeyGridFromStops(stops: number[]): MonkeySymbolId[][] {
  const grid: MonkeySymbolId[][] = [];
  for (let r = 0; r < 5; r++) {
    const strip = MONKEY_REEL_STRIPS[r];
    const len = strip.length;
    const s = ((stops[r] % len) + len) % len;
    grid.push([
      strip[s],
      strip[(s + 1) % len],
      strip[(s + 2) % len],
    ]);
  }
  return grid;
}

function evaluateDirection(
  lineSymbols: MonkeySymbolId[],
  path: readonly number[],
  reverse: boolean
): { symbolId: MonkeySymbolId; count: number; positions: Array<[number, number]> } | null {
  const indices = reverse ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
  let targetSym: MonkeySymbolId | null = null;

  // Determine target symbol (ignoring wilds unless all wilds)
  for (let i = 0; i < 5; i++) {
    const r = indices[i];
    const sym = lineSymbols[r];
    if (sym === 'monkey') {
      if (i < 3) return null;
      break;
    }
    if (sym !== 'totem') {
      targetSym = sym;
      break;
    }
  }

  if (!targetSym) {
    targetSym = 'totem';
  }

  // Wild (totem) does NOT substitute for Logo (Monkey already excluded above)
  const canUseWild = targetSym !== 'logo';
  let count = 0;
  const positions: Array<[number, number]> = [];

  for (let i = 0; i < 5; i++) {
    const r = indices[i];
    const sym = lineSymbols[r];
    if (sym === targetSym || (canUseWild && sym === 'totem')) {
      count++;
      positions.push([r, path[r]]);
    } else {
      break;
    }
  }

  if (count < 3) return null;
  return { symbolId: targetSym, count, positions };
}

export function evaluateMonkeySpin(
  stops: number[],
  lineBet: number,
  activeLines: number = MONKEY_LINES_COUNT
): SpinEvaluation {
  const linesToCheck = Math.max(1, Math.min(MONKEY_PAYLINES.length, activeLines));
  const grid = buildMonkeyGridFromStops(stops);
  const lineWins: LineWin[] = [];
  let totalWin = 0;

  for (let li = 0; li < linesToCheck; li++) {
    const path = MONKEY_PAYLINES[li];
    const lineSymbols = [
      grid[0][path[0]],
      grid[1][path[1]],
      grid[2][path[2]],
      grid[3][path[3]],
      grid[4][path[4]],
    ];

    const ltr = evaluateDirection(lineSymbols, path, false);
    const rtl = evaluateDirection(lineSymbols, path, true);

    const ltrMult = ltr ? MONKEY_SYMBOLS[ltr.symbolId].payouts[ltr.count as 3 | 4 | 5] : 0;
    const rtlMult = rtl ? MONKEY_SYMBOLS[rtl.symbolId].payouts[rtl.count as 3 | 4 | 5] : 0;

    // 5-of-a-kind is counted once; otherwise choose higher or both if non-overlapping (3+3 impossible on 5 reels, so pick best per line or both)
    if (ltr && ltr.count === 5 && ltrMult > 0) {
      const payout = Math.round(ltrMult * lineBet * 100) / 100;
      totalWin += payout;
      lineWins.push({
        lineIndex: li,
        symbolId: ltr.symbolId,
        count: 5,
        payout,
        direction: 'ltr',
        positions: ltr.positions,
      });
    } else {
      // Take best directional payout on the line (authentic Igrosoft single-best-per-direction-or-line handling)
      if (ltrMult >= rtlMult && ltr && ltrMult > 0) {
        const payout = Math.round(ltrMult * lineBet * 100) / 100;
        totalWin += payout;
        lineWins.push({
          lineIndex: li,
          symbolId: ltr.symbolId,
          count: ltr.count,
          payout,
          direction: 'ltr',
          positions: ltr.positions,
        });
      } else if (rtl && rtlMult > 0) {
        const payout = Math.round(rtlMult * lineBet * 100) / 100;
        totalWin += payout;
        lineWins.push({
          lineIndex: li,
          symbolId: rtl.symbolId,
          count: rtl.count,
          payout,
          direction: 'rtl',
          positions: rtl.positions,
        });
      }
    }
  }

  // Count Bonus Monkey anywhere
  const bonusPositions: Array<[number, number]> = [];
  for (let r = 0; r < 5; r++) {
    for (let row = 0; row < 3; row++) {
      if (grid[r][row] === 'monkey') {
        bonusPositions.push([r, row]);
      }
    }
  }

  return {
    grid,
    stopIndices: stops,
    lineWins,
    scatterWin: null,
    totalWin: Math.round(totalWin * 100) / 100,
    bonusTriggered: bonusPositions.length >= 3,
    bonusTriggerCount: bonusPositions.length,
    bonusPositions,
    freeSpinsAwarded: 0,
    multiplierApplied: 1,
  };
}

export function spinMonkeyReels(
  lineBet: number,
  rng: RngProvider = defaultRng,
  activeLines: number = MONKEY_LINES_COUNT
): SpinEvaluation {
  const stops = MONKEY_REEL_STRIPS.map((strip) => rng.nextInt(strip.length));
  return evaluateMonkeySpin(stops, lineBet, activeLines);
}

export type RopeOutcomeType = 'bananas' | 'coconut' | 'brick' | 'anvil';

export interface RopeResult {
  type: RopeOutcomeType;
  multiplier: number; // totalBet multiplier
  labelUk: string;
}

const ROPE_PRIZE_POOL = [1, 1, 2, 2, 3, 4, 6];
const ROPE_OBSTACLES: Array<{ type: RopeOutcomeType; labelUk: string }> = [
  { type: 'coconut', labelUk: 'Кокос!' },
  { type: 'brick', labelUk: 'Цеглина!' },
  { type: 'anvil', labelUk: 'Ковадло!' },
];

/**
 * Генерує приховані результати для 5 мотузок у сцені бонусу Crazy Monkey.
 * Кожна мотузка незалежно має 60% шансу на банани і 40% на перешкоду.
 */
export function generateMonkeyRopes(rng: RngProvider = defaultRng): RopeResult[] {
  return Array.from({ length: 5 }, () => {
    if (rng.next() < 0.60) {
      const mult = ROPE_PRIZE_POOL[rng.nextInt(ROPE_PRIZE_POOL.length)];
      return {
        type: 'bananas',
        multiplier: mult,
        labelUk: `Банани ×${mult}`,
      };
    }
    const obs = ROPE_OBSTACLES[rng.nextInt(ROPE_OBSTACLES.length)];
    return {
      type: obs.type,
      multiplier: 0,
      labelUk: obs.labelUk,
    };
  });
}

export interface SuperTabletOption {
  outcome: 'treasure' | 'skull';
  multiplier: number;
  labelUk: string;
}

export interface SuperTabletResult {
  tablets: [SuperTabletOption, SuperTabletOption];
}

/**
 * Генерує автентичний Супербонус Crazy Monkey (Igrosoft):
 * Дві закриті кам'яні таблички «?». Одна приховує великий приз (×35..×100),
 * інша — Череп (×0, Супербонус завершується, але виграш із 5 мотузок зберігається!).
 */
export function generateSuperBonusTablets(rng: RngProvider = defaultRng): SuperTabletResult {
  const treasureMult = rng.pick([35, 50, 75, 100]);
  const leftIsTreasure = rng.next() < 0.5;
  const treasureOption: SuperTabletOption = {
    outcome: 'treasure',
    multiplier: treasureMult,
    labelUk: `Скарб Джунглів ×${treasureMult}`,
  };
  const skullOption: SuperTabletOption = {
    outcome: 'skull',
    multiplier: 0,
    labelUk: 'Череп · Супербонус завершено',
  };
  return {
    tablets: leftIsTreasure ? [treasureOption, skullOption] : [skullOption, treasureOption],
  };
}

// Сумісний аліас для симуляції
export function generateSuperBonusChests(rng: RngProvider = defaultRng): {
  chests: [
    { multiplier: number; isJackpot: boolean; labelUk: string },
    { multiplier: number; isJackpot: boolean; labelUk: string }
  ];
} {
  const { tablets } = generateSuperBonusTablets(rng);
  return {
    chests: [
      {
        multiplier: tablets[0].multiplier,
        isJackpot: tablets[0].outcome === 'treasure',
        labelUk: tablets[0].labelUk,
      },
      {
        multiplier: tablets[1].multiplier,
        isJackpot: tablets[1].outcome === 'treasure',
        labelUk: tablets[1].labelUk,
      },
    ],
  };
}

export interface PlayingCard {
  rank: number; // 2..14 (11=J, 12=Q, 13=K, 14=A)
  rankLabel: string;
  suit: '♠' | '♥' | '♦' | '♣';
  isRed: boolean;
}

const RANKS: Array<{ rank: number; label: string }> = [
  { rank: 2, label: '2' },
  { rank: 3, label: '3' },
  { rank: 4, label: '4' },
  { rank: 5, label: '5' },
  { rank: 6, label: '6' },
  { rank: 7, label: '7' },
  { rank: 8, label: '8' },
  { rank: 9, label: '9' },
  { rank: 10, label: '10' },
  { rank: 11, label: 'J' },
  { rank: 12, label: 'Q' },
  { rank: 13, label: 'K' },
  { rank: 14, label: 'A' },
];
const SUITS: Array<'♠' | '♥' | '♦' | '♣'> = ['♠', '♥', '♦', '♣'];

export function dealRiskGameHand(rng: RngProvider = defaultRng): {
  dealer: PlayingCard;
  choices: [PlayingCard, PlayingCard, PlayingCard, PlayingCard];
} {
  const deck: PlayingCard[] = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push({
        rank: r.rank,
        rankLabel: r.label,
        suit: s,
        isRed: s === '♥' || s === '♦',
      });
    }
  }
  // Fisher-Yates partial shuffle for 5 cards
  for (let i = 0; i < 5; i++) {
    const j = i + rng.nextInt(deck.length - i);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return {
    dealer: deck[0],
    choices: [deck[1], deck[2], deck[3], deck[4]],
  };
}
