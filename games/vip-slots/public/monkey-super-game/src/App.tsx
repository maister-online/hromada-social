/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import { MonkeySuperGame } from './games/monkey-super-game';
import {
  SuperGameBetInput,
  SuperGameResult,
} from './shared/superGameContract';

function makeSessionId(): string {
  return `mnk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const LINE_BET_OPTIONS = [1, 2, 5, 10, 25];
const ACTIVE_LINES_OPTIONS = [1, 3, 5, 7, 9];
const params = new URLSearchParams(window.location.search);
const embedded = params.get('embedded') === '1';

function readNumberParam(name: string, fallback: number, min = 1): number {
  const value = Number(params.get(name));
  return Number.isFinite(value) && value >= min ? value : fallback;
}

export default function App() {
  // In embedded mode the slot machine is authoritative: use its exact round,
  // line bet, active lines and balance instead of the standalone demo defaults.
  const [lineBet, setLineBet] = useState<number>(() => readNumberParam('lineBet', 5));
  const [activeLines, setActiveLines] = useState<number>(() => {
    const value = readNumberParam('activeLines', 9);
    return ACTIVE_LINES_OPTIONS.includes(value) ? value : 9;
  });
  const [balance, setBalance] = useState<number>(() => readNumberParam('balance', 10000, 0));
  const [sessionId, setSessionId] = useState<string>(() => params.get('sessionId') || makeSessionId());
  const [lastSettled, setLastSettled] = useState<SuperGameResult | null>(null);

  const hostSettledIdsRef = useRef<Set<string>>(new Set());
  const totalBet = lineBet * activeLines;

  const betPayload: SuperGameBetInput = useMemo(
    () => ({ lineBet, activeLines, totalBet, balance, sessionId }),
    [lineBet, activeLines, totalBet, balance, sessionId]
  );

  const handleNewSession = useCallback(() => {
    setLastSettled(null);
    setSessionId(makeSessionId());
  }, []);

  const handleSuperGameComplete = useCallback((result: SuperGameResult) => {
    if (hostSettledIdsRef.current.has(result.sessionId)) return;
    hostSettledIdsRef.current.add(result.sessionId);

    if (embedded) {
      // The parent slot machine performs the single authoritative credit.
      window.parent.postMessage(
        { type: 'MONKEY_SUPER_GAME_COMPLETE', result },
        window.location.origin
      );
      setLastSettled(result);
      return;
    }

    setBalance((prev) => prev + result.totalWin);
    setLastSettled(result);
  }, []);

  return (
    <div className="flex flex-col w-full h-screen min-h-screen bg-stone-950 text-stone-100 overflow-hidden">
      {!embedded && (
        <nav
          aria-label="Параметри ставки автомата"
          className="relative z-50 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-stone-950 border-b border-stone-800 text-xs"
        >
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-md font-bold bg-lime-500 text-stone-950 whitespace-nowrap">
              Monkey Super Game
            </span>
            <button
              type="button"
              onClick={handleNewSession}
              className="px-2.5 py-1 rounded-md font-semibold bg-stone-900 text-stone-200 border border-stone-700 hover:bg-stone-800 cursor-pointer whitespace-nowrap"
            >
              Новий раунд
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-stone-300">
              <span className="text-[11px] text-stone-400">Ставка/лінію:</span>
              <select
                value={lineBet}
                onChange={(e) => setLineBet(Number(e.target.value))}
                className="bg-stone-900 border border-stone-700 rounded px-1.5 py-0.5 font-arcade-mono text-xs text-lime-200"
              >
                {LINE_BET_OPTIONS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-stone-300">
              <span className="text-[11px] text-stone-400">Лінії:</span>
              <select
                value={activeLines}
                onChange={(e) => setActiveLines(Number(e.target.value))}
                className="bg-stone-900 border border-stone-700 rounded px-1.5 py-0.5 font-arcade-mono text-xs text-lime-200"
              >
                {ACTIVE_LINES_OPTIONS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>

            <div className="font-arcade-mono text-stone-300 whitespace-nowrap">
              <span className="text-stone-400">Заг. ставка: </span>
              <strong className="text-lime-300">{totalBet}</strong>
            </div>

            <div className="font-arcade-mono text-stone-300 whitespace-nowrap">
              <span className="text-stone-400">Баланс: </span>
              <strong className="text-emerald-300">{balance.toLocaleString('uk-UA')}</strong>
              {lastSettled && (
                <span className="ml-1.5 text-yellow-300">
                  (+{lastSettled.totalWin.toLocaleString('uk-UA')})
                </span>
              )}
            </div>
          </div>
        </nav>
      )}

      <div className="flex-1 min-h-0 w-full">
        <MonkeySuperGame
          key={`monkey-${sessionId}`}
          bet={betPayload}
          onComplete={handleSuperGameComplete}
          onRequestNewSession={handleNewSession}
        />
      </div>
    </div>
  );
}
