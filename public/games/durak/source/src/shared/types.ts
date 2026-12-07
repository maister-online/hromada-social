export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Rank = 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export interface TablePair {
  id: string;
  attack: Card;
  defense: Card | null;
  attackerId: string;
}

export type BoutPhase = 'ATTACKING' | 'TAKING' | 'GAME_OVER';

export type AiPersonalityId =
  | 'strategist'
  | 'queen'
  | 'fox'
  | 'ice'
  | 'captain'
  | 'wildcard';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type GameVariant = 'podkidnoy' | 'perevodnoy';

export type StakeCategory = '0-100' | '100-1000' | '1000-10000';

export interface PlayerState {
  id: string;
  name: string;
  avatarId: string;
  isBot: boolean;
  personality?: AiPersonalityId;
  hand: Card[];
  isOut: boolean;
  isConnected: boolean;
}

export interface DurakGameState {
  variant: GameVariant;
  stakeCategory: StakeCategory;
  stakeAmount: number;
  potAmount: number;
  payouts: Record<string, number> | null;
  players: PlayerState[];
  deck: Card[];
  trumpSuit: Suit;
  trumpCard: Card | null;
  discardPile: Card[];
  table: TablePair[];
  attackerIndex: number;
  defenderIndex: number;
  defenderInitialHandCount: number;
  boutPhase: BoutPhase;
  passedPlayerIds: string[];
  finishedOrder: string[];
  durakId: string | null;
  isDraw: boolean;
  turnNumber: number;
  lastActionText: string;
  lastBoutResult: {
    outcome: 'bito' | 'take';
    defenderName: string;
    cardCount: number;
    timestamp: number;
  } | null;
  lastTransfer: {
    fromName: string;
    toName: string;
    timestamp: number;
  } | null;
}

export interface ClientPlayerView {
  id: string;
  name: string;
  avatarId: string;
  isBot: boolean;
  personality?: AiPersonalityId;
  cardCount: number;
  isOut: boolean;
  isConnected: boolean;
}

export interface ClientGameView {
  variant: GameVariant;
  stakeCategory: StakeCategory;
  stakeAmount: number;
  potAmount: number;
  payouts: Record<string, number> | null;
  myPlayerId: string;
  myHand: Card[];
  players: ClientPlayerView[];
  deckCount: number;
  trumpSuit: Suit;
  trumpCard: Card | null;
  discardCount: number;
  table: TablePair[];
  attackerId: string;
  defenderId: string;
  defenderInitialHandCount: number;
  boutPhase: BoutPhase;
  passedPlayerIds: string[];
  finishedOrder: string[];
  durakId: string | null;
  isDraw: boolean;
  turnNumber: number;
  lastActionText: string;
  lastBoutResult: {
    outcome: 'bito' | 'take';
    defenderName: string;
    cardCount: number;
    timestamp: number;
  } | null;
  lastTransfer: {
    fromName: string;
    toName: string;
    timestamp: number;
  } | null;
}

export type GameAction =
  | { type: 'attack'; cardId: string }
  | { type: 'defend'; cardId: string; targetPairId: string }
  | { type: 'throwIn'; cardId: string }
  | { type: 'transfer'; cardId: string }
  | { type: 'takeCards' }
  | { type: 'pass' }
  | { type: 'finishTake' };

export interface RoomSeatInfo {
  playerId: string;
  name: string;
  avatarId: string;
  ready: boolean;
  betPlaced: boolean;
  betAmount: number;
  connected: boolean;
  disconnectedAt: number | null;
}

export interface RoomSummary {
  roomId: string;
  roomNumber: number;
  title: string;
  variant: GameVariant;
  stakeCategory: StakeCategory;
  stakeAmount: number;
  potAmount: number;
  maxPlayers: 2 | 3 | 4 | 5;
  isPrivate: boolean;
  ownerId: string;
  status: 'waiting' | 'playing' | 'finished';
  seats: RoomSeatInfo[];
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarId?: string;
  text: string;
  timestamp: number;
  system?: boolean;
}

export interface OnlinePlayerSummary {
  playerId: string;
  name: string;
  avatarId: string;
  status: 'lobby' | 'waiting' | 'playing';
  roomNumber?: number;
}

export type ClientWsMessage =
  | { type: 'HELLO'; playerId: string; name: string; avatarId: string; initialBalance?: number }
  | { type: 'SYNC_BALANCE'; balance: number }
  | { type: 'UPDATE_PROFILE'; name: string; avatarId: string }
  | { type: 'CLAIM_BONUS' }
  | { type: 'LIST_ROOMS' }
  | {
      type: 'CREATE_ROOM';
      title: string;
      variant?: GameVariant;
      stakeCategory?: StakeCategory;
      stakeAmount?: number;
      maxPlayers: 2 | 3 | 4 | 5;
      isPrivate: boolean;
      password?: string;
      playerId: string;
      name: string;
      avatarId: string;
    }
  | {
      type: 'JOIN_ROOM';
      roomId: string;
      password?: string;
      playerId: string;
      name: string;
      avatarId: string;
    }
  | { type: 'RECONNECT_ROOM'; roomId: string; playerId: string; sessionToken: string }
  | { type: 'LEAVE_ROOM'; roomId: string }
  | { type: 'DELETE_ROOM'; roomId: string }
  | { type: 'PLACE_BET'; roomId: string }
  | { type: 'CANCEL_BET'; roomId: string }
  | { type: 'TOGGLE_READY'; roomId: string }
  | { type: 'START_GAME'; roomId: string }
  | { type: 'RESTART_GAME'; roomId: string }
  | { type: 'GAME_ACTION'; roomId: string; action: GameAction }
  | { type: 'SEND_CHAT'; roomId: string; text: string }
  | { type: 'SEND_LOBBY_CHAT'; text: string }
  | { type: 'PING' };

export type ServerWsMessage =
  | { type: 'WELCOME'; playerId: string; balance: number }
  | { type: 'BALANCE_UPDATED'; balance: number }
  | { type: 'ONLINE_PRESENCE'; onlineCount: number; players: OnlinePlayerSummary[] }
  | { type: 'ROOMS_LIST'; rooms: RoomSummary[] }
  | {
      type: 'ROOM_JOINED';
      room: RoomSummary;
      sessionToken: string;
      chat: ChatMessage[];
      gameView: ClientGameView | null;
      balance: number;
    }
  | {
      type: 'ROOM_UPDATED';
      room: RoomSummary;
    }
  | { type: 'GAME_STATE'; gameView: ClientGameView }
  | { type: 'CHAT_MESSAGE'; message: ChatMessage }
  | { type: 'LOBBY_CHAT_HISTORY'; messages: ChatMessage[] }
  | { type: 'LOBBY_CHAT_MESSAGE'; message: ChatMessage }
  | { type: 'ROOM_LEFT' }
  | { type: 'ROOM_DELETED'; roomId: string; message: string }
  | { type: 'ERROR'; code: string; message: string }
  | { type: 'PONG' };
