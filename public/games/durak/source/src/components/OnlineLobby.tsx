import {
  ArrowLeft,
  ArrowRightLeft,
  Check,
  Coins,
  Crown,
  Layers,
  Lock,
  LogOut,
  MessageSquare,
  Play,
  Plus,
  PlusCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Undo2,
  Unlock,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ConnectionStatus, PlayerProfile } from '../hooks/useOnlineClient';
import {
  formatChips,
  getStakeCategoryConfig,
  STAKE_CATEGORIES,
} from '../shared/stakes';
import type {
  ChatMessage,
  GameVariant,
  OnlinePlayerSummary,
  RoomSummary,
  StakeCategory,
} from '../shared/types';
import { soundFx } from '../utils/sound';
import { AvatarPortrait } from './AvatarPortrait';

interface OnlineLobbyProps {
  profile: PlayerProfile;
  balance: number;
  connectionStatus: ConnectionStatus;
  rooms: RoomSummary[];
  currentRoom: RoomSummary | null;
  chat: ChatMessage[];
  lobbyChat: ChatMessage[];
  onlineCount: number;
  onlinePlayers: OnlinePlayerSummary[];
  errorMessage: string | null;
  onClearError: () => void;
  onBack: () => void;
  onOpenProfile: () => void;
  onRefreshRooms: () => void;
  onCreateRoom: (payload: {
    title: string;
    variant: GameVariant;
    stakeCategory: StakeCategory;
    stakeAmount: number;
    maxPlayers: 2 | 3 | 4 | 5;
    isPrivate: boolean;
    password?: string;
  }) => void;
  onJoinRoom: (roomId: string, password?: string) => void;
  onLeaveRoom: () => void;
  onDeleteRoom: (roomId?: string) => void;
  onPlaceBet: () => void;
  onCancelBet: () => void;
  onClaimBonus: () => void;
  onStartGame: () => void;
  onSendChat: (text: string) => void;
  onSendLobbyChat: (text: string) => void;
}

function formatMessageTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function OnlineLobby({
  profile,
  balance,
  connectionStatus,
  rooms,
  currentRoom,
  chat,
  lobbyChat,
  onlineCount,
  onlinePlayers,
  errorMessage,
  onClearError,
  onBack,
  onOpenProfile,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onDeleteRoom,
  onPlaceBet,
  onCancelBet,
  onClaimBonus,
  onStartGame,
  onSendChat,
  onSendLobbyChat,
}: OnlineLobbyProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roomTitle, setRoomTitle] = useState('');
  const [variant, setVariant] = useState<GameVariant>('podkidnoy');
  const [stakeCategory, setStakeCategory] = useState<StakeCategory>('0-100');
  const [stakeAmount, setStakeAmount] = useState<number>(25);
  const [categoryFilter, setCategoryFilter] = useState<'all' | StakeCategory>('all');
  const [maxPlayers, setMaxPlayers] = useState<2 | 3 | 4 | 5>(2);
  const [isPrivate, setIsPrivate] = useState(false);
  const [createPassword, setCreatePassword] = useState('');

  const [passwordPromptRoom, setPasswordPromptRoom] = useState<RoomSummary | null>(null);
  const [joinPassword, setJoinPassword] = useState('');

  const [chatText, setChatText] = useState('');
  const [lobbyChatText, setLobbyChatText] = useState('');
  const [waitingChatTab, setWaitingChatTab] = useState<'room' | 'club'>('room');
  const [unreadClubInRoom, setUnreadClubInRoom] = useState(0);
  const prevLobbyLenRef = useRef(lobbyChat.length);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const lobbyChatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.length, waitingChatTab]);

  useEffect(() => {
    lobbyChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (currentRoom && waitingChatTab === 'room' && lobbyChat.length > prevLobbyLenRef.current) {
      setUnreadClubInRoom((n) => n + (lobbyChat.length - prevLobbyLenRef.current));
    }
    prevLobbyLenRef.current = lobbyChat.length;
  }, [lobbyChat.length, currentRoom, waitingChatTab]);

  const activeCategoryCfg = getStakeCategoryConfig(stakeCategory);

  const handleSelectStakeCategory = (cat: StakeCategory) => {
    soundFx.playClick();
    setStakeCategory(cat);
    const cfg = getStakeCategoryConfig(cat);
    setStakeAmount(cfg.presets[1] ?? cfg.min);
  };

  const handleStakeInputChange = (rawVal: string) => {
    const parsed = Number.parseInt(rawVal, 10);
    if (Number.isNaN(parsed)) {
      setStakeAmount(activeCategoryCfg.min);
      return;
    }
    const clamped = Math.max(activeCategoryCfg.min, Math.min(activeCategoryCfg.max, parsed));
    setStakeAmount(clamped);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (stakeAmount > balance) return;
    soundFx.playClick();
    onCreateRoom({
      title: roomTitle.trim(),
      variant,
      stakeCategory,
      stakeAmount,
      maxPlayers,
      isPrivate,
      password: isPrivate ? createPassword : undefined,
    });
    setShowCreateModal(false);
    setRoomTitle('');
    setCreatePassword('');
  };

  const handleJoinClick = (room: RoomSummary) => {
    soundFx.playClick();
    onClearError();
    if (room.isPrivate) {
      setPasswordPromptRoom(room);
      setJoinPassword('');
    } else {
      onJoinRoom(room.roomId);
    }
  };

  const handlePasswordJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordPromptRoom) return;
    soundFx.playClick();
    onJoinRoom(passwordPromptRoom.roomId, joinPassword);
    setPasswordPromptRoom(null);
    setJoinPassword('');
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText.trim());
    setChatText('');
  };

  const handleSendLobbyChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lobbyChatText.trim()) return;
    onSendLobbyChat(lobbyChatText.trim());
    setLobbyChatText('');
  };

  const connectionLabel =
    connectionStatus === 'connected'
      ? 'Зʼєднання активне'
      : connectionStatus === 'reconnecting'
      ? 'Відновлення зʼєднання...'
      : connectionStatus === 'connecting'
      ? 'Підключення до сервера...'
      : 'Немає зʼєднання';

  // Waiting Room View inside an online table
  if (currentRoom) {
    const isOwner = currentRoom.ownerId === profile.playerId;
    const mySeat = currentRoom.seats.find((s) => s.playerId === profile.playerId);
    const roomStakeCfg = getStakeCategoryConfig(currentRoom.stakeCategory);
    const allConnected = currentRoom.seats.every((s) => s.connected);
    const allBetsPlaced = currentRoom.seats.every(
      (s) => s.betPlaced && s.betAmount === currentRoom.stakeAmount
    );
    const betsCount = currentRoom.seats.filter((s) => s.betPlaced).length;
    const maxPot = currentRoom.stakeAmount * currentRoom.maxPlayers;
    const canOwnerStart =
      isOwner &&
      currentRoom.seats.length === currentRoom.maxPlayers &&
      allConnected &&
      allBetsPlaced;
    const canAffordMyBet = balance >= currentRoom.stakeAmount;

    return (
      <div className="min-h-screen bg-[#090e0b] px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Room Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-amber-300/90">
                <span className="font-mono-num">Стіл #{currentRoom.roomNumber}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-200">
                  {currentRoom.variant === 'perevodnoy' ? 'Перевідний' : 'Підкидний'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-amber-300">
                  Категорія {roomStakeCfg.label} · Ставка {formatChips(currentRoom.stakeAmount)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentRoom.isPrivate ? 'Приватний із паролем' : 'Відкритий стіл'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {currentRoom.seats.length} / {currentRoom.maxPlayers} місць
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  <span className="font-mono-num">{onlineCount} у клубі</span>
                </span>
              </div>
              <h1 className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl">
                {currentRoom.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-black/45 px-3.5 py-2 text-xs">
                <Wallet className="h-4 w-4 text-amber-300" />
                <span className="text-stone-400">Баланс:</span>
                <span className="font-mono-num text-sm font-bold text-amber-200">
                  {formatChips(balance)}
                </span>
                {balance < 1000 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onClaimBonus();
                    }}
                    className="ml-1 inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>+2 000</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-stone-400">
                {connectionStatus === 'connected' ? (
                  <Wifi className="h-4 w-4 text-emerald-400" />
                ) : (
                  <WifiOff className="h-4 w-4 text-amber-400" />
                )}
                <span className="hidden sm:inline">{connectionLabel}</span>
              </div>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onDeleteRoom(currentRoom.roomId);
                  }}
                  className="game-btn-crimson flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Видалити стіл</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onLeaveRoom();
                }}
                className="flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-stone-200 transition-colors hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Вийти зі столу</span>
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-sm text-rose-100">
              <span>{errorMessage}</span>
              <button type="button" onClick={onClearError} className="text-rose-200 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Seats Area */}
            <div className="space-y-5 lg:col-span-2">
              <div className="velvet-table-surface rounded-2xl border border-amber-500/30 p-5 sm:p-6">
                {/* Table Stake & Escrow Guarantee Banner */}
                <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-amber-400/30 bg-black/45 p-4 sm:grid-cols-3">
                  <div>
                    <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wider">
                      Категорія ставок
                    </span>
                    <div className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-amber-200">
                      <Coins className="h-4 w-4 text-amber-400" />
                      <span className="font-mono-num">{roomStakeCfg.label}</span>
                      <span className="text-xs font-normal text-stone-400">({roomStakeCfg.title})</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wider">
                      Ставка з гравця
                    </span>
                    <div className="font-mono-num mt-0.5 text-lg font-extrabold text-white">
                      {currentRoom.stakeAmount === 0
                        ? 'Без ставки (0)'
                        : `${formatChips(currentRoom.stakeAmount)} фішок`}
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wider">
                      Банк у пулі ({betsCount}/{currentRoom.maxPlayers})
                    </span>
                    <div className="font-mono-num mt-0.5 text-lg font-extrabold text-emerald-300">
                      {formatChips(currentRoom.potAmount)}
                      <span className="text-xs font-normal text-stone-400">
                        {' '}
                        / {formatChips(maxPot)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 border-t border-white/10 pt-2.5 text-xs text-emerald-200/90 sm:col-span-3">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      Ставка не згорає: якщо ви скасуєте ставку, вийдете до старту або власник
                      видалить стіл — усі фішки автоматично повернуться на ваш баланс.
                    </span>
                  </div>
                </div>

                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-white">
                    Учасники за столом
                  </h2>
                  <span className="text-xs text-emerald-200/85">
                    Боти не додаються — грають лише реальні люди
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {Array.from({ length: currentRoom.maxPlayers }).map((_, idx) => {
                    const seat = currentRoom.seats[idx];
                    if (!seat) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className="flex h-24 items-center justify-center rounded-xl border border-dashed border-white/20 bg-black/25 px-4 text-sm text-stone-400"
                        >
                          Вільне місце #{idx + 1} · Очікування гравця
                        </div>
                      );
                    }

                    const seatIsOwner = seat.playerId === currentRoom.ownerId;
                    return (
                      <div
                        key={seat.playerId}
                        className={`flex h-24 items-center gap-3.5 rounded-xl border px-4 transition-colors ${
                          !seat.connected
                            ? 'border-amber-500/40 bg-black/50 opacity-80'
                            : seat.betPlaced
                            ? 'border-emerald-400/60 bg-black/45 shadow-[0_0_18px_rgba(16,185,129,0.12)]'
                            : 'border-white/15 bg-black/40'
                        }`}
                      >
                        <AvatarPortrait
                          avatarId={seat.avatarId}
                          name={seat.name}
                          sizeClass="h-14 w-14"
                          ringClass={
                            seat.connected
                              ? seat.betPlaced
                                ? 'ring-2 ring-emerald-400/70'
                                : 'ring-2 ring-amber-400/40'
                              : 'ring-2 ring-rose-500/50'
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-base font-semibold text-white">
                              {seat.name}
                            </span>
                            {seatIsOwner && (
                              <Crown className="h-4 w-4 shrink-0 text-amber-400" aria-label="Власник" />
                            )}
                          </div>
                          <p className="mt-1 text-xs">
                            {!seat.connected ? (
                              <span className="text-amber-300">Відключився · очікує повернення</span>
                            ) : seat.betPlaced ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                                <Check className="h-3.5 w-3.5" />
                                <span>
                                  {seat.betAmount > 0
                                    ? `Ставку поставлено: ${formatChips(seat.betAmount)}`
                                    : 'Участь підтверджено'}
                                </span>
                              </span>
                            ) : (
                              <span className="text-amber-200/85">
                                {seatIsOwner ? 'Власник · ' : ''}Очікує ставки (
                                {formatChips(currentRoom.stakeAmount)})
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Controls inside waiting room */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
                  <div className="space-y-1">
                    <p className="text-sm text-stone-200">
                      {currentRoom.seats.length < currentRoom.maxPlayers
                        ? `Очікуємо ще ${currentRoom.maxPlayers - currentRoom.seats.length} гравця(ів)...`
                        : !allConnected
                        ? 'Очікуємо повернення відключеного гравця...'
                        : allBetsPlaced
                        ? 'Усі гравці поставили ставку! Можна починати партію.'
                        : `Поставлено ставок: ${betsCount} з ${currentRoom.maxPlayers}. Гра почнеться після ставок усіх учасників.`}
                    </p>
                    {mySeat && !mySeat.betPlaced && !canAffordMyBet && (
                      <p className="text-xs font-medium text-rose-300">
                        Недостатньо фішок для ставки ({formatChips(currentRoom.stakeAmount)}).
                        Оберіть інший стіл або поповніть баланс, якщо менше 1 000.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {mySeat &&
                      (mySeat.betPlaced ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            onCancelBet();
                          }}
                          className="flex h-11 items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25"
                        >
                          <Undo2 className="h-4 w-4" />
                          <span>
                            {mySeat.betAmount > 0
                              ? `Скасувати ставку (повернути ${formatChips(mySeat.betAmount)})`
                              : 'Скасувати підтвердження'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAffordMyBet}
                          onClick={() => {
                            soundFx.playClick();
                            onPlaceBet();
                          }}
                          className={`flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold ${
                            canAffordMyBet
                              ? 'game-btn-emerald text-stone-950'
                              : 'cursor-not-allowed bg-white/10 text-stone-400'
                          }`}
                        >
                          <Coins className="h-4 w-4" />
                          <span>
                            {currentRoom.stakeAmount > 0
                              ? `Поставити ставку (${formatChips(currentRoom.stakeAmount)})`
                              : 'Підтвердити участь'}
                          </span>
                        </button>
                      ))}

                    {isOwner && (
                      <button
                        type="button"
                        disabled={!canOwnerStart}
                        onClick={() => {
                          soundFx.playCardDeal();
                          onStartGame();
                        }}
                        className={`flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-bold ${
                          canOwnerStart
                            ? 'game-btn-gold text-stone-950'
                            : 'cursor-not-allowed bg-white/10 text-stone-400'
                        }`}
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>Почати гру</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Table Chat & Club Chat Switcher */}
            <aside className="flex h-[440px] flex-col overflow-hidden rounded-2xl border border-amber-500/20 bg-[#101814]">
              <div className="flex items-center border-b border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setWaitingChatTab('room');
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 px-3 py-3 text-xs font-semibold transition-colors sm:text-sm ${
                    waitingChatTab === 'room'
                      ? 'border-b-2 border-amber-400 bg-white/5 text-amber-200'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Чат за столом</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setWaitingChatTab('club');
                    setUnreadClubInRoom(0);
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 px-3 py-3 text-xs font-semibold transition-colors sm:text-sm ${
                    waitingChatTab === 'club'
                      ? 'border-b-2 border-emerald-400 bg-white/5 text-emerald-200'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>Чат гравців</span>
                  {unreadClubInRoom > 0 && waitingChatTab !== 'club' && (
                    <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-stone-950">
                      {unreadClubInRoom}
                    </span>
                  )}
                </button>
              </div>

              {waitingChatTab === 'room' ? (
                <>
                  <div className="custom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
                    {chat.map((m) => (
                      <div
                        key={m.id}
                        className={
                          m.system
                            ? 'text-xs italic text-stone-400'
                            : 'rounded-lg bg-white/5 px-3 py-2 text-stone-200'
                        }
                      >
                        {!m.system && (
                          <span className="mr-1.5 font-semibold text-amber-300">
                            {m.senderName}:
                          </span>
                        )}
                        <span>{m.text}</span>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>

                  <form
                    onSubmit={handleSendChat}
                    className="flex gap-2 border-t border-white/10 p-3"
                  >
                    <input
                      type="text"
                      maxLength={240}
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder="Написати за столом..."
                      className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder-stone-500 outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      aria-label="Надіслати"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-stone-950 transition-colors hover:bg-amber-400"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <div className="custom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
                    {lobbyChat.length === 0 ? (
                      <p className="py-8 text-center text-xs text-stone-500">
                        У загальному чаті поки тихо. Привітайтеся з іншими гравцями!
                      </p>
                    ) : (
                      lobbyChat.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-start gap-2.5 rounded-xl bg-white/5 px-3 py-2 text-stone-200"
                        >
                          <AvatarPortrait
                            avatarId={m.senderAvatarId ?? 'maksym'}
                            name={m.senderName}
                            sizeClass="h-7 w-7 shrink-0 mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span
                                className={`truncate text-xs font-semibold ${
                                  m.senderId === profile.playerId
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                                }`}
                              >
                                {m.senderName}
                              </span>
                              <span className="font-mono-num shrink-0 text-[10px] text-stone-500">
                                {formatMessageTime(m.timestamp)}
                              </span>
                            </div>
                            <p className="mt-0.5 break-words text-sm text-stone-100">{m.text}</p>
                          </div>
                        </div>
                      ))
                    )}
                    <div ref={lobbyChatEndRef} />
                  </div>

                  <form
                    onSubmit={handleSendLobbyChat}
                    className="flex gap-2 border-t border-white/10 p-3"
                  >
                    <input
                      type="text"
                      maxLength={240}
                      value={lobbyChatText}
                      onChange={(e) => setLobbyChatText(e.target.value)}
                      placeholder="Написати всім гравцям..."
                      className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder-stone-500 outline-none focus:border-emerald-400"
                    />
                    <button
                      type="submit"
                      aria-label="Надіслати в загальний чат"
                      className="game-btn-emerald flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-stone-950"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </>
              )}
            </aside>
          </div>
        </div>
      </div>
    );
  }

  // Lobby Browser View
  return (
    <div className="min-h-screen bg-[#090e0b] px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onBack();
              }}
              className="flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-stone-200 transition-colors hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Меню</span>
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Онлайн-лобі столів
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-400">
                <span className="inline-flex items-center gap-1.5">
                  {connectionStatus === 'connected' ? (
                    <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span>{connectionLabel}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  <Users className="h-3.5 w-3.5" />
                  <span className="font-mono-num">Онлайн: {onlineCount}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>Лише справжні гравці без ботів</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-11 items-center gap-2 rounded-xl border border-amber-400/35 bg-black/45 px-3.5 text-sm">
              <Wallet className="h-4 w-4 text-amber-300" />
              <span className="hidden text-xs text-stone-400 sm:inline">Фішки:</span>
              <span className="font-mono-num font-bold text-amber-200">
                {formatChips(balance)}
              </span>
              {balance < 1000 && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onClaimBonus();
                  }}
                  className="ml-1 inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>+2 000</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenProfile();
              }}
              className="flex h-11 items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-sm text-stone-200 transition-colors hover:border-amber-400/50"
            >
              <AvatarPortrait avatarId={profile.avatarId} name={profile.name} sizeClass="h-7 w-7" />
              <span className="max-w-[110px] truncate">{profile.name}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onRefreshRooms();
              }}
              aria-label="Оновити список столів"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-stone-200 transition-colors hover:bg-white/10"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClearError();
                setShowCreateModal(true);
              }}
              className="game-btn-gold flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-stone-950"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Створити стіл</span>
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-sm text-rose-100">
            <span>{errorMessage}</span>
            <button type="button" onClick={onClearError} className="text-rose-200 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Stake Category Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#101814] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
            <Coins className="h-4 w-4 text-amber-400" />
            <span>Категорія ставок:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setCategoryFilter('all');
              }}
              className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === 'all'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-black/30 text-stone-300 hover:border-white/25'
              }`}
            >
              Усі ({rooms.length})
            </button>
            {STAKE_CATEGORIES.map((cat) => {
              const count = rooms.filter((r) => r.stakeCategory === cat.id).length;
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setCategoryFilter(cat.id);
                  }}
                  className={`font-mono-num rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/10 bg-black/30 text-stone-300 hover:border-white/25'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Grid: Tables + Online Players & Global Chat */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Rooms List */}
          <div className="lg:col-span-2">
            {(() => {
              const filteredRooms =
                categoryFilter === 'all'
                  ? rooms
                  : rooms.filter((r) => r.stakeCategory === categoryFilter);

              if (filteredRooms.length === 0) {
                return (
                  <div className="game-plaque flex flex-col items-center justify-center rounded-2xl border border-amber-500/25 px-6 py-16 text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/35 bg-emerald-950/80 text-amber-300 shadow-inner">
                      <Users className="h-8 w-8" />
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-white">
                      {rooms.length === 0
                        ? 'Зараз немає активних столів'
                        : `Немає столів у категорії ${getStakeCategoryConfig(categoryFilter === 'all' ? '0-100' : categoryFilter).label}`}
                    </h2>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-400">
                      Створіть власний відкритий або приватний стіл зі своєю ставкою і запросіть
                      іншого гравця (або відкрийте другу вкладку браузера, щоб зіграти вдвох).
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setShowCreateModal(true);
                      }}
                      className="game-btn-gold mt-6 flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-bold text-stone-950"
                    >
                      <Plus className="h-4 w-4 stroke-[2.5]" />
                      <span>Створити стіл</span>
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredRooms.map((room) => {
                    const occupied = room.seats.length;
                    const free = room.maxPlayers - occupied;
                    const canJoin = room.status === 'waiting' && free > 0;
                    const roomStakeCfg = getStakeCategoryConfig(room.stakeCategory);
                    const hasEnoughChips = balance >= room.stakeAmount;
                    const maxPot = room.stakeAmount * room.maxPlayers;
                    const statusLabel =
                      room.status === 'playing'
                        ? 'Гра триває'
                        : free === 0
                        ? 'Очікує ставок / старту'
                        : free > 0 && occupied > 0
                        ? 'Очікує гравців · Вільні місця'
                        : 'Вільні місця';

                    return (
                      <div
                        key={room.roomId}
                        className="velvet-table-surface flex flex-col justify-between rounded-2xl border border-amber-500/25 p-5 shadow-xl"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-300/90">
                                <span className="font-mono-num">Стіл #{room.roomNumber}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-200">
                                  {room.variant === 'perevodnoy' ? 'Перевідний' : 'Підкидний'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="flex items-center gap-1">
                                  {room.isPrivate ? (
                                    <>
                                      <Lock className="h-3.5 w-3.5" />
                                      <span>Пароль</span>
                                    </>
                                  ) : (
                                    <>
                                      <Unlock className="h-3.5 w-3.5" />
                                      <span>Відкритий</span>
                                    </>
                                  )}
                                </span>
                              </div>
                              <h3 className="font-display mt-1 text-xl font-bold text-white">
                                {room.title}
                              </h3>
                            </div>

                            <div className="text-right text-xs">
                              <div className="font-mono-num font-semibold text-white">
                                {occupied} / {room.maxPlayers} місць
                              </div>
                              <div className="text-emerald-200/80">
                                {free > 0 ? `Вільно: ${free}` : 'Заповнено'}
                              </div>
                            </div>
                          </div>

                          {/* Visible Stake Banner on Room Card */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-black/45 px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                              <Coins className="h-4 w-4 text-amber-400" />
                              <div>
                                <div className="text-[11px] text-stone-400">
                                  Категорія {roomStakeCfg.label}
                                </div>
                                <div className="font-mono-num text-sm font-extrabold text-amber-200">
                                  Ставка:{' '}
                                  {room.stakeAmount === 0
                                    ? '0 (без ставок)'
                                    : `${formatChips(room.stakeAmount)} фішок`}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[11px] text-stone-400">У пулі</div>
                              <div className="font-mono-num text-xs font-bold text-emerald-300">
                                {formatChips(room.potAmount)} / {formatChips(maxPot)}
                              </div>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-medium text-emerald-300">{statusLabel}</p>
                            {!hasEnoughChips && canJoin && (
                              <span className="text-[11px] font-medium text-rose-300">
                                Потрібно {formatChips(room.stakeAmount)} фішок
                              </span>
                            )}
                          </div>

                          {/* Seated Player Avatars */}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {room.seats.map((seat) => (
                              <div
                                key={seat.playerId}
                                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs text-stone-100 ${
                                  seat.betPlaced
                                    ? 'border-emerald-400/40 bg-black/45'
                                    : 'border-white/10 bg-black/40'
                                }`}
                              >
                                <AvatarPortrait
                                  avatarId={seat.avatarId}
                                  name={seat.name}
                                  sizeClass="h-6 w-6"
                                />
                                <span className="max-w-[90px] truncate">{seat.name}</span>
                                {seat.betPlaced && (
                                  <Check className="h-3 w-3 text-emerald-300" aria-label="Ставка поставлена" />
                                )}
                              </div>
                            ))}
                            {Array.from({ length: free }).map((_, i) => (
                              <div
                                key={`free-${i}`}
                                className="flex h-9 items-center rounded-lg border border-dashed border-white/25 px-3 text-xs text-stone-300/80"
                              >
                                Вільно
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-white/15 pt-4">
                          {room.ownerId === profile.playerId && (
                            <button
                              type="button"
                              onClick={() => {
                                soundFx.playClick();
                                onDeleteRoom(room.roomId);
                              }}
                              className="game-btn-crimson flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-white"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span>Видалити</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={!canJoin}
                            onClick={() => handleJoinClick(room)}
                            className={`h-10 rounded-xl px-5 text-sm font-bold ${
                              canJoin
                                ? 'game-btn-gold text-stone-950'
                                : 'cursor-not-allowed bg-black/35 text-stone-400'
                            }`}
                          >
                            {canJoin
                              ? 'Приєднатися'
                              : room.status === 'playing'
                              ? 'Триває гра'
                              : 'Немає місць'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Right Sidebar: Online Players Count & List + Global Online Chat */}
          <div className="space-y-4 lg:col-span-1">
            {/* Online Players Panel */}
            <section className="game-plaque overflow-hidden rounded-2xl border border-emerald-500/25">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
                  <h2 className="text-sm font-semibold text-white">Гравці онлайн</h2>
                </div>
                <span className="font-mono-num rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-300">
                  {onlineCount}
                </span>
              </div>

              <div className="custom-scrollbar max-h-[168px] space-y-1.5 overflow-y-auto p-3">
                {onlinePlayers.length === 0 ? (
                  <p className="py-3 text-center text-xs text-stone-500">
                    Підключення до списку гравців...
                  </p>
                ) : (
                  onlinePlayers.map((p) => {
                    const isMe = p.playerId === profile.playerId;
                    const statusText =
                      p.status === 'playing'
                        ? `У грі · #${p.roomNumber ?? ''}`
                        : p.status === 'waiting'
                        ? `Стіл #${p.roomNumber ?? ''}`
                        : 'У лобі';

                    return (
                      <div
                        key={p.playerId}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-2.5 py-1.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <AvatarPortrait
                            avatarId={p.avatarId}
                            name={p.name}
                            sizeClass="h-7 w-7 shrink-0"
                          />
                          <span className="truncate text-xs font-medium text-stone-100">
                            {p.name}
                            {isMe && <span className="ml-1 text-amber-300">(Ви)</span>}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 text-[11px] font-medium ${
                            p.status === 'playing'
                              ? 'text-amber-300'
                              : p.status === 'waiting'
                              ? 'text-sky-300'
                              : 'text-emerald-300'
                          }`}
                        >
                          {statusText}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Global Online Players Chat */}
            <aside className="flex h-[420px] flex-col overflow-hidden rounded-2xl border border-amber-500/20 bg-[#101814]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-amber-300" />
                  <h2 className="text-sm font-semibold text-white">Онлайн-чат гравців</h2>
                </div>
                <span className="text-[11px] text-stone-400">Загальний</span>
              </div>

              <div className="custom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-3.5 text-sm">
                {lobbyChat.length === 0 ? (
                  <p className="py-10 text-center text-xs leading-relaxed text-stone-500">
                    Повідомлень ще немає. Напишіть іншим гравцям, щоб домовитись про партію!
                  </p>
                ) : (
                  lobbyChat.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start gap-2.5 rounded-xl bg-white/5 px-3 py-2 text-stone-200"
                    >
                      <AvatarPortrait
                        avatarId={m.senderAvatarId ?? 'maksym'}
                        name={m.senderName}
                        sizeClass="mt-0.5 h-7 w-7 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`truncate text-xs font-semibold ${
                              m.senderId === profile.playerId
                                ? 'text-amber-300'
                                : 'text-emerald-300'
                            }`}
                          >
                            {m.senderName}
                          </span>
                          <span className="font-mono-num shrink-0 text-[10px] text-stone-500">
                            {formatMessageTime(m.timestamp)}
                          </span>
                        </div>
                        <p className="mt-0.5 break-words text-sm text-stone-100">{m.text}</p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={lobbyChatEndRef} />
              </div>

              <form
                onSubmit={handleSendLobbyChat}
                className="flex gap-2 border-t border-white/10 p-3"
              >
                <input
                  type="text"
                  maxLength={240}
                  value={lobbyChatText}
                  onChange={(e) => setLobbyChatText(e.target.value)}
                  placeholder="Написати в онлайн-чат..."
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder-stone-500 outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  aria-label="Надіслати в онлайн-чат"
                  className="game-btn-gold flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-stone-950"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </aside>
          </div>
        </div>
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-amber-500/30 bg-[#101915] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h2 className="font-display text-2xl font-semibold text-amber-100">
                Створити онлайн-стіл
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-4 overflow-y-auto px-6 py-5 custom-scrollbar">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-300">
                  Назва столу (необовʼязково)
                </label>
                <input
                  type="text"
                  maxLength={36}
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                  placeholder="Наприклад: Вечірній стіл"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-stone-500 outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-stone-300">
                  Різновид гри
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setVariant('podkidnoy');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                      variant === 'podkidnoy'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-white/15 bg-black/30 text-stone-300 hover:border-white/30'
                    }`}
                  >
                    <Layers className="h-4 w-4" />
                    <span>Підкидний</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setVariant('perevodnoy');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                      variant === 'perevodnoy'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-white/15 bg-black/30 text-stone-300 hover:border-white/30'
                    }`}
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                    <span>Перевідний</span>
                  </button>
                </div>
              </div>

              {/* Stake Category & Amount Picker */}
              <div className="space-y-3 rounded-xl border border-amber-500/25 bg-black/35 p-4">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-sm font-medium text-amber-200">
                    <Coins className="h-4 w-4 text-amber-400" />
                    <span>Категорія та розмір ставки</span>
                  </label>
                  <span className="font-mono-num text-xs text-stone-400">
                    Баланс: {formatChips(balance)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {STAKE_CATEGORIES.map((cat) => {
                    const active = stakeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectStakeCategory(cat.id)}
                        className={`rounded-xl border px-2 py-2 text-center transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-white/15 bg-black/30 text-stone-300 hover:border-white/30'
                        }`}
                      >
                        <div className="font-mono-num text-xs font-bold sm:text-sm">{cat.label}</div>
                        <div className="text-[10px] text-stone-400">{cat.title}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {activeCategoryCfg.presets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setStakeAmount(preset);
                      }}
                      className={`font-mono-num rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
                        stakeAmount === preset
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/10 bg-black/35 text-stone-300 hover:border-white/25'
                      }`}
                    >
                      {formatChips(preset)}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={activeCategoryCfg.min}
                    max={activeCategoryCfg.max}
                    step={activeCategoryCfg.step}
                    value={stakeAmount}
                    onChange={(e) => handleStakeInputChange(e.target.value)}
                    className="h-2 flex-1 cursor-pointer accent-amber-400"
                  />
                  <input
                    type="number"
                    min={activeCategoryCfg.min}
                    max={activeCategoryCfg.max}
                    value={stakeAmount}
                    onChange={(e) => handleStakeInputChange(e.target.value)}
                    className="font-mono-num w-24 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-right text-sm font-bold text-amber-200 outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-stone-400">
                    Макс. банк ({maxPlayers} гр.):{' '}
                    <strong className="font-mono-num text-emerald-300">
                      {formatChips(stakeAmount * maxPlayers)} фішок
                    </strong>
                  </span>
                  {stakeAmount > balance && (
                    <span className="font-semibold text-rose-300">
                      Недостатньо фішок ({formatChips(balance)})
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-stone-300">
                  Кількість гравців
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {([2, 3, 4, 5] as const).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setMaxPlayers(count);
                      }}
                      className={`rounded-xl border py-2.5 text-center text-sm font-semibold transition-colors ${
                        maxPlayers === count
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-white/15 bg-black/30 text-stone-300 hover:border-white/30'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-stone-400">
                  {maxPlayers === 2
                    ? '2 гравці — один суперник'
                    : maxPlayers === 3
                    ? '3 гравці — два суперники'
                    : maxPlayers === 4
                    ? '4 гравці — три суперники'
                    : '5 гравців — чотири суперники'}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-stone-300">
                  Тип доступу
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setIsPrivate(false);
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                      !isPrivate
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/15 bg-black/30 text-stone-300'
                    }`}
                  >
                    <Unlock className="h-4 w-4" />
                    <span>Відкритий</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setIsPrivate(true);
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                      isPrivate
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                        : 'border-white/15 bg-black/30 text-stone-300'
                    }`}
                  >
                    <Lock className="h-4 w-4" />
                    <span>Приватний</span>
                  </button>
                </div>
              </div>

              {isPrivate && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-stone-300">
                    Пароль для входу
                  </label>
                  <input
                    type="password"
                    required
                    minLength={2}
                    maxLength={32}
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder="Мінімум 2 символи"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-stone-500 outline-none focus:border-amber-400"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-white/10 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm text-stone-300 hover:bg-white/5"
              >
                Скасувати
              </button>
              <button
                type="submit"
                disabled={stakeAmount > balance}
                className={`rounded-lg px-5 py-2 text-sm font-bold ${
                  stakeAmount > balance
                    ? 'cursor-not-allowed bg-white/10 text-stone-400'
                    : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                }`}
              >
                Створити стіл
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Password Prompt Modal */}
      {passwordPromptRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handlePasswordJoinSubmit}
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-amber-500/30 bg-[#101915] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h2 className="font-display text-xl font-semibold text-amber-100">
                Приватний стіл #{passwordPromptRoom.roomNumber}
              </h2>
              <button
                type="button"
                onClick={() => setPasswordPromptRoom(null)}
                className="text-stone-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 px-6 py-5">
              <p className="text-sm text-stone-300">
                Введіть пароль для входу за стіл «{passwordPromptRoom.title}».
              </p>
              <input
                type="password"
                autoFocus
                required
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                placeholder="Пароль"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-stone-500 outline-none focus:border-amber-400"
              />
            </div>
            <div className="flex justify-end gap-3 border-t border-white/10 px-6 py-4">
              <button
                type="button"
                onClick={() => setPasswordPromptRoom(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm text-stone-300"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-stone-950 hover:bg-amber-400"
              >
                Увійти
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
