import type { LineWin, SpinEvaluation } from '../types/slot';
import { defaultRng, type RngProvider } from './rng.ts';

export type AztecSymbolId =
  | 'dragon'
  | 'mask'
  | 'puma'
  | 'eagle'
  | 'llama'
  | 'corn'
  | 'tomato'
  | 'frog'
  | 'wild'
  | 'scatter'
  | 'bonus';

export interface AztecSymbolMeta {
  id: AztecSymbolId;
  nameUk: string;
  payouts: { 2?: number; 3: number; 4: number; 5: number }; // Multipliers of lineBet (or totalBet for scatter)
  isWild?: boolean;
  isScatter?: boolean;
  isBonus?: boolean;
}

export const AZTEC_SYMBOLS: Record<AztecSymbolId, AztecSymbolMeta> = {
  dragon: {
    id: 'dragon',
    nameUk: 'Золотий Дракон',
    payouts: { 2: 3, 3: 39, 4: 185, 5: 820 },
  },
  mask: {
    id: 'mask',
    nameUk: 'Маска Вождя',
    payouts: { 3: 29, 4: 125, 5: 460 },
  },
  puma: {
    id: 'puma',
    nameUk: 'Ягуар',
    payouts: { 3: 21, 4: 82, 5: 330 },
  },
  eagle: {
    id: 'eagle',
    nameUk: 'Золотий Орел',
    payouts: { 3: 17, 4: 62, 5: 230 },
  },
  llama: {
    id: 'llama',
    nameUk: 'Священна Лама',
    payouts: { 3: 13, 4: 42, 5: 160 },
  },
  corn: {
    id: 'corn',
    nameUk: 'Кукурудза Сонця',
    payouts: { 3: 7, 4: 26, 5: 105 },
  },
  tomato: {
    id: 'tomato',
    nameUk: 'Плід Джунглів',
    payouts: { 3: 5, 4: 19, 5: 80 },
  },
  frog: {
    id: 'frog',
    nameUk: 'Нефритова Жаба',
    payouts: { 3: 4, 4: 16, 5: 65 },
  },
  wild: {
    id: 'wild',
    nameUk: 'Золотий Ідол (Wild ×2)',
    payouts: { 3: 0, 4: 0, 5: 0 },
    isWild: true,
  },
  scatter: {
    id: 'scatter',
    nameUk: 'Вогняний Птах (Scatter)',
    payouts: { 2: 1, 3: 2, 4: 10, 5: 50 }, // Multipliers of totalBet; 2+ symbols also award free spins
    isScatter: true,
  },
  bonus: {
    id: 'bonus',
    nameUk: 'Золота Піраміда (Bonus)',
    payouts: { 3: 0, 4: 0, 5: 0 },
    isBonus: true,
  },
};

/**
 * 21 ігрова лінія для сітки 5 барабанів × 3 ряди (0 = верхній, 1 = середній, 2 = нижній).
 */
export const AZTEC_PAYLINES: readonly number[][] = [
  [1, 1, 1, 1, 1], // 1
  [0, 0, 0, 0, 0], // 2
  [2, 2, 2, 2, 2], // 3
  [0, 1, 2, 1, 0], // 4
  [2, 1, 0, 1, 2], // 5
  [0, 0, 1, 0, 0], // 6
  [2, 2, 1, 2, 2], // 7
  [1, 0, 0, 0, 1], // 8
  [1, 2, 2, 2, 1], // 9
  [0, 1, 1, 1, 0], // 10
  [2, 1, 1, 1, 2], // 11
  [1, 0, 1, 0, 1], // 12
  [1, 2, 1, 2, 1], // 13
  [0, 1, 0, 1, 0], // 14
  [2, 1, 2, 1, 2], // 15
  [0, 0, 1, 2, 2], // 16
  [2, 2, 1, 0, 0], // 17
  [1, 1, 0, 1, 1], // 18
  [1, 1, 2, 1, 1], // 19
  [0, 2, 0, 2, 0], // 20
  [2, 0, 2, 0, 2], // 21
];

/**
 * Чесні барабанні стрічки (Reel Strips) для 5 барабанів.
 * Wild розміщений на барабанах 2, 3 і 4 (індекси 1, 2, 3) з множником ×2.
 * Піраміда (bonus) і Вогняний Птах (scatter) присутні на всіх 5 барабанах.
 */
export const AZTEC_REEL_STRIPS: readonly AztecSymbolId[][] = [
  // Reel 1 (52 stops)
  [
    'frog', 'corn', 'tomato', 'llama', 'eagle', 'dragon', 'frog', 'puma',
    'corn', 'tomato', 'bonus', 'mask', 'llama', 'frog', 'eagle', 'corn',
    'scatter', 'tomato', 'puma', 'frog', 'llama', 'corn', 'mask', 'tomato',
    'eagle', 'frog', 'dragon', 'corn', 'llama', 'tomato', 'puma', 'frog',
    'corn', 'bonus', 'eagle', 'tomato', 'llama', 'frog', 'corn', 'mask',
    'tomato', 'puma', 'frog', 'eagle', 'corn', 'tomato', 'llama', 'frog',
    'puma', 'corn', 'tomato', 'eagle',
  ],
  // Reel 2 (52 stops)
  [
    'tomato', 'frog', 'corn', 'wild', 'llama', 'eagle', 'puma', 'tomato',
    'frog', 'mask', 'bonus', 'corn', 'llama', 'dragon', 'tomato', 'eagle',
    'frog', 'scatter', 'corn', 'puma', 'tomato', 'wild', 'llama', 'frog',
    'corn', 'eagle', 'tomato', 'mask', 'frog', 'llama', 'corn', 'puma',
    'tomato', 'frog', 'dragon', 'corn', 'eagle', 'tomato', 'llama', 'frog',
    'corn', 'puma', 'tomato', 'eagle', 'frog', 'llama', 'corn', 'tomato',
    'mask', 'frog', 'corn', 'llama',
  ],
  // Reel 3 (52 stops)
  [
    'corn', 'tomato', 'frog', 'eagle', 'wild', 'llama', 'puma', 'corn',
    'tomato', 'bonus', 'frog', 'mask', 'dragon', 'corn', 'llama', 'tomato',
    'eagle', 'frog', 'scatter', 'corn', 'tomato', 'wild', 'puma', 'frog',
    'llama', 'corn', 'tomato', 'mask', 'eagle', 'frog', 'corn', 'llama',
    'tomato', 'bonus', 'puma', 'frog', 'corn', 'dragon', 'tomato', 'eagle',
    'frog', 'llama', 'corn', 'tomato', 'puma', 'frog', 'corn', 'eagle',
    'tomato', 'llama', 'frog', 'corn',
  ],
  // Reel 4 (52 stops)
  [
    'frog', 'tomato', 'corn', 'llama', 'eagle', 'wild', 'puma', 'frog',
    'tomato', 'corn', 'bonus', 'mask', 'llama', 'dragon', 'tomato', 'frog',
    'corn', 'scatter', 'eagle', 'tomato', 'puma', 'wild', 'frog', 'corn',
    'llama', 'tomato', 'mask', 'frog', 'eagle', 'corn', 'tomato', 'llama',
    'frog', 'puma', 'corn', 'tomato', 'dragon', 'frog', 'eagle', 'corn',
    'llama', 'tomato', 'frog', 'puma', 'corn', 'tomato', 'eagle', 'frog',
    'llama', 'corn', 'tomato', 'mask',
  ],
  // Reel 5 (52 stops)
  [
    'tomato', 'corn', 'frog', 'llama', 'eagle', 'puma', 'mask', 'tomato',
    'corn', 'bonus', 'frog', 'dragon', 'llama', 'tomato', 'eagle', 'corn',
    'scatter', 'frog', 'puma', 'tomato', 'corn', 'llama', 'mask', 'frog',
    'eagle', 'tomato', 'corn', 'dragon', 'llama', 'frog', 'puma', 'tomato',
    'corn', 'bonus', 'eagle', 'frog', 'llama', 'tomato', 'corn', 'puma',
    'frog', 'mask', 'tomato', 'corn', 'eagle', 'llama', 'frog', 'tomato',
    'corn', 'puma', 'frog', 'eagle',
  ],
];

export const AZTEC_LINE_BET_OPTIONS = [1, 2, 5, 10, 20, 50] as const;
export const AZTEC_LINE_PRESETS = [1, 3, 5, 10, 15, 20, 21] as const;
export const AZTEC_LINES_COUNT = 21;

export function buildAztecGridFromStops(stops: number[]): AztecSymbolId[][] {
  const grid: AztecSymbolId[][] = [];
  for (let r = 0; r < 5; r++) {
    const strip = AZTEC_REEL_STRIPS[r];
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

export function evaluateAztecSpin(
  stops: number[],
  lineBet: number,
  activeMultiplier = 1,
  activeLines = AZTEC_LINES_COUNT
): SpinEvaluation {
  const linesToCheck = Math.max(1, Math.min(AZTEC_PAYLINES.length, activeLines));
  const grid = buildAztecGridFromStops(stops);
  const totalBet = Math.round(lineBet * linesToCheck * 100) / 100;
  const lineWins: LineWin[] = [];
  let totalWin = 0;

  for (let li = 0; li < linesToCheck; li++) {
    const path = AZTEC_PAYLINES[li];
    // Find base symbol on line (non-wild, non-scatter, non-bonus)
    // Wild only exists on reels 2..4, so reel 0 is always a regular/scatter/bonus symbol
    const firstSym = grid[0][path[0]];
    if (firstSym === 'scatter' || firstSym === 'bonus' || firstSym === 'wild') {
      continue;
    }

    let matchCount = 1;
    let hasWild = false;
    const positions: Array<[number, number]> = [[0, path[0]]];

    for (let r = 1; r < 5; r++) {
      const sym = grid[r][path[r]];
      if (sym === firstSym) {
        matchCount++;
        positions.push([r, path[r]]);
      } else if (sym === 'wild') {
        matchCount++;
        hasWild = true;
        positions.push([r, path[r]]);
      } else {
        break;
      }
    }

    const meta = AZTEC_SYMBOLS[firstSym];
    const baseMult =
      matchCount === 2
        ? meta.payouts[2] ?? 0
        : matchCount === 3
        ? meta.payouts[3]
        : matchCount === 4
        ? meta.payouts[4]
        : matchCount === 5
        ? meta.payouts[5]
        : 0;

    if (baseMult > 0) {
      const wildMult = hasWild ? 2 : 1;
      const payout = Math.round(baseMult * lineBet * wildMult * activeMultiplier * 100) / 100;
      totalWin += payout;
      lineWins.push({
        lineIndex: li,
        symbolId: firstSym,
        count: matchCount,
        payout,
        direction: 'ltr',
        positions,
      });
    }
  }

  // Scatter & Bonus counts anywhere on 5x3
  const scatterPositions: Array<[number, number]> = [];
  const bonusPositions: Array<[number, number]> = [];

  for (let r = 0; r < 5; r++) {
    for (let row = 0; row < 3; row++) {
      const sym = grid[r][row];
      if (sym === 'scatter') scatterPositions.push([r, row]);
      if (sym === 'bonus') bonusPositions.push([r, row]);
    }
  }

  let scatterWin: LineWin | null = null;
  let freeSpinsAwarded = 0;
  // Two or more Firebird scatters start free spins. Award counts scale clearly
  // with the number of visible scatters: 2→10, 3→15, 4→20, 5+→25.
  if (scatterPositions.length >= 2) {
    const count = Math.min(5, scatterPositions.length) as 2 | 3 | 4 | 5;
    const sMult = AZTEC_SYMBOLS.scatter.payouts[count] ?? 0;
    const sPayout = Math.round(sMult * totalBet * activeMultiplier * 100) / 100;
    totalWin += sPayout;
    scatterWin = {
      lineIndex: -1,
      symbolId: 'scatter',
      count: scatterPositions.length,
      payout: sPayout,
      direction: 'scatter',
      positions: scatterPositions,
    };
    freeSpinsAwarded = count === 2 ? 10 : count === 3 ? 15 : count === 4 ? 20 : 25;
  }

  // Three or more visible pyramid symbols anywhere on the 5×3 grid trigger the pyramid bonus.
  const bonusTriggered = bonusPositions.length >= 3;

  return {
    grid,
    stopIndices: stops,
    lineWins,
    scatterWin,
    totalWin: Math.round(totalWin * 100) / 100,
    bonusTriggered,
    bonusTriggerCount: bonusPositions.length,
    bonusPositions,
    freeSpinsAwarded,
    multiplierApplied: activeMultiplier,
  };
}

export function spinAztecReels(
  lineBet: number,
  activeMultiplier = 1,
  rng: RngProvider = defaultRng,
  activeLines = AZTEC_LINES_COUNT
): SpinEvaluation {
  const stops = AZTEC_REEL_STRIPS.map((strip) => rng.nextInt(strip.length));
  return evaluateAztecSpin(stops, lineBet, activeMultiplier, activeLines);
}

export type PyramidTier = 'wood' | 'stone' | 'bronze' | 'silver' | 'gold' | 'diamond';

export interface PyramidOption {
  id: number;
  tier: PyramidTier;
  labelUk: string;
  multiplier: number; // totalBet multiplier
  unlocksDiamondChamber: boolean;
}

export type DiamondCellType = 'gold' | 'ruby' | 'crown' | 'shaman' | 'dragon' | 'cobra';

export interface DiamondCellOutcome {
  type: DiamondCellType;
  multiplier: number;
  labelUk: string;
}

/**
 * MegaJack Aztec Gold pyramid bonus model.
 * Three attempts; six pyramid outcomes use inverse-multiplier weighting.
 * Multipliers are applied to the complete spin stake (lineBet × activeLines).
 * Reference model: slotopol/server, aztecgold/aztecpyramid.go.
 */
export function generatePyramidOptions(rng: RngProvider = defaultRng): PyramidOption[] {
  const tiers: Array<{ tier: PyramidTier; labelUk: string; multiplier: number }> = [
    { tier: 'wood', labelUk: 'Дерев’яна піраміда', multiplier: 10 },
    { tier: 'stone', labelUk: 'Кам’яна піраміда', multiplier: 12 },
    { tier: 'bronze', labelUk: 'Бронзова піраміда', multiplier: 15 },
    { tier: 'silver', labelUk: 'Срібна піраміда', multiplier: 20 },
    { tier: 'gold', labelUk: 'Золота піраміда', multiplier: 25 },
    { tier: 'diamond', labelUk: 'Алмазна піраміда', multiplier: 51 },
  ];

  // Three independent attempts. Outcomes are weighted inversely by prize multiplier,
  // matching the published MegaJack reference implementation.
  const weightTotal = tiers.reduce((sum, tier) => sum + 1 / tier.multiplier, 0);
  return Array.from({ length: 3 }, (_, id) => {
    let roll = rng.next() * weightTotal;
    let selected = tiers[tiers.length - 1];
    for (const tier of tiers) {
      roll -= 1 / tier.multiplier;
      if (roll <= 0) {
        selected = tier;
        break;
      }
    }
    return {
      id,
      tier: selected.tier,
      labelUk: selected.labelUk,
      multiplier: selected.multiplier,
      unlocksDiamondChamber: selected.tier === 'diamond',
    };
  });
}
/**
 * Генерує рядок із 5 кам'яних блоків для Алмазної Кімнати (5 рівнів знизу вгору).
 * Один випадковий блок у кожному ряду приховує змію; вона завершує бонус,
 * але вже знайдені скарби залишаються у виграші. На верхньому рівні
 * серед блоків зі скарбами може з'явитися Золотий Дракон (×390).
 */
export function generateDiamondRow(
  levelIndex: number,
  rng: RngProvider = defaultRng
): DiamondCellOutcome[] {
  const indices = [0, 1, 2, 3, 4];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  // One cobra is hidden in every row. The Shaman can reveal the whole row;
  // the 390x Golden Dragon is a single possible prize on the top row only.
  const snakeIndex = indices[0];
  const safeIndices = indices.slice(1);
  const dragonIndex =
    levelIndex === 4 && rng.next() < 0.12
      ? safeIndices[rng.nextInt(safeIndices.length)]
      : -1;
  const shamanCandidates = safeIndices.filter((idx) => idx !== dragonIndex);
  const shamanIndex =
    rng.next() < 0.1 && shamanCandidates.length > 0
      ? shamanCandidates[rng.nextInt(shamanCandidates.length)]
      : -1;
  const levelScale = 1 + levelIndex * 0.45;

  return Array.from({ length: 5 }, (_, idx) => {
    if (idx === snakeIndex) {
      return { type: 'cobra', multiplier: 0, labelUk: 'Змія (Стоп)' };
    }
    if (idx === dragonIndex) {
      return { type: 'dragon', multiplier: 390, labelUk: 'Золотий Дракон' };
    }
    if (idx === shamanIndex) {
      return { type: 'shaman', multiplier: 0, labelUk: 'Шаман Ацтеків' };
    }

    const roll = rng.next();
    if (roll < 0.34) {
      return {
        type: 'crown',
        multiplier: Math.round(18 * levelScale),
        labelUk: 'Золота Корона',
      };
    }
    if (roll < 0.68) {
      return {
        type: 'ruby',
        multiplier: Math.round(10 * levelScale),
        labelUk: 'Скарб Ацтеків',
      };
    }
    return {
      type: 'gold',
      multiplier: Math.round(5 * levelScale),
      labelUk: 'Золотий Злиток',
    };
  });
}

export function evaluateDiamondCellSelection(
  row: DiamondCellOutcome[],
  pickedIdx: number
): {
  outcome: DiamondCellOutcome;
  awardedMultiplier: number;
  revealedIndices: number[];
  isCobra: boolean;
  isShaman: boolean;
} {
  const outcome = row[pickedIdx];
  if (!outcome) {
    return {
      outcome: { type: 'cobra', multiplier: 0, labelUk: 'Змія (Стоп)' },
      awardedMultiplier: 0,
      revealedIndices: [pickedIdx],
      isCobra: true,
      isShaman: false,
    };
  }

  if (outcome.type === 'cobra') {
    return {
      outcome,
      awardedMultiplier: 0,
      revealedIndices: [pickedIdx],
      isCobra: true,
      isShaman: false,
    };
  }

  if (outcome.type === 'shaman') {
    let rowSum = 0;
    const revealedIndices: number[] = [];
    row.forEach((cell, idx) => {
      revealedIndices.push(idx);
      if (cell.type !== 'cobra') {
        rowSum += cell.multiplier;
      }
    });
    return {
      outcome,
      awardedMultiplier: rowSum,
      revealedIndices,
      isCobra: false,
      isShaman: true,
    };
  }

  return {
    outcome,
    awardedMultiplier: outcome.multiplier,
    revealedIndices: [pickedIdx],
    isCobra: false,
    isShaman: false,
  };
}

export const AZTEC_BONUS_DRUM_MULTIPLIERS = [2, 2, 3, 3, 4, 5] as const;

export function spinBonusMultiplierDrum(rng: RngProvider = defaultRng): number {
  return rng.pick(AZTEC_BONUS_DRUM_MULTIPLIERS);
}
