import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, ShieldCheck } from 'lucide-react';
import woodPlaqueTex from '@/src/assets/images/monkey_bamboo_chute_hd_1796651892324.jpg';
import {
  SuperGameModuleProps,
  SuperGameResult,
  calculateCreditWin,
} from '../../shared/superGameContract';
import {
  HELMET_BET_THRESHOLD,
  RopeSlotState,
  SuperBoxOption,
  createInitialRopes,
  createSuperBoxes,
  getRopeItemLabelUk,
  isHazardOutcome,
} from './config/monkeyPrizes';
import { monkeyAudio } from './audio/monkeyAudio';
import {
  ActiveActionState,
  MonkeyCanvasStage,
} from './components/MonkeyCanvasStage';

const IDLE_ACTION: ActiveActionState = {
  phase: 'idle',
  targetRopeIndex: null,
  phaseStartMs: 0,
  outcome: null,
  lastWinCredits: 0,
  superBoxSide: null,
  superPrizeWon: false,
};

export const MonkeySuperGame: React.FC<SuperGameModuleProps> = ({
  bet,
  onComplete,
  onRequestNewSession,
}) => {
  const [ropes, setRopes] = useState<RopeSlotState[]>(() => createInitialRopes());
  const [hasHelmet, setHasHelmet] = useState<boolean>(
    () => bet.totalBet >= HELMET_BET_THRESHOLD
  );
  const [bonusWin, setBonusWin] = useState<number>(0);
  const [bonusMult, setBonusMult] = useState<number>(0);
  const [action, setAction] = useState<ActiveActionState>(IDLE_ACTION);
  const [superBoxes, setSuperBoxes] = useState<[SuperBoxOption, SuperBoxOption] | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    id: number;
    text: string;
    credits: number;
    tone: 'win' | 'helmet' | 'loss' | 'super';
  } | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [settledResult, setSettledResult] = useState<SuperGameResult | null>(null);
  const [resultCollected, setResultCollected] = useState(false);
  const resultCollectedRef = useRef(false);

  const settledSessionsRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  // Reset cleanly on new sessionId
  useEffect(() => {
    clearAllTimers();
    setRopes(createInitialRopes());
    setHasHelmet(bet.totalBet >= HELMET_BET_THRESHOLD);
    setBonusWin(0);
    setBonusMult(0);
    setAction({ ...IDLE_ACTION, phaseStartMs: performance.now() });
    setSuperBoxes(null);
    setStatusBanner(null);
    setSettledResult(null);
  }, [bet.sessionId, bet.totalBet]);

  useEffect(() => {
    monkeyAudio.startMusic();
    return () => {
      clearAllTimers();
      monkeyAudio.dispose();
    };
  }, []);

  const schedule = (fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    timersRef.current.push(id);
  };

  const finalizeGame = useCallback(
    (finalWin: number, finalMult: number, ropesPulled: number, superPrizeWon: boolean, summary: string) => {
      if (settledSessionsRef.current.has(bet.sessionId)) return;
      settledSessionsRef.current.add(bet.sessionId);

      const result: SuperGameResult = {
        sessionId: bet.sessionId,
        gameId: 'monkey-super-game',
        totalWin: finalWin,
        totalMultiplier: finalMult,
        finalizedAt: Date.now(),
        details: {
          lineBet: bet.lineBet,
          activeLines: bet.activeLines,
          totalBet: bet.totalBet,
          roundsCompleted: ropesPulled,
          superPrizeWon,
          summaryLabel: summary,
        },
      };

      setSettledResult(result);
    },
    [bet]
  );

  const handleSelectRope = (ropeIndex: number) => {
    if (settledResult || action.phase !== 'idle') return;
    const rope = ropes[ropeIndex];
    if (!rope || rope.pulled) return;

    monkeyAudio.playMonkeyChirp();

    // 1. Approach under chosen rope
    setAction({
      phase: 'approaching',
      targetRopeIndex: ropeIndex,
      phaseStartMs: performance.now(),
      outcome: rope.outcome,
      lastWinCredits: 0,
      superBoxSide: null,
      superPrizeWon: false,
    });

    // 2. Grab rope
    schedule(() => {
      setAction((prev) => ({
        ...prev,
        phase: 'grabbing',
        phaseStartMs: performance.now(),
      }));
    }, 340);

    // 3. Pull / stretch tension
    schedule(() => {
      monkeyAudio.playRopeStretch();
      setAction((prev) => ({
        ...prev,
        phase: 'pulling',
        phaseStartMs: performance.now(),
      }));
    }, 560);

    // 4. Yank rope sharply
    schedule(() => {
      monkeyAudio.playRopeYank();
      setAction((prev) => ({
        ...prev,
        phase: 'yanking',
        phaseStartMs: performance.now(),
      }));
    }, 1080);

    // 5. Rope recoils & object drops from overhead chute
    schedule(() => {
      setRopes((prev) =>
        prev.map((r, i) => (i === ropeIndex ? { ...r, pulled: true } : r))
      );
      setAction((prev) => ({
        ...prev,
        phase: 'dropping',
        phaseStartMs: performance.now(),
      }));
    }, 1300);

    // 6. Resolve impact & reaction
    schedule(() => {
      const updatedPulledCount = ropes.filter((r) => r.pulled).length + 1;

      if (isHazardOutcome(rope.outcome)) {
        if (hasHelmet) {
          // Helmet absorbs anvil/brick hit once!
          monkeyAudio.playHelmetClang();
          setHasHelmet(false);
          setAction((prev) => ({
            ...prev,
            phase: 'react_helmet_save',
            phaseStartMs: performance.now(),
          }));
          setStatusBanner({
            id: Date.now(),
            text: `ШЛЕМ РОЗБИТО (${getRopeItemLabelUk(rope.outcome)}) — МАВПА ВРЯТОВАНА!`,
            credits: 0,
            tone: 'helmet',
          });

          schedule(() => {
            if (updatedPulledCount >= 5) {
              // All 5 ropes cleared -> Stage 2 Super Game!
              setSuperBoxes(createSuperBoxes());
              setAction({
                phase: 'super_stage_wait',
                targetRopeIndex: null,
                phaseStartMs: performance.now(),
                outcome: null,
                lastWinCredits: 0,
                superBoxSide: null,
                superPrizeWon: false,
              });
            } else {
              setAction({ ...IDLE_ACTION, phaseStartMs: performance.now() });
            }
          }, 950);
        } else {
          // Bonked without helmet -> bonus ends, keep accumulated winnings
          monkeyAudio.playAnvilBonk();
          setAction((prev) => ({
            ...prev,
            phase: 'react_bonk',
            phaseStartMs: performance.now(),
          }));
          setStatusBanner({
            id: Date.now(),
            text: `${getRopeItemLabelUk(rope.outcome)} БОНУСНУ ГРУ ЗАВЕРШЕНО`,
            credits: bonusWin,
            tone: 'loss',
          });

          schedule(() => {
            finalizeGame(
              bonusWin,
              bonusMult,
              updatedPulledCount,
              false,
              `Пройдено шнурів: ${updatedPulledCount - 1} із 5`
            );
          }, 1250);
        }
      } else {
        // Fruit prize win!
        const winCredits = calculateCreditWin(bet.totalBet, rope.multiplier);
        const nextTotalWin = bonusWin + winCredits;
        const nextTotalMult = bonusMult + rope.multiplier;

        monkeyAudio.playFruitWin();
        setBonusWin(nextTotalWin);
        setBonusMult(nextTotalMult);

        setAction((prev) => ({
          ...prev,
          phase: 'react_win',
          phaseStartMs: performance.now(),
          lastWinCredits: winCredits,
        }));
        setStatusBanner({
          id: Date.now(),
          text: `${getRopeItemLabelUk(rope.outcome)} · x${rope.multiplier}`,
          credits: winCredits,
          tone: 'win',
        });

        schedule(() => {
          if (updatedPulledCount >= 5) {
            // All 5 ropes safely pulled -> Trigger authentic Stage 2 Super Game!
            monkeyAudio.playSuperVictory();
            setSuperBoxes(createSuperBoxes());
            setAction({
              phase: 'super_stage_wait',
              targetRopeIndex: null,
              phaseStartMs: performance.now(),
              outcome: null,
              lastWinCredits: 0,
              superBoxSide: null,
              superPrizeWon: false,
            });
          } else {
            setAction({ ...IDLE_ACTION, phaseStartMs: performance.now() });
          }
        }, 980);
      }
    }, 1820);
  };

  const handleSelectSuperBox = (side: 'left' | 'right') => {
    if (settledResult || action.phase !== 'super_stage_wait' || !superBoxes) return;

    const chosenBox = superBoxes.find((b) => b.side === side);
    if (!chosenBox || chosenBox.opened) return;

    monkeyAudio.playMonkeyChirp();
    setAction({
      phase: 'super_stage_open',
      targetRopeIndex: null,
      phaseStartMs: performance.now(),
      outcome: null,
      lastWinCredits: 0,
      superBoxSide: side,
      superPrizeWon: chosenBox.hasSuperPrize,
    });

    schedule(() => {
      const updatedBoxes: [SuperBoxOption, SuperBoxOption] = [
        superBoxes[0].side === side ? { ...superBoxes[0], opened: true } : superBoxes[0],
        superBoxes[1].side === side ? { ...superBoxes[1], opened: true } : superBoxes[1],
      ];
      setSuperBoxes(updatedBoxes);

      const superWinCredits = chosenBox.hasSuperPrize
        ? calculateCreditWin(bet.totalBet, chosenBox.multiplier)
        : 0;
      const finalWin = bonusWin + superWinCredits;
      const finalMult = bonusMult + chosenBox.multiplier;

      if (chosenBox.hasSuperPrize) {
        monkeyAudio.playSuperVictory();
        setBonusWin(finalWin);
        setBonusMult(finalMult);
        setAction((prev) => ({
          ...prev,
          phase: 'super_victory',
          phaseStartMs: performance.now(),
          lastWinCredits: superWinCredits,
        }));
        setStatusBanner({
          id: Date.now(),
          text: `СУПЕР ПРИЗ! x${chosenBox.multiplier}`,
          credits: superWinCredits,
          tone: 'super',
        });
      } else {
        monkeyAudio.playRopeYank();
        setStatusBanner({
          id: Date.now(),
          text: 'ПОРОЖНЬО · ЗБЕРЕЖЕНО ВИГРАШ ІЗ ШНУРІВ',
          credits: bonusWin,
          tone: 'win',
        });
      }

      schedule(() => {
        finalizeGame(
          finalWin,
          finalMult,
          5,
          chosenBox.hasSuperPrize,
          chosenBox.hasSuperPrize
            ? `Суперприз x${chosenBox.multiplier} + 5 шнурів`
            : 'Усі 5 шнурів пройдено'
        );
      }, 1350);
    }, 520);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    monkeyAudio.setMuted(next);
  };

  const isStage2 =
    action.phase === 'super_stage_wait' ||
    action.phase === 'super_stage_open' ||
    action.phase === 'super_victory';

  return (
    <section
      aria-label="Monkey Super Game"
      className="relative flex flex-col w-full h-full min-h-[600px] bg-emerald-950 text-amber-50 overflow-hidden select-none"
    >
      {/* Top 2005-2007 Wooden Jungle Arcade HUD */}
      <header
        className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b-2 border-amber-500/70 shadow-lg bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(rgba(28, 16, 8, 0.84), rgba(20, 12, 6, 0.9)), url(${woodPlaqueTex})`,
        }}
      >
        <div className="flex items-center gap-3">
          <div className="px-3 py-1 rounded border border-lime-400/75 bg-gradient-to-b from-lime-700/80 to-emerald-950/95">
            <span className="font-display text-sm sm:text-base font-extrabold tracking-wider text-yellow-200">
              MONKEY SUPER GAME
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-lime-200/90">
            <ShieldCheck className={`w-4 h-4 ${hasHelmet ? 'text-yellow-300' : 'text-stone-500'}`} />
            <span>
              {hasHelmet
                ? 'ШЛЕМ АКТИВНИЙ (РЯТУЄ ВІД КОКОСА / КОВАДЛА 1 РАЗ)'
                : `БЕЗ ШЛЕМА (ПОТРІБНА СТАВКА ≥ ${HELMET_BET_THRESHOLD})`}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-amber-200/75">КРЕДИТ</div>
            <div className="font-arcade-mono text-sm sm:text-base font-bold text-white">
              {bet.balance.toLocaleString('uk-UA')}
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-amber-200/75">
              СТАВКА ({bet.activeLines} ЛІН. × {bet.lineBet})
            </div>
            <div className="font-arcade-mono text-sm sm:text-base font-bold text-lime-200">
              {bet.totalBet.toLocaleString('uk-UA')}
            </div>
          </div>

          <div className="px-3 py-1 rounded border border-yellow-300/85 bg-emerald-950/90 text-right">
            <div className="text-[10px] uppercase tracking-wider text-yellow-200/85">ВИГРАШ</div>
            <div className="font-arcade-mono text-base sm:text-lg font-extrabold text-yellow-300">
              {bonusWin.toLocaleString('uk-UA')}
            </div>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Увімкнути звук' : 'Вимкнути звук'}
            className="p-2 rounded-lg border border-amber-500/60 bg-stone-900/85 text-amber-100 hover:border-yellow-300 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Canvas Stage: Jungle, 5 Physics Ropes, Articulated Monkey */}
      <main className="relative flex-1 min-h-[380px] w-full overflow-hidden">
        <MonkeyCanvasStage
          ropes={ropes}
          hasHelmet={hasHelmet}
          action={action}
          superBoxes={superBoxes}
          onSelectRope={handleSelectRope}
          onSelectSuperBox={handleSelectSuperBox}
        />

        {/* Floating Outcome Banner */}
        {statusBanner && !settledResult && (
          <div
            key={statusBanner.id}
            className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center px-4"
          >
            <div
              className={`animate-float-win px-5 py-2.5 rounded-xl border-2 shadow-2xl flex items-center gap-3 ${
                statusBanner.tone === 'loss'
                  ? 'border-red-400 bg-red-950/95 text-red-100'
                  : statusBanner.tone === 'helmet'
                    ? 'border-yellow-300 bg-amber-900/95 text-yellow-100'
                    : statusBanner.tone === 'super'
                      ? 'border-yellow-200 bg-gradient-to-r from-lime-600 via-amber-500 to-lime-600 text-stone-950'
                      : 'border-lime-300 bg-emerald-950/95 text-yellow-200'
              }`}
            >
              <span className="font-display text-sm sm:text-base font-extrabold tracking-wide">
                {statusBanner.text}
              </span>
              {statusBanner.credits > 0 && (
                <span className="font-arcade-mono text-base sm:text-lg font-extrabold">
                  +{statusBanner.credits.toLocaleString('uk-UA')}
                </span>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Classic 2005-2007 Igrosoft 5-Button Cabinet Control Strip */}
      <footer
        className="relative z-20 px-4 py-3 border-t-2 border-amber-500/70 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(rgba(22, 13, 6, 0.88), rgba(14, 8, 4, 0.95)), url(${woodPlaqueTex})`,
        }}
      >
        {isStage2 && superBoxes ? (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-2xl mx-auto">
            <span className="text-xs sm:text-sm font-bold text-yellow-200 tracking-wide">
              СУПЕРГРА · ОБЕРІТЬ ТОТЕМ ІЗ ПРИЗОМ:
            </span>
            <div className="flex items-center gap-3">
              {superBoxes.map((box) => (
                <button
                  key={box.side}
                  type="button"
                  disabled={action.phase !== 'super_stage_wait' || box.opened}
                  onClick={() => handleSelectSuperBox(box.side)}
                  className="px-5 py-2.5 rounded-xl border-2 border-yellow-300 bg-gradient-to-b from-amber-500 to-amber-700 text-stone-950 font-extrabold text-xs sm:text-sm shadow-md hover:brightness-110 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {box.labelUk} ({box.cabinetLineLabel})
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-4xl mx-auto">
            {ropes.map((rope) => {
              const disabled = rope.pulled || action.phase !== 'idle' || Boolean(settledResult);
              const isActiveTarget = action.targetRopeIndex === rope.index && action.phase !== 'idle';
              return (
                <button
                  key={rope.index}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectRope(rope.index)}
                  className={`flex-1 min-w-[100px] max-w-[165px] px-3 py-2.5 rounded-xl border-2 font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
                    rope.pulled
                      ? 'border-stone-700 bg-stone-900/75 text-stone-500 cursor-default'
                      : isActiveTarget
                        ? 'border-yellow-200 bg-gradient-to-b from-yellow-400 to-amber-600 text-stone-950 scale-95'
                        : 'border-lime-300/80 bg-gradient-to-b from-lime-600 to-emerald-800 text-white shadow-[0_3px_0_#064e3b] hover:brightness-110 active:translate-y-0.5 disabled:opacity-60'
                  }`}
                >
                  {rope.pulled
                    ? `#${rope.index + 1} · ${getRopeItemLabelUk(rope.outcome)}`
                    : `ШНУР #${rope.index + 1} (${rope.cabinetLineLabel})`}
                </button>
              );
            })}
          </div>
        )}
      </footer>

      {/* Final Settlement Overlay */}
      {settledResult && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-lime-400 bg-gradient-to-b from-emerald-950 via-stone-900 to-stone-950 p-6 text-center shadow-[0_0_55px_rgba(132,204,22,0.45)]">
            <p className="text-xs uppercase tracking-[0.2em] text-lime-300 font-bold">
              MONKEY SUPER GAME ЗАВЕРШЕНО
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-yellow-300 mt-1">
              {settledResult.totalWin > 0 ? 'БОНУСНИЙ ВИГРАШ' : 'УДАР ЗУПИНИВ МАВПУ'}
            </h3>

            <div className="my-4 py-3 px-4 rounded-xl border border-lime-500/50 bg-stone-950/90">
              <div className="font-arcade-mono text-3xl sm:text-4xl font-extrabold text-yellow-300">
                +{settledResult.totalWin.toLocaleString('uk-UA')}
              </div>
              <div className="mt-1 text-xs text-lime-200/80 font-arcade-mono">
                x{settledResult.totalMultiplier} від ставки · {settledResult.details.summaryLabel}
              </div>
            </div>

            <p className="text-xs text-stone-300 mb-5">
              {resultCollected
                ? 'Виграш підтверджено та передано основному автомату для зарахування.'
                : 'Перевірте суму та натисніть кнопку нижче. До підтвердження виграш не зараховується.'}
            </p>

            <button
              type="button"
              disabled={resultCollected}
              onClick={() => {
                if (!settledResult || resultCollectedRef.current) return;
                resultCollectedRef.current = true;
                setResultCollected(true);
                onComplete(settledResult);
              }}
              className="inline-flex min-h-12 items-center justify-center gap-2 px-6 py-3 rounded-xl border border-lime-200 bg-gradient-to-b from-lime-500 to-emerald-700 text-stone-950 font-extrabold text-sm hover:brightness-110 cursor-pointer disabled:cursor-default disabled:opacity-75"
            >
              {resultCollected ? 'ВИГРАШ ПІДТВЕРДЖЕНО' : 'ЗАБРАТИ ВИГРАШ'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
