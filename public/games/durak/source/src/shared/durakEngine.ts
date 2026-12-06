import { calculatePotPayouts } from './stakes.ts';
import type {
  Card,
  ClientGameView,
  DurakGameState,
  GameAction,
  GameVariant,
  PlayerState,
  Rank,
  StakeCategory,
  Suit,
} from './types.ts';

export const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
export const RANKS: Rank[] = [6, 7, 8, 9, 10, 11, 12, 13, 14];

export const SUIT_NAMES_UK: Record<Suit, string> = {
  spades: 'Піки',
  hearts: 'Чирва',
  diamonds: 'Бубна',
  clubs: 'Трефа',
};

export const RANK_SHORT: Record<Rank, string> = {
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'В',
  12: 'Д',
  13: 'К',
  14: 'Т',
};

export const RANK_FULL_UK: Record<Rank, string> = {
  6: 'Шістка',
  7: 'Сімка',
  8: 'Вісімка',
  9: 'Девʼятка',
  10: 'Десятка',
  11: 'Валет',
  12: 'Дама',
  13: 'Король',
  14: 'Туз',
};

export function formatCardUk(card: Card): string {
  return `${RANK_SHORT[card.rank]} ${SUIT_NAMES_UK[card.suit]}`;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
      });
    }
  }
  return deck;
}

export function shuffleDeck(cards: Card[]): Card[] {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function sortHand(hand: Card[], trumpSuit: Suit): Card[] {
  const suitOrder: Record<Suit, number> = {
    spades: 0,
    hearts: 1,
    clubs: 2,
    diamonds: 3,
  };
  return [...hand].sort((a, b) => {
    const aTrump = a.suit === trumpSuit ? 1 : 0;
    const bTrump = b.suit === trumpSuit ? 1 : 0;
    if (aTrump !== bTrump) return aTrump - bTrump;
    if (a.suit !== b.suit) return suitOrder[a.suit] - suitOrder[b.suit];
    return a.rank - b.rank;
  });
}

export interface PlayerInitInput {
  id: string;
  name: string;
  avatarId: string;
  isBot: boolean;
  personality?: PlayerState['personality'];
}

export interface GameStakeInit {
  stakeCategory: StakeCategory;
  stakeAmount: number;
}

export function createInitialGameState(
  playersInput: PlayerInitInput[],
  variant: GameVariant = 'podkidnoy',
  stakeInit: GameStakeInit = { stakeCategory: '0-100', stakeAmount: 0 }
): DurakGameState {
  if (playersInput.length < 2 || playersInput.length > 5) {
    throw new Error('Кількість гравців має бути від 2 до 5.');
  }

  const shuffled = shuffleDeck(createDeck());
  const players: PlayerState[] = playersInput.map((p) => ({
    id: p.id,
    name: p.name,
    avatarId: p.avatarId,
    isBot: p.isBot,
    personality: p.personality,
    hand: [],
    isOut: false,
    isConnected: true,
  }));

  // Deal 6 cards to each player round-robin
  let deckIndex = 0;
  for (let round = 0; round < 6; round++) {
    for (let p = 0; p < players.length; p++) {
      players[p].hand.push(shuffled[deckIndex++]);
    }
  }

  // Remaining cards form the deck; the very bottom card is turned face-up as trump
  const remainingDeck = shuffled.slice(deckIndex);
  // Convention: deck[0] is top to draw, deck[deck.length - 1] is the bottom face-up trump card
  const trumpCard = remainingDeck[remainingDeck.length - 1];
  const trumpSuit = trumpCard.suit;

  for (const player of players) {
    player.hand = sortHand(player.hand, trumpSuit);
  }

  // Player with the lowest trump card goes first
  let firstAttackerIndex = 0;
  let lowestTrumpRank = 99;
  players.forEach((player, idx) => {
    for (const card of player.hand) {
      if (card.suit === trumpSuit && card.rank < lowestTrumpRank) {
        lowestTrumpRank = card.rank;
        firstAttackerIndex = idx;
      }
    }
  });

  const defenderIndex = (firstAttackerIndex + 1) % players.length;

  return {
    variant,
    stakeCategory: stakeInit.stakeCategory,
    stakeAmount: stakeInit.stakeAmount,
    potAmount: stakeInit.stakeAmount * players.length,
    payouts: null,
    players,
    deck: remainingDeck,
    trumpSuit,
    trumpCard,
    discardPile: [],
    table: [],
    attackerIndex: firstAttackerIndex,
    defenderIndex,
    defenderInitialHandCount: players[defenderIndex].hand.length,
    boutPhase: 'ATTACKING',
    passedPlayerIds: [],
    finishedOrder: [],
    durakId: null,
    isDraw: false,
    turnNumber: 1,
    lastActionText: `Партія почалась (${variant === 'perevodnoy' ? 'Перевідний' : 'Підкидний'})! Козир — ${SUIT_NAMES_UK[trumpSuit]}. Перший хід: ${players[firstAttackerIndex].name}.`,
    lastBoutResult: null,
    lastTransfer: null,
  };
}

export function canBeat(attackCard: Card, defenseCard: Card, trumpSuit: Suit): boolean {
  if (defenseCard.suit === attackCard.suit) {
    return defenseCard.rank > attackCard.rank;
  }
  if (defenseCard.suit === trumpSuit && attackCard.suit !== trumpSuit) {
    return true;
  }
  return false;
}

export function getTableRanks(state: Pick<DurakGameState, 'table'>): Set<Rank> {
  const ranks = new Set<Rank>();
  for (const pair of state.table) {
    ranks.add(pair.attack.rank);
    if (pair.defense) {
      ranks.add(pair.defense.rank);
    }
  }
  return ranks;
}

export function getMaxBoutCards(defenderInitialHandCount: number): number {
  return Math.min(6, defenderInitialHandCount);
}

export function isCardPlayableAsAttackOrThrowIn(
  card: Card,
  state: Pick<DurakGameState, 'table' | 'defenderInitialHandCount' | 'boutPhase' | 'players' | 'attackerIndex' | 'defenderIndex'>,
  playerId: string
): boolean {
  if (state.boutPhase === 'GAME_OVER') return false;
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.isOut) return false;
  const defender = state.players[state.defenderIndex];
  if (!defender || defender.id === playerId) return false;

  const maxCards = getMaxBoutCards(state.defenderInitialHandCount);
  if (state.table.length >= maxCards) return false;

  // Initial attack: only primary attacker can lead when table is empty
  if (state.table.length === 0) {
    const primaryAttacker = state.players[state.attackerIndex];
    return primaryAttacker?.id === playerId;
  }

  // Throw-in (either ATTACKING or TAKING): rank must already exist on the table
  const ranks = getTableRanks(state);
  return ranks.has(card.rank);
}

export function hasUndefendedCards(state: Pick<DurakGameState, 'table'>): boolean {
  return state.table.some((pair) => pair.defense === null);
}

export function allTableCardsDefended(state: Pick<DurakGameState, 'table'>): boolean {
  return state.table.length > 0 && state.table.every((pair) => pair.defense !== null);
}

export function canPlayerPass(
  state: Pick<DurakGameState, 'table' | 'boutPhase' | 'players' | 'defenderIndex' | 'passedPlayerIds'>,
  playerId: string
): boolean {
  if (state.boutPhase !== 'ATTACKING') return false;
  if (!allTableCardsDefended(state)) return false;
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.isOut) return false;
  if (state.players[state.defenderIndex]?.id === playerId) return false;
  return !state.passedPlayerIds.includes(playerId);
}

export function canPlayerTake(
  state: Pick<DurakGameState, 'table' | 'boutPhase' | 'players' | 'defenderIndex'>,
  playerId: string
): boolean {
  if (state.boutPhase !== 'ATTACKING') return false;
  if (!hasUndefendedCards(state)) return false;
  return state.players[state.defenderIndex]?.id === playerId;
}

export function canPlayerFinishTake(
  state: Pick<DurakGameState, 'table' | 'boutPhase' | 'players' | 'defenderIndex' | 'passedPlayerIds'>,
  playerId: string
): boolean {
  if (state.boutPhase !== 'TAKING') return false;
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.isOut) return false;
  if (state.players[state.defenderIndex]?.id === playerId) return false;
  return !state.passedPlayerIds.includes(playerId);
}

export interface EnginePlayerLike {
  id: string;
  name?: string;
  isOut: boolean;
  hand?: Card[];
  cardCount?: number;
}

function getPlayerCardCount(player: EnginePlayerLike): number {
  return typeof player.cardCount === 'number' ? player.cardCount : (player.hand?.length ?? 0);
}

function nextActiveIndexFromLike(players: EnginePlayerLike[], fromIndex: number): number {
  const n = players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIndex + offset) % n;
    if (!players[idx].isOut) {
      return idx;
    }
  }
  return -1;
}

export function getNextTransferDefender<T extends EnginePlayerLike>(
  players: T[],
  defenderIndex: number
): { index: number; player: T } | null {
  if (defenderIndex < 0 || defenderIndex >= players.length) return null;
  const nextIdx = nextActiveIndexFromLike(players, defenderIndex);
  if (nextIdx === -1 || nextIdx === defenderIndex) return null;
  return { index: nextIdx, player: players[nextIdx] };
}

export function canTransferWithCard(
  card: Card,
  state: {
    variant: GameVariant;
    table: DurakGameState['table'];
    boutPhase: DurakGameState['boutPhase'];
    players: EnginePlayerLike[];
    defenderIndex: number;
  },
  playerId: string
): boolean {
  if (state.variant !== 'perevodnoy') return false;
  if (state.boutPhase !== 'ATTACKING') return false;
  if (state.table.length === 0) return false;
  // Once any card on the table has been defended in this bout, transferring is forbidden
  if (state.table.some((pair) => pair.defense !== null)) return false;

  const defender = state.players[state.defenderIndex];
  if (!defender || defender.id !== playerId || defender.isOut) return false;

  // Transferred card must match the rank of the undefended attacking card(s) on the table
  if (!state.table.every((pair) => pair.attack.rank === card.rank)) return false;

  const nextDef = getNextTransferDefender(state.players, state.defenderIndex);
  if (!nextDef) return false;

  const nextDefenderCards = getPlayerCardCount(nextDef.player);
  const maxForNextDefender = Math.min(6, nextDefenderCards);
  return state.table.length + 1 <= maxForNextDefender;
}

function nextActiveIndex(players: PlayerState[], fromIndex: number): number {
  return nextActiveIndexFromLike(players, fromIndex);
}

function resolveBout(state: DurakGameState, outcome: 'bito' | 'take'): DurakGameState {
  const players: PlayerState[] = state.players.map((p) => ({
    ...p,
    hand: [...p.hand],
  }));
  const deck = [...state.deck];
  const discardPile = [...state.discardPile];
  let trumpCard = state.trumpCard;
  const finishedOrder = [...state.finishedOrder];

  const tableCards: Card[] = [];
  for (const pair of state.table) {
    tableCards.push(pair.attack);
    if (pair.defense) {
      tableCards.push(pair.defense);
    }
  }

  const defender = players[state.defenderIndex];
  if (outcome === 'bito') {
    discardPile.push(...tableCards);
  } else {
    defender.hand.push(...tableCards);
  }

  // Draw cards up to 6: primary attacker first, other active attackers clockwise, defender last
  const drawOrder: number[] = [];
  for (let offset = 0; offset < players.length; offset++) {
    const idx = (state.attackerIndex + offset) % players.length;
    if (idx !== state.defenderIndex && !players[idx].isOut) {
      drawOrder.push(idx);
    }
  }
  if (!players[state.defenderIndex].isOut) {
    drawOrder.push(state.defenderIndex);
  }

  for (const idx of drawOrder) {
    const p = players[idx];
    while (p.hand.length < 6 && deck.length > 0) {
      const drawn = deck.shift()!;
      p.hand.push(drawn);
      if (deck.length === 0) {
        trumpCard = null;
      }
    }
    p.hand = sortHand(p.hand, state.trumpSuit);
  }

  // If deck is empty, check which players emptied their hands in draw order
  if (deck.length === 0) {
    for (const idx of drawOrder) {
      const p = players[idx];
      if (!p.isOut && p.hand.length === 0) {
        p.isOut = true;
        finishedOrder.push(p.id);
      }
    }
  }

  const remaining = players.filter((p) => !p.isOut);
  if (remaining.length <= 1) {
    const durakId = remaining.length === 1 ? remaining[0].id : null;
    const isDraw = remaining.length === 0;
    const payouts = calculatePotPayouts(
      players.map((p) => p.id),
      state.stakeAmount,
      durakId,
      isDraw,
      finishedOrder
    );
    const endText = isDraw
      ? 'Партія завершилась унічию!'
      : `Гру завершено! Дурень: ${remaining[0].name}.`;
    return {
      ...state,
      players,
      deck,
      trumpCard,
      discardPile,
      table: [],
      passedPlayerIds: [],
      finishedOrder,
      durakId,
      isDraw,
      payouts,
      boutPhase: 'GAME_OVER',
      turnNumber: state.turnNumber + 1,
      lastActionText: endText,
      lastBoutResult: {
        outcome,
        defenderName: defender.name,
        cardCount: tableCards.length,
        timestamp: Date.now(),
      },
    };
  }

  let nextAttackerIndex: number;
  if (outcome === 'bito') {
    nextAttackerIndex = !players[state.defenderIndex].isOut
      ? state.defenderIndex
      : nextActiveIndex(players, state.defenderIndex);
  } else {
    nextAttackerIndex = nextActiveIndex(players, state.defenderIndex);
  }

  const nextDefenderIndex = nextActiveIndex(players, nextAttackerIndex);
  const nextDefender = players[nextDefenderIndex];

  const actionText =
    outcome === 'bito'
      ? `Бито! ${defender.name} успішно відбився. Наступний хід: ${players[nextAttackerIndex].name}.`
      : `${defender.name} забрав ${tableCards.length} карт. Наступний хід: ${players[nextAttackerIndex].name}.`;

  return {
    ...state,
    players,
    deck,
    trumpCard,
    discardPile,
    table: [],
    attackerIndex: nextAttackerIndex,
    defenderIndex: nextDefenderIndex,
    defenderInitialHandCount: nextDefender.hand.length,
    boutPhase: 'ATTACKING',
    passedPlayerIds: [],
    finishedOrder,
    turnNumber: state.turnNumber + 1,
    lastActionText: actionText,
    lastBoutResult: {
      outcome,
      defenderName: defender.name,
      cardCount: tableCards.length,
      timestamp: Date.now(),
    },
  };
}

function allActiveNonDefendersPassed(state: DurakGameState): boolean {
  const defenderId = state.players[state.defenderIndex]?.id;
  return state.players.every((p) => {
    if (p.isOut || p.id === defenderId) return true;
    if (p.hand.length === 0) return true;
    return state.passedPlayerIds.includes(p.id);
  });
}

function anyActiveNonDefenderCanThrowIn(state: DurakGameState): boolean {
  const defenderId = state.players[state.defenderIndex]?.id;
  const maxCards = getMaxBoutCards(state.defenderInitialHandCount);
  if (state.table.length >= maxCards) return false;
  const ranks = getTableRanks(state);
  return state.players.some((p) => {
    if (p.isOut || p.id === defenderId) return false;
    return p.hand.some((c) => ranks.has(c.rank));
  });
}

export type ApplyActionResult =
  | { ok: true; state: DurakGameState; boutResolved?: 'bito' | 'take' }
  | { ok: false; error: string };

export function applyGameAction(
  state: DurakGameState,
  playerId: string,
  action: GameAction
): ApplyActionResult {
  if (state.boutPhase === 'GAME_OVER') {
    return { ok: false, error: 'Партія вже завершена.' };
  }

  const playerIdx = state.players.findIndex((p) => p.id === playerId);
  if (playerIdx === -1) {
    return { ok: false, error: 'Гравця не знайдено за столом.' };
  }
  const player = state.players[playerIdx];
  if (player.isOut) {
    return { ok: false, error: 'Ви вже вийшли з гри.' };
  }

  const defender = state.players[state.defenderIndex];

  if (action.type === 'attack' || action.type === 'throwIn') {
    const card = player.hand.find((c) => c.id === action.cardId);
    if (!card) {
      return { ok: false, error: 'Цієї карти немає у вас на руках.' };
    }
    if (!isCardPlayableAsAttackOrThrowIn(card, state, playerId)) {
      return { ok: false, error: 'Зараз неможливо покласти цю карту.' };
    }

    const isInitial = state.table.length === 0;
    const players = state.players.map((p, idx) =>
      idx === playerIdx ? { ...p, hand: p.hand.filter((c) => c.id !== card.id) } : p
    );
    const table = [
      ...state.table,
      {
        id: `pair-${state.turnNumber}-${state.table.length + 1}-${card.id}`,
        attack: card,
        defense: null,
        attackerId: playerId,
      },
    ];

    let nextState: DurakGameState = {
      ...state,
      players,
      table,
      passedPlayerIds: [],
      lastActionText: isInitial
        ? `${player.name} заходить з ${formatCardUk(card)}.`
        : `${player.name} підкидає ${formatCardUk(card)}.`,
    };

    // If defender is already taking and max cards reached, finalize take immediately
    if (
      nextState.boutPhase === 'TAKING' &&
      (nextState.table.length >= getMaxBoutCards(nextState.defenderInitialHandCount) ||
        !anyActiveNonDefenderCanThrowIn(nextState))
    ) {
      return { ok: true, state: resolveBout(nextState, 'take'), boutResolved: 'take' };
    }

    return { ok: true, state: nextState };
  }

  if (action.type === 'transfer') {
    if (state.variant !== 'perevodnoy') {
      return { ok: false, error: 'Перевід доступний лише в режимі «Перевідний дурень».' };
    }
    if (state.boutPhase !== 'ATTACKING') {
      return { ok: false, error: 'Зараз неможливо перевести карти.' };
    }
    if (defender.id !== playerId) {
      return { ok: false, error: 'Тільки гравець, який захищається, може перевести хід.' };
    }
    if (state.table.length === 0 || state.table.some((pair) => pair.defense !== null)) {
      return { ok: false, error: 'Неможливо перевести після того, як карту вже побито.' };
    }

    const card = player.hand.find((c) => c.id === action.cardId);
    if (!card) {
      return { ok: false, error: 'Цієї карти немає у вас на руках.' };
    }
    if (!canTransferWithCard(card, state, playerId)) {
      return {
        ok: false,
        error: 'Карта не підходить за номіналом або наступний гравець має замало карт.',
      };
    }

    const nextDef = getNextTransferDefender(state.players, state.defenderIndex);
    if (!nextDef) {
      return { ok: false, error: 'Немає наступного гравця для переводу.' };
    }

    const players = state.players.map((p, idx) =>
      idx === playerIdx ? { ...p, hand: p.hand.filter((c) => c.id !== card.id) } : p
    );
    const table = [
      ...state.table,
      {
        id: `pair-${state.turnNumber}-${state.table.length + 1}-${card.id}`,
        attack: card,
        defense: null,
        attackerId: playerId,
      },
    ];

    const nextState: DurakGameState = {
      ...state,
      players,
      table,
      attackerIndex: state.defenderIndex,
      defenderIndex: nextDef.index,
      defenderInitialHandCount: players[nextDef.index].hand.length,
      passedPlayerIds: [],
      lastActionText: `${player.name} переводить картою ${formatCardUk(card)} на ${nextDef.player.name}!`,
      lastTransfer: {
        fromName: player.name,
        toName: nextDef.player.name,
        timestamp: Date.now(),
      },
    };

    return { ok: true, state: nextState };
  }

  if (action.type === 'defend') {
    if (state.boutPhase !== 'ATTACKING') {
      return { ok: false, error: 'Захист зараз недоступний.' };
    }
    if (defender.id !== playerId) {
      return { ok: false, error: 'Зараз не ваша черга захищатися.' };
    }

    const card = player.hand.find((c) => c.id === action.cardId);
    if (!card) {
      return { ok: false, error: 'Цієї карти немає у вас на руках.' };
    }

    const pairIndex = state.table.findIndex((p) => p.id === action.targetPairId);
    if (pairIndex === -1) {
      return { ok: false, error: 'Цільову карту на столі не знайдено.' };
    }

    const targetPair = state.table[pairIndex];
    if (targetPair.defense !== null) {
      return { ok: false, error: 'Ця карта вже побита.' };
    }
    if (!canBeat(targetPair.attack, card, state.trumpSuit)) {
      return { ok: false, error: 'Ця карта не бʼє атакуючу карту.' };
    }

    const players = state.players.map((p, idx) =>
      idx === playerIdx ? { ...p, hand: p.hand.filter((c) => c.id !== card.id) } : p
    );
    const table = state.table.map((p, idx) =>
      idx === pairIndex ? { ...p, defense: card } : p
    );

    const nextState: DurakGameState = {
      ...state,
      players,
      table,
      passedPlayerIds: [],
      lastActionText: `${player.name} бʼє картою ${formatCardUk(card)}.`,
    };

    // If all cards are beaten AND either defender has 0 cards or max bout limit reached, resolve bout as 'bito'
    const updatedDefender = nextState.players[nextState.defenderIndex];
    if (
      allTableCardsDefended(nextState) &&
      (updatedDefender.hand.length === 0 ||
        nextState.table.length >= getMaxBoutCards(nextState.defenderInitialHandCount))
    ) {
      return { ok: true, state: resolveBout(nextState, 'bito'), boutResolved: 'bito' };
    }

    // Also if deck is empty and all non-defenders have 0 cards left, resolve as 'bito'
    const anyThrowerHasCards = nextState.players.some(
      (p) => !p.isOut && p.id !== updatedDefender.id && p.hand.length > 0
    );
    if (allTableCardsDefended(nextState) && !anyThrowerHasCards) {
      return { ok: true, state: resolveBout(nextState, 'bito'), boutResolved: 'bito' };
    }

    return { ok: true, state: nextState };
  }

  if (action.type === 'takeCards') {
    if (!canPlayerTake(state, playerId)) {
      return { ok: false, error: 'Зараз неможливо забрати карти.' };
    }

    const nextState: DurakGameState = {
      ...state,
      boutPhase: 'TAKING',
      passedPlayerIds: [],
      lastActionText: `${player.name} бере карти. Інші гравці можуть підкинути або натиснути «Віддати».`,
    };

    // If nobody can possibly throw in more cards, resolve take immediately
    if (!anyActiveNonDefenderCanThrowIn(nextState)) {
      return { ok: true, state: resolveBout(nextState, 'take'), boutResolved: 'take' };
    }

    return { ok: true, state: nextState };
  }

  if (action.type === 'pass') {
    if (!canPlayerPass(state, playerId)) {
      return { ok: false, error: 'Зараз не можна сказати «Бито».' };
    }

    const nextState: DurakGameState = {
      ...state,
      passedPlayerIds: [...state.passedPlayerIds, playerId],
      lastActionText: `${player.name} каже «Бито».`,
    };

    if (allActiveNonDefendersPassed(nextState)) {
      return { ok: true, state: resolveBout(nextState, 'bito'), boutResolved: 'bito' };
    }

    return { ok: true, state: nextState };
  }

  if (action.type === 'finishTake') {
    if (!canPlayerFinishTake(state, playerId)) {
      return { ok: false, error: 'Зараз не можна завершити підкидання.' };
    }

    const nextState: DurakGameState = {
      ...state,
      passedPlayerIds: [...state.passedPlayerIds, playerId],
      lastActionText: `${player.name} більше не підкидає.`,
    };

    if (allActiveNonDefendersPassed(nextState)) {
      return { ok: true, state: resolveBout(nextState, 'take'), boutResolved: 'take' };
    }

    return { ok: true, state: nextState };
  }

  return { ok: false, error: 'Невідома дія.' };
}

/**
 * Projects full authoritative server state into a safe per-player view.
 * Hidden cards (other players' hands and undealt deck cards) are NEVER included.
 */
export function projectGameView(state: DurakGameState, viewerPlayerId: string): ClientGameView {
  const viewer = state.players.find((p) => p.id === viewerPlayerId);
  return {
    variant: state.variant,
    stakeCategory: state.stakeCategory,
    stakeAmount: state.stakeAmount,
    potAmount: state.potAmount,
    payouts: state.payouts,
    myPlayerId: viewerPlayerId,
    myHand: viewer ? [...viewer.hand] : [],
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      isBot: p.isBot,
      personality: p.personality,
      cardCount: p.hand.length,
      isOut: p.isOut,
      isConnected: p.isConnected,
    })),
    deckCount: state.deck.length,
    trumpSuit: state.trumpSuit,
    trumpCard: state.trumpCard,
    discardCount: state.discardPile.length,
    table: state.table,
    attackerId: state.players[state.attackerIndex]?.id ?? '',
    defenderId: state.players[state.defenderIndex]?.id ?? '',
    defenderInitialHandCount: state.defenderInitialHandCount,
    boutPhase: state.boutPhase,
    passedPlayerIds: state.passedPlayerIds,
    finishedOrder: state.finishedOrder,
    durakId: state.durakId,
    isDraw: state.isDraw,
    turnNumber: state.turnNumber,
    lastActionText: state.lastActionText,
    lastBoutResult: state.lastBoutResult,
    lastTransfer: state.lastTransfer,
  };
}
