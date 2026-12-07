import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { AudioSettings, GameId, ScreenView, WalletTransaction } from './types/slot';
import { DemoWalletAdapter, type GameWalletAdapter } from './wallet/GameWalletAdapter';
import { ParentWalletAdapter } from './wallet/ParentWalletAdapter';
import {
  contributeAndEvaluateJackpot,
  createInitialJackpotState,
  JACKPOT_CONFIG,
  loadJackpotState,
  saveJackpotState,
  type JackpotState,
  type JackpotTier,
  type JackpotWinEvent,
} from './engines/jackpotEngine';
import {
  evaluateJackpotWithServer,
  requestAztecDiamondRows,
  requestAztecDrumMultiplier,
  requestAztecPyramids,
  requestMonkeyRopes,
  requestMonkeySuperTablets,
} from './engines/serverRngClient';
import { soundEngine } from './audio/soundEngine';
import { LobbyScreen } from './components/LobbyScreen';
import { SlotTopHeader } from './components/SlotTopHeader';
import { AztecGoldGame, type AztecSavedState } from './components/AztecGoldGame';
import { CrazyMonkeyGame, type MonkeySavedState } from './components/CrazyMonkeyGame';
import { HelpAndMathModal, HistoryModal, PaytableModal } from './components/SlotModals';
import { DemoAndTestHub, type SandboxLaunchAction } from './components/DemoAndTestHub';

const SCREEN_STORAGE_KEY = 'dp_vip_slots_screen_v1';
const AZTEC_STATE_STORAGE_KEY = 'dp_vip_slots_aztec_v2';
const MONKEY_STATE_STORAGE_KEY = 'dp_vip_slots_monkey_v2';

const DEFAULT_AZTEC_STATE: AztecSavedState = {
  stops: [0, 3, 7, 11, 4],
  lineBetIdx: 2, // 1 * 50 = 50 total bet
  activeLines: 21,
  lastWin: 0,
  riskableWin: 0,
  riskRoundId: null,
  freeSpinsLeft: 0,
  freeSpinMultiplier: 1,
  isFastSpin: false,
  bonusStage: { type: 'none' },
  riskScene: null,
};

const DEFAULT_MONKEY_STATE: MonkeySavedState = {
  stops: [2, 8, 12, 5, 14],
  lineBetIdx: 2, // 5 * 9 = 45 total bet (helmet active!)
  activeLines: 9,
  lastWin: 0,
  riskableWin: 0,
  riskRoundId: null,
  isFastSpin: false,
  bonusScene: null,
  riskScene: null,
};

type SandboxSessionState =
  | {
      key: string;
      gameId: 'crazy_monkey';
      monkeyState: MonkeySavedState;
    }
  | {
      key: string;
      gameId: 'aztec_gold';
      aztecState: AztecSavedState;
    };

function loadJsonFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T> | null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function sanitizeAztecState(state: AztecSavedState): AztecSavedState {
  const validStops =
    Array.isArray(state.stops) && state.stops.length === 5 && state.stops.every((n) => Number.isFinite(n))
      ? state.stops
      : DEFAULT_AZTEC_STATE.stops;
  const validBonus =
    state.bonusStage && typeof state.bonusStage === 'object' && 'type' in state.bonusStage
      ? state.bonusStage
      : DEFAULT_AZTEC_STATE.bonusStage;
  return {
    ...DEFAULT_AZTEC_STATE,
    ...state,
    stops: validStops,
    lineBetIdx: Number.isFinite(state.lineBetIdx) ? Math.max(0, Math.min(4, state.lineBetIdx)) : 2,
    activeLines: Number.isFinite(state.activeLines) ? Math.max(1, Math.min(50, state.activeLines)) : 50,
    lastWin: Number.isFinite(state.lastWin) ? Math.max(0, state.lastWin) : 0,
    riskableWin: Number.isFinite(state.riskableWin) ? Math.max(0, state.riskableWin) : 0,
    freeSpinsLeft: Number.isFinite(state.freeSpinsLeft) ? Math.max(0, state.freeSpinsLeft) : 0,
    bonusStage: validBonus,
    riskScene: state.riskScene?.active ? state.riskScene : null,
  };
}

function sanitizeMonkeyState(state: MonkeySavedState): MonkeySavedState {
  const validStops =
    Array.isArray(state.stops) && state.stops.length === 5 && state.stops.every((n) => Number.isFinite(n))
      ? state.stops
      : DEFAULT_MONKEY_STATE.stops;
  const validBonus =
    state.bonusScene &&
    state.bonusScene.active &&
    Array.isArray(state.bonusScene.ropes) &&
    state.bonusScene.ropes.length === 5
      ? state.bonusScene
      : null;
  return {
    ...DEFAULT_MONKEY_STATE,
    ...state,
    stops: validStops,
    lineBetIdx: Number.isFinite(state.lineBetIdx) ? Math.max(0, Math.min(4, state.lineBetIdx)) : 2,
    activeLines: [1, 3, 5, 7, 9].includes(state.activeLines) ? state.activeLines : 9,
    lastWin: Number.isFinite(state.lastWin) ? Math.max(0, state.lastWin) : 0,
    riskableWin: Number.isFinite(state.riskableWin) ? Math.max(0, state.riskableWin) : 0,
    bonusScene: validBonus,
    riskScene: state.riskScene?.active ? state.riskScene : null,
  };
}

class GameErrorBoundary extends React.Component<
  { onReset: () => void; children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { onReset: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Непередбачена помилка інтерфейсу' };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#080b09] text-stone-100 p-6 text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-amber-300">
            Виникла помилка відображення автомата
          </h2>
          <p className="max-w-md text-sm text-stone-300">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset();
            }}
            className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-black text-stone-950 cursor-pointer hover:brightness-110"
          >
            Скинути стан і повернутися до меню ігор
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const requestedHostGame = new URLSearchParams(window.location.search).get('game');
  const isHostEmbedded = window.parent !== window && (requestedHostGame === 'aztec_gold' || requestedHostGame === 'crazy_monkey');
  const walletAdapter: GameWalletAdapter = useMemo(() => isHostEmbedded ? new ParentWalletAdapter() : new DemoWalletAdapter(10000), [isHostEmbedded]);

  const [screen, setScreen] = useState<ScreenView>(() => {
    if (isHostEmbedded) return requestedHostGame === 'crazy_monkey' ? 'crazy_monkey' : 'aztec_gold';
    if (typeof window === 'undefined' || !window.localStorage) return 'lobby';
    const saved = window.localStorage.getItem(SCREEN_STORAGE_KEY);
    if (saved === 'aztec_gold' || saved === 'crazy_monkey' || saved === 'lobby') {
      return saved;
    }
    return 'lobby';
  });

  const [balance, setBalance] = useState<number>(isHostEmbedded ? 0 : 10000);
  const [currencyLabel, setCurrencyLabel] = useState<string>(isHostEmbedded ? 'ІГРОВІ ГРОШІ' : 'КРД (ДЕМО)');
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);

  const [audio, setAudio] = useState<AudioSettings>(() => soundEngine.getSettings());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [inBonus, setInBonus] = useState<boolean>(false);
  const [isBusySpinning, setIsBusySpinning] = useState<boolean>(false);

  // Persistent per-game state (real player session)
  const [aztecState, setAztecState] = useState<AztecSavedState>(() =>
    sanitizeAztecState(loadJsonFromStorage<AztecSavedState>(AZTEC_STATE_STORAGE_KEY, DEFAULT_AZTEC_STATE))
  );
  const [monkeyState, setMonkeyState] = useState<MonkeySavedState>(() =>
    sanitizeMonkeyState(loadJsonFromStorage<MonkeySavedState>(MONKEY_STATE_STORAGE_KEY, DEFAULT_MONKEY_STATE))
  );

  // 4-Tier VIP Jackpot persistent state
  const [jackpotState, setJackpotState] = useState<JackpotState>(() => loadJackpotState());
  const [activeJackpotWin, setActiveJackpotWin] = useState<JackpotWinEvent | null>(null);
  const [highlightedJackpotTier, setHighlightedJackpotTier] = useState<JackpotTier | null>(null);

  // ==================== ISOLATED SANDBOX & PROBABILITY TEST LAB STATE ====================
  // Strictly isolated in-memory: NEVER reads/writes DemoWalletAdapter or real localStorage balance/jackpots!
  const [demoHubOpen, setDemoHubOpen] = useState<boolean>(false);
  const [sandboxBalance, setSandboxBalance] = useState<number>(10000);
  const [sandboxJackpotState, setSandboxJackpotState] = useState<JackpotState>(() =>
    createInitialJackpotState()
  );
  const [sandboxSession, setSandboxSession] = useState<SandboxSessionState | null>(null);
  const [sandboxJackpotWin, setSandboxJackpotWin] = useState<JackpotWinEvent | null>(null);

  // Modals
  const [paytableModal, setPaytableModal] = useState<{
    open: boolean;
    gameId: GameId;
    lineBet: number;
    activeLines?: number;
  }>({
    open: false,
    gameId: 'aztec_gold',
    lineBet: 1,
    activeLines: 21,
  });
  const [helpModal, setHelpModal] = useState<{
    open: boolean;
    tab: 'rules' | 'math' | 'wallet' | 'jackpot';
  }>({
    open: false,
    tab: 'rules',
  });
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SCREEN_STORAGE_KEY, screen);
    } catch {
      // ignore
    }
  }, [screen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(AZTEC_STATE_STORAGE_KEY, JSON.stringify(aztecState));
    } catch {
      // ignore
    }
  }, [aztecState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MONKEY_STATE_STORAGE_KEY, JSON.stringify(monkeyState));
    } catch {
      // ignore
    }
  }, [monkeyState]);

  useEffect(() => {
    saveJackpotState(jackpotState);
  }, [jackpotState]);

  const syncWalletState = useCallback(async () => {
    const [bal, hist] = await Promise.all([
      walletAdapter.getBalance(),
      walletAdapter.getHistory(60),
    ]);
    setBalance(bal.available);
    setCurrencyLabel(bal.currencyLabel);
    setTransactions(hist);
  }, [walletAdapter]);

  useEffect(() => {
    syncWalletState();
  }, [syncWalletState]);

  useEffect(() => {
    if (!isHostEmbedded || !(walletAdapter instanceof ParentWalletAdapter)) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const d = event.data;
      if (!d || (d.type !== 'GAME_HOST_INIT' && d.type !== 'GAME_HOST_BALANCE') || !Number.isFinite(d.balance)) return;
      walletAdapter.setHostBalance(d.balance);
      setCurrencyLabel('ІГРОВІ ГРОШІ');
      void syncWalletState();
    };
    window.addEventListener('message',receive);
    window.parent.postMessage({type:'GAME_READY'},window.location.origin);
    return () => window.removeEventListener('message',receive);
  },[isHostEmbedded,walletAdapter,syncWalletState]);

  // In the embedded game, every visible Back/Exit control must leave the
  // slot iframe and return to the host's Game Club, never to the slot picker.
  useEffect(() => {
    if (!isHostEmbedded) return;
    const leaveToGameClub = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest('button, a, [role="button"]');
      if (!control) return;
      const label = [
        control.textContent || '',
        control.getAttribute('aria-label') || '',
        control.getAttribute('title') || '',
      ].join(' ').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!/(^|\b)(back|назад|повернутися|вийти|exit|back to lobby)(\b|$)/i.test(label)) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      window.parent.postMessage({ type: 'GAME_EXIT' }, window.location.origin);
    };
    document.addEventListener('click', leaveToGameClub, true);
    return () => document.removeEventListener('click', leaveToGameClub, true);
  }, [isHostEmbedded]);

  useEffect(() => {
    soundEngine.syncMusicForScreen(sandboxSession ? sandboxSession.gameId : screen, inBonus);
  }, [screen, sandboxSession, inBonus]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleAudioChange = useCallback((next: AudioSettings) => {
    soundEngine.unlock();
    soundEngine.setSettings(next);
    setAudio(next);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen restriction in embedded iframe
    }
  }, []);

  const handleDebitStake = useCallback(
    async (roundId: string, amount: number, description: string): Promise<string> => {
      const gameId: GameId = screen === 'crazy_monkey' ? 'crazy_monkey' : 'aztec_gold';
      const tx = await walletAdapter.debitStake({
        gameId,
        roundId,
        amount,
        idempotencyKey: `debit-${roundId}-${Date.now()}`,
        description,
      });
      await syncWalletState();
      return tx.id;
    },
    [screen, walletAdapter, syncWalletState]
  );

  const handleCreditWin = useCallback(
    async (
      roundId: string,
      amount: number,
      description: string,
      idempotencyKey?: string
    ): Promise<void> => {
      const gameId: GameId = screen === 'crazy_monkey' ? 'crazy_monkey' : 'aztec_gold';
      await walletAdapter.creditWin({
        gameId,
        roundId,
        amount,
        idempotencyKey: idempotencyKey ?? `credit-${roundId}-${Date.now()}-${Math.random()}`,
        description,
      });
      await syncWalletState();
    },
    [screen, walletAdapter, syncWalletState]
  );

  const handleRefundError = useCallback(
    async (
      roundId: string,
      originalDebitId: string,
      amount: number,
      reason: string
    ): Promise<void> => {
      const gameId: GameId = screen === 'crazy_monkey' ? 'crazy_monkey' : 'aztec_gold';
      await walletAdapter.refundOnError({
        gameId,
        roundId,
        originalDebitId,
        amount,
        idempotencyKey: `refund-${roundId}-${originalDebitId}`,
        reason,
      });
      await syncWalletState();
    },
    [screen, walletAdapter, syncWalletState]
  );

  const handleJackpotRoll = useCallback(
    async (roundId: string, totalBet: number): Promise<void> => {
      const gameId: GameId = screen === 'crazy_monkey' ? 'crazy_monkey' : 'aztec_gold';
      const { nextState, winEvent } = await evaluateJackpotWithServer(jackpotState, {
        gameId,
        roundId,
        totalBet,
      });
      setJackpotState(nextState);
      saveJackpotState(nextState);

      if (winEvent) {
        const cfg = JACKPOT_CONFIG[winEvent.tier];
        soundEngine.playJackpotWin(winEvent.tier);
        setHighlightedJackpotTier(winEvent.tier);
        await walletAdapter.creditWin({
          gameId: winEvent.gameId,
          roundId: winEvent.roundId,
          amount: winEvent.amount,
          idempotencyKey: `credit-jackpot-${winEvent.id}`,
          description: `VIP Jackpot · ${cfg.labelUk} (${winEvent.gameId === 'aztec_gold' ? 'Aztec Gold' : 'Crazy Monkey'})`,
        });
        await syncWalletState();
        setActiveJackpotWin(winEvent);
      }
    },
    [screen, jackpotState, walletAdapter, syncWalletState]
  );

  const handleTopUpDemo = useCallback(async () => {
    if (walletAdapter.resetDemoBalance) {
      await walletAdapter.resetDemoBalance();
      await syncWalletState();
      soundEngine.playWin(false, 'aztec');
    }
  }, [walletAdapter, syncWalletState]);

  // ==================== SANDBOX WALLET CALLBACKS (NO-OP FOR REAL WALLET) ====================
  const handleSandboxDebit = useCallback(async (_roundId: string, amount: number): Promise<string> => {
    setSandboxBalance((b) => Math.max(0, Math.round((b - amount) * 100) / 100));
    return `SANDBOX-DEB-${Date.now()}`;
  }, []);

  const handleSandboxCredit = useCallback(async (_roundId: string, amount: number): Promise<void> => {
    setSandboxBalance((b) => Math.round((b + amount) * 100) / 100);
  }, []);

  const handleSandboxRefund = useCallback(
    async (_roundId: string, _orig: string, amount: number): Promise<void> => {
      setSandboxBalance((b) => Math.round((b + amount) * 100) / 100);
    },
    []
  );

  const handleSandboxJackpotRoll = useCallback(
    async (roundId: string, totalBet: number): Promise<void> => {
      const gameId: GameId = sandboxSession?.gameId ?? 'aztec_gold';
      const { nextState, winEvent } = contributeAndEvaluateJackpot(sandboxJackpotState, {
        gameId,
        roundId,
        totalBet,
      });
      setSandboxJackpotState(nextState);
      if (winEvent) {
        soundEngine.playJackpotWin(winEvent.tier);
        setSandboxBalance((b) => Math.round((b + winEvent.amount) * 100) / 100);
        setSandboxJackpotWin(winEvent);
      }
    },
    [sandboxSession?.gameId, sandboxJackpotState]
  );

  const handleSandboxUpdateAztec = useCallback(
    (updater: AztecSavedState | ((prev: AztecSavedState) => AztecSavedState)) => {
      setSandboxSession((prev) => {
        if (!prev || prev.gameId !== 'aztec_gold') return prev;
        const nextVal = typeof updater === 'function' ? updater(prev.aztecState) : updater;
        return { ...prev, aztecState: nextVal };
      });
    },
    []
  );

  const handleSandboxUpdateMonkey = useCallback(
    (updater: MonkeySavedState | ((prev: MonkeySavedState) => MonkeySavedState)) => {
      setSandboxSession((prev) => {
        if (!prev || prev.gameId !== 'crazy_monkey') return prev;
        const nextVal = typeof updater === 'function' ? updater(prev.monkeyState) : updater;
        return { ...prev, monkeyState: nextVal };
      });
    },
    []
  );

  const handleLaunchSandbox = useCallback(
    async (action: SandboxLaunchAction) => {
      const key = `SB-${Date.now()}`;

      try {
        if (action.kind === 'cm_cabinet') {
          setDemoHubOpen(false);
          setInBonus(false);
          setSandboxSession({
            key,
            gameId: 'crazy_monkey',
            monkeyState: { ...DEFAULT_MONKEY_STATE },
          });
          return;
        }

        if (action.kind === 'az_cabinet') {
          setDemoHubOpen(false);
          setInBonus(false);
          setSandboxSession({
            key,
            gameId: 'aztec_gold',
            aztecState: { ...DEFAULT_AZTEC_STATE },
          });
          return;
        }

        if (action.kind === 'jackpot_tier') {
          const { nextState, winEvent } = contributeAndEvaluateJackpot(sandboxJackpotState, {
            gameId: 'aztec_gold',
            roundId: `DEMO-JP-${Date.now()}`,
            totalBet: 50,
            forcedTier: action.tier,
          });
          setSandboxJackpotState(nextState);
          if (winEvent) {
            soundEngine.playJackpotWin(winEvent.tier);
            setSandboxBalance((b) => Math.round((b + winEvent.amount) * 100) / 100);
            setDemoHubOpen(false);
            setSandboxJackpotWin(winEvent);
          }
          return;
        }

      if (
        action.kind === 'cm_ropes_helmet' ||
        action.kind === 'cm_ropes_no_helmet' ||
        action.kind === 'cm_super_tablets'
      ) {
        const [ropes, tablets] = await Promise.all([
          requestMonkeyRopes(),
          requestMonkeySuperTablets(),
        ]);

        const isHelmet = action.kind !== 'cm_ropes_no_helmet';
        const totalBet = isHelmet ? 45 : 9;
        const lineBetIdx = isHelmet ? 2 : 0; // 5*9=45 vs 1*9=9
        const isDirectSuper = action.kind === 'cm_super_tablets';

        soundEngine.playBonusTrigger('monkey');
        setDemoHubOpen(false);
        setInBonus(true);
        setSandboxSession({
          key,
          gameId: 'crazy_monkey',
          monkeyState: {
            ...DEFAULT_MONKEY_STATE,
            lineBetIdx,
            bonusScene: {
              active: true,
              stage: isDirectSuper ? 'super_tablets' : 'ropes',
              roundId: key,
              totalBet,
              ropes,
              pulled: isDirectSuper
                ? [true, true, true, true, true]
                : [false, false, false, false, false],
              activeRopeIdx: null,
              fallingItem: null,
              monkeyPosIdx: 2,
              monkeyMood: isDirectSuper ? 'happy' : 'idle',
              helmetIntact: isHelmet,
              stage1Mult: isDirectSuper ? 12 : 0,
              superMult: 0,
              accumulatedMult: isDirectSuper ? 12 : 0,
              statusText: isDirectSuper
                ? 'ДЕМО СУПЕРБОНУС: оберіть ліву (3 LINE) або праву (7 LINE) табличку «?»!'
                : isHelmet
                ? 'ДЕМО: Захисна каска активна! Тягніть мотузки (1 / 3 / 5 / 7 / 9)'
                : 'ДЕМО (без каски): перша перешкода завершить бонус — тягніть мотузки!',
              tablets,
              pickedTabletIdx: null,
              credited: false,
            },
          },
        });
        return;
      }

      if (action.kind === 'az_pyramids') {
        const options = await requestAztecPyramids();
        soundEngine.playBonusTrigger('aztec');
        setDemoHubOpen(false);
        setInBonus(true);
        setSandboxSession({
          key,
          gameId: 'aztec_gold',
          aztecState: {
            ...DEFAULT_AZTEC_STATE,
            bonusStage: {
              type: 'pyramid',
              roundId: key,
              totalBet: 50,
              options,
              revealedIds: [],
              attemptsLeft: 3,
              currentMultiplier: 0,
              finished: false,
              unlockedDiamond: false,
              credited: false,
            },
          },
        });
        return;
      }

      if (action.kind === 'az_diamond_chamber') {
        const rows = await requestAztecDiamondRows();
        soundEngine.playBonusTrigger('aztec');
        setDemoHubOpen(false);
        setInBonus(true);
        setSandboxSession({
          key,
          gameId: 'aztec_gold',
          aztecState: {
            ...DEFAULT_AZTEC_STATE,
            bonusStage: {
              type: 'diamond',
              roundId: key,
              totalBet: 50,
              baseMultiplier: 30,
              level: 0,
              rows,
              pickedPerLevel: [null, null, null, null, null],
              shamanRows: [false, false, false, false, false],
              accumulatedMultiplier: 30,
              endedByCobra: false,
              finished: false,
              statusText:
                'ДЕМО АЛМАЗНОЇ КІМНАТИ: оберіть кам’яний блок на Рівні 1 (Шаман відкриє весь рядок!).',
              credited: false,
            },
          },
        });
        return;
      }

      if (action.kind === 'az_drum') {
        const drumMult = await requestAztecDrumMultiplier();
        soundEngine.playBonusTrigger('aztec');
        setDemoHubOpen(false);
        setInBonus(true);
        setSandboxSession({
          key,
          gameId: 'aztec_gold',
          aztecState: {
            ...DEFAULT_AZTEC_STATE,
            freeSpinsLeft: 10,
            freeSpinMultiplier: drumMult,
            bonusStage: {
              type: 'drum',
              freeSpinsAwarded: 10,
              targetMultiplier: drumMult,
              spinning: true,
              settled: false,
            },
          },
        });
        window.setTimeout(() => {
          soundEngine.playDrumStop(drumMult);
          setSandboxSession((curr) =>
            curr && curr.gameId === 'aztec_gold' && curr.aztecState.bonusStage?.type === 'drum'
              ? {
                  ...curr,
                  aztecState: {
                    ...curr.aztecState,
                    bonusStage: {
                      ...curr.aztecState.bonusStage,
                      spinning: false,
                      settled: true,
                    },
                  },
                }
              : curr
          );
        }, 1600);
      }
    } catch {
      // Safeguard against unexpected async errors during demo launch
    }
    },
    [sandboxJackpotState]
  );

  const exitSandboxSession = useCallback(() => {
    setSandboxSession(null);
    setInBonus(false);
    setDemoHubOpen(true);
  }, []);

  const handleHardRecover = useCallback(() => {
    setSandboxSession(null);setInBonus(false);setIsBusySpinning(false);
    setAztecState(DEFAULT_AZTEC_STATE);setMonkeyState(DEFAULT_MONKEY_STATE);
    if(isHostEmbedded) window.parent.postMessage({type:'GAME_EXIT'},window.location.origin);
    else setScreen('lobby');
  },[isHostEmbedded]);
  const handleBackToLobby = useCallback(() => {
    setInBonus(false);
    if(isHostEmbedded) window.parent.postMessage({type:'GAME_EXIT'},window.location.origin);
    else setScreen('lobby');
  },[isHostEmbedded]);

  return (
    <GameErrorBoundary onReset={handleHardRecover}>
      <div className="min-h-screen w-full flex flex-col bg-[#080b09] text-stone-100">
      {sandboxSession ? (
        <div className="min-h-screen w-full flex flex-col">
          {/* Isolated Sandbox Header Banner */}
          <div className="relative z-40 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-400/30 bg-[#061c12] px-4 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-emerald-300">
                ТЕСТОВИЙ РЕЖИМ (ПІСОЧНИЦЯ)
              </span>
              <span className="text-stone-300">
                Реальний баланс ({balance.toLocaleString('uk-UA')} крд) захищено · Тестові кредити:{' '}
                <strong className="font-mono-num text-amber-300">
                  {sandboxBalance.toLocaleString('uk-UA')} крд
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={exitSandboxSession}
              className="rounded-lg border border-amber-400/50 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25 transition cursor-pointer"
            >
              Повернутися до меню демо
            </button>
          </div>

          {sandboxSession.gameId === 'aztec_gold' ? (
            <AztecGoldGame
              key={sandboxSession.key}
              balance={sandboxBalance}
              savedState={sandboxSession.aztecState}
              jackpotPools={sandboxJackpotState.pools}
              highlightedJackpotTier={null}
              isSandboxMode={true}
              onExitSandbox={exitSandboxSession}
              onUpdateState={handleSandboxUpdateAztec}
              onDebitStake={handleSandboxDebit}
              onCreditWin={handleSandboxCredit}
              onRefundError={handleSandboxRefund}
              onJackpotRoll={handleSandboxJackpotRoll}
              onOpenJackpotRules={() => setHelpModal({ open: true, tab: 'jackpot' })}
              onOpenPaytable={(lb, lines) =>
                setPaytableModal({ open: true, gameId: 'aztec_gold', lineBet: lb, activeLines: lines })
              }
              onOpenHelp={() => setHelpModal({ open: true, tab: 'rules' })}
              onOpenHistory={() => setHistoryOpen(true)}
              onBackToLobby={exitSandboxSession}
              onBonusModeChange={setInBonus}
              onSpinningChange={setIsBusySpinning}
            />
          ) : (
            <CrazyMonkeyGame
              key={sandboxSession.key}
              balance={sandboxBalance}
              savedState={sandboxSession.monkeyState}
              jackpotPools={sandboxJackpotState.pools}
              highlightedJackpotTier={null}
              isSandboxMode={true}
              onExitSandbox={exitSandboxSession}
              onUpdateState={handleSandboxUpdateMonkey}
              onDebitStake={handleSandboxDebit}
              onCreditWin={handleSandboxCredit}
              onRefundError={handleSandboxRefund}
              onJackpotRoll={handleSandboxJackpotRoll}
              onOpenJackpotRules={() => setHelpModal({ open: true, tab: 'jackpot' })}
              onOpenPaytable={(lb, lines) =>
                setPaytableModal({ open: true, gameId: 'crazy_monkey', lineBet: lb, activeLines: lines })
              }
              onOpenHelp={() => setHelpModal({ open: true, tab: 'rules' })}
              onOpenHistory={() => setHistoryOpen(true)}
              onBackToLobby={exitSandboxSession}
              onBonusModeChange={setInBonus}
              onSpinningChange={setIsBusySpinning}
            />
          )}
        </div>
      ) : screen === 'lobby' ? (
        <LobbyScreen
          balance={balance}
          currencyLabel={currencyLabel}
          audio={audio}
          isFullscreen={isFullscreen}
          jackpotPools={jackpotState.pools}
          onSelectGame={(gameId) => {
            setInBonus(false);
            setScreen(gameId);
          }}
          onAudioChange={handleAudioChange}
          onToggleFullscreen={handleToggleFullscreen}
          onOpenHistory={() => setHistoryOpen(true)}
          onOpenMathModal={(tab) => setHelpModal({ open: true, tab })}
          onOpenDemoHub={() => setDemoHubOpen(true)}
        />
      ) : (
        <div className="min-h-screen w-full flex flex-col">
          <SlotTopHeader
            currentGame={screen}
            balance={balance}
            currencyLabel={currencyLabel}
            audio={audio}
            isFullscreen={isFullscreen}
            disabledNavigation={isBusySpinning}
            onBackToLobby={() => {
              setInBonus(false);
              setScreen('lobby');
            }}
            onSwitchGame={(target) => {
              setInBonus(false);
              setScreen(target);
            }}
            onAudioChange={handleAudioChange}
            onToggleFullscreen={handleToggleFullscreen}
            onOpenHistory={() => setHistoryOpen(true)}
            onOpenDemoHub={() => setDemoHubOpen(true)}
          />

          {screen === 'aztec_gold' ? (
            <AztecGoldGame
              balance={balance}
              savedState={aztecState}
              jackpotPools={jackpotState.pools}
              highlightedJackpotTier={highlightedJackpotTier}
              onUpdateState={setAztecState}
              onDebitStake={handleDebitStake}
              onCreditWin={handleCreditWin}
              onRefundError={handleRefundError}
              onJackpotRoll={handleJackpotRoll}
              onOpenJackpotRules={() => setHelpModal({ open: true, tab: 'jackpot' })}
              onOpenPaytable={(lb, lines) =>
                setPaytableModal({ open: true, gameId: 'aztec_gold', lineBet: lb, activeLines: lines })
              }
              onOpenHelp={() => setHelpModal({ open: true, tab: 'rules' })}
              onOpenHistory={() => setHistoryOpen(true)}
              onBackToLobby={() => {
                setInBonus(false);
                setScreen('lobby');
              }}
              onBonusModeChange={setInBonus}
              onSpinningChange={setIsBusySpinning}
            />
          ) : (
            <CrazyMonkeyGame
              balance={balance}
              savedState={monkeyState}
              jackpotPools={jackpotState.pools}
              highlightedJackpotTier={highlightedJackpotTier}
              onUpdateState={setMonkeyState}
              onDebitStake={handleDebitStake}
              onCreditWin={handleCreditWin}
              onRefundError={handleRefundError}
              onJackpotRoll={handleJackpotRoll}
              onOpenJackpotRules={() => setHelpModal({ open: true, tab: 'jackpot' })}
              onOpenPaytable={(lb, lines) =>
                setPaytableModal({ open: true, gameId: 'crazy_monkey', lineBet: lb, activeLines: lines })
              }
              onOpenHelp={() => setHelpModal({ open: true, tab: 'rules' })}
              onOpenHistory={() => setHistoryOpen(true)}
              onBackToLobby={() => {
                setInBonus(false);
                setScreen('lobby');
              }}
              onBonusModeChange={setInBonus}
              onSpinningChange={setIsBusySpinning}
            />
          )}
        </div>
      )}

      <DemoAndTestHub
        open={demoHubOpen}
        sandboxBalance={sandboxBalance}
        realBalance={balance}
        onLaunchSandbox={handleLaunchSandbox}
        onResetSandboxBalance={() => {
          soundEngine.playWin(false, 'aztec');
          setSandboxBalance(10000);
          setSandboxJackpotState(createInitialJackpotState());
        }}
        onClose={() => setDemoHubOpen(false)}
      />

      <PaytableModal
        open={paytableModal.open}
        gameId={paytableModal.gameId}
        lineBet={paytableModal.lineBet}
        activeLines={paytableModal.activeLines}
        onClose={() => setPaytableModal((p) => ({ ...p, open: false }))}
      />

      <HelpAndMathModal
        open={helpModal.open}
        initialTab={helpModal.tab}
        onClose={() => setHelpModal((h) => ({ ...h, open: false }))}
      />

      <HistoryModal
        open={historyOpen}
        transactions={transactions}
        balance={balance}
        onTopUpDemo={handleTopUpDemo}
        onClose={() => setHistoryOpen(false)}
      />
</div>
    </GameErrorBoundary>
  );
}
