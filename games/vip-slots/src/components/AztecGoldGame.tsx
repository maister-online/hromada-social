import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Sparkles, Zap } from 'lucide-react';
import {
  AZTEC_LINE_BET_OPTIONS,
  AZTEC_LINE_PRESETS,
  AZTEC_PAYLINES,
  AZTEC_REEL_STRIPS,
  evaluateAztecSpin,
  evaluateDiamondCellSelection,
  type DiamondCellOutcome,
  type PyramidOption,
} from '../engines/aztecGoldEngine';
import {
  requestAztecDiamondRows,
  requestAztecDrumMultiplier,
  requestAztecPyramids,
  requestRiskHand,
  requestSpinEvaluation,
} from '../engines/serverRngClient';
import { type PlayingCard } from '../engines/crazyMonkeyEngine';
import type { JackpotPools, JackpotTier } from '../engines/jackpotEngine';
import type { SpinEvaluation } from '../types/slot';
import { soundEngine } from '../audio/soundEngine';
import { SlotReelColumn } from './SlotReelColumn';
import { PaylineOverlay } from './PaylineOverlay';
import { TreasureWinOverlay } from './ParticleAtmosphere';
import { SymbolArtwork } from './SymbolArtwork';
import { AztecGoldBonusStage } from './bonus/AztecGoldBonusStage';

export type AztecBonusStage =
  | { type: 'none' }
  | {
      type: 'drum';
      freeSpinsAwarded: number;
      targetMultiplier: number;
      spinning: boolean;
      settled: boolean;
    }
  | {
      type: 'pyramid';
      roundId: string;
      totalBet: number;
      options: PyramidOption[];
      revealedIds: number[];
      attemptsLeft: number;
      currentMultiplier: number;
      finished: boolean;
      unlockedDiamond: boolean;
      credited?: boolean;
    }
  | {
      type: 'diamond';
      roundId: string;
      totalBet: number;
      baseMultiplier: number;
      level: number;
      rows: DiamondCellOutcome[][];
      pickedPerLevel: Array<number | null>;
      shamanRows: boolean[];
      accumulatedMultiplier: number;
      endedByCobra: boolean;
      finished: boolean;
      statusText: string;
      credited?: boolean;
    };

export interface AztecRiskSceneState {
  active: boolean;
  roundId: string;
  currentAmount: number;
  dealer: PlayingCard;
  choices: [PlayingCard, PlayingCard, PlayingCard, PlayingCard];
  revealedIdx: number | null;
  outcome: 'choosing' | 'won' | 'lost' | 'push';
  busy: boolean;
  /** Номер спроби подвоєння в межах одного виграшного раунду. */
  attemptNumber?: number;
}

export interface AztecSavedState {
  stops: number[];
  lineBetIdx: number;
  activeLines: number;
  lastWin: number;
  riskableWin: number;
  riskRoundId: string | null;
  freeSpinsLeft: number;
  freeSpinMultiplier: number;
  isFastSpin: boolean;
  bonusStage?: AztecBonusStage;
  riskScene?: AztecRiskSceneState | null;
}

interface AztecGoldGameProps {
  balance: number;
  savedState: AztecSavedState;
  jackpotPools: JackpotPools;
  highlightedJackpotTier?: JackpotTier | null;
  isSandboxMode?: boolean;
  onExitSandbox?: () => void;
  onUpdateState: (next: AztecSavedState | ((prev: AztecSavedState) => AztecSavedState)) => void;
  onDebitStake: (roundId: string, amount: number, desc: string) => Promise<string>;
  onCreditWin: (roundId: string, amount: number, desc: string, idempotencyKey?: string) => Promise<void>;
  onRefundError: (roundId: string, debitId: string, amount: number, reason: string) => Promise<void>;
  onJackpotRoll: (roundId: string, totalBet: number) => Promise<void>;
  onOpenJackpotRules: () => void;
  onOpenPaytable: (lineBet: number, activeLines: number) => void;
  onOpenHelp: () => void;
  onOpenHistory: () => void;
  onBackToLobby: () => void;
  onBonusModeChange: (inBonus: boolean) => void;
  onSpinningChange: (spinning: boolean) => void;
}

// Colored line markers matching classic Mega Jack Aztec Gold left & right strips
const AZTEC_LEFT_MARKERS = [
  { num: 4, bg: 'bg-emerald-600' },
  { num: 6, bg: 'bg-green-500' },
  { num: 2, bg: 'bg-emerald-700' },
  { num: 9, bg: 'bg-blue-700' },
  { num: 1, bg: 'bg-sky-600' },
  { num: 8, bg: 'bg-blue-800' },
  { num: 3, bg: 'bg-fuchsia-600' },
  { num: 7, bg: 'bg-red-600' },
  { num: 5, bg: 'bg-rose-700' },
  { num: 19, bg: 'bg-rose-400' },
];

const AZTEC_RIGHT_MARKERS = [
  { num: 21, bg: 'bg-amber-200 text-stone-900' },
  { num: 10, bg: 'bg-yellow-400 text-stone-900' },
  { num: 14, bg: 'bg-fuchsia-500' },
  { num: 16, bg: 'bg-pink-300 text-stone-900' },
  { num: 12, bg: 'bg-green-500' },
  { num: 18, bg: 'bg-teal-400 text-stone-900' },
  { num: 13, bg: 'bg-cyan-400 text-stone-900' },
  { num: 17, bg: 'bg-teal-600' },
  { num: 15, bg: 'bg-sky-400 text-stone-900' },
  { num: 11, bg: 'bg-orange-500' },
  { num: 20, bg: 'bg-yellow-300 text-stone-900' },
];

export const AztecGoldGame: React.FC<AztecGoldGameProps> = ({
  balance,
  savedState,
  jackpotPools,
  highlightedJackpotTier = null,
  isSandboxMode = false,
  onExitSandbox,
  onUpdateState,
  onDebitStake,
  onCreditWin,
  onRefundError,
  onJackpotRoll,
  onOpenJackpotRules,
  onOpenPaytable,
  onOpenHelp,
  onOpenHistory,
  onBackToLobby,
  onBonusModeChange,
  onSpinningChange,
}) => {
  const [spinId, setSpinId] = useState(0);
  const [slamStopSignal, setSlamStopSignal] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [evaluation, setEvaluation] = useState<SpinEvaluation | null>(null);
  const [showWinDetails, setShowWinDetails] = useState(false);
  const [bigWinOverlay, setBigWinOverlay] = useState<{ amount: number; mult: number; title?: string } | null>(
    null
  );
  const [matrixMessage, setMatrixMessage] = useState<string>(`ПІРАМІДИ · ${savedState.activeLines ?? 21} ЛІНІЙ`);
  const [bonusStage, setBonusStage] = useState<AztecBonusStage>(() => {
    const b = savedState.bonusStage;
    if (!b || b.type === 'none') return { type: 'none' };
    if (b.type === 'drum' && b.spinning) {
      return { ...b, spinning: false, settled: true };
    }
    return b;
  });
  const [riskScene, setRiskScene] = useState<AztecRiskSceneState | null>(() =>
    savedState.riskScene?.active ? { ...savedState.riskScene, busy: false } : null
  );
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const onUpdateStateRef = useRef(onUpdateState);
  onUpdateStateRef.current = onUpdateState;
  const collectedBonusRoundsRef = useRef<Set<string>>(new Set());

  // Sync active bonus & risk scenes to savedState without triggering infinite object-identity loops
  useEffect(() => {
    const prevBonus = savedState.bonusStage;
    const prevIsNone = !prevBonus || prevBonus.type === 'none';
    const nextIsNone = bonusStage.type === 'none';
    const bonusChanged = prevIsNone && nextIsNone ? false : prevBonus !== bonusStage;

    const nextRisk = riskScene?.active ? riskScene : null;
    const prevRisk = savedState.riskScene ?? null;
    const riskChanged = prevRisk !== nextRisk;

    if (bonusChanged || riskChanged) {
      onUpdateStateRef.current((prev) => ({
        ...prev,
        bonusStage: nextIsNone ? { type: 'none' } : bonusStage,
        riskScene: nextRisk,
      }));
    }
  }, [bonusStage, riskScene, savedState.bonusStage, savedState.riskScene]);

  const settledReelsRef = useRef<Set<number>>(new Set());
  const pendingEvalRef = useRef<{
    evalResult: SpinEvaluation;
    roundId: string;
    totalBet: number;
    activeLines: number;
    wasFreeSpin: boolean;
    remainingFreeSpinsBeforeAward: number;
  } | null>(null);

  const activeLines = savedState.activeLines ?? 21;
  const lineBet = AZTEC_LINE_BET_OPTIONS[savedState.lineBetIdx] ?? 1;
  const totalBet = Math.round(lineBet * activeLines * 100) / 100;

  useEffect(() => {
    onBonusModeChange(bonusStage.type !== 'none');
  }, [bonusStage.type, onBonusModeChange]);

  useEffect(() => {
    onSpinningChange(isSpinning || bonusStage.type !== 'none' || Boolean(riskScene?.active));
  }, [isSpinning, bonusStage.type, riskScene?.active, onSpinningChange]);

  const winningByReel = useMemo(() => {
    const sets: Array<Set<number>> = [new Set(), new Set(), new Set(), new Set(), new Set()];
    if (!showWinDetails || !evaluation) return sets;
    for (const lw of evaluation.lineWins) {
      for (const [r, row] of lw.positions) {
        sets[r]?.add(row);
      }
    }
    if (evaluation.scatterWin) {
      for (const [r, row] of evaluation.scatterWin.positions) {
        sets[r]?.add(row);
      }
    }
    return sets;
  }, [showWinDetails, evaluation]);

  const winningLineNumbers = useMemo(() => {
    const s = new Set<number>();
    if (!showWinDetails || !evaluation) return s;
    for (const lw of evaluation.lineWins) s.add(lw.lineIndex + 1);
    return s;
  }, [showWinDetails, evaluation]);

  const bonusByReel = useMemo(() => {
    const sets: Array<Set<number>> = [new Set(), new Set(), new Set(), new Set(), new Set()];
    if (!showWinDetails || !evaluation || !evaluation.bonusTriggered) return sets;
    for (const [r, row] of evaluation.bonusPositions) {
      sets[r]?.add(row);
    }
    return sets;
  }, [showWinDetails, evaluation]);

  const anticipationDelays = useMemo(() => {
    if (!evaluation || savedState.isFastSpin) return [0, 0, 0, 0, 0];
    let bonusFirst3 = 0;
    let scatterFirst3 = 0;
    for (let r = 0; r < 3; r++) {
      for (let row = 0; row < 3; row++) {
        if (evaluation.grid[r][row] === 'bonus') bonusFirst3++;
        if (evaluation.grid[r][row] === 'scatter') scatterFirst3++;
      }
    }
    const hasTension = bonusFirst3 >= 2 || scatterFirst3 >= 2;
    return hasTension ? [0, 0, 0, 620, 1150] : [0, 0, 0, 0, 0];
  }, [evaluation, savedState.isFastSpin]);

  const handleSpinOrSkip = useCallback(async () => {
    if (bonusStage.type !== 'none' || riskScene?.active) return;
    soundEngine.unlock();

    if (isSpinning) {
      soundEngine.playUiClick();
      setSlamStopSignal((s) => s + 1);
      return;
    }

    setErrorBanner(null);
    const isFree = savedState.freeSpinsLeft > 0;
    if (!isFree && balance < totalBet) {
      setAutoplay(false);
      setErrorBanner('Недостатньо коштів. Зменшіть ставку або поповніть демо-баланс.');
      return;
    }

    const roundId = `AZ-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;
    let debitTxId: string | null = null;

    try {
      if (!isFree) {
        debitTxId = await onDebitStake(
          roundId,
          totalBet,
          `Піраміди · Ставка ${totalBet} (${activeLines} лін.)`
        );
      }

      const activeMult = isFree ? savedState.freeSpinMultiplier : 1;
      const { evaluation: result } = await requestSpinEvaluation({
        gameId: 'aztec_gold',
        lineBet,
        activeLines,
        activeMultiplier: activeMult,
      });
      const verified = evaluateAztecSpin(result.stopIndices, lineBet, activeMult, activeLines);
      const remainingAfterDebit = isFree ? Math.max(0, savedState.freeSpinsLeft - 1) : 0;

      settledReelsRef.current = new Set();
      pendingEvalRef.current = {
        evalResult: verified,
        roundId,
        totalBet,
        activeLines,
        wasFreeSpin: isFree,
        remainingFreeSpinsBeforeAward: remainingAfterDebit,
      };

      setShowWinDetails(false);
      setEvaluation(verified);
      setIsSpinning(true);
      setMatrixMessage(isFree ? `ФРІСПІН ×${activeMult}` : `ОБЕРТАННЯ · ${activeLines} ЛІНІЙ`);
      onUpdateState({
        ...savedState,
        stops: verified.stopIndices,
        lastWin: 0,
        riskableWin: 0,
        riskRoundId: null,
        freeSpinsLeft: remainingAfterDebit,
      });
      setSpinId((id) => id + 1);
      soundEngine.playStartButton();
      soundEngine.playSpinStart('aztec');
    } catch (err) {
      setAutoplay(false);
      if (debitTxId) {
        await onRefundError(
          roundId,
          debitTxId,
          totalBet,
          err instanceof Error ? err.message : 'Технічний збій спіну'
        );
      }
      setErrorBanner(err instanceof Error ? err.message : 'Помилка запуску спіну');
      setIsSpinning(false);
    }
  }, [
    isSpinning,
    bonusStage.type,
    riskScene?.active,
    savedState,
    balance,
    totalBet,
    activeLines,
    lineBet,
    onDebitStake,
    onRefundError,
    onUpdateState,
  ]);

  // Autoplay loop
  useEffect(() => {
    if (!autoplay || isSpinning || bonusStage.type !== 'none' || riskScene?.active) return;
    const t = window.setTimeout(() => {
      handleSpinOrSkip();
    }, 650);
    return () => window.clearTimeout(t);
  }, [autoplay, isSpinning, bonusStage.type, riskScene?.active, handleSpinOrSkip]);

  const handleReelStopped = useCallback(
    async (reelIndex: number) => {
      const pending = pendingEvalRef.current;
      if (!pending) return;

      const col = pending.evalResult.grid[reelIndex];
      const hasSpecial = col.includes('bonus') || col.includes('scatter');
      soundEngine.playReelStop(reelIndex, 'aztec', hasSpecial);

      settledReelsRef.current.add(reelIndex);
      if (settledReelsRef.current.size < 5) return;

      setIsSpinning(false);
      setShowWinDetails(true);
      const {
        evalResult,
        roundId,
        totalBet: roundStake,
        wasFreeSpin,
        remainingFreeSpinsBeforeAward,
      } = pending;
      pendingEvalRef.current = null;

      // Jackpot is evaluated once after the paid spin settles; free spins do not add a stake.
      if (!wasFreeSpin) {
        try {
          await onJackpotRoll(roundId, roundStake);
        } catch {
          setErrorBanner('Не вдалося обробити джекпот. Основний результат спіну збережено.');
        }
      }

      const nextFreeSpins = remainingFreeSpinsBeforeAward + evalResult.freeSpinsAwarded;

      if (evalResult.totalWin > 0) {
        await onCreditWin(
          roundId,
          evalResult.totalWin,
          `Піраміди · Виграш (${evalResult.lineWins.length} лін.${
            evalResult.scatterWin ? ' + Скатер' : ''
          })`,
          `credit-spin-${roundId}`
        );
        const mult = evalResult.totalWin / Math.max(1, roundStake);
        soundEngine.playWin(mult >= 12, 'aztec');
        setMatrixMessage(`ВИГРАШ ${evalResult.totalWin.toLocaleString('uk-UA')} (${evalResult.lineWins.length} ЛІНІЙ)`);
        const canRiskNow =
          nextFreeSpins === 0 && !evalResult.bonusTriggered && evalResult.freeSpinsAwarded === 0;
        onUpdateState((prev) => ({
          ...prev,
          stops: evalResult.stopIndices,
          lastWin: evalResult.totalWin,
          riskableWin: canRiskNow ? evalResult.totalWin : 0,
          riskRoundId: canRiskNow ? roundId : null,
          freeSpinsLeft: nextFreeSpins,
        }));

        const dragonJackpot = evalResult.lineWins.some((lineWin) => lineWin.symbolId === 'dragon' && lineWin.count === 5);
        if ((mult >= 12 || dragonJackpot) && !evalResult.bonusTriggered && evalResult.freeSpinsAwarded === 0) {
          setBigWinOverlay({ amount: evalResult.totalWin, mult, title: dragonJackpot ? 'ДЖЕКПОТ!' : undefined });
        }
      } else {
        setMatrixMessage(nextFreeSpins > 0 ? `ФРІСПІНИ: ${nextFreeSpins}` : 'УДАЧІ · НАТИСНІТЬ СТАРТ');
      }

if (evalResult.freeSpinsAwarded > 0) {
        setAutoplay(false);
        soundEngine.playBonusTrigger('aztec');
        const drumMult = await requestAztecDrumMultiplier();
        setBonusStage({
          type: 'drum',
          freeSpinsAwarded: evalResult.freeSpinsAwarded,
          targetMultiplier: drumMult,
          spinning: true,
          settled: false,
        });
        window.setTimeout(() => {
          soundEngine.playDrumStop(drumMult);
          setBonusStage((prev) =>
            prev.type === 'drum' ? { ...prev, spinning: false, settled: true } : prev
          );
          onUpdateState((prev) => ({
            ...prev,
            stops: evalResult.stopIndices,
            lastWin: evalResult.totalWin,
            riskableWin: 0,
            riskRoundId: null,
            freeSpinsLeft: nextFreeSpins,
            freeSpinMultiplier: drumMult,
          }));
        }, 1700);
        return;
      }

      if (evalResult.bonusTriggered) {
        setAutoplay(false);
        soundEngine.playBonusTrigger('aztec');
        const options = await requestAztecPyramids();
        setBonusStage({
          type: 'pyramid',
          roundId,
          totalBet: roundStake,
          options,
          revealedIds: [],
          attemptsLeft: 3,
          currentMultiplier: 0,
          finished: false,
          unlockedDiamond: false,
          credited: false,
        });
      }
    },
    [onCreditWin, onJackpotRoll, onUpdateState]
  );

  // Step active lines via ЛІНІЯ - / ЛІНІЇ +
  const stepLines = useCallback(
    (delta: number) => {
      if (isSpinning || bonusStage.type !== 'none' || riskScene?.active || savedState.freeSpinsLeft > 0) return;
      soundEngine.playUiClick();
      const curIdx = AZTEC_LINE_PRESETS.indexOf(activeLines as (typeof AZTEC_LINE_PRESETS)[number]);
      const safeIdx = curIdx === -1 ? AZTEC_LINE_PRESETS.length - 1 : curIdx;
      const nextIdx = Math.max(0, Math.min(AZTEC_LINE_PRESETS.length - 1, safeIdx + delta));
      const nextLines = AZTEC_LINE_PRESETS[nextIdx];
      setMatrixMessage(`ОБРАНО ЛІНІЙ: ${nextLines}`);
      onUpdateState({ ...savedState, activeLines: nextLines });
    },
    [isSpinning, bonusStage.type, riskScene?.active, savedState, activeLines, onUpdateState]
  );

  const handleOpenDouble = useCallback(async () => {
    if (
      savedState.riskableWin <= 0 ||
      !savedState.riskRoundId ||
      isSpinning ||
      bonusStage.type !== 'none' ||
      savedState.freeSpinsLeft > 0
    ) {
      return;
    }
    setAutoplay(false);
    soundEngine.playDoubleButton();
    soundEngine.playCardFlip();
    const hand = await requestRiskHand();
    setRiskScene({
      active: true,
      roundId: savedState.riskRoundId,
      currentAmount: savedState.riskableWin,
      dealer: hand.dealer,
      choices: hand.choices,
      revealedIdx: null,
      outcome: 'choosing',
      busy: false,
      attemptNumber: 0,
    });
  }, [savedState, isSpinning, bonusStage.type]);

  const handleTakeWin = useCallback(() => {
    if (savedState.riskableWin <= 0 || isSpinning) return;
    soundEngine.playWin(false, 'aztec');
    setMatrixMessage(`ЗАБРАНО ${savedState.riskableWin.toLocaleString('uk-UA')} ГРН`);
    onUpdateState((prev) => ({ ...prev, riskableWin: 0, riskRoundId: null }));
  }, [savedState.riskableWin, isSpinning, onUpdateState]);

  const handleRepeatDouble = useCallback(async () => {
    if (!riskScene || riskScene.busy || (riskScene.outcome !== 'won' && riskScene.outcome !== 'push')) return;
    soundEngine.playDoubleButton();
    soundEngine.playCardFlip();
    const hand = await requestRiskHand();
    setRiskScene({
      ...riskScene,
      dealer: hand.dealer,
      choices: hand.choices,
      revealedIdx: null,
      outcome: 'choosing',
      busy: false,
      attemptNumber: (riskScene.attemptNumber ?? 0) + 1,
    });
  }, [riskScene]);

  const handleTakeRiskWin = useCallback(() => {
    if (!riskScene || riskScene.busy || riskScene.outcome === 'lost') return;
    const amount = riskScene.currentAmount;
    soundEngine.playWin(false, 'aztec');
    setMatrixMessage(`ЗАБРАНО ${amount.toLocaleString('uk-UA')} ГРН`);
    onUpdateState((prev) => ({
      ...prev,
      lastWin: amount,
      riskableWin: 0,
      riskRoundId: null,
      riskScene: null,
    }));
    setRiskScene(null);
  }, [riskScene, onUpdateState]);

  const handlePickRiskCard = async (idx: number) => {
    if (!riskScene || riskScene.outcome !== 'choosing' || riskScene.busy) return;
    soundEngine.playCardFlip();
    const picked = riskScene.choices[idx];
    const dealer = riskScene.dealer;

    if (picked.rank > dealer.rank) {
      setRiskScene({ ...riskScene, revealedIdx: idx, busy: true });
      await onCreditWin(
        riskScene.roundId,
        riskScene.currentAmount,
        `Піраміди · Ризик-гра DOUBLE (×2)`,
        `credit-double-${riskScene.roundId}-${riskScene.attemptNumber ?? 0}`
      );
      soundEngine.playWin(false, 'aztec');
      const doubled = Math.round(riskScene.currentAmount * 2 * 100) / 100;
      // Keep the winning round open: the player may risk the doubled amount again.
      onUpdateState((prev) => ({
        ...prev,
        lastWin: doubled,
        riskableWin: doubled,
        riskRoundId: riskScene.roundId,
      }));
      setMatrixMessage(`ПОДВІЙНИЙ ВИГРАШ ${doubled.toLocaleString('uk-UA')}`);
      setRiskScene({
        ...riskScene,
        revealedIdx: idx,
        currentAmount: doubled,
        outcome: 'won',
        busy: false,
      });
    } else if (picked.rank === dealer.rank) {
      setRiskScene({ ...riskScene, revealedIdx: idx, outcome: 'push', busy: false });
    } else {
      setRiskScene({ ...riskScene, revealedIdx: idx, busy: true });
      await onDebitStake(riskScene.roundId, riskScene.currentAmount, `Піраміди · Програш у DOUBLE`);
      soundEngine.playMonkeyObstacle(false);
      onUpdateState({ ...savedState, lastWin: 0, riskableWin: 0, riskRoundId: null });
      setMatrixMessage('ПОДВОЄННЯ НЕ ВДАЛОСЯ');
      setRiskScene({
        ...riskScene,
        revealedIdx: idx,
        currentAmount: 0,
        outcome: 'lost',
        busy: false,
      });
    }
  };

  // Keyboard shortcuts (Space = Start/Skip, Up/Down = Bet, Left/Right = Lines, D = Double)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (bonusStage.type !== 'none' || riskScene?.active || bigWinOverlay) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleSpinOrSkip();
      } else if (e.code === 'ArrowUp') {
        if (!isSpinning && savedState.freeSpinsLeft === 0) {
          e.preventDefault();
          soundEngine.playUiClick();
          onUpdateState({
            ...savedState,
            lineBetIdx: Math.min(AZTEC_LINE_BET_OPTIONS.length - 1, savedState.lineBetIdx + 1),
          });
        }
      } else if (e.code === 'ArrowDown') {
        if (!isSpinning && savedState.freeSpinsLeft === 0) {
          e.preventDefault();
          soundEngine.playUiClick();
          onUpdateState({
            ...savedState,
            lineBetIdx: Math.max(0, savedState.lineBetIdx - 1),
          });
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        stepLines(1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepLines(-1);
      } else if (e.key.toLowerCase() === 'd') {
        handleOpenDouble();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    bonusStage.type,
    riskScene?.active,
    bigWinOverlay,
    handleSpinOrSkip,
    isSpinning,
    savedState,
    onUpdateState,
    stepLines,
    handleOpenDouble,
  ]);

  const handlePickPyramid = async (optId: number) => {
    if (bonusStage.type !== 'pyramid' || bonusStage.finished) return;
    if (bonusStage.revealedIds.includes(optId)) return;

    const picked = bonusStage.options[optId];
    if (!picked) return;

    const nextRevealed = [...bonusStage.revealedIds, optId];
    const nextAttempts = bonusStage.attemptsLeft - 1;
    // Each attempt replaces the previous pyramid prize; the third non-diamond
    // result is the payout. A Diamond immediately starts the chamber at ×51.
    const selectedMultiplier = picked.multiplier;
    soundEngine.playPyramidReveal(picked.unlocksDiamondChamber, optId);

    if (picked.unlocksDiamondChamber) {
      setBonusStage({
        ...bonusStage,
        revealedIds: nextRevealed,
        attemptsLeft: 0,
        currentMultiplier: selectedMultiplier,
        finished: true,
        unlockedDiamond: true,
        credited: false,
      });
      return;
    }

    const done = nextAttempts <= 0;
    setBonusStage({
      ...bonusStage,
      revealedIds: nextRevealed,
      attemptsLeft: nextAttempts,
      currentMultiplier: selectedMultiplier,
      finished: done,
      unlockedDiamond: false,
      credited: false,
    });

  };

  const handleCollectPyramidWin = async () => {
    if (bonusStage.type !== 'pyramid' || bonusStage.unlockedDiamond || bonusStage.credited) return;
    if (bonusStage.revealedIds.length === 0 || bonusStage.currentMultiplier <= 0) return;
    if (collectedBonusRoundsRef.current.has(bonusStage.roundId)) return;
    collectedBonusRoundsRef.current.add(bonusStage.roundId);

    const winAmount = Math.round(bonusStage.currentMultiplier * bonusStage.totalBet * 100) / 100;
    const roundId = bonusStage.roundId;
    const multiplier = bonusStage.currentMultiplier;

    // Lock the collect action before awaiting the wallet to prevent double credit.
    setBonusStage({ ...bonusStage, credited: true });
    await onCreditWin(
      roundId,
      winAmount,
      `Піраміди · Піраміда (×${multiplier})`,
      `credit-bonus-${roundId}`
    );
    onUpdateState((prev) => ({ ...prev, lastWin: winAmount, riskableWin: 0, riskRoundId: null }));
    setBonusStage({ type: 'none' });
  };

  const handleCollectDiamondWin = async () => {
    if (bonusStage.type !== 'diamond' || !bonusStage.finished || bonusStage.credited) return;
    if (collectedBonusRoundsRef.current.has(bonusStage.roundId)) return;
    collectedBonusRoundsRef.current.add(bonusStage.roundId);

    const totalWin = Math.round(bonusStage.accumulatedMultiplier * bonusStage.totalBet * 100) / 100;
    const roundId = bonusStage.roundId;
    const multiplier = bonusStage.accumulatedMultiplier;
    setBonusStage({ ...bonusStage, credited: true });

    try {
      if (totalWin > 0) {
        await onCreditWin(
          roundId,
          totalWin,
          `Піраміди · Алмазна Кімната (×${multiplier})`,
          `credit-bonus-${roundId}`
        );
        onUpdateState((prev) => ({ ...prev, lastWin: totalWin, riskableWin: 0, riskRoundId: null }));
      }
      setBonusStage({ type: 'none' });
    } catch (error) {
      collectedBonusRoundsRef.current.delete(roundId);
      setBonusStage({ ...bonusStage, credited: false });
      setErrorBanner('Не вдалося зарахувати виграш. Спробуйте ще раз — сума не втрачена.');
    }
  };

  const handleEnterDiamondChamber = async () => {
    if (bonusStage.type !== 'pyramid') return;
    soundEngine.playBonusTrigger('aztec');
    const rows = await requestAztecDiamondRows();
    setBonusStage({
      type: 'diamond',
      roundId: bonusStage.roundId,
      totalBet: bonusStage.totalBet,
      baseMultiplier: bonusStage.currentMultiplier,
      level: 0,
      rows,
      pickedPerLevel: [null, null, null, null, null],
      shamanRows: [false, false, false, false, false],
      accumulatedMultiplier: bonusStage.currentMultiplier,
      endedByCobra: false,
      finished: false,
      statusText: 'Оберіть кам’яний блок на Рівні 1. Шукайте скарби та Золотого Дракона, уникайте змії!',
      credited: false,
    });
  };

  const handlePickDiamondCell = async (cellIdx: number) => {
    if (bonusStage.type !== 'diamond' || bonusStage.finished) return;
    const lvl = bonusStage.level;
    const row = bonusStage.rows[lvl];
    const evalPick = evaluateDiamondCellSelection(row, cellIdx);
    const nextPicked = [...bonusStage.pickedPerLevel];
    nextPicked[lvl] = cellIdx;

    if (evalPick.isCobra) {
      soundEngine.playDiamondCellReveal('cobra', cellIdx);
      setBonusStage({
        ...bonusStage,
        pickedPerLevel: nextPicked,
        endedByCobra: true,
        finished: true,
        statusText: 'Змія зупинила підйом, але всі знайдені скарби збережено. Натисніть «Забрати скарб», щоб отримати виграш.',
        credited: false,
      });
      return;
    }

    const nextShamanRows = [...bonusStage.shamanRows];
    if (evalPick.isShaman) {
      nextShamanRows[lvl] = true;
      soundEngine.playDiamondCellReveal('shaman', cellIdx);
    } else if (evalPick.outcome.type === 'dragon') {
      soundEngine.playDiamondCellReveal('dragon', cellIdx);
    } else {
      soundEngine.playDiamondCellReveal('treasure', cellIdx);
    }

    const nextAccum = bonusStage.accumulatedMultiplier + evalPick.awardedMultiplier;
    const reachedTop = lvl >= 4;
    const statusMsg = evalPick.isShaman
      ? `ШАМАН АЦТЕКІВ! Відкрито ВСІ скарби рівня ${lvl + 1} (+×${evalPick.awardedMultiplier})!`
      : evalPick.outcome.type === 'dragon'
      ? `ЗОЛОТИЙ ДРАКОН на вершині храму! +×${evalPick.awardedMultiplier}!`
      : `Знайдено ${evalPick.outcome.labelUk} (+×${evalPick.awardedMultiplier})!`;

    setBonusStage({
      ...bonusStage,
      level: reachedTop ? 4 : lvl + 1,
      pickedPerLevel: nextPicked,
      shamanRows: nextShamanRows,
      accumulatedMultiplier: nextAccum,
      finished: reachedTop,
      statusText: reachedTop ? `${statusMsg} Натисніть «Забрати скарб», щоб отримати виграш.` : statusMsg,
      credited: false,
    });
  };

  const busyMachine = isSpinning || bonusStage.type !== 'none' || Boolean(riskScene?.active);
  const canAdjustBetOrLines = !busyMachine && savedState.freeSpinsLeft === 0;
  const canDouble = savedState.riskableWin > 0 && Boolean(savedState.riskRoundId) && canAdjustBetOrLines;
  const maxJackpotWin = Math.round(lineBet * 820 * 2);

  return (
    <div className="relative flex-1 flex flex-col justify-between bg-[#1b2028] text-stone-100 select-none">
      {/* Mega Jack Classic Arcade Monitor Container */}
      <div className="relative mx-auto w-full max-w-6xl flex-1 flex flex-col justify-between p-1.5 sm:p-3">
        {/* Dark Blue Horizontal-Striped Mega Jack Screen */}
        <div
          className="relative flex-1 flex flex-col justify-between overflow-hidden rounded-2xl border-4 border-[#3a3f47] p-2 sm:p-4 shadow-[inset_0_0_32px_rgba(0,0,0,0.8)]"
          style={{
            background:
              'repeating-linear-gradient(180deg, #0d1636 0px, #0d1636 3px, #121e4a 3px, #121e4a 6px)',
          }}
        >
          {/* TOP TEMPLE HEADER */}
          <div className="relative z-10 grid grid-cols-3 items-center gap-2 mb-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="h-9 w-9 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-lg bg-amber-950/70 border border-amber-400/70">
                <SymbolArtwork symbolId="wild" />
              </div>
              <div className="leading-tight">
                <div className="text-[10px] sm:text-sm font-black tracking-wide text-cyan-300 drop-shadow">
                  СКАТЕР
                </div>
                <div className="text-[10px] sm:text-sm font-black tracking-wide text-cyan-300 drop-shadow">
                  БОНУС ×2–×5
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-full max-w-xs rounded-t-xl border-2 border-amber-400 bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 px-3 py-0.5 text-center shadow">
                <h1 className="font-display text-sm sm:text-xl font-black tracking-wider text-stone-900 drop-shadow-sm">
                  ПІРАМІДИ
                </h1>
              </div>
              <div
                className={`w-full max-w-xs rounded-b-lg border-2 border-t-0 px-2 py-0.5 text-center font-mono-num text-[11px] sm:text-xs font-bold tracking-wider truncate ${
                  isSandboxMode && savedState.lastWin > 0
                    ? 'border-amber-400 bg-white text-stone-950 font-black'
                    : 'border-amber-500 bg-black text-amber-300'
                }`}
              >
                {savedState.freeSpinsLeft > 0
                  ? `FREE SPINS: ${savedState.freeSpinsLeft} (×${savedState.freeSpinMultiplier})`
                  : matrixMessage}
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 sm:gap-2 text-right">
              <div className="leading-tight">
                <div className="text-[10px] sm:text-sm font-black tracking-wide text-cyan-300 drop-shadow">
                  PYRAMID
                </div>
                <div className="text-[10px] sm:text-sm font-black tracking-wide text-cyan-300 drop-shadow">
                  BONUS 3X
                </div>
              </div>
              <div className="h-9 w-9 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-lg bg-amber-950/70 border border-amber-400/70">
                <SymbolArtwork symbolId="bonus" />
              </div>
            </div>
          </div>

          {/* CENTER 5x3 GOLDEN REEL BOARD + LEFT & RIGHT ЛІНІЯ MARKERS */}
          <div className="relative z-10 flex items-stretch gap-1 sm:gap-2">
            {/* Left Line Markers */}
            <div className="hidden md:flex flex-col justify-between py-1 shrink-0 w-16 gap-0.5">
              {AZTEC_LEFT_MARKERS.map((m) => {
                const enabled = m.num <= activeLines;
                const isWinning = winningLineNumbers.has(m.num);
                return (
                  <div
                    key={`AL-${m.num}`}
                    className={`flex items-center justify-between rounded px-1.5 py-0.5 text-[10px] font-bold text-white border transition ${
                      m.bg
                    } ${
                      isWinning
                        ? 'border-yellow-300 ring-2 ring-yellow-300 scale-105'
                        : enabled
                        ? 'border-black/50 opacity-100'
                        : 'border-black/30 opacity-25 grayscale'
                    }`}
                  >
                    <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-black text-[9px] text-white">
                      {m.num}
                    </span>
                    <span className="font-mono-num">{enabled ? lineBet : '--'}</span>
                  </div>
                );
              })}
            </div>

            {/* GOLDEN FRAME + 5x3 REELS WITH GUARANTEED EXPLICIT HEIGHT */}
            <div className="relative flex-1 h-[250px] sm:h-[325px] md:h-[385px] lg:h-[420px] rounded-lg border-4 border-amber-400 bg-amber-700 p-1 shadow-[0_0_28px_rgba(245,158,11,0.35)]">
              <div className="relative h-full w-full grid grid-cols-5 grid-rows-1 gap-1">
                {AZTEC_REEL_STRIPS.map((strip, idx) => (
                  <SlotReelColumn
                    key={idx}
                    reelIndex={idx}
                    strip={strip}
                    targetStop={savedState.stops[idx] ?? 0}
                    spinId={spinId}
                    isSpinning={isSpinning}
                    isFastSpin={savedState.isFastSpin}
                    slamStopSignal={slamStopSignal}
                    anticipationExtraMs={anticipationDelays[idx]}
                    theme="aztec"
                    winningRows={winningByReel[idx]}
                    bonusHighlightRows={bonusByReel[idx]}
                    onReelStopped={handleReelStopped}
                    onTickSound={() => soundEngine.playReelTick('aztec')}
                  />
                ))}

                <PaylineOverlay
                  lineWins={showWinDetails && evaluation ? evaluation.lineWins : []}
                  paylines={AZTEC_PAYLINES}
                  activeLines={activeLines}
                  showActiveLines={!isSpinning && bonusStage.type === 'none'}
                />
              </div>
            </div>

            {/* Right Line Markers */}
            <div className="hidden md:flex flex-col justify-between py-1 shrink-0 w-12 gap-0.5">
              {AZTEC_RIGHT_MARKERS.map((m) => {
                const enabled = m.num <= activeLines;
                const isWinning = winningLineNumbers.has(m.num);
                return (
                  <div
                    key={`AR-${m.num}`}
                    className={`flex items-center justify-center rounded px-1.5 py-0.5 text-[10px] font-extrabold border transition ${
                      m.bg
                    } ${
                      isWinning
                        ? 'border-yellow-300 ring-2 ring-yellow-300 scale-105'
                        : enabled
                        ? 'border-black/50 opacity-100'
                        : 'border-black/30 opacity-25 grayscale'
                    }`}
                  >
                    {m.num}
                  </div>
                );
              })}
            </div>
          </div>

          {/* JACKPOT STRIP MATCHING SCREENSHOT 2 + 4-TIER VIP JACKPOT BAR */}
          <div className="relative z-10 mt-1.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 rounded border border-blue-400/35 bg-[#091233]/90 px-3 py-1">
              <span className="text-xs sm:text-sm font-extrabold text-cyan-300 tracking-wide">
                ДЖЕКПОТ =
              </span>
              <div className="flex items-center gap-0.5 sm:gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-5 w-5 sm:h-6 sm:w-6 overflow-hidden rounded-sm">
                    <SymbolArtwork symbolId="dragon" />
                  </div>
                ))}
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-cyan-300 font-mono-num">
                МАКС.: {maxJackpotWin.toLocaleString('uk-UA')} · {activeLines} ЛІНІЙ
              </span>
            </div>
</div>

          {/* 5 CLASSIC GLOWING RED 7-SEGMENT LED COUNTERS */}
          <div className="relative z-10 mt-1.5 grid grid-cols-5 gap-1.5 sm:gap-2.5">
            <div className="text-center">
              <div className="rounded border-2 border-stone-500 bg-black px-1.5 py-1 font-mono-num text-xs sm:text-lg font-extrabold text-red-500 shadow-[inset_0_0_10px_rgba(239,68,68,0.25)]">
                {lineBet}
              </div>
              <div className="mt-0.5 text-[9px] sm:text-[11px] font-extrabold text-cyan-300">СТАВКА</div>
            </div>

            <div className="text-center">
              <div className="rounded border-2 border-stone-500 bg-black px-1.5 py-1 font-mono-num text-xs sm:text-lg font-extrabold text-red-500 shadow-[inset_0_0_10px_rgba(239,68,68,0.25)]">
                {activeLines}
              </div>
              <div className="mt-0.5 text-[9px] sm:text-[11px] font-extrabold text-cyan-300">ЛІНІЇ</div>
            </div>

            <div className="text-center">
              <div className="rounded border-2 border-stone-500 bg-black px-1.5 py-1 font-mono-num text-xs sm:text-lg font-extrabold text-red-500 shadow-[inset_0_0_10px_rgba(239,68,68,0.25)]">
                {totalBet}
              </div>
              <div className="mt-0.5 text-[9px] sm:text-[11px] font-extrabold text-cyan-300">
                ЗАГАЛЬНА СТАВКА
              </div>
            </div>

            <div className="text-center">
              <div
                className={`rounded border-2 px-1.5 py-1 font-mono-num text-xs sm:text-lg font-extrabold truncate ${
                  isSandboxMode
                    ? 'border-amber-400 bg-white text-stone-950 shadow-[0_0_16px_rgba(255,255,255,0.45)]'
                    : 'border-stone-500 bg-black text-red-500 shadow-[inset_0_0_10px_rgba(239,68,68,0.25)]'
                }`}
              >
                {savedState.lastWin.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
              </div>
              <div
                className={`mt-0.5 text-[9px] sm:text-[11px] font-extrabold ${
                  isSandboxMode ? 'text-white' : 'text-cyan-300'
                }`}
              >
                {isSandboxMode ? 'ВИПЛАЧЕНО (ДЕМО)' : 'ВИПЛАЧЕНО'}
              </div>
            </div>

            <div className="text-center">
              <div className="rounded border-2 border-stone-500 bg-black px-1.5 py-1 font-mono-num text-xs sm:text-lg font-extrabold text-red-500 shadow-[inset_0_0_10px_rgba(239,68,68,0.25)] truncate">
                {balance.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
              </div>
              <div className="mt-0.5 text-[9px] sm:text-[11px] font-extrabold text-cyan-300">КРЕДИТИ</div>
            </div>
          </div>
        </div>

        {errorBanner && (
          <div className="mt-1.5 rounded-lg border border-rose-500/50 bg-rose-950/90 px-3 py-1.5 text-xs text-rose-200 text-center">
            {errorBanner}
          </div>
        )}

        {/* PHYSICAL 3D METALLIC ARCADE BUTTON DECK (AUTHENTIC MEGA JACK LAYOUT) */}
        <div className="mt-2 rounded-2xl border-2 border-stone-600 bg-gradient-to-b from-[#4b525c] via-[#2d3239] to-[#1e2228] p-2 sm:p-3 shadow-[0_8px_24px_rgba(0,0,0,0.75)]">
          <div className="flex flex-wrap items-center justify-center lg:justify-between gap-1.5">
            {/* Left Navigation & Info */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setAutoplay((a) => !a);
                }}
                className={`min-h-[44px] rounded-lg border-2 px-2.5 text-[11px] font-extrabold shadow cursor-pointer ${
                  autoplay
                    ? 'border-emerald-300 bg-emerald-500 text-stone-950'
                    : 'border-stone-400 bg-gradient-to-b from-stone-100 to-stone-300 text-stone-900'
                }`}
              >
                {autoplay ? 'ЗУПИНИТИ' : 'АВТОГРА'}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenPaytable(lineBet, activeLines);
                }}
                className="min-h-[44px] rounded-lg border-2 border-stone-400 bg-gradient-to-b from-stone-100 to-stone-300 px-2.5 text-[11px] font-extrabold text-stone-900 shadow cursor-pointer"
              >
                ТАБЛИЦЯ ВИГРАШІВ
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenHelp();
                }}
                className="min-h-[44px] rounded-lg border-2 border-stone-400 bg-gradient-to-b from-stone-100 to-stone-300 px-2.5 text-[11px] font-extrabold text-stone-900 shadow cursor-pointer"
              >
                ДОВІДКА
              </button>
            </div>

            {/* Center: BET, ЛІНІЯ controls, МАКС. СТАВКА and fixed START button */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                disabled={!canAdjustBetOrLines}
                onClick={() => {
                  soundEngine.playUiClick();
                  onUpdateState({
                    ...savedState,
                    lineBetIdx: (savedState.lineBetIdx + 1) % AZTEC_LINE_BET_OPTIONS.length,
                  });
                }}
                title="Змінити ставку на лінію (Стрілки ↑ / ↓)"
                className="min-h-[44px] rounded-lg border-2 border-yellow-200 bg-gradient-to-b from-yellow-300 to-amber-500 px-3 text-xs font-extrabold text-stone-950 shadow active:translate-y-0.5 disabled:opacity-45 cursor-pointer"
              >
                СТАВКА ({lineBet})
              </button>

              <button
                type="button"
                disabled={!canAdjustBetOrLines || activeLines <= AZTEC_LINE_PRESETS[0]}
                onClick={() => stepLines(-1)}
                title="Зменшити кількість активних ліній (←)"
                className="min-h-[44px] rounded-lg border-2 border-stone-400 bg-gradient-to-b from-stone-100 to-stone-300 px-2.5 text-[11px] font-extrabold text-stone-900 shadow active:translate-y-0.5 disabled:opacity-45 cursor-pointer"
              >
                ЛІНІЇ −
              </button>

              <div className="flex min-w-[58px] flex-col items-center justify-center rounded-lg border-2 border-red-500/80 bg-black px-2 shadow-[inset_0_0_12px_rgba(239,68,68,0.22)]">
                <span className="font-mono-num text-lg font-black leading-none text-red-400">{activeLines}</span>
                <span className="text-[8px] font-extrabold tracking-wider text-amber-200">ЛІНІЙ</span>
              </div>

              <button
                type="button"
                disabled={
                  !canAdjustBetOrLines ||
                  activeLines >= AZTEC_LINE_PRESETS[AZTEC_LINE_PRESETS.length - 1]
                }
                onClick={() => stepLines(1)}
                title="Збільшити кількість активних ліній (→)"
                className="min-h-[44px] rounded-lg border-2 border-yellow-200 bg-gradient-to-b from-yellow-200 to-amber-400 px-2.5 text-[11px] font-extrabold text-stone-950 shadow active:translate-y-0.5 disabled:opacity-45 cursor-pointer"
              >
                ЛІНІЇ +
              </button>

              <div className="flex items-center gap-0.5 rounded-lg border border-amber-400/25 bg-black/55 px-1 py-1">
                <span className="px-1 text-[8px] font-black tracking-wide text-amber-200">ЛІНІЙ</span>
                {AZTEC_LINE_PRESETS.map((lineCount) => (
                  <button
                    key={lineCount}
                    type="button"
                    disabled={!canAdjustBetOrLines}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onUpdateState({ ...savedState, activeLines: lineCount });
                      setMatrixMessage(`ОБРАНО ЛІНІЙ: ${lineCount}`);
                    }}
                    aria-pressed={activeLines === lineCount}
                    title={`Активувати ${lineCount} ліній`}
                    className={`min-h-[34px] min-w-[27px] rounded-md px-1 text-[10px] font-black transition disabled:opacity-40 ${activeLines === lineCount ? 'border border-yellow-200 bg-yellow-300 text-stone-950 shadow-[0_0_10px_rgba(250,204,21,.35)]' : 'border border-white/15 bg-stone-800 text-stone-200 hover:bg-stone-700'}`}
                  >
                    {lineCount}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={!canAdjustBetOrLines}
                onClick={() => {
                  soundEngine.playUiClick();
                  onUpdateState({
                    ...savedState,
                    lineBetIdx: AZTEC_LINE_BET_OPTIONS.length - 1,
                    activeLines: 21,
                  });
                  setMatrixMessage('МАКС. СТАВКА · 21 ЛІНІЯ');
                }}
                className="min-h-[44px] rounded-lg border-2 border-stone-400 bg-gradient-to-b from-stone-100 to-stone-300 px-2.5 text-[11px] font-extrabold text-stone-900 shadow active:translate-y-0.5 disabled:opacity-45 cursor-pointer"
              >
                МАКС. СТАВКА
              </button>

              <button
                type="button"
                disabled={
                  bonusStage.type !== 'none' ||
                  Boolean(riskScene?.active) ||
                  (!isSpinning && savedState.freeSpinsLeft === 0 && balance < totalBet)
                }
                onClick={handleSpinOrSkip}
                title="Старт або швидка зупинка барабанів (Пробіл)"
                className={`flex-none min-h-[66px] min-w-[180px] rounded-xl border-[3px] px-7 text-base sm:text-lg font-black tracking-[0.18em] shadow-[0_6px_0_#76500b,0_10px_22px_rgba(0,0,0,.55),inset_0_3px_6px_rgba(255,255,255,.45)] active:translate-y-1 active:shadow-[0_1px_0_#76500b] disabled:opacity-45 cursor-pointer ${
                  isSpinning
                    ? 'border-rose-200 bg-gradient-to-b from-rose-400 to-red-600 text-white'
                    : 'border-amber-200 bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-600 text-stone-950'
                }`}
              >
                {isSpinning ? 'ЗУПИНИТИ' : 'СТАРТ'}
              </button>


            </div>

            {/* Risk and collect controls remain in their own fixed position */}
            <div className="flex flex-none items-center justify-center gap-1.5 w-full lg:w-auto">
              <button
                type="button"
                disabled={!canDouble}
                onClick={handleOpenDouble}
                title="Ризик-гра на подвоєння (Клавіша D)"
                aria-label="Подвоїти виграш"
                className="min-h-[54px] min-w-[88px] rounded-xl border-[3px] border-amber-200 bg-gradient-to-b from-red-500 via-red-600 to-red-950 px-2.5 text-xs font-black tracking-widest text-white shadow-[0_5px_0_#571313,0_9px_18px_rgba(0,0,0,.55),inset_0_2px_4px_rgba(255,255,255,.4)] active:translate-y-1 active:shadow-[0_1px_0_#571313] inline-flex flex-col items-center justify-center gap-0.5 cursor-pointer transition disabled:opacity-25 disabled:cursor-not-allowed"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>ПОДВОЇТИ</span>
              </button>
              <button
                type="button"
                disabled={!canDouble}
                onClick={handleTakeWin}
                title="Забрати поточний виграш"
                className="min-h-[54px] min-w-[88px] rounded-xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-300 to-emerald-600 px-2 text-[10px] font-black text-stone-950 shadow-[0_4px_0_#14532d,0_7px_14px_rgba(0,0,0,.4)] active:translate-y-1 disabled:opacity-25 disabled:cursor-not-allowed"
              >
                TAKE WIN
              </button>

              {savedState.freeSpinsLeft > 0 && !isSpinning && (
                <span className="ml-1 min-w-[58px] text-center text-[10px] font-black leading-tight text-emerald-300">
                  FREE SPINS<br />{savedState.freeSpinsLeft}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* DEDICATED ПІРАМІДИ BONUS STAGES (DRUM / PYRAMID LADDER / 5x5 DIAMOND CHAMBER) */}
      {bonusStage.type !== 'none' && (
        <AztecGoldBonusStage
          bonusStage={bonusStage}
          isSandboxMode={isSandboxMode}
          onExitSandbox={onExitSandbox}
          onCloseDrum={() => setBonusStage({ type: 'none' })}
          onPickPyramid={handlePickPyramid}
          onEnterDiamondChamber={handleEnterDiamondChamber}
          onPickDiamondCell={handlePickDiamondCell}
          onCollectPyramidWin={handleCollectPyramidWin}
          onCollectDiamondWin={handleCollectDiamondWin}
        />
      )}

      {/* CLASSIC MEGA JACK DOUBLE RISK GAME MODAL */}
      {riskScene?.active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6">
          <div className="w-full max-w-xl rounded-3xl border-2 border-amber-500/60 bg-gradient-to-b from-[#0f173a] to-[#070b1c] p-5 sm:p-7 text-center shadow-2xl">
            <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-widest">
              <Flame className="h-4 w-4" />
              <span>ПІРАМІДИ · ПОДВОЄННЯ (РИЗИК-ГРА ×2)</span>
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold text-amber-300">
              На кону:{' '}
              <span className="font-mono-num">
                {riskScene.currentAmount.toLocaleString('uk-UA')} грн
              </span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-300">
              Оберіть закриту карту, старшу за карту дилера!
            </p>

            <div className="my-6 flex flex-col items-center gap-5">
              <div>
                <div className="text-[11px] text-cyan-300 mb-1.5 font-bold">КАРТА ДИЛЕРА</div>
                <div
                  className={`flex h-28 w-20 flex-col items-center justify-center rounded-xl border-2 border-amber-400 bg-stone-50 shadow-xl ${
                    riskScene.dealer.isRed ? 'text-rose-600' : 'text-stone-900'
                  }`}
                >
                  <span className="text-2xl font-extrabold font-mono-num">{riskScene.dealer.rankLabel}</span>
                  <span className="text-3xl leading-none">{riskScene.dealer.suit}</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
                {riskScene.choices.map((card, idx) => {
                  const isRevealed = riskScene.revealedIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={riskScene.outcome !== 'choosing' || riskScene.busy}
                      onClick={() => handlePickRiskCard(idx)}
                      className={`flex h-28 w-16 sm:w-20 flex-col items-center justify-center rounded-xl border-2 transition-all ${
                        isRevealed
                          ? `bg-stone-50 border-emerald-400 scale-105 ${
                              card.isRed ? 'text-rose-600' : 'text-stone-900'
                            }`
                          : 'border-amber-400/60 bg-gradient-to-br from-blue-900 via-amber-900 to-stone-950 hover:-translate-y-1.5 cursor-pointer'
                      }`}
                    >
                      {isRevealed ? (
                        <>
                          <span className="text-2xl font-extrabold font-mono-num">{card.rankLabel}</span>
                          <span className="text-3xl leading-none">{card.suit}</span>
                        </>
                      ) : (
                        <Sparkles className="h-6 w-6 text-amber-300/80" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {riskScene.outcome === 'won' && (
              <div className="space-y-3">
                <div className="text-base font-bold text-emerald-300">
                  Перемога! Виграш подвоєно до {riskScene.currentAmount.toLocaleString('uk-UA')} грн.
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleRepeatDouble}
                    className="min-h-[44px] rounded-xl border border-emerald-300/60 bg-emerald-500/20 px-5 text-sm font-bold text-emerald-100"
                  >
                    Подвоїти ще раз
                  </button>
                  <button
                    type="button"
                    onClick={handleTakeRiskWin}
                    className="min-h-[44px] rounded-xl bg-emerald-500 px-6 text-sm font-bold text-stone-950"
                  >
                    Забрати {riskScene.currentAmount.toLocaleString('uk-UA')} грн
                  </button>
                </div>
              </div>
            )}

            {riskScene.outcome === 'push' && (
              <div className="space-y-3">
                <div className="text-base font-bold text-amber-300">
                  Нічия! Сума збережена. Можна повторити спробу або забрати виграш.
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleRepeatDouble}
                    className="min-h-[44px] rounded-xl border border-amber-300/50 bg-amber-500/15 px-5 text-sm font-bold text-amber-100"
                  >
                    Спробувати ще раз
                  </button>
                  <button
                    type="button"
                    onClick={handleTakeRiskWin}
                    className="min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-6 text-sm font-bold text-stone-100"
                  >
                    Забрати {riskScene.currentAmount.toLocaleString('uk-UA')} грн
                  </button>
                </div>
              </div>
            )}

            {riskScene.outcome === 'lost' && (
              <div className="space-y-3">
                <div className="text-base font-bold text-rose-400">
                  Карта дилера виявилась старшою. Виграш раунду згорів.
                </div>
                <button
                  type="button"
                  onClick={() => setRiskScene(null)}
                  className="min-h-[44px] rounded-xl bg-white/15 px-6 text-sm font-bold text-white"
                >
                  Повернутися до гри
                </button>
              </div>
            )}

            {riskScene.outcome === 'choosing' && (
              <button
                type="button"
                onClick={handleTakeRiskWin}
                className="min-h-[42px] rounded-xl border border-white/15 bg-white/5 px-6 text-xs font-semibold text-stone-300"
              >
                Відмовитися та забрати {riskScene.currentAmount.toLocaleString('uk-UA')} грн
              </button>
            )}
          </div>
        </div>
      )}

      <TreasureWinOverlay
        visible={bigWinOverlay !== null}
        amount={bigWinOverlay?.amount ?? 0}
        multiplier={bigWinOverlay?.mult ?? 0}
        titleUk={bigWinOverlay?.title}
        onDismiss={() => setBigWinOverlay(null)}
      />
    </div>
  );
};
