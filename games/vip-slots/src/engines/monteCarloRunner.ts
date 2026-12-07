import {
  AZTEC_LINE_BET_OPTIONS,
  AZTEC_LINES_COUNT,
  evaluateDiamondCellSelection,
  generateDiamondRow,
  generatePyramidOptions,
  spinAztecReels,
  spinBonusMultiplierDrum,
} from './aztecGoldEngine.ts';
import {
  generateMonkeyRopes,
  generateSuperBonusTablets,
  MONKEY_HELMET_MIN_TOTAL_BET,
  MONKEY_LINE_BET_OPTIONS,
  MONKEY_LINES_COUNT,
  spinMonkeyReels,
} from './crazyMonkeyEngine.ts';
import {
  contributeAndEvaluateJackpot,
  createInitialJackpotState,
  type JackpotTier,
} from './jackpotEngine.ts';
import { SeededFastRng, type RngProvider } from './rng.ts';

export interface SimulationConfig {
  spins: number;
  monkeyLineBet?: number;
  monkeyLines?: number;
  aztecLineBet?: number;
  aztecLines?: number;
  seed?: number;
}

export interface MonkeySimulationStats {
  spins: number;
  totalBetPerSpin: number;
  helmetActive: boolean;
  totalStaked: number;
  baseHits: number;
  baseHitPercent: number;
  bonusTriggers: number;
  bonusTriggerPercent: number;
  superBonusTriggers: number;
  superBonusFromSpinsPercent: number;
  superBonusFromBonusesPercent: number;
  superTreasureHits: number;
  superSkullHits: number;
  avgBonusWinCredits: number;
  avgBonusWinMult: number;
  avgSuperBonusOnlyMult: number;
  rtpPercent: number;
  baseRtpPercent: number;
  bonusRtpPercent: number;
  jackpots: Record<JackpotTier, { hits: number; percent: number }>;
}

export interface AztecSimulationStats {
  spins: number;
  totalBetPerSpin: number;
  totalStaked: number;
  baseHits: number;
  baseHitPercent: number;
  scatterFreeSpinsTriggers: number;
  scatterTriggerPercent: number;
  pyramidBonusTriggers: number;
  pyramidBonusPercent: number;
  diamondSuperTriggers: number;
  diamondFromSpinsPercent: number;
  diamondFromPyramidPercent: number;
  shamanTriggers: number;
  dragonTopHits: number;
  cobraStops: number;
  avgPyramidBonusWinCredits: number;
  avgPyramidBonusMult: number;
  avgDiamondExtraMult: number;
  rtpPercent: number;
  baseRtpPercent: number;
  bonusRtpPercent: number;
  jackpots: Record<JackpotTier, { hits: number; percent: number }>;
}

export interface FullMonteCarloReport {
  generatedAt: string;
  durationMs: number;
  rngSource: 'server-csprng-seeded-batch' | 'client-fast-prng';
  disclaimerUk: string;
  crazyMonkey: MonkeySimulationStats;
  aztecGold: AztecSimulationStats;
}

export function runMonteCarloVerification(
  config: SimulationConfig,
  customRng?: RngProvider,
  rngSource: 'server-csprng-seeded-batch' | 'client-fast-prng' = 'client-fast-prng'
): FullMonteCarloReport {
  const t0 = Date.now();
  const spins = Math.max(100, Math.min(500_000, Math.floor(config.spins)));
  const rng = customRng ?? new SeededFastRng(config.seed ?? ((Date.now() & 0xffffffff) >>> 0));

  // ==================== CRAZY MONKEY ====================
  const cmLineBet =
    config.monkeyLineBet && config.monkeyLineBet > 0
      ? config.monkeyLineBet
      : MONKEY_LINE_BET_OPTIONS[0]; // 1 ₴
  const cmLines =
    config.monkeyLines && config.monkeyLines >= 1 && config.monkeyLines <= MONKEY_LINES_COUNT
      ? config.monkeyLines
      : MONKEY_LINES_COUNT; // 9
  const cmTotalBet = Math.round(cmLineBet * cmLines * 100) / 100;
  const cmHelmet = cmTotalBet >= MONKEY_HELMET_MIN_TOTAL_BET;

  let cmBaseWins = 0;
  let cmBonusWins = 0;
  let cmBaseHits = 0;
  let cmBonusTriggers = 0;
  let cmSuperTriggers = 0;
  let cmSuperTreasures = 0;
  let cmSuperSkulls = 0;
  let cmSuperExtraMultSum = 0;
  let cmJpState = createInitialJackpotState();
  const cmJpHits: Record<JackpotTier, number> = { mini: 0, minor: 0, major: 0, grand: 0 };

  for (let i = 0; i < spins; i++) {
    const res = spinMonkeyReels(cmLineBet, rng, cmLines);
    cmBaseWins += res.totalWin;
    if (res.totalWin > 0) cmBaseHits++;

    if (res.bonusTriggered) {
      cmBonusTriggers++;
      const ropes = generateMonkeyRopes(rng);
      let helmetLeft = cmHelmet;
      let clearedAll = true;
      let bonusMult = 0;

      for (let rIdx = 0; rIdx < 5; rIdx++) {
        const outcome = ropes[rIdx];
        if (outcome.type === 'bananas') {
          bonusMult += outcome.multiplier;
        } else if (helmetLeft) {
          helmetLeft = false;
        } else {
          clearedAll = false;
          break;
        }
      }

      if (clearedAll) {
        cmSuperTriggers++;
        const { tablets } = generateSuperBonusTablets(rng);
        const picked = tablets[rng.nextInt(2)];
        if (picked.outcome === 'treasure') {
          cmSuperTreasures++;
          cmSuperExtraMultSum += picked.multiplier;
          bonusMult += picked.multiplier;
        } else {
          cmSuperSkulls++;
        }
      }

      cmBonusWins += bonusMult * cmTotalBet;
    }

    const jp = contributeAndEvaluateJackpot(cmJpState, {
      gameId: 'crazy_monkey',
      roundId: `MC-CM-${i}`,
      totalBet: cmTotalBet,
      rng,
    });
    cmJpState = jp.nextState;
    if (jp.winEvent) {
      cmJpHits[jp.winEvent.tier]++;
    }
  }

  const cmTotalStaked = cmTotalBet * spins;

  // ==================== AZTEC GOLD ====================
  const azLineBet =
    config.aztecLineBet && config.aztecLineBet > 0
      ? config.aztecLineBet
      : AZTEC_LINE_BET_OPTIONS[0]; // 1 ₴
  const azLines =
    config.aztecLines && config.aztecLines >= 1 && config.aztecLines <= AZTEC_LINES_COUNT
      ? config.aztecLines
      : AZTEC_LINES_COUNT; // 21
  const azTotalBet = Math.round(azLineBet * azLines * 100) / 100;

  let azBaseWins = 0;
  let azBonusWins = 0;
  let azPyramidOnlyWins = 0;
  let azBaseHits = 0;
  let azScatterTriggers = 0;
  let azPyramidTriggers = 0;
  let azDiamondTriggers = 0;
  let azShamanHits = 0;
  let azDragonHits = 0;
  let azCobraStops = 0;
  let azDiamondExtraMultSum = 0;
  let azJpState = createInitialJackpotState();
  const azJpHits: Record<JackpotTier, number> = { mini: 0, minor: 0, major: 0, grand: 0 };

  for (let i = 0; i < spins; i++) {
    const res = spinAztecReels(azLineBet, 1, rng, azLines);
    azBaseWins += res.totalWin;
    if (res.totalWin > 0) azBaseHits++;

    if (res.freeSpinsAwarded > 0) {
      azScatterTriggers++;
      const drumMult = spinBonusMultiplierDrum(rng);
      for (let f = 0; f < res.freeSpinsAwarded; f++) {
        const fsRes = spinAztecReels(azLineBet, drumMult, rng, azLines);
        azBonusWins += fsRes.totalWin;
      }
    }

    if (res.bonusTriggered) {
      azPyramidTriggers++;
      const pyramids = generatePyramidOptions(rng);
      let unlockedDiamond = false;
      let pyrMult = 0;
      for (let attempt = 0; attempt < 3; attempt++) {
        const chosen = pyramids[attempt];
        pyrMult = chosen.multiplier;
        if (chosen.unlocksDiamondChamber) {
          unlockedDiamond = true;
          break;
        }
      }

      let roundPyrBonus = pyrMult * azTotalBet;

      if (unlockedDiamond) {
        azDiamondTriggers++;
        let diamondMult = 0;
        for (let lvl = 0; lvl < 5; lvl++) {
          const row = generateDiamondRow(lvl, rng);
          const pickIdx = rng.nextInt(5);
          const evalPick = evaluateDiamondCellSelection(row, pickIdx);
          if (evalPick.isCobra) {
            azCobraStops++;
            break;
          }
          if (evalPick.isShaman) azShamanHits++;
          if (evalPick.outcome.type === 'dragon') azDragonHits++;
          diamondMult += evalPick.awardedMultiplier;
        }
        azDiamondExtraMultSum += diamondMult;
        roundPyrBonus += diamondMult * azTotalBet;
      }

      azPyramidOnlyWins += roundPyrBonus;
      azBonusWins += roundPyrBonus;
    }

    const jp = contributeAndEvaluateJackpot(azJpState, {
      gameId: 'aztec_gold',
      roundId: `MC-AZ-${i}`,
      totalBet: azTotalBet,
      rng,
    });
    azJpState = jp.nextState;
    if (jp.winEvent) {
      azJpHits[jp.winEvent.tier]++;
    }
  }

  const azTotalStaked = azTotalBet * spins;

  return {
    generatedAt: new Date().toISOString(),
    durationMs: Date.now() - t0,
    rngSource,
    disclaimerUk:
      'Це емпірична вибірка Monte Carlo без списання чи нарахування коштів у гаманець. Спостережувані частоти залежать від кількості спінів і наближаються до теоретичних при великих вибірках.',
    crazyMonkey: {
      spins,
      totalBetPerSpin: cmTotalBet,
      helmetActive: cmHelmet,
      totalStaked: cmTotalStaked,
      baseHits: cmBaseHits,
      baseHitPercent: roundPct(cmBaseHits, spins),
      bonusTriggers: cmBonusTriggers,
      bonusTriggerPercent: roundPct(cmBonusTriggers, spins),
      superBonusTriggers: cmSuperTriggers,
      superBonusFromSpinsPercent: roundPct(cmSuperTriggers, spins),
      superBonusFromBonusesPercent: roundPct(cmSuperTriggers, Math.max(1, cmBonusTriggers)),
      superTreasureHits: cmSuperTreasures,
      superSkullHits: cmSuperSkulls,
      avgBonusWinCredits:
        cmBonusTriggers > 0 ? Math.round((cmBonusWins / cmBonusTriggers) * 100) / 100 : 0,
      avgBonusWinMult:
        cmBonusTriggers > 0
          ? Math.round((cmBonusWins / (cmBonusTriggers * cmTotalBet)) * 100) / 100
          : 0,
      avgSuperBonusOnlyMult:
        cmSuperTriggers > 0
          ? Math.round((cmSuperExtraMultSum / cmSuperTriggers) * 100) / 100
          : 0,
      rtpPercent: roundPct(cmBaseWins + cmBonusWins, cmTotalStaked),
      baseRtpPercent: roundPct(cmBaseWins, cmTotalStaked),
      bonusRtpPercent: roundPct(cmBonusWins, cmTotalStaked),
      jackpots: {
        mini: { hits: cmJpHits.mini, percent: roundPct(cmJpHits.mini, spins, 4) },
        minor: { hits: cmJpHits.minor, percent: roundPct(cmJpHits.minor, spins, 4) },
        major: { hits: cmJpHits.major, percent: roundPct(cmJpHits.major, spins, 4) },
        grand: { hits: cmJpHits.grand, percent: roundPct(cmJpHits.grand, spins, 4) },
      },
    },
    aztecGold: {
      spins,
      totalBetPerSpin: azTotalBet,
      totalStaked: azTotalStaked,
      baseHits: azBaseHits,
      baseHitPercent: roundPct(azBaseHits, spins),
      scatterFreeSpinsTriggers: azScatterTriggers,
      scatterTriggerPercent: roundPct(azScatterTriggers, spins),
      pyramidBonusTriggers: azPyramidTriggers,
      pyramidBonusPercent: roundPct(azPyramidTriggers, spins),
      diamondSuperTriggers: azDiamondTriggers,
      diamondFromSpinsPercent: roundPct(azDiamondTriggers, spins),
      diamondFromPyramidPercent: roundPct(azDiamondTriggers, Math.max(1, azPyramidTriggers)),
      shamanTriggers: azShamanHits,
      dragonTopHits: azDragonHits,
      cobraStops: azCobraStops,
      avgPyramidBonusWinCredits:
        azPyramidTriggers > 0
          ? Math.round((azPyramidOnlyWins / azPyramidTriggers) * 100) / 100
          : 0,
      avgPyramidBonusMult:
        azPyramidTriggers > 0
          ? Math.round((azPyramidOnlyWins / (azPyramidTriggers * azTotalBet)) * 100) / 100
          : 0,
      avgDiamondExtraMult:
        azDiamondTriggers > 0
          ? Math.round((azDiamondExtraMultSum / azDiamondTriggers) * 100) / 100
          : 0,
      rtpPercent: roundPct(azBaseWins + azBonusWins, azTotalStaked),
      baseRtpPercent: roundPct(azBaseWins, azTotalStaked),
      bonusRtpPercent: roundPct(azBonusWins, azTotalStaked),
      jackpots: {
        mini: { hits: azJpHits.mini, percent: roundPct(azJpHits.mini, spins, 4) },
        minor: { hits: azJpHits.minor, percent: roundPct(azJpHits.minor, spins, 4) },
        major: { hits: azJpHits.major, percent: roundPct(azJpHits.major, spins, 4) },
        grand: { hits: azJpHits.grand, percent: roundPct(azJpHits.grand, spins, 4) },
      },
    },
  };
}

function roundPct(num: number, den: number, decimals = 2): number {
  if (den <= 0) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((num / den) * 100 * factor) / factor;
}
