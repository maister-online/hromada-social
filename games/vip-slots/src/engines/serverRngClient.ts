import {
  generateDiamondRow,
  generatePyramidOptions,
  spinAztecReels,
  spinBonusMultiplierDrum,
  type DiamondCellOutcome,
  type PyramidOption,
} from './aztecGoldEngine';
import {
  dealRiskGameHand,
  generateMonkeyRopes,
  generateSuperBonusTablets,
  spinMonkeyReels,
  type PlayingCard,
  type RopeResult,
  type SuperTabletResult,
} from './crazyMonkeyEngine';
import {
  contributeAndEvaluateJackpot,
  type JackpotState,
  type JackpotTier,
  type JackpotWinEvent,
} from './jackpotEngine';
import { runMonteCarloVerification, type FullMonteCarloReport, type SimulationConfig } from './monteCarloRunner';
import type { GameId, SpinEvaluation } from '../types/slot';

async function postJson<T>(url: string, body: unknown, timeoutMs = 4000): Promise<T | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function requestSpinEvaluation(params: {
  gameId: GameId;
  lineBet: number;
  activeLines: number;
  activeMultiplier?: number;
}): Promise<{ evaluation: SpinEvaluation; rngSource: 'server-csprng' | 'browser-csprng' }> {
  const serverRes = await postJson<{ evaluation: SpinEvaluation }>('/api/rng/spin', params, 2500);
  if (serverRes?.evaluation) {
    return { evaluation: serverRes.evaluation, rngSource: 'server-csprng' };
  }
  const evaluation =
    params.gameId === 'aztec_gold'
      ? spinAztecReels(params.lineBet, params.activeMultiplier ?? 1, undefined, params.activeLines)
      : spinMonkeyReels(params.lineBet, undefined, params.activeLines);
  return { evaluation, rngSource: 'browser-csprng' };
}

export async function requestMonkeyRopes(): Promise<RopeResult[]> {
  const res = await postJson<{ ropes: RopeResult[] }>('/api/rng/bonus', { kind: 'monkey_ropes' }, 2000);
  return res?.ropes ?? generateMonkeyRopes();
}

export async function requestMonkeySuperTablets(): Promise<SuperTabletResult> {
  const res = await postJson<{ tablets: SuperTabletResult }>(
    '/api/rng/bonus',
    { kind: 'monkey_super_tablets' },
    2000
  );
  return res?.tablets ?? generateSuperBonusTablets();
}

export async function requestAztecPyramids(): Promise<PyramidOption[]> {
  const res = await postJson<{ pyramids: PyramidOption[] }>(
    '/api/rng/bonus',
    { kind: 'aztec_pyramids' },
    2000
  );
  // The classic bonus has three attempts, not a 51-tile selection board.
  // Ignore legacy server payloads with a different shape and use the weighted local model.
  return res?.pyramids?.length === 3
    ? res.pyramids.map((option, id) => ({ ...option, id }))
    : generatePyramidOptions();
}

export async function requestAztecDiamondRows(): Promise<DiamondCellOutcome[][]> {
  const res = await postJson<{ rows: DiamondCellOutcome[][] }>(
    '/api/rng/bonus',
    { kind: 'aztec_diamond_chamber' },
    2000
  );
  return res?.rows ?? Array.from({ length: 5 }, (_, lvl) => generateDiamondRow(lvl));
}

export async function requestAztecDrumMultiplier(): Promise<number> {
  const res = await postJson<{ multiplier: number }>('/api/rng/bonus', { kind: 'aztec_drum' }, 2000);
  return typeof res?.multiplier === 'number' ? res.multiplier : spinBonusMultiplierDrum();
}

export async function requestRiskHand(): Promise<{
  dealer: PlayingCard;
  choices: [PlayingCard, PlayingCard, PlayingCard, PlayingCard];
}> {
  const res = await postJson<{
    hand: { dealer: PlayingCard; choices: [PlayingCard, PlayingCard, PlayingCard, PlayingCard] };
  }>('/api/rng/bonus', { kind: 'risk_hand' }, 2000);
  return res?.hand ?? dealRiskGameHand();
}

export async function evaluateJackpotWithServer(
  current: JackpotState,
  params: { gameId: GameId; roundId: string; totalBet: number }
): Promise<{ nextState: JackpotState; winEvent: JackpotWinEvent | null }> {
  const serverEval = await postJson<{ wonTier: JackpotTier | null }>(
    '/api/rng/jackpot-eval',
    { totalBet: params.totalBet },
    2000
  );
  if (serverEval && ('wonTier' in serverEval)) {
    return contributeAndEvaluateJackpot(current, {
      ...params,
      ...(serverEval.wonTier
        ? { forcedTier: 'grand' as const }
        : { rng: { next: () => 0.99999999, nextInt: () => 0, pick: (a) => a[0] } }),
    });
  }
  return contributeAndEvaluateJackpot(current, params);
}

export async function runSimulationViaServerOrLocal(
  config: SimulationConfig
): Promise<FullMonteCarloReport> {
  // The test lab executes the exact same engine functions and probability tables as live play.
  // Only the RNG source is seeded so a test run is reproducible and cannot change player balances.
  return runMonteCarloVerification(config, undefined, 'client-fast-prng');
}
