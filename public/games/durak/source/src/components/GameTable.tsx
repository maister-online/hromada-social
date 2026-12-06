import {
  ArrowRightLeft,
  BookOpen,
  Check,
  Coins,
  LogOut,
  MessageSquare,
  RotateCcw,
  Send,
  Trophy,
  Volume2,
  VolumeX,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ConnectionStatus } from '../hooks/useOnlineClient';
import {
  canBeat,
  canPlayerFinishTake,
  canPlayerPass,
  canPlayerTake,
  canTransferWithCard,
  formatCardUk,
  getNextTransferDefender,
  isCardPlayableAsAttackOrThrowIn,
  SUIT_NAMES_UK,
} from '../shared/durakEngine';
import { formatChips, getStakeCategoryConfig } from '../shared/stakes';
import type {
  ChatMessage,
  ClientGameView,
  ClientPlayerView,
  DifficultyLevel,
  GameAction,
} from '../shared/types';
import { soundFx } from '../utils/sound';
import { AvatarPortrait } from './AvatarPortrait';
import { OpponentSeat } from './OpponentSeat';
import { CardBack, isRedSuit, PlayingCard, SuitIcon } from './PlayingCard';

const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  easy: 'Легкий',
  medium: 'Середній',
  hard: 'Складний',
};

type SeatZone = 'bottom' | 'left' | 'top-left' | 'top-center' | 'top-right' | 'right';

function getFlightVector(zone: SeatZone): { x: number; y: number; rotate: number } {
  switch (zone) {
    case 'bottom':
      return { x: 0, y: 150, rotate: -6 };
    case 'left':
      return { x: -210, y: -30, rotate: -18 };
    case 'top-left':
      return { x: -120, y: -145, rotate: -12 };
    case 'top-center':
      return { x: 0, y: -165, rotate: 6 };
    case 'top-right':
      return { x: 120, y: -145, rotate: 12 };
    case 'right':
      return { x: 210, y: -30, rotate: 18 };
  }
}

interface GameTableProps {
  mode: 'offline' | 'online';
  difficulty?: DifficultyLevel;
  balance?: number;
  gameView: ClientGameView;
  muted: boolean;
  onToggleMute: () => void;
  onAction: (action: GameAction) => void;
  onExit: () => void;
  onRestart?: () => void;
  canRestart?: boolean;
  onOpenRules: () => void;
  connectionStatus?: ConnectionStatus;
  errorMessage?: string | null;
  onClearError?: () => void;
  chat?: ChatMessage[];
  onSendChat?: (text: string) => void;
}

export function GameTable({
  mode,
  difficulty = 'medium',
  balance,
  gameView,
  muted,
  onToggleMute,
  onAction,
  onExit,
  onRestart,
  canRestart = true,
  onOpenRules,
  connectionStatus = 'connected',
  errorMessage,
  onClearError,
  chat = [],
  onSendChat,
}: GameTableProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const [unreadChat, setUnreadChat] = useState(0);
  const [boutFlash, setBoutFlash] = useState<{ label: string; tone: 'gold' | 'crimson' | 'sky' } | null>(
    null
  );

  const prevChatLenRef = useRef(chat.length);
  const prevTableCountRef = useRef(gameView.table.length);
  const prevBoutTsRef = useRef(gameView.lastBoutResult?.timestamp ?? 0);
  const prevTransferTsRef = useRef(gameView.lastTransfer?.timestamp ?? 0);
  const prevGameOverRef = useRef(gameView.boutPhase === 'GAME_OVER');
  const lastTableDefenderZoneRef = useRef<SeatZone>('top-center');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chat.length > prevChatLenRef.current && !chatOpen) {
      setUnreadChat((n) => n + (chat.length - prevChatLenRef.current));
    }
    prevChatLenRef.current = chat.length;
  }, [chat.length, chatOpen]);

  useEffect(() => {
    if (chatOpen) {
      setUnreadChat(0);
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatOpen, chat.length]);

  useEffect(() => {
    setSelectedCardId(null);
  }, [gameView.myHand.length, gameView.table.length, gameView.boutPhase]);

  useEffect(() => {
    const boutTs = gameView.lastBoutResult?.timestamp ?? 0;
    if (boutTs > prevBoutTsRef.current && gameView.lastBoutResult) {
      prevBoutTsRef.current = boutTs;
      if (gameView.lastBoutResult.outcome === 'bito') {
        soundFx.playBito();
        setBoutFlash({ label: 'БИТО!', tone: 'gold' });
      } else {
        soundFx.playTake();
        setBoutFlash({
          label: `${gameView.lastBoutResult.defenderName} бере карти`,
          tone: 'crimson',
        });
      }
      const t = setTimeout(() => setBoutFlash(null), 1300);
      return () => clearTimeout(t);
    }
  }, [gameView.lastBoutResult]);

  useEffect(() => {
    const transferTs = gameView.lastTransfer?.timestamp ?? 0;
    if (transferTs > prevTransferTsRef.current && gameView.lastTransfer) {
      prevTransferTsRef.current = transferTs;
      setBoutFlash({
        label: `ПЕРЕВОД → ${gameView.lastTransfer.toName}!`,
        tone: 'sky',
      });
      const t = setTimeout(() => setBoutFlash(null), 1300);
      return () => clearTimeout(t);
    }
  }, [gameView.lastTransfer]);

  useEffect(() => {
    const totalDefense = gameView.table.filter((p) => p.defense !== null).length;
    const totalAttack = gameView.table.length;
    const combined = totalAttack + totalDefense;
    if (combined > prevTableCountRef.current) {
      if (totalDefense > 0 && combined - prevTableCountRef.current === 1) {
        soundFx.playCardBeat();
      } else {
        soundFx.playCardPlace();
      }
    }
    prevTableCountRef.current = combined;
  }, [gameView.table]);

  useEffect(() => {
    const isOver = gameView.boutPhase === 'GAME_OVER';
    if (isOver && !prevGameOverRef.current) {
      if (gameView.durakId !== gameView.myPlayerId) {
        soundFx.playVictory();
      } else {
        soundFx.playTake();
      }
    }
    prevGameOverRef.current = isOver;
  }, [gameView.boutPhase, gameView.durakId, gameView.myPlayerId]);

  // Clockwise player order starting from me (bottom), then opponents left-to-right around the table
  const { me, opponents, seatZoneByPlayerId, leftSeat, topSeats, rightSeat } = useMemo(() => {
    const myIdx = gameView.players.findIndex((p) => p.id === gameView.myPlayerId);
    const orderedOpponents: ClientPlayerView[] = [];
    const total = gameView.players.length;
    for (let offset = 1; offset < total; offset++) {
      orderedOpponents.push(gameView.players[(myIdx + offset) % total]);
    }

    const mePlayer = gameView.players[myIdx] ?? gameView.players[0];
    const zoneMap = new Map<string, SeatZone>();
    zoneMap.set(mePlayer.id, 'bottom');

    let lSeat: ClientPlayerView | null = null;
    let rSeat: ClientPlayerView | null = null;
    const tSeats: ClientPlayerView[] = [];

    if (orderedOpponents.length === 1) {
      zoneMap.set(orderedOpponents[0].id, 'top-center');
      tSeats.push(orderedOpponents[0]);
    } else if (orderedOpponents.length === 2) {
      zoneMap.set(orderedOpponents[0].id, 'top-left');
      zoneMap.set(orderedOpponents[1].id, 'top-right');
      tSeats.push(orderedOpponents[0], orderedOpponents[1]);
    } else if (orderedOpponents.length === 3) {
      lSeat = orderedOpponents[0];
      zoneMap.set(orderedOpponents[0].id, 'left');
      zoneMap.set(orderedOpponents[1].id, 'top-center');
      tSeats.push(orderedOpponents[1]);
      rSeat = orderedOpponents[2];
      zoneMap.set(orderedOpponents[2].id, 'right');
    } else if (orderedOpponents.length >= 4) {
      lSeat = orderedOpponents[0];
      zoneMap.set(orderedOpponents[0].id, 'left');
      zoneMap.set(orderedOpponents[1].id, 'top-left');
      zoneMap.set(orderedOpponents[2].id, 'top-right');
      tSeats.push(orderedOpponents[1], orderedOpponents[2]);
      rSeat = orderedOpponents[3];
      zoneMap.set(orderedOpponents[3].id, 'right');
    }

    return {
      me: mePlayer,
      opponents: orderedOpponents,
      seatZoneByPlayerId: zoneMap,
      leftSeat: lSeat,
      topSeats: tSeats,
      rightSeat: rSeat,
    };
  }, [gameView.players, gameView.myPlayerId]);

  const myId = gameView.myPlayerId;
  const isMyDefense = gameView.defenderId === myId && gameView.boutPhase === 'ATTACKING';
  const isMyAttackLead =
    gameView.table.length === 0 &&
    gameView.attackerId === myId &&
    gameView.boutPhase === 'ATTACKING';
  const undefendedPairs = gameView.table.filter((p) => p.defense === null);

  const defenderIndex = gameView.players.findIndex((p) => p.id === gameView.defenderId);
  const nextTransferTarget =
    gameView.variant === 'perevodnoy'
      ? getNextTransferDefender(gameView.players, defenderIndex)
      : null;

  const { playableCardIds, defendableCardIds, transferableCardIds } = useMemo(() => {
    const playable = new Set<string>();
    const defendable = new Set<string>();
    const transferable = new Set<string>();

    if (!me || me.isOut || gameView.boutPhase === 'GAME_OVER') {
      return {
        playableCardIds: playable,
        defendableCardIds: defendable,
        transferableCardIds: transferable,
      };
    }

    if (isMyDefense) {
      const transferSlice = {
        variant: gameView.variant,
        table: gameView.table,
        boutPhase: gameView.boutPhase,
        players: gameView.players,
        defenderIndex,
      };

      for (const card of gameView.myHand) {
        if (undefendedPairs.some((pair) => canBeat(pair.attack, card, gameView.trumpSuit))) {
          defendable.add(card.id);
          playable.add(card.id);
        }
        if (canTransferWithCard(card, transferSlice, myId)) {
          transferable.add(card.id);
          playable.add(card.id);
        }
      }
      return {
        playableCardIds: playable,
        defendableCardIds: defendable,
        transferableCardIds: transferable,
      };
    }

    const engineSlice = {
      table: gameView.table,
      defenderInitialHandCount: gameView.defenderInitialHandCount,
      boutPhase: gameView.boutPhase,
      players: gameView.players.map((p) => ({ ...p, hand: [] })),
      attackerIndex: gameView.players.findIndex((p) => p.id === gameView.attackerId),
      defenderIndex,
    };

    for (const card of gameView.myHand) {
      if (isCardPlayableAsAttackOrThrowIn(card, engineSlice, myId)) {
        playable.add(card.id);
      }
    }
    return {
      playableCardIds: playable,
      defendableCardIds: defendable,
      transferableCardIds: transferable,
    };
  }, [defenderIndex, gameView, isMyDefense, me, myId, undefendedPairs]);

  const engineActionSlice = {
    table: gameView.table,
    boutPhase: gameView.boutPhase,
    players: gameView.players.map((p) => ({ ...p, hand: [] })),
    defenderIndex,
    passedPlayerIds: gameView.passedPlayerIds,
  };

  const showTakeBtn = canPlayerTake(engineActionSlice, myId);
  const showPassBtn = canPlayerPass(engineActionSlice, myId);
  const showFinishTakeBtn = canPlayerFinishTake(engineActionSlice, myId);

  const selectedCard = gameView.myHand.find((c) => c.id === selectedCardId) ?? null;

  const activeTransferCard =
    selectedCard && transferableCardIds.has(selectedCard.id)
      ? selectedCard
      : transferableCardIds.size === 1
      ? gameView.myHand.find((c) => transferableCardIds.has(c.id)) ?? null
      : null;

  const handleHandCardClick = (cardId: string) => {
    if (!playableCardIds.has(cardId)) return;
    const card = gameView.myHand.find((c) => c.id === cardId);
    if (!card) return;

    if (isMyDefense) {
      const canBeatAny = defendableCardIds.has(card.id);
      const canTransfer = transferableCardIds.has(card.id);

      if (canTransfer && !canBeatAny) {
        onAction({ type: 'transfer', cardId: card.id });
        setSelectedCardId(null);
        return;
      }

      if (canTransfer && canBeatAny) {
        soundFx.playClick();
        setSelectedCardId((prev) => (prev === card.id ? null : card.id));
        return;
      }

      const validTargets = undefendedPairs.filter((pair) =>
        canBeat(pair.attack, card, gameView.trumpSuit)
      );
      if (validTargets.length === 1) {
        onAction({ type: 'defend', cardId: card.id, targetPairId: validTargets[0].id });
        setSelectedCardId(null);
      } else {
        soundFx.playClick();
        setSelectedCardId((prev) => (prev === card.id ? null : card.id));
      }
      return;
    }

    if (gameView.table.length === 0) {
      onAction({ type: 'attack', cardId: card.id });
    } else {
      onAction({ type: 'throwIn', cardId: card.id });
    }
  };

  const handleTargetPairClick = (pairId: string) => {
    if (!isMyDefense || !selectedCard) return;
    const pair = gameView.table.find((p) => p.id === pairId);
    if (!pair || pair.defense !== null) return;
    if (!canBeat(pair.attack, selectedCard, gameView.trumpSuit)) return;

    onAction({ type: 'defend', cardId: selectedCard.id, targetPairId: pair.id });
    setSelectedCardId(null);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() || !onSendChat) return;
    onSendChat(chatText.trim());
    setChatText('');
  };

  const durakPlayer = gameView.players.find((p) => p.id === gameView.durakId);
  const winnerPlayer =
    gameView.finishedOrder.length > 0
      ? gameView.players.find((p) => p.id === gameView.finishedOrder[0])
      : null;

  const defenderZone = seatZoneByPlayerId.get(gameView.defenderId) ?? 'top-center';
  const defenseFlight = getFlightVector(defenderZone);
  if (gameView.table.length > 0) {
    lastTableDefenderZoneRef.current = defenderZone;
  }
  const boutExitTarget =
    gameView.lastBoutResult?.outcome === 'take'
      ? getFlightVector(lastTableDefenderZoneRef.current)
      : { x: 220, y: -35, rotate: 20 };

  const renderSeatComponent = (player: ClientPlayerView, compact = false) => (
    <OpponentSeat
      key={player.id}
      player={player}
      isAttacker={gameView.attackerId === player.id}
      isDefender={gameView.defenderId === player.id}
      hasPassed={gameView.passedPlayerIds.includes(player.id)}
      isTaking={gameView.boutPhase === 'TAKING' && gameView.defenderId === player.id}
      isDurak={gameView.durakId === player.id}
      compact={compact}
    />
  );

  return (
    <div className="club-room-bg relative flex min-h-screen flex-col overflow-hidden">
      {/* Compact Top Game HUD */}
      <header className="relative z-20 flex items-center justify-between gap-3 border-b border-amber-500/25 bg-[#09100c]/95 px-3 py-2.5 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onExit();
            }}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-stone-200 transition-colors hover:border-amber-400/50 hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Вийти</span>
          </button>

          {mode === 'online' && (
            <div className="flex items-center gap-1 font-mono-num text-[11px] font-semibold text-emerald-300 sm:hidden">
              <Coins className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                {formatChips(gameView.stakeAmount)} / {formatChips(gameView.potAmount)}
              </span>
            </div>
          )}

          <div className="hidden truncate text-xs text-stone-300 sm:flex sm:items-center sm:gap-2">
            <span className="font-semibold text-amber-300">
              {gameView.variant === 'perevodnoy' ? 'Перевідний' : 'Підкидний'} ·{' '}
              {mode === 'online' ? 'Онлайн' : DIFFICULTY_LABELS[difficulty]}
            </span>
            {mode === 'online' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono-num text-emerald-300">
                  <Coins className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    Ставка {formatChips(gameView.stakeAmount)} · Банк {formatChips(gameView.potAmount)}
                  </span>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">Хід {gameView.turnNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate text-stone-400">{gameView.lastActionText}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {typeof balance === 'number' && (
            <div className="flex h-9 items-center gap-1.5 rounded-lg border border-amber-400/30 bg-black/45 px-2.5 text-xs">
              <Wallet className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-mono-num font-bold text-amber-200">
                {formatChips(balance)}
              </span>
            </div>
          )}

          {mode === 'online' && connectionStatus !== 'connected' && (
            <span className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/60 px-2.5 py-1 text-xs text-amber-200">
              <WifiOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Перепідключення...</span>
            </span>
          )}

          {mode === 'online' && onSendChat && (
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setChatOpen((v) => !v);
              }}
              className="relative flex h-9 items-center gap-1.5 rounded-lg border border-amber-500/30 bg-white/5 px-3 text-xs font-medium text-stone-200 transition-colors hover:border-amber-400"
            >
              <MessageSquare className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Чат</span>
              {unreadChat > 0 && (
                <span className="font-mono-num flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-stone-950">
                  {unreadChat}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenRules();
            }}
            aria-label="Правила"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-stone-200 transition-colors hover:border-amber-400/50"
          >
            <BookOpen className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Увімкнути звук' : 'Вимкнути звук'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-stone-200 transition-colors hover:border-amber-400/50"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Error Toast */}
      {errorMessage && (
        <div className="fixed top-14 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-rose-500/50 bg-rose-950/95 px-4 py-2.5 text-xs font-medium text-rose-100 shadow-xl backdrop-blur">
          <span>{errorMessage}</span>
          {onClearError && (
            <button type="button" onClick={onClearError} className="text-rose-200 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Main Velvet Card Table Arena */}
      <main className="relative flex flex-1 flex-col justify-between p-2 sm:p-4 lg:p-5">
        <div className="mahogany-rail relative mx-auto flex w-full max-w-[1260px] flex-1 flex-col justify-between rounded-[32px] p-2 sm:rounded-[52px] sm:p-4">
          {/* Stitched Gold Inner Rail + Velvet Surface */}
          <div className="velvet-table-surface relative flex flex-1 flex-col justify-between overflow-hidden rounded-[24px] border-2 border-amber-400/35 p-3 sm:rounded-[40px] sm:p-6">
            {/* Double Casino Felt Border Lines */}
            <div
              className="pointer-events-none absolute inset-3 rounded-[18px] border border-amber-300/18 sm:inset-5 sm:rounded-[32px]"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-4.5 hidden rounded-[28px] border border-amber-300/8 sm:block sm:inset-6.5"
              aria-hidden="true"
            />

            {/* Overhead Chandelier Specular Spotlight */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[72%] -translate-x-1/2 rounded-full bg-emerald-300/15 blur-[65px]"
              aria-hidden="true"
            />

            {/* Subtle Embossed Center Table Felt Emblem */}
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none text-center opacity-[0.07]"
              aria-hidden="true"
            >
              <div className="font-display text-2xl font-bold tracking-[0.26em] text-amber-200 uppercase sm:text-4xl">
                {gameView.variant === 'perevodnoy' ? 'ПЕРЕВІДНИЙ ДУРЕНЬ' : 'ПІДКИДНИЙ ДУРЕНЬ'}
              </div>
              <div className="mt-1 flex items-center justify-center gap-3 text-amber-200">
                <SuitIcon suit="spades" className="h-4 w-4" />
                <SuitIcon suit="hearts" className="h-4 w-4" />
                <SuitIcon suit="clubs" className="h-4 w-4" />
                <SuitIcon suit="diamonds" className="h-4 w-4" />
              </div>
            </div>

            {/* TOP PERIMETER SEATS (Desktop: top-left / top-center / top-right; Mobile: all opponents left-to-right) */}
            <div className="relative z-10">
              {/* Mobile left-to-right ordered grid for all opponents */}
              <div className="flex flex-wrap items-center justify-center gap-2 lg:hidden">
                {opponents.map((opp) => renderSeatComponent(opp, opponents.length >= 2))}
              </div>

              {/* Desktop top arc seats strictly ordered left-to-right */}
              <div
                className={`hidden lg:flex lg:items-start ${
                  topSeats.length === 1
                    ? 'lg:justify-center'
                    : 'lg:justify-between lg:px-16 xl:px-24'
                }`}
              >
                {topSeats.map((opp) => renderSeatComponent(opp, opponents.length >= 4))}
              </div>
            </div>

            {/* MIDDLE TABLE ARENA: [Left Seat] + [Deck & Trump] + [Center Battle Pairs] + [Discard] + [Right Seat] */}
            <div className="relative z-10 my-3 flex flex-1 items-center justify-between gap-2 sm:gap-4">
              {/* Left Perimeter Seat (4 & 5 players on desktop) */}
              {leftSeat && (
                <div className="hidden lg:flex lg:shrink-0 lg:items-center lg:pl-1">
                  {renderSeatComponent(leftSeat, true)}
                </div>
              )}

              {/* Center Velvet Field: Deck | Battle Zone | Discard */}
              <div className="grid flex-1 grid-cols-1 items-center gap-4 md:grid-cols-[150px_1fr_115px]">
                {/* Deck & Trump Card Zone */}
                <div className="flex items-center justify-center gap-3 md:flex-col md:gap-2.5">
                  <div className="relative flex h-28 w-32 items-center justify-center sm:h-32 sm:w-36">
                    {gameView.trumpCard ? (
                      <motion.div
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 28 }}
                        className="absolute rotate-90 drop-shadow-2xl"
                      >
                        <PlayingCard card={gameView.trumpCard} isTrump size="sm" />
                      </motion.div>
                    ) : (
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-400/40 bg-black/40 px-4 py-3 text-center shadow-inner backdrop-blur-xs">
                        <SuitIcon
                          suit={gameView.trumpSuit}
                          className={`h-9 w-9 ${
                            isRedSuit(gameView.trumpSuit) ? 'text-rose-400' : 'text-stone-100'
                          }`}
                        />
                        <span className="mt-1 text-[11px] font-semibold text-amber-200/95">
                          {SUIT_NAMES_UK[gameView.trumpSuit]}
                        </span>
                      </div>
                    )}

                    {gameView.deckCount > 0 && (
                      <div className="relative -translate-x-4">
                        <div className="deck-stack-3d relative rounded-md">
                          <CardBack size="sm" />
                          <span className="font-mono-num absolute inset-0 flex items-center justify-center text-sm font-extrabold text-amber-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                            {gameView.deckCount}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-black/45 px-3 py-1.5 text-xs font-semibold text-amber-100 shadow">
                    <span className="text-emerald-200/80">Козир:</span>
                    <SuitIcon
                      suit={gameView.trumpSuit}
                      className={`h-3.5 w-3.5 ${
                        isRedSuit(gameView.trumpSuit) ? 'text-rose-400' : 'text-white'
                      }`}
                    />
                    <span>{SUIT_NAMES_UK[gameView.trumpSuit]}</span>
                  </div>
                </div>

                {/* Center Battle Pairs Zone with Directional Card Flight & Throw-in Ripples */}
                <div className="perspective-1000 relative flex min-h-[175px] flex-col items-center justify-center sm:min-h-[225px]">
                  <AnimatePresence>
                    {boutFlash && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.78, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: -14 }}
                        transition={{ duration: 0.22 }}
                        className={`pointer-events-none absolute -top-3 z-30 rounded-xl border px-6 py-1.5 font-display text-lg font-bold tracking-wide shadow-2xl ${
                          boutFlash.tone === 'gold'
                            ? 'border-amber-200 bg-gradient-to-b from-amber-300 to-amber-500 text-stone-950'
                            : boutFlash.tone === 'sky'
                            ? 'border-sky-200 bg-gradient-to-b from-sky-400 to-sky-600 text-stone-950'
                            : 'border-rose-300 bg-gradient-to-b from-rose-500 to-rose-700 text-white'
                        }`}
                      >
                        {boutFlash.label}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {gameView.table.length === 0 && (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-400/20 bg-black/22 px-7 py-6 text-center shadow-inner backdrop-blur-[1px]">
                      <div className="mb-2 flex items-center gap-2 text-amber-300/70">
                        <SuitIcon suit="spades" className="h-3.5 w-3.5" />
                        <SuitIcon suit="hearts" className="h-3.5 w-3.5 text-rose-400/75" />
                        <SuitIcon suit="clubs" className="h-3.5 w-3.5" />
                        <SuitIcon suit="diamonds" className="h-3.5 w-3.5 text-rose-400/75" />
                      </div>
                      <p className="font-display text-lg font-semibold text-amber-100">
                        {isMyAttackLead
                          ? 'Ваш хід — оберіть карту для атаки'
                          : `Хід гравця ${
                              gameView.players.find((p) => p.id === gameView.attackerId)?.name ?? ''
                            }`}
                      </p>
                      <p className="mt-1 text-xs text-emerald-100/70 sm:hidden">
                        {gameView.lastActionText}
                      </p>
                    </div>
                  )}

                  <div
                    className={`flex flex-wrap items-center justify-center gap-4 sm:gap-7 ${
                      gameView.table.length === 0 ? 'pointer-events-none absolute inset-0' : ''
                    }`}
                  >
                    <AnimatePresence mode="popLayout">
                      {gameView.table.map((pair, pairIdx) => {
                        const canTarget =
                          isMyDefense &&
                          selectedCard !== null &&
                          pair.defense === null &&
                          canBeat(pair.attack, selectedCard, gameView.trumpSuit);

                        const attackZone = seatZoneByPlayerId.get(pair.attackerId) ?? 'top-center';
                        const attackFlight = getFlightVector(attackZone);
                        const isThrowIn = pairIdx > 0;

                        return (
                          <motion.div
                            key={pair.id}
                            layout
                            initial={{
                              opacity: 0,
                              x: attackFlight.x,
                              y: attackFlight.y,
                              rotate: attackFlight.rotate,
                              scale: 0.7,
                            }}
                            animate={{
                              opacity: 1,
                              x: 0,
                              y: 0,
                              rotate: isThrowIn ? (pairIdx % 2 === 0 ? 2 : -2) : 0,
                              scale: 1,
                            }}
                            exit={{
                              opacity: 0,
                              x: boutExitTarget.x,
                              y: boutExitTarget.y,
                              scale: 0.6,
                              rotate: boutExitTarget.rotate,
                            }}
                            transition={{
                              type: 'spring',
                              stiffness: 310,
                              damping: 24,
                            }}
                            className="relative flex items-center justify-center pt-3 pr-3"
                          >
                              {/* Kinetic golden impact ring when a card is thrown in */}
                              {isThrowIn && (
                                <motion.div
                                  initial={{ opacity: 0.75, scale: 0.6 }}
                                  animate={{ opacity: 0, scale: 1.45 }}
                                  transition={{ duration: 0.55, ease: 'easeOut' }}
                                  className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-amber-300/70"
                                  aria-hidden="true"
                                />
                              )}

                              <PlayingCard
                                card={pair.attack}
                                isTrump={pair.attack.suit === gameView.trumpSuit}
                                highlightTarget={canTarget}
                                onClick={
                                  canTarget ? () => handleTargetPairClick(pair.id) : undefined
                                }
                                size="md"
                              />

                              {pair.defense && (
                                <motion.div
                                  initial={{
                                    opacity: 0,
                                    x: defenseFlight.x,
                                    y: defenseFlight.y,
                                    rotate: defenseFlight.rotate + 10,
                                    scale: 0.75,
                                  }}
                                  animate={{
                                    opacity: 1,
                                    x: 15,
                                    y: -13,
                                    rotate: 8,
                                    scale: 1,
                                  }}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 350,
                                    damping: 25,
                                  }}
                                  className="pointer-events-none absolute top-0 left-0 z-10"
                                >
                                  {/* Emerald defense impact glint */}
                                  <motion.div
                                    initial={{ opacity: 0.7, scale: 0.75 }}
                                    animate={{ opacity: 0, scale: 1.35 }}
                                    transition={{ duration: 0.45, ease: 'easeOut' }}
                                    className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-emerald-300/80"
                                    aria-hidden="true"
                                  />
                                  <PlayingCard
                                    card={pair.defense}
                                    isTrump={pair.defense.suit === gameView.trumpSuit}
                                    size="md"
                                  />
                                </motion.div>
                              )}
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>

                  {gameView.table.length > 0 && (
                    <p className="mt-3 rounded-xl border border-white/10 bg-black/35 px-4 py-1.5 text-center text-xs font-medium text-amber-200 backdrop-blur-xs">
                      {isMyDefense
                        ? selectedCard
                          ? transferableCardIds.has(selectedCard.id) && nextTransferTarget
                            ? `Натисніть на підсвічену карту, щоб побити, або «Перевести» на ${nextTransferTarget.player.name}`
                            : 'Натисніть на підсвічену карту на столі, щоб побити її'
                          : transferableCardIds.size > 0 && nextTransferTarget
                          ? `Можете побити, перевести картою такого ж номіналу на ${nextTransferTarget.player.name} або взяти`
                          : undefendedPairs.length === 1
                          ? 'Натисніть на карту в руці, щоб побити, або «Взяти карти»'
                          : 'Оберіть карту для захисту, а потім вкажіть ціль на столі'
                        : gameView.boutPhase === 'TAKING' && gameView.defenderId !== myId
                        ? 'Захисник бере карти — підкиньте номінал або натисніть «Віддати»'
                        : gameView.lastActionText}
                    </p>
                  )}
                </div>

                {/* Discard Pile (Бито) */}
                <div className="hidden flex-col items-center justify-center gap-1.5 md:flex">
                  {gameView.discardCount > 0 ? (
                    <>
                      <div className="relative h-20 w-14 opacity-95">
                        <div className="absolute inset-0 rotate-[-10deg]">
                          <CardBack size="sm" />
                        </div>
                        <div className="absolute inset-0 rotate-[7deg]">
                          <CardBack size="sm" />
                        </div>
                      </div>
                      <span className="font-mono-num rounded-lg border border-white/10 bg-black/40 px-2.5 py-0.5 text-xs font-semibold text-emerald-100">
                        Бито: {gameView.discardCount}
                      </span>
                    </>
                  ) : (
                    <div className="flex h-20 w-14 items-center justify-center rounded-lg border border-dashed border-amber-300/20 text-[11px] font-medium text-amber-200/45">
                      Бито
                    </div>
                  )}
                </div>
              </div>

              {/* Right Perimeter Seat (4 & 5 players on desktop) */}
              {rightSeat && (
                <div className="hidden lg:flex lg:shrink-0 lg:items-center lg:pr-1">
                  {renderSeatComponent(rightSeat, true)}
                </div>
              )}
            </div>

            {/* Bottom Player Rail & Fanned Hand */}
            <div className="relative z-20 flex flex-col items-center gap-3">
              {/* Player Status Plaque & Tactile Action Push-Buttons */}
              <div className="game-plaque flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <AvatarPortrait
                    avatarId={me.avatarId}
                    name={me.name}
                    sizeClass="h-10 w-10"
                    ringClass={
                      gameView.attackerId === myId
                        ? 'ring-2 ring-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.5)]'
                        : gameView.defenderId === myId
                        ? 'ring-2 ring-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.5)]'
                        : 'ring-1 ring-white/25'
                    }
                  />
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <span>{me.name}</span>
                      <span className="font-mono-num text-xs font-bold text-amber-300">
                        {gameView.myHand.length} карт
                      </span>
                    </div>
                    <p className="text-xs text-stone-300">
                      {me.isOut
                        ? 'Ви вийшли з гри!'
                        : gameView.defenderId === myId
                        ? gameView.boutPhase === 'TAKING'
                          ? 'Забираєте карти...'
                          : 'Ваша черга захищатися'
                        : gameView.attackerId === myId
                        ? 'Ваш хід атаки'
                        : 'Можете підкидати або сказати «Бито»'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {isMyDefense && activeTransferCard && nextTransferTarget && (
                    <button
                      type="button"
                      onClick={() => {
                        onAction({ type: 'transfer', cardId: activeTransferCard.id });
                        setSelectedCardId(null);
                      }}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-sky-300/70 bg-gradient-to-b from-sky-400 to-sky-600 px-4 text-xs font-bold text-stone-950 shadow-lg transition-transform hover:brightness-105 active:translate-y-0.5 sm:text-sm"
                    >
                      <ArrowRightLeft className="h-4 w-4 stroke-[2.2]" />
                      <span>
                        Перевести ({formatCardUk(activeTransferCard)}) →{' '}
                        {nextTransferTarget.player.name}
                      </span>
                    </button>
                  )}

                  {showTakeBtn && (
                    <button
                      type="button"
                      onClick={() => onAction({ type: 'takeCards' })}
                      className="game-btn-crimson h-10 rounded-xl px-4 text-xs font-bold text-white sm:text-sm"
                    >
                      Взяти карти
                    </button>
                  )}

                  {showPassBtn && (
                    <button
                      type="button"
                      onClick={() => onAction({ type: 'pass' })}
                      className="game-btn-gold flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-stone-950 sm:text-sm"
                    >
                      <Check className="h-4 w-4 stroke-[2.5]" />
                      <span>Бито</span>
                    </button>
                  )}

                  {showFinishTakeBtn && (
                    <button
                      type="button"
                      onClick={() => onAction({ type: 'finishTake' })}
                      className="game-btn-gold flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-stone-950 sm:text-sm"
                    >
                      <Check className="h-4 w-4 stroke-[2.5]" />
                      <span>Віддати</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Player Fanned Hand */}
              <div className="flex w-full items-end justify-center overflow-x-auto pt-5 pb-1">
                {gameView.myHand.length === 0 ? (
                  <p className="py-5 text-sm font-medium text-emerald-200/85">
                    {me.isOut ? 'Ви успішно скинули всі карти!' : 'Карт на руках немає'}
                  </p>
                ) : (
                  <div className="flex items-end justify-center px-4">
                    <AnimatePresence>
                      {gameView.myHand.map((card, index) => {
                        const total = gameView.myHand.length;
                        const canPlay = playableCardIds.has(card.id);
                        const shouldDim =
                          (isMyDefense ||
                            isMyAttackLead ||
                            (gameView.table.length > 0 &&
                              gameView.defenderId !== myId &&
                              !gameView.passedPlayerIds.includes(myId))) &&
                          !canPlay;

                        const fanAngle = total > 1 ? (index - (total - 1) / 2) * 2.3 : 0;
                        const fanDrop =
                          total > 1 ? Math.abs(index - (total - 1) / 2) * 1.9 : 0;

                        return (
                          <motion.div
                            key={card.id}
                            layout
                            initial={{ opacity: 0, y: 42, scale: 0.85 }}
                            animate={{
                              opacity: 1,
                              y: canPlay ? fanDrop - 7 : fanDrop,
                              rotate: fanAngle,
                              scale: 1,
                            }}
                            exit={{ opacity: 0, y: -50, scale: 0.8 }}
                            transition={{
                              type: 'spring',
                              stiffness: 290,
                              damping: 24,
                              delay:
                                gameView.turnNumber === 1 && gameView.table.length === 0
                                  ? index * 0.045
                                  : 0,
                            }}
                            style={{
                              marginLeft: index === 0 ? 0 : total > 9 ? -28 : total > 6 ? -20 : -12,
                              zIndex: selectedCardId === card.id ? 40 : index + 1,
                            }}
                            className="shrink-0"
                          >
                            <PlayingCard
                              card={card}
                              isTrump={card.suit === gameView.trumpSuit}
                              selectable={canPlay}
                              selected={selectedCardId === card.id}
                              dimmed={shouldDim}
                              onClick={() => handleHandCardClick(card.id)}
                              size="md"
                            />
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Online Table Chat Drawer */}
      {mode === 'online' && chatOpen && onSendChat && (
        <aside className="game-plaque fixed right-3 bottom-3 z-40 flex h-[400px] w-[calc(100vw-24px)] max-w-sm flex-col overflow-hidden rounded-2xl border border-amber-500/35 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="text-sm font-semibold text-amber-100">Чат столу</span>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              className="text-stone-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="custom-scrollbar flex-1 space-y-2 overflow-y-auto p-3.5 text-sm">
            {chat.map((m) => (
              <div
                key={m.id}
                className={
                  m.system
                    ? 'text-xs italic text-stone-400'
                    : 'rounded-lg bg-white/5 px-3 py-1.5 text-stone-200'
                }
              >
                {!m.system && (
                  <span className="mr-1.5 font-semibold text-amber-300">{m.senderName}:</span>
                )}
                <span>{m.text}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleChatSubmit} className="flex gap-2 border-t border-white/10 p-2.5">
            <input
              type="text"
              maxLength={240}
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Повідомлення..."
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-sm text-white placeholder-stone-500 outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="game-btn-gold flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-stone-950"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}

      {/* Game Over Modal */}
      {gameView.boutPhase === 'GAME_OVER' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="mahogany-rail w-full max-w-md rounded-3xl p-2">
            <div className="game-plaque rounded-2xl border border-amber-400/35 p-6 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/45 bg-amber-500/15 text-amber-300 shadow-inner">
                <Trophy className="h-8 w-8" />
              </div>

              <h2 className="font-display text-3xl font-bold text-white">
                {gameView.isDraw
                  ? 'Нічия!'
                  : gameView.durakId === myId
                  ? 'Цього разу ви — Дурень'
                  : 'Перемога!'}
              </h2>

              <p className="mt-2 text-sm text-stone-300">
                {gameView.isDraw
                  ? 'Усі учасники одночасно позбулися карт.'
                  : durakPlayer
                  ? `У дурнях залишився гравець ${durakPlayer.name}.`
                  : 'Партія завершена.'}
              </p>

              <div className="mt-5 space-y-2 rounded-xl border border-white/10 bg-black/35 p-3.5 text-left text-sm">
                {gameView.finishedOrder.map((pid, idx) => {
                  const p = gameView.players.find((pl) => pl.id === pid);
                  if (!p) return null;
                  const payout = gameView.payouts?.[pid] ?? 0;
                  return (
                    <div key={pid} className="flex items-center justify-between gap-2">
                      <span className="text-stone-200">
                        <span className="font-mono-num mr-2 text-amber-300">{idx + 1}.</span>
                        {p.name}
                      </span>
                      <div className="flex items-center gap-2">
                        {mode === 'online' && gameView.stakeAmount > 0 && payout > 0 && (
                          <span className="font-mono-num text-xs font-bold text-amber-300">
                            +{formatChips(payout)}
                          </span>
                        )}
                        <span className="text-xs font-semibold text-emerald-300">
                          {idx === 0 && winnerPlayer?.id === p.id ? 'Переможець' : 'Вийшов'}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {durakPlayer && (
                  <div className="flex items-center justify-between border-t border-white/10 pt-2">
                    <span className="font-medium text-rose-300">{durakPlayer.name}</span>
                    <div className="flex items-center gap-2">
                      {mode === 'online' && gameView.stakeAmount > 0 && (
                        <span className="font-mono-num text-xs text-rose-300/80">
                          -{formatChips(gameView.stakeAmount)}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-rose-400">Дурень</span>
                    </div>
                  </div>
                )}
              </div>

              {mode === 'online' && gameView.stakeAmount > 0 && gameView.payouts && (
                <div className="mt-3 rounded-xl border border-amber-400/25 bg-black/40 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center justify-between text-stone-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Coins className="h-3.5 w-3.5 text-amber-400" />
                      <span>
                        Ставка ({getStakeCategoryConfig(gameView.stakeCategory).label}):{' '}
                        <strong className="font-mono-num text-white">
                          {formatChips(gameView.stakeAmount)}
                        </strong>
                      </span>
                    </span>
                    <span>
                      Банк:{' '}
                      <strong className="font-mono-num text-emerald-300">
                        {formatChips(gameView.potAmount)}
                      </strong>
                    </span>
                  </div>
                  <p className="mt-1.5 text-left text-stone-300">
                    {gameView.isDraw ? (
                      <span>Нічия — ваша ставка {formatChips(gameView.stakeAmount)} повернена.</span>
                    ) : (
                      (() => {
                        const myPayout = gameView.payouts[myId] ?? 0;
                        const net = myPayout - gameView.stakeAmount;
                        return myPayout > 0 ? (
                          <span className="text-emerald-300">
                            Ваш виграш: <strong className="font-mono-num">{formatChips(myPayout)}</strong>{' '}
                            фішок (чистий плюс +{formatChips(net)}).
                          </span>
                        ) : (
                          <span className="text-rose-300">
                            Ставку {formatChips(gameView.stakeAmount)} розіграно між переможцями.
                          </span>
                        );
                      })()
                    )}
                  </p>
                </div>
              )}

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                {onRestart && canRestart && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playCardDeal();
                      onRestart();
                    }}
                    className="game-btn-gold flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-stone-950"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>
                      {mode === 'online' && gameView.stakeAmount > 0
                        ? 'Наступний раунд'
                        : 'Зіграти ще раз'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onExit();
                  }}
                  className="flex h-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 text-sm font-medium text-stone-200 transition-colors hover:bg-white/10"
                >
                  {mode === 'online' ? 'Вийти зі столу' : 'До налаштувань'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
