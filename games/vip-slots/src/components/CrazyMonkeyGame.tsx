import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Shield, Sparkles, Zap } from 'lucide-react';
import {
  evaluateMonkeySpin,
  MONKEY_HELMET_MIN_TOTAL_BET,
  MONKEY_LINE_BET_OPTIONS,
  MONKEY_LINE_PRESETS,
  MONKEY_PAYLINES,
  MONKEY_REEL_STRIPS,
  type MonkeyActiveLines,
  type PlayingCard,
  type RopeOutcomeType,
  type RopeResult,
  type SuperTabletResult,
} from '../engines/crazyMonkeyEngine';
import {
  requestMonkeyRopes,
  requestMonkeySuperTablets,
  requestRiskHand,
  requestSpinEvaluation,
} from '../engines/serverRngClient';
import type { JackpotPools, JackpotTier } from '../engines/jackpotEngine';
import type { SpinEvaluation } from '../types/slot';
import { soundEngine } from '../audio/soundEngine';
import { SlotReelColumn } from './SlotReelColumn';
import { PaylineOverlay } from './PaylineOverlay';
import { TreasureWinOverlay } from './ParticleAtmosphere';
import { SymbolArtwork } from './SymbolArtwork';

export type MonkeyAnimState = 'idle' | 'moving' | 'jumping' | 'happy' | 'shielded' | 'bonked';

export interface MonkeyBonusSceneState {
  active: boolean;
  stage: 'ropes' | 'super_tablets' | 'summary';
  roundId: string;
  totalBet: number;
  ropes: RopeResult[];
  pulled: boolean[];
  activeRopeIdx: number | null;
  fallingItem: { ropeIdx: number; type: RopeOutcomeType; dropped: boolean } | null;
  monkeyPosIdx: number;
  monkeyMood: MonkeyAnimState;
  helmetIntact: boolean;
  stage1Mult: number;
  superMult: number;
  accumulatedMult: number;
  statusText: string;
  tablets: SuperTabletResult | null;
  pickedTabletIdx: number | null;
  credited?: boolean;
}

export interface MonkeyRiskSceneState {
  active: boolean;
  roundId: string;
  currentAmount: number;
  dealer: PlayingCard;
  choices: [PlayingCard, PlayingCard, PlayingCard, PlayingCard];
  revealedIdx: number | null;
  outcome: 'choosing' | 'won' | 'lost' | 'push';
  busy: boolean;
}

export interface MonkeySavedState {
  stops: number[];
  lineBetIdx: number;
  activeLines: MonkeyActiveLines;
  lastWin: number;
  riskableWin: number;
  riskRoundId: string | null;
  isFastSpin: boolean;
  bonusScene?: MonkeyBonusSceneState | null;
  riskScene?: MonkeyRiskSceneState | null;
}

interface CrazyMonkeyGameProps {
  balance: number;
  savedState: MonkeySavedState;
  jackpotPools: JackpotPools;
  highlightedJackpotTier?: JackpotTier | null;
  isSandboxMode?: boolean;
  onExitSandbox?: () => void;
  onUpdateState: (next: MonkeySavedState | ((prev: MonkeySavedState) => MonkeySavedState)) => void;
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

const SIDE_LINE_BADGES: Array<{ num: number; bg: string }> = [
  { num: 2, bg: 'bg-lime-600' },
  { num: 6, bg: 'bg-purple-600' },
  { num: 4, bg: 'bg-amber-500' },
  { num: 9, bg: 'bg-slate-600' },
  { num: 1, bg: 'bg-red-600' },
  { num: 8, bg: 'bg-sky-600' },
  { num: 5, bg: 'bg-emerald-600' },
  { num: 7, bg: 'bg-cyan-500' },
  { num: 3, bg: 'bg-blue-700' },
];

export const CrazyMonkeyGame: React.FC<CrazyMonkeyGameProps> = ({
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
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [bonusScene, setBonusScene] = useState<MonkeyBonusSceneState | null>(() => {
    const b = savedState.bonusScene;
    if (!b || !b.active) return null;
    // Normalize any mid-flight rope drop after reload
    return {
      ...b,
      activeRopeIdx: null,
      fallingItem: null,
      monkeyMood: b.stage === 'summary' && !b.pulled.every(Boolean) ? 'bonked' : 'idle',
    };
  });
  const [riskScene, setRiskScene] = useState<MonkeyRiskSceneState | null>(() =>
    savedState.riskScene?.active ? { ...savedState.riskScene, busy: false } : null
  );

  const onUpdateStateRef = useRef(onUpdateState);
  onUpdateStateRef.current = onUpdateState;
  const settledMonkeySuperGameRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const onSuperGameMessage = async (event: MessageEvent) => {
      const frame = document.getElementById('monkey-super-game-frame') as HTMLIFrameElement | null;
      if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return;
      const message = event.data as { type?: string; result?: { sessionId?: string; totalWin?: number; totalMultiplier?: number } };
      if (message?.type !== 'MONKEY_SUPER_GAME_COMPLETE' || !message.result) return;
      const result = message.result;
      if (!bonusScene?.active || result.sessionId !== bonusScene.roundId || bonusScene.credited) return;
      if (settledMonkeySuperGameRef.current.has(result.sessionId)) return;
      settledMonkeySuperGameRef.current.add(result.sessionId);
      const totalWin = Math.max(0, Math.round(Number(result.totalWin) || 0));
      const multiplier = Math.max(0, Number(result.totalMultiplier) || 0);
      setBonusScene((prev) => (prev ? { ...prev, credited: true } : null));
      if (totalWin > 0) {
        await onCreditWin(bonusScene.roundId, totalWin, `Monkey Super Game · Бонусний виграш (×${multiplier})`, `credit-monkey-super-game-${bonusScene.roundId}`);
      }
      onUpdateState((prev) => ({ ...prev, lastWin: totalWin, riskableWin: 0, riskRoundId: null, bonusScene: null }));
      if (totalWin > 0 && multiplier >= 15) setBigWinOverlay({ amount: totalWin, mult: multiplier, title: 'СУПЕРВИГРА «ШАЛЕНА МАВПА»!' });
      setBonusScene(null);
    };
    window.addEventListener('message', onSuperGameMessage);
    return () => window.removeEventListener('message', onSuperGameMessage);
  }, [bonusScene, onCreditWin, onUpdateState]);

  // Persist active bonus & risk scenes into App/localStorage safely
  useEffect(() => {
    const serializedBonus = bonusScene?.active ? bonusScene : null;
    const serializedRisk = riskScene?.active ? riskScene : null;
    const prevBonus = savedState.bonusScene ?? null;
    const prevRisk = savedState.riskScene ?? null;

    if (prevBonus !== serializedBonus || prevRisk !== serializedRisk) {
      onUpdateStateRef.current((prev) => ({
        ...prev,
        bonusScene: serializedBonus,
        riskScene: serializedRisk,
      }));
    }
  }, [bonusScene, riskScene, savedState.bonusScene, savedState.riskScene]);

  const settledReelsRef = useRef<Set<number>>(new Set());
  const pendingEvalRef = useRef<{
    evalResult: SpinEvaluation;
    roundId: string;
    totalBet: number;
  } | null>(null);

  const activeLines = savedState.activeLines ?? 9;
  const lineBet = MONKEY_LINE_BET_OPTIONS[savedState.lineBetIdx] ?? 1;
  const totalBet = Math.round(lineBet * activeLines * 100) / 100;
  const helmetActive = totalBet >= MONKEY_HELMET_MIN_TOTAL_BET;

  useEffect(() => {
    onBonusModeChange(Boolean(bonusScene?.active));
  }, [bonusScene?.active, onBonusModeChange]);

  useEffect(() => {
    onSpinningChange(isSpinning || Boolean(bonusScene?.active) || Boolean(riskScene?.active));
  }, [isSpinning, bonusScene?.active, riskScene?.active, onSpinningChange]);

  const winningByReel = useMemo(() => {
    const sets: Array<Set<number>> = [new Set(), new Set(), new Set(), new Set(), new Set()];
    if (!showWinDetails || !evaluation) return sets;
    for (const lw of evaluation.lineWins) {
      for (const [r, row] of lw.positions) {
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
    let monkeysFirst3 = 0;
    for (let r = 0; r < 3; r++) {
      for (let row = 0; row < 3; row++) {
        if (evaluation.grid[r][row] === 'monkey') monkeysFirst3++;
      }
    }
    return monkeysFirst3 >= 2 ? [0, 0, 0, 580, 1080] : [0, 0, 0, 0, 0];
  }, [evaluation, savedState.isFastSpin]);

  const handleSpinOrSkip = useCallback(async () => {
    if (bonusScene?.active || riskScene?.active) return;
    soundEngine.unlock();

    if (isSpinning) {
      soundEngine.playUiClick();
      setSlamStopSignal((s) => s + 1);
      return;
    }

    setErrorBanner(null);

    if (balance < totalBet) {
      setAutoplay(false);
      setErrorBanner('Недостатньо коштів. Зменшіть ставку або поповніть демо-баланс.');
      return;
    }

    const roundId = `CM-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;
    let debitTxId: string | null = null;

    try {
      debitTxId = await onDebitStake(
        roundId,
        totalBet,
        `Шалена мавпа · Ставка ${totalBet} (${activeLines} лін. ×2)`
      );

      const { evaluation: raw } = await requestSpinEvaluation({
        gameId: 'crazy_monkey',
        lineBet,
        activeLines,
      });
      const verified = evaluateMonkeySpin(raw.stopIndices, lineBet, activeLines);

      settledReelsRef.current = new Set();
      pendingEvalRef.current = {
        evalResult: verified,
        roundId,
        totalBet,
      };

      setShowWinDetails(false);
      setEvaluation(verified);
      setIsSpinning(true);
      onUpdateState({
        ...savedState,
        stops: verified.stopIndices,
        lastWin: 0,
        riskableWin: 0,
        riskRoundId: null,
      });
      setSpinId((id) => id + 1);
      soundEngine.playStartButton();
      soundEngine.playSpinStart('monkey');
    } catch (err) {
      setAutoplay(false);
      if (debitTxId) {
        await onRefundError(
          roundId,
          debitTxId,
          totalBet,
          err instanceof Error ? err.message : 'Помилка спіну'
        );
      }
      setErrorBanner(err instanceof Error ? err.message : 'Помилка запуску спіну');
      setIsSpinning(false);
    }
  }, [
    isSpinning,
    bonusScene?.active,
    riskScene?.active,
    balance,
    totalBet,
    activeLines,
    lineBet,
    savedState,
    onDebitStake,
    onRefundError,
    onUpdateState,
  ]);

  // Autoplay loop
  useEffect(() => {
    if (!autoplay || isSpinning || bonusScene?.active || riskScene?.active) return;
    const t = window.setTimeout(() => {
      handleSpinOrSkip();
    }, 650);
    return () => window.clearTimeout(t);
  }, [autoplay, isSpinning, bonusScene?.active, riskScene?.active, handleSpinOrSkip]);

  const handleReelStopped = useCallback(
    async (reelIndex: number) => {
      const pending = pendingEvalRef.current;
      if (!pending) return;

      const hasMonkey = pending.evalResult.grid[reelIndex].includes('monkey');
      soundEngine.playReelStop(reelIndex, 'monkey', hasMonkey);

      settledReelsRef.current.add(reelIndex);
      if (settledReelsRef.current.size < 5) return;

      setIsSpinning(false);
      setShowWinDetails(true);
      const { evalResult, roundId, totalBet: roundStake } = pending;
      pendingEvalRef.current = null;

      // Recount the three visible Monkey symbols from the settled grid.
      // Do not rely only on a precomputed flag: the bonus must start whenever
      // at least three Bonus Monkey symbols are actually visible.
      const visibleMonkeyCount = evalResult.grid.reduce(
        (count, reel) => count + reel.filter((symbol) => symbol === 'monkey').length,
        0
      );
      const bonusTriggered = visibleMonkeyCount >= 3;

      // Every paid Monkey spin contributes to and checks the jackpot exactly once.
      try {
        await onJackpotRoll(roundId, roundStake);
      } catch {
        setErrorBanner('Не вдалося обробити джекпот. Основний результат спіну збережено.');
      }

      if (evalResult.totalWin > 0) {
        await onCreditWin(
          roundId,
          evalResult.totalWin,
          `Шалена мавпа · Виграш (${evalResult.lineWins.length} лін.)`,
          `credit-spin-${roundId}`
        );
        const mult = evalResult.totalWin / Math.max(1, roundStake);
        soundEngine.playWin(mult >= 12, 'monkey');
        onUpdateState((prev) => ({
          ...prev,
          stops: evalResult.stopIndices,
          lastWin: evalResult.totalWin,
          riskableWin: bonusTriggered ? 0 : evalResult.totalWin,
          riskRoundId: bonusTriggered ? null : roundId,
        }));

        if (mult >= 15 && !bonusTriggered) {
          setBigWinOverlay({ amount: evalResult.totalWin, mult });
        }
      }

      if (bonusTriggered) {
        setAutoplay(false);
        soundEngine.playBonusTrigger('monkey');
        const hasHelmet = roundStake >= MONKEY_HELMET_MIN_TOTAL_BET;
        const ropes: RopeResult[] = [];
        const preloadedTablets: SuperTabletResult | null = null;
        setBonusScene({
          active: true,
          stage: 'ropes',
          roundId,
          totalBet: roundStake,
          ropes,
          pulled: [false, false, false, false, false],
          activeRopeIdx: null,
          fallingItem: null,
          monkeyPosIdx: 2,
          monkeyMood: 'idle',
          helmetIntact: hasHelmet,
          stage1Mult: 0,
          superMult: 0,
          accumulatedMult: 0,
          statusText: hasHelmet
            ? 'Захисна каска активна! Тягніть будь-яку з 5 мотузок (1 / 3 / 5 / 7 / 9)'
            : 'Оберіть мотузку (1 / 3 / 5 / 7 / 9) та стережіться кокосів і цегли!',
          tablets: preloadedTablets,
          pickedTabletIdx: null,
          credited: false,
        });
      }
    },
    [onCreditWin, onJackpotRoll, onUpdateState]
  );

  const selectLines = useCallback(
    (lines: MonkeyActiveLines) => {
      if (isSpinning || bonusScene?.active || riskScene?.active) return;
      soundEngine.playUiClick();
      onUpdateState({ ...savedState, activeLines: lines });
    },
    [isSpinning, bonusScene?.active, riskScene?.active, savedState, onUpdateState]
  );

  // ==================== 5-ROPE ANIMATED BONUS SCENE ====================
  const handlePullRope = useCallback((ropeIdx: number) => {
    setBonusScene((current) => {
      if (!current || current.stage !== 'ropes') return current;
      if (current.pulled[ropeIdx] || current.activeRopeIdx !== null) return current;

      const result = current.ropes[ropeIdx];

      window.setTimeout(() => {
        soundEngine.playMonkeyJump(ropeIdx);
        setBonusScene((prev) =>
          prev
            ? {
                ...prev,
                monkeyMood: 'jumping',
                fallingItem: { ropeIdx, type: result.type, dropped: false },
                statusText: 'Стрибок! Що впаде з крони?',
              }
            : null
        );
      }, 320);

      window.setTimeout(() => {
        setBonusScene((prev) =>
          prev && prev.fallingItem
            ? { ...prev, fallingItem: { ...prev.fallingItem, dropped: true } }
            : null
        );
      }, 480);

      window.setTimeout(() => {
        setBonusScene((prev) => {
          if (!prev) return null;
          const nextPulled = [...prev.pulled];
          nextPulled[ropeIdx] = true;

          if (result.type === 'bananas') {
            soundEngine.playMonkeyBanana(ropeIdx);
            const nextStage1 = prev.stage1Mult + result.multiplier;
            const allDone = nextPulled.every(Boolean);
            return {
              ...prev,
              pulled: nextPulled,
              activeRopeIdx: null,
              fallingItem: null,
              monkeyMood: 'happy',
              stage1Mult: nextStage1,
              accumulatedMult: nextStage1 + prev.superMult,
              statusText: allDone
                ? 'Усі 5 мотузок пройдено! Відкривається СУПЕРБОНУС!'
                : `Ням-ням! Банани принесли +×${result.multiplier} (${(
                    result.multiplier * prev.totalBet
                  ).toLocaleString('uk-UA')} грн)!`,
            };
          }

          if (prev.helmetIntact) {
            soundEngine.playMonkeyObstacle(true, result.type, ropeIdx);
            const allDone = nextPulled.every(Boolean);
            return {
              ...prev,
              pulled: nextPulled,
              activeRopeIdx: null,
              fallingItem: null,
              monkeyMood: 'shielded',
              helmetIntact: false,
              statusText: allDone
                ? 'Каска врятувала! Відкривається СУПЕРБОНУС!'
                : `${result.labelUk} Каска витримала удар — граємо далі!`,
            };
          }

          soundEngine.playMonkeyObstacle(false, result.type, ropeIdx);
          return {
            ...prev,
            pulled: nextPulled,
            activeRopeIdx: null,
            fallingItem: null,
            monkeyMood: 'bonked',
            statusText: `${result.labelUk} Ой! Бонусні спроби завершено — зібрані банани збережено.`,
          };
        });

        window.setTimeout(() => {
          setBonusScene((inner) => {
            if (!inner) return null;
            if (inner.monkeyMood === 'bonked') {
              return { ...inner, stage: 'summary' };
            }
            if (inner.pulled.every(Boolean)) {
              soundEngine.playBonusTrigger('monkey');
              if (!inner.tablets) {
                void requestMonkeySuperTablets().then((freshTablets) => {
                  setBonusScene((s) => (s ? { ...s, tablets: freshTablets } : null));
                });
              }
              return {
                ...inner,
                stage: 'super_tablets',
                monkeyMood: 'happy',
                tablets: inner.tablets,
                pickedTabletIdx: null,
                statusText: 'СУПЕРБОНУС! Оберіть ліву (3 лінії) або праву (7 ліній) табличку «?»',
              };
            }
            return { ...inner, monkeyMood: 'idle' };
          });
        }, 950);
      }, 950);

      return {
        ...current,
        activeRopeIdx: ropeIdx,
        monkeyPosIdx: ropeIdx,
        monkeyMood: 'moving',
        statusText: `Мавпа підбігає до мотузки №${ropeIdx + 1}...`,
      };
    });
  }, []);

  const handlePickSuperTablet = useCallback((tabletIdx: 0 | 1) => {
    setBonusScene((current) => {
      if (!current || current.stage !== 'super_tablets' || current.pickedTabletIdx !== null) {
        return current;
      }
      const chosen = current.tablets?.tablets[tabletIdx];
      if (!chosen) return current;

      soundEngine.playSuperTabletSelect(chosen.outcome === 'treasure', tabletIdx);

      const nextSuperMult = chosen.multiplier;
      const finalMult = current.stage1Mult + nextSuperMult;

      window.setTimeout(() => {
        setBonusScene((prev) => (prev ? { ...prev, stage: 'summary' } : null));
      }, 1750);

      return {
        ...current,
        pickedTabletIdx: tabletIdx,
        superMult: nextSuperMult,
        accumulatedMult: finalMult,
        monkeyMood: chosen.outcome === 'treasure' ? 'happy' : 'bonked',
        statusText:
          chosen.outcome === 'treasure'
            ? `${chosen.labelUk}! Додатковий суперприз додано до виграшу!`
            : `Під табличкою виявився Череп! Та ваш виграш із 5 мотузок (×${current.stage1Mult}) повністю збережено!`,
      };
    });
  }, []);

  const handleFinishBonus = useCallback(async () => {
    if (!bonusScene || bonusScene.credited) return;
    const totalBonusWin = Math.round(bonusScene.accumulatedMult * bonusScene.totalBet * 100) / 100;
    const roundId = bonusScene.roundId;
    const mult = bonusScene.accumulatedMult;

    setBonusScene((prev) => (prev ? { ...prev, credited: true } : null));

    if (totalBonusWin > 0) {
      await onCreditWin(
        roundId,
        totalBonusWin,
        `Шалена мавпа · Бонус джунглів (×${mult})`,
        `credit-bonus-${roundId}`
      );
      onUpdateState((prev) => ({
        ...prev,
        lastWin: totalBonusWin,
        riskableWin: 0,
        riskRoundId: null,
        bonusScene: null,
      }));
      if (mult >= 15) {
        setBigWinOverlay({
          amount: totalBonusWin,
          mult,
          title: bonusScene.superMult > 0 ? 'СУПЕРБОНУС ДЖУНГЛІВ!' : 'СКАРБ ДЖУНГЛІВ!',
        });
      }
    } else {
      onUpdateState((prev) => ({
        ...prev,
        bonusScene: null,
      }));
    }
    setBonusScene(null);
  }, [bonusScene, onCreditWin, onUpdateState]);

  // ==================== RISK GAME ====================
  const handleOpenRisk = useCallback(async () => {
    if (savedState.riskableWin <= 0 || !savedState.riskRoundId || isSpinning || bonusScene?.active) return;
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
    });
  }, [savedState, isSpinning, bonusScene?.active]);

  const handleTakeWin = useCallback(() => {
    if (savedState.riskableWin <= 0 || isSpinning) return;
    soundEngine.playWin(false, 'monkey');
    onUpdateState({ ...savedState, riskableWin: 0, riskRoundId: null });
  }, [savedState, isSpinning, onUpdateState]);

  const handlePickRiskCard = async (idx: number) => {
    if (!riskScene || riskScene.outcome !== 'choosing' || riskScene.busy) return;
    soundEngine.playCardFlip();
    const picked = riskScene.choices[idx];
    const dealer = riskScene.dealer;

    if (picked.rank > dealer.rank) {
      setRiskScene({ ...riskScene, revealedIdx: idx, busy: true });
      await onCreditWin(riskScene.roundId, riskScene.currentAmount, `Шалена мавпа · Ризик-гра (×2)`);
      soundEngine.playWin(false, 'monkey');
      const doubled = Math.round(riskScene.currentAmount * 2 * 100) / 100;
      onUpdateState({ ...savedState, lastWin: doubled, riskableWin: doubled });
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
      await onDebitStake(riskScene.roundId, riskScene.currentAmount, `Шалена мавпа · Програш у ризик-грі`);
      soundEngine.playMonkeyObstacle(false);
      onUpdateState({ ...savedState, lastWin: 0, riskableWin: 0, riskRoundId: null });
      setRiskScene({
        ...riskScene,
        revealedIdx: idx,
        currentAmount: 0,
        outcome: 'lost',
        busy: false,
      });
    }
  };

  const handleNextRiskRound = async () => {
    if (!riskScene) return;
    soundEngine.playCardFlip();
    const hand = await requestRiskHand();
    setRiskScene({
      ...riskScene,
      dealer: hand.dealer,
      choices: hand.choices,
      revealedIdx: null,
      outcome: 'choosing',
    });
  };

  // Keyboard shortcuts (including 1/3/5/7/9 rope & 3/7 Super Bonus selection!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (bonusScene?.active) {
        const keyMap: Record<string, number> = { '1': 0, '3': 1, '5': 2, '7': 3, '9': 4 };
        if (bonusScene.stage === 'ropes' && e.key in keyMap) {
          e.preventDefault();
          handlePullRope(keyMap[e.key]);
        } else if (bonusScene.stage === 'super_tablets') {
          if (e.key === '3' || e.code === 'ArrowLeft') {
            e.preventDefault();
            handlePickSuperTablet(0);
          } else if (e.key === '7' || e.code === 'ArrowRight') {
            e.preventDefault();
            handlePickSuperTablet(1);
          }
        } else if (bonusScene.stage === 'summary' && (e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          handleFinishBonus();
        }
        return;
      }

      if (riskScene?.active || bigWinOverlay) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleSpinOrSkip();
      } else if (e.key === '1' || e.key === '3' || e.key === '5' || e.key === '7' || e.key === '9') {
        selectLines(Number(e.key) as MonkeyActiveLines);
      } else if (e.code === 'ArrowUp' && !isSpinning) {
        e.preventDefault();
        soundEngine.playUiClick();
        onUpdateState({
          ...savedState,
          lineBetIdx: Math.min(MONKEY_LINE_BET_OPTIONS.length - 1, savedState.lineBetIdx + 1),
        });
      } else if (e.code === 'ArrowDown' && !isSpinning) {
        e.preventDefault();
        soundEngine.playUiClick();
        onUpdateState({
          ...savedState,
          lineBetIdx: Math.max(0, savedState.lineBetIdx - 1),
        });
      } else if (e.key.toLowerCase() === 'r') {
        handleOpenRisk();
      } else if (e.key.toLowerCase() === 'm' && !isSpinning) {
        soundEngine.playUiClick();
        onUpdateState({
          ...savedState,
          activeLines: 9,
          lineBetIdx: MONKEY_LINE_BET_OPTIONS.length - 1,
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    bonusScene,
    riskScene?.active,
    bigWinOverlay,
    handleSpinOrSkip,
    handlePullRope,
    handlePickSuperTablet,
    handleFinishBonus,
    selectLines,
    isSpinning,
    savedState,
    onUpdateState,
    handleOpenRisk,
  ]);

  const busyMachine = isSpinning || Boolean(bonusScene?.active) || Boolean(riskScene?.active);

  return (
    <div className="relative flex-1 flex flex-col justify-between bg-[#1c1f24] text-stone-100 select-none">
      {/* Classic Arcade Cabinet Screen Frame */}
      <div className="relative mx-auto w-full max-w-6xl flex-1 flex flex-col justify-between p-1.5 sm:p-3">
        {/* Jungle Monitor Screen */}
        <div className="relative flex-1 flex flex-col justify-between overflow-hidden rounded-2xl border-4 border-[#3a3f47] bg-gradient-to-b from-[#0b4714] via-[#12681d] to-[#177e22] shadow-[inset_0_0_30px_rgba(0,0,0,0.65)] p-2 sm:p-4">
          {/* Rainforest texture backdrop */}
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/jungle_monkey_bg_1796620079826.jpg`}
            alt=""
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
          />

          {/* VIP 4-TIER PROGRESSIVE JACKPOT BAR + SCOREBOARD PLAQUES */}
          <div className="relative z-10 space-y-1.5">
<div className="grid grid-cols-3 gap-2 sm:gap-4">
              <div className="flex items-center justify-between rounded-xl border-[3px] border-amber-500 bg-black/90 px-2.5 sm:px-4 py-1.5 shadow-md">
                <span className="text-[10px] sm:text-xs font-extrabold tracking-wide text-amber-300">
                  TOTAL BET
                </span>
                <span className="font-mono-num text-sm sm:text-xl font-extrabold text-white">
                  {totalBet}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border-[3px] border-amber-500 bg-black/90 px-2.5 sm:px-4 py-1.5 shadow-md">
                <span className="text-[10px] sm:text-xs font-extrabold tracking-wide text-amber-300">
                  АКТИВНІ ЛІНІЇ
                </span>
                <span className="font-mono-num text-sm sm:text-xl font-extrabold text-white">
                  {activeLines}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border-[3px] border-amber-500 bg-black/90 px-2.5 sm:px-4 py-1.5 shadow-md">
                <span className="text-[10px] sm:text-xs font-extrabold tracking-wide text-amber-300">
                  БАЛАНС
                </span>
                <span className="font-mono-num text-sm sm:text-xl font-extrabold text-white">
                  {balance.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* CURRENT BET DIAL — prominent machine-style stake meter */}
            <div className="flex justify-center py-1">
              <div className="relative flex h-[76px] w-[76px] flex-col items-center justify-center rounded-full border-[5px] border-amber-300 bg-[radial-gradient(circle_at_35%_25%,#5b4a20,#17130a_65%,#050505)] shadow-[0_0_0_3px_#3b2b0c,0_0_18px_rgba(251,191,36,.55),inset_0_2px_8px_rgba(255,255,255,.2)]">
                <span className="text-[8px] font-black tracking-[.18em] text-amber-200">СТАВКА</span>
                <span className="font-mono-num text-xl font-black leading-tight text-white">₴{totalBet}</span>
                <span className="text-[7px] font-bold tracking-wider text-amber-300/90">{activeLines} ЛІН. × {lineBet}</span>
              </div>
            </div>

            {/* СТАВКА ЗА ЛІНІЮ + ШАЛЕНА МАВПА TITLE */}
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-emerald-950/90 border border-amber-500/60 px-2 py-0.5 font-mono-num text-xs font-bold text-lime-300">
                  {lineBet}
                </span>
                <span className="hidden sm:inline text-[11px] font-extrabold tracking-wider text-amber-200 drop-shadow">
                  СТАВКА ЗА ЛІНІЮ
                </span>
              </div>

              <h1
                className="font-display text-lg sm:text-3xl font-extrabold tracking-wider text-yellow-300 drop-shadow-[0_3px_0_#92400e]"
                style={{ WebkitTextStroke: '0.5px #78350f' }}
              >
                ШАЛЕНА МАВПА
              </h1>

              <div className="flex items-center gap-1.5">
                <span className="hidden sm:inline text-[11px] font-extrabold tracking-wider text-amber-200 drop-shadow">
                  СТАВКА ЗА ЛІНІЮ
                </span>
                <span className="rounded bg-emerald-950/90 border border-amber-500/60 px-2 py-0.5 font-mono-num text-xs font-bold text-lime-300">
                  {lineBet}
                </span>
              </div>
            </div>
          </div>

          {/* CENTER 5x3 REEL BOARD WITH LEFT & RIGHT NUMBERED LINE BADGES */}
          <div className="relative z-10 my-1.5 flex items-stretch gap-1 sm:gap-2">
            {/* Left Line Markers */}
            <div className="hidden sm:flex flex-col justify-between py-1 shrink-0 w-7">
              {SIDE_LINE_BADGES.map((b) => {
                const isLineEnabled = b.num <= activeLines;
                const isWin = winningLineNumbers.has(b.num);
                return (
                  <div
                    key={`L-${b.num}`}
                    className={`flex h-6 items-center justify-center rounded border text-xs font-extrabold text-white shadow transition ${
                      b.bg
                    } ${
                      isWin
                        ? 'ring-2 ring-yellow-300 scale-115 opacity-100'
                        : isLineEnabled
                        ? 'border-black/60 opacity-100'
                        : 'border-black/40 opacity-30 grayscale'
                    }`}
                  >
                    {b.num}
                  </div>
                );
              })}
            </div>

            {/* 5x3 REELS WITH GUARANTEED EXPLICIT HEIGHT */}
            <div className="relative flex-1 h-[250px] sm:h-[325px] md:h-[385px] lg:h-[420px] rounded-xl border-4 border-amber-600 bg-[#2a3140] p-1 shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
              <div className="relative h-full w-full grid grid-cols-5 grid-rows-1 gap-1 sm:gap-1.5">
                {MONKEY_REEL_STRIPS.map((strip, idx) => (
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
                    theme="monkey"
                    winningRows={winningByReel[idx]}
                    bonusHighlightRows={bonusByReel[idx]}
                    onReelStopped={handleReelStopped}
                    onTickSound={() => soundEngine.playReelTick('monkey')}
                  />
                ))}

                {showWinDetails && evaluation && (
                  <PaylineOverlay lineWins={evaluation.lineWins} paylines={MONKEY_PAYLINES} />
                )}
              </div>
            </div>

            {/* Right Line Markers */}
            <div className="hidden sm:flex flex-col justify-between py-1 shrink-0 w-7">
              {SIDE_LINE_BADGES.map((b) => {
                const isLineEnabled = b.num <= activeLines;
                const isWin = winningLineNumbers.has(b.num);
                return (
                  <div
                    key={`R-${b.num}`}
                    className={`flex h-6 items-center justify-center rounded border text-xs font-extrabold text-white shadow transition ${
                      b.bg
                    } ${
                      isWin
                        ? 'ring-2 ring-yellow-300 scale-115 opacity-100'
                        : isLineEnabled
                        ? 'border-black/60 opacity-100'
                        : 'border-black/40 opacity-30 grayscale'
                    }`}
                  >
                    {b.num}
                  </div>
                );
              })}
            </div>
          </div>

          {/* BOTTOM JUNGLE STAGE: MONKEY MASCOT (REAL SPRITE) + HELMET BADGE + WIN PLAQUE */}
          <div className="relative z-10 flex items-end justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <div
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                  helmetActive
                    ? 'border-amber-400 bg-black/75 text-amber-300'
                    : 'border-white/20 bg-black/60 text-stone-300'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>{helmetActive ? 'Каска: АКТИВНА' : `Каска від ${MONKEY_HELMET_MIN_TOTAL_BET}`}</span>
              </div>
            </div>

            {/* Real Cartoon Monkey Mascot on Jungle Floor */}
            <div
              className={`hidden sm:flex relative items-end justify-center -mb-3 transition-transform duration-300 ${
                savedState.lastWin > 0 ? '-translate-y-1.5 scale-110' : ''
              }`}
            >
              {helmetActive && (
                <svg
                  viewBox="0 0 80 34"
                  className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 z-10 h-6 w-12 drop-shadow"
                >
                  <path d="M12 24 C12 4, 68 4, 68 24 Z" fill="#facc15" stroke="#854d0e" strokeWidth="3" />
                  <rect x="6" y="22" width="68" height="6" rx="3" fill="#eab308" stroke="#713f12" strokeWidth="2" />
                </svg>
              )}
              <img
                src={`${import.meta.env.BASE_URL}src/assets/images/symbols/cm_mascot.png`}
                alt="Шалена мавпа"
                referrerPolicy="no-referrer"
                draggable={false}
                className="h-16 md:h-20 w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
              />
            </div>

            {/* Right wooden/white demo win plaque */}
            <div
              className={`rounded-xl border-[3px] px-3 sm:px-5 py-1.5 text-center shadow-lg ${
                isSandboxMode
                  ? 'border-amber-400 bg-white text-stone-950 shadow-[0_0_18px_rgba(255,255,255,0.45)]'
                  : 'border-amber-500 bg-black/90'
              }`}
            >
              {isSandboxMode ? (
                <div className="font-mono-num text-xs sm:text-base font-black text-stone-950">
                  ВИГРАШ (ДЕМО):{' '}
                  {savedState.lastWin > 0
                    ? `+${savedState.lastWin.toLocaleString('uk-UA')} ГРН`
                    : '0 ГРН'}
                </div>
              ) : savedState.lastWin > 0 ? (
                <div className="font-mono-num text-xs sm:text-base font-extrabold text-amber-300">
                  ВИГРАШ: +{savedState.lastWin.toLocaleString('uk-UA')} ГРН
                </div>
              ) : (
                <div className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-200">
                  ГРАЙТЕ ВІД 1 ДО 450 ГРН
                </div>
              )}
            </div>
          </div>
        </div>

        {errorBanner && (
          <div className="mt-1.5 rounded-lg border border-rose-500/50 bg-rose-950/90 px-3 py-1.5 text-xs text-rose-200 text-center">
            {errorBanner}
          </div>
        )}

        {/* PHYSICAL 3D METALLIC ARCADE BUTTON DECK */}
        <div className="mt-2 rounded-2xl border-2 border-stone-600 bg-gradient-to-b from-[#4b525c] via-[#2d3239] to-[#1e2228] p-2 sm:p-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.75)]">
          <div className="flex flex-wrap items-center justify-center xl:justify-between gap-1.5">
            {/* Left Group: PAYTABLE · ПРАВИЛА */}
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenPaytable(lineBet, activeLines);
                }}
                className="min-h-[44px] rounded-lg border-2 border-stone-400 bg-gradient-to-b from-stone-100 to-stone-300 px-2.5 text-[10px] sm:text-[11px] font-extrabold text-stone-900 shadow active:translate-y-0.5 cursor-pointer"
              >
                ТАБЛИЦЯ ВИГРАШІВ
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenHelp();
                }}
                className="min-h-[44px] rounded-lg border-2 border-stone-400 bg-gradient-to-b from-stone-200 to-stone-300 px-2.5 text-[10px] sm:text-[11px] font-extrabold text-stone-900 shadow cursor-pointer"
              >
                ПРАВИЛА
              </button>
            </div>

            {/* Center: Authentic 1 LINE, 3 лінії, 5 LINE, 7 ліній, 9 LINE buttons */}
            <div className="flex items-center gap-1">
              {MONKEY_LINE_PRESETS.map((linesNum) => {
                const selected = activeLines === linesNum;
                return (
                  <button
                    key={linesNum}
                    type="button"
                    disabled={busyMachine}
                    onClick={() => selectLines(linesNum)}
                    className={`min-h-[44px] rounded-lg border-2 px-2 sm:px-2.5 text-[10px] sm:text-[11px] font-black shadow transition active:translate-y-0.5 disabled:opacity-45 cursor-pointer ${
                      selected
                        ? 'border-yellow-200 bg-gradient-to-b from-yellow-300 to-amber-500 text-stone-950 ring-2 ring-amber-400/50'
                        : 'border-stone-400 bg-gradient-to-b from-stone-100 to-stone-300 text-stone-900 hover:brightness-105'
                    }`}
                  >
                    {linesNum} ЛІНІЙ
                  </button>
                );
              })}
            </div>

            {/* Right: МАКС. СТАВКА · BET · РИЗИК/ЗАБРАТИ · СТАРТ/ЗУПИНКА · АВТОГРА · ТУРБО */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                disabled={busyMachine}
                onClick={() => {
                  soundEngine.playUiClick();
                  onUpdateState({
                    ...savedState,
                    activeLines: 9,
                    lineBetIdx: MONKEY_LINE_BET_OPTIONS.length - 1,
                  });
                }}
                className="min-h-[44px] rounded-lg border-2 border-stone-300 bg-gradient-to-b from-stone-100 to-stone-300 px-2.5 text-[10px] sm:text-[11px] font-black text-stone-900 shadow active:translate-y-0.5 disabled:opacity-45 cursor-pointer"
              >
                МАКС. СТАВКА
              </button>

              <button
                type="button"
                disabled={busyMachine}
                onClick={() => {
                  soundEngine.playUiClick();
                  onUpdateState({
                    ...savedState,
                    lineBetIdx: (savedState.lineBetIdx + 1) % MONKEY_LINE_BET_OPTIONS.length,
                  });
                }}
                title="Змінити ставку на лінію (Стрілки ↑ / ↓)"
                className="min-h-[44px] rounded-lg border-2 border-red-300 bg-gradient-to-b from-red-500 to-red-700 px-3 text-xs font-black text-white shadow active:translate-y-0.5 disabled:opacity-45 cursor-pointer"
              >
                СТАВКА ({lineBet})
              </button>

              <div className="flex flex-none items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={savedState.riskableWin <= 0 || busyMachine}
                  onClick={handleOpenRisk}
                  title="Ризик-гра на подвоєння (Клавіша R)"
                  aria-label="Ризик подвоєння виграшу"
                  className={`min-h-[54px] min-w-[88px] rounded-xl border-[3px] border-amber-200 bg-gradient-to-b from-red-500 via-red-600 to-red-900 px-2.5 text-xs font-black tracking-widest text-white shadow-[0_5px_0_#571313,0_9px_18px_rgba(0,0,0,.55),inset_0_2px_4px_rgba(255,255,255,.4)] active:translate-y-1 active:shadow-[0_1px_0_#571313] inline-flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>РИЗИК ×2</span>
                </button>
                <button
                  type="button"
                  disabled={savedState.riskableWin <= 0 || busyMachine}
                  onClick={handleTakeWin}
                  title="Забрати поточний виграш"
                  className="min-h-[54px] min-w-[88px] rounded-xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-300 to-emerald-600 px-2 text-[10px] font-black text-stone-950 shadow-[0_4px_0_#14532d,0_7px_14px_rgba(0,0,0,.4)] active:translate-y-1 disabled:opacity-25 disabled:cursor-not-allowed"
                >
                  ЗАБРАТИ ВИГРАШ
                </button>
                <button
                  type="button"
                  disabled={
                    Boolean(bonusScene?.active) ||
                    Boolean(riskScene?.active) ||
                    (!isSpinning && balance < totalBet)
                  }
                  onClick={handleSpinOrSkip}
                  title="Старт або миттєва зупинка (Пробіл)"
                  className={`min-h-[66px] min-w-[176px] rounded-xl border-[3px] px-7 text-base sm:text-lg font-black tracking-[0.18em] shadow-[0_6px_0_#76500b,0_10px_22px_rgba(0,0,0,.55),inset_0_3px_6px_rgba(255,255,255,.45)] active:translate-y-1 active:shadow-[0_1px_0_#76500b] disabled:opacity-45 cursor-pointer ${
                    isSpinning
                      ? 'border-rose-200 bg-gradient-to-b from-rose-400 to-red-600 text-white'
                      : 'border-amber-200 bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-600 text-stone-950'
                  }`}
                >
                  {isSpinning ? 'ЗУПИНИТИ' : 'СТАРТ'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setAutoplay((a) => !a);
                }}
                className={`min-h-[44px] rounded-lg border-2 px-2.5 text-[10px] sm:text-[11px] font-extrabold shadow cursor-pointer ${
                  autoplay
                    ? 'border-emerald-300 bg-emerald-500 text-stone-950'
                    : 'border-stone-300 bg-gradient-to-b from-stone-100 to-stone-300 text-stone-900'
                }`}
              >
                {autoplay ? 'СТОП' : 'АВТОГРА'}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onUpdateState({ ...savedState, isFastSpin: !savedState.isFastSpin });
                }}
                title="Прискорене обертання барабанів"
                className={`min-h-[44px] rounded-lg border-2 px-2 text-[10px] font-extrabold shadow inline-flex items-center gap-0.5 cursor-pointer ${
                  savedState.isFastSpin
                    ? 'border-yellow-200 bg-yellow-400 text-stone-950'
                    : 'border-stone-400 bg-gradient-to-b from-stone-200 to-stone-400 text-stone-900'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">ТУРБО</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* New standalone Monkey Super Game replaces the old rope bonus scene */}
      {bonusScene?.active && (
        <iframe
          id="monkey-super-game-frame"
          key={bonusScene.roundId}
          title="Супергра Шаленої мавпи"
          className="fixed inset-0 z-[70] h-full w-full border-0 bg-black"
          allow="autoplay; fullscreen"
          src={`${import.meta.env.BASE_URL}monkey-super-game/dist/index.html?embedded=1&lineBet=${encodeURIComponent(lineBet)}&activeLines=${encodeURIComponent(activeLines)}&totalBet=${encodeURIComponent(bonusScene.totalBet)}&balance=${encodeURIComponent(balance)}&sessionId=${encodeURIComponent(bonusScene.roundId)}`}
        />
      )}

      {/* RISK GAME MODAL */}
      {riskScene?.active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6">
          <div className="w-full max-w-xl rounded-3xl border-2 border-rose-500/50 bg-gradient-to-b from-[#1f1010] to-[#0a0808] p-5 sm:p-7 text-center shadow-2xl">
            <div className="flex items-center justify-center gap-2 text-rose-300 text-xs font-bold uppercase tracking-widest">
              <Flame className="h-4 w-4" />
              <span>Ризик-гра · Подвоєння виграшу</span>
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold text-amber-300">
              Ставка на кону:{' '}
              <span className="font-mono-num">
                {riskScene.currentAmount.toLocaleString('uk-UA')} грн
              </span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-300">
              Оберіть карту, старшу за відкриту карту дилера!
            </p>

            <div className="my-6 flex flex-col items-center gap-5">
              <div>
                <div className="text-[11px] text-stone-400 mb-1.5">КАРТА ДИЛЕРА</div>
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
                          : 'border-amber-500/45 bg-gradient-to-br from-rose-900 via-amber-900 to-stone-900 hover:-translate-y-1.5 cursor-pointer'
                      }`}
                    >
                      {isRevealed ? (
                        <>
                          <span className="text-2xl font-extrabold font-mono-num">{card.rankLabel}</span>
                          <span className="text-3xl leading-none">{card.suit}</span>
                        </>
                      ) : (
                        <Sparkles className="h-6 w-6 text-amber-300/75" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {riskScene.outcome === 'won' && (
              <div className="space-y-3">
                <div className="text-base font-bold text-emerald-300">
                  Перемога! Виграш подвоєно до {riskScene.currentAmount.toLocaleString('uk-UA')} грн!
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleNextRiskRound}
                    className="min-h-[44px] rounded-xl bg-rose-600 px-5 text-sm font-bold text-white"
                  >
                    Ризикнути ще раз (×2)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRiskScene(null)}
                    className="min-h-[44px] rounded-xl bg-emerald-500 px-5 text-sm font-bold text-stone-950"
                  >
                    Забрати {riskScene.currentAmount.toLocaleString('uk-UA')}
                  </button>
                </div>
              </div>
            )}

            {riskScene.outcome === 'push' && (
              <div className="space-y-3">
                <div className="text-base font-bold text-amber-300">Нічия! Сума збережена.</div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleNextRiskRound}
                    className="min-h-[44px] rounded-xl bg-amber-500 px-5 text-sm font-bold text-stone-950"
                  >
                    Зіграти ще раз
                  </button>
                  <button
                    type="button"
                    onClick={() => setRiskScene(null)}
                    className="min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-bold text-stone-100"
                  >
                    Забрати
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
                onClick={() => setRiskScene(null)}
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
