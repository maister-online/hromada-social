import {
  allTableCardsDefended,
  canBeat,
  canPlayerFinishTake,
  canPlayerPass,
  canPlayerTake,
  canTransferWithCard,
  isCardPlayableAsAttackOrThrowIn,
} from './durakEngine.ts';
import type {
  AiPersonalityId,
  Card,
  ClientGameView,
  DifficultyLevel,
  GameAction,
  Rank,
  Suit,
} from './types.ts';

function getCardValue(card: Card, trumpSuit: Suit, hand: Card[]): number {
  const isTrump = card.suit === trumpSuit;
  const sameRankCount = hand.filter((c) => c.rank === card.rank).length;
  let score = card.rank;
  if (isTrump) {
    score += 20;
  }
  if (sameRankCount >= 2 && !isTrump) {
    score += 1.5;
  }
  return score;
}

function chooseLeadCard(
  hand: Card[],
  trumpSuit: Suit,
  personality: AiPersonalityId,
  deckCount: number,
  difficulty: DifficultyLevel,
  view: ClientGameView
): Card {
  const sorted = [...hand].sort(
    (a, b) => getCardValue(a, trumpSuit, hand) - getCardValue(b, trumpSuit, hand)
  );
  const nonTrumps = sorted.filter((c) => c.suit !== trumpSuit);

  // Easy AI: picks among lowest half of hand somewhat carelessly
  if (difficulty === 'easy') {
    const pool = sorted.slice(0, Math.min(3, sorted.length));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (nonTrumps.length === 0) {
    return sorted[0];
  }

  // Hard AI: tactical lead based on endgame, pairs, and defender's card count
  if (difficulty === 'hard') {
    const defender = view.players.find((p) => p.id === view.defenderId);
    const defenderCount = defender?.cardCount ?? 6;
    const rankGroups = new Map<Rank, Card[]>();
    for (const c of nonTrumps) {
      const g = rankGroups.get(c.rank) ?? [];
      g.push(c);
      rankGroups.set(c.rank, g);
    }

    // In endgame with few defender cards, lead a duplicate pair to guarantee throw-in pressure
    if (deckCount === 0 && defenderCount <= 3) {
      for (const [, group] of rankGroups) {
        if (group.length >= 2) {
          return group[0];
        }
      }
    }

    // In mid-game, lead lowest single non-trump (saving pairs for big throw-ins)
    if (deckCount > 0) {
      const singles = nonTrumps.filter((c) => (rankGroups.get(c.rank)?.length ?? 0) === 1);
      if (singles.length > 0 && singles[0].rank <= 11) {
        return singles[0];
      }
    }
    return nonTrumps[0];
  }

  // Medium AI: Fox & Wildcard occasionally lead low pairs
  if ((personality === 'fox' || personality === 'wildcard') && deckCount > 0) {
    const rankCounts = new Map<Rank, Card[]>();
    for (const c of nonTrumps) {
      const list = rankCounts.get(c.rank) ?? [];
      list.push(c);
      rankCounts.set(c.rank, list);
    }
    for (const [, group] of rankCounts) {
      if (group.length >= 2 && group[0].rank <= 11) {
        return group[0];
      }
    }
  }

  return nonTrumps[0];
}

function shouldStrategicallyTake(
  view: ClientGameView,
  bestDefenseCard: Card,
  personality: AiPersonalityId,
  difficulty: DifficultyLevel
): boolean {
  // Easy AI never makes smart strategic takes: it fights until it has no card left
  if (difficulty === 'easy') {
    return false;
  }

  const isEndgame = view.deckCount === 0;
  const isTrumpDefense = bestDefenseCard.suit === view.trumpSuit;

  if (isEndgame) {
    return false;
  }

  if (difficulty === 'hard') {
    // Hard AI carefully protects K/A trumps when deck still has cards and table is small
    if (isTrumpDefense && bestDefenseCard.rank >= 13 && view.table.length <= 2 && view.deckCount > 4) {
      return true;
    }
    // Or if beating forces spending a trump on a cheap single card when bot already holds strong hand
    if (
      isTrumpDefense &&
      bestDefenseCard.rank >= 11 &&
      view.table.length === 1 &&
      view.myHand.length >= 5 &&
      view.deckCount > 10
    ) {
      return true;
    }
    return false;
  }

  if (personality === 'queen' || personality === 'wildcard') {
    return (
      isTrumpDefense &&
      bestDefenseCard.rank >= 13 &&
      view.table.length >= 3 &&
      view.myHand.length <= 4
    );
  }

  if (isTrumpDefense && bestDefenseCard.rank >= 12 && view.table.length <= 2 && view.deckCount > 8) {
    return true;
  }

  return false;
}

function chooseDefenseCard(
  hand: Card[],
  attackCard: Card,
  view: ClientGameView,
  difficulty: DifficultyLevel
): Card | null {
  const legal = hand.filter((c) => canBeat(attackCard, c, view.trumpSuit));
  if (legal.length === 0) return null;

  // Easy AI: sometimes picks a suboptimal legal card instead of the cheapest one
  if (difficulty === 'easy') {
    const nonTrumps = legal.filter((c) => c.suit !== view.trumpSuit);
    const pool = nonTrumps.length > 0 ? nonTrumps : legal;
    if (pool.length > 1 && Math.random() < 0.45) {
      return pool[Math.min(pool.length - 1, 1)];
    }
    return pool[0];
  }

  const tableRanks = new Set<Rank>();
  for (const p of view.table) {
    tableRanks.add(p.attack.rank);
    if (p.defense) tableRanks.add(p.defense.rank);
  }

  const rankCounts = new Map<Rank, number>();
  for (const c of hand) {
    rankCounts.set(c.rank, (rankCounts.get(c.rank) ?? 0) + 1);
  }

  const scored = legal.map((c) => {
    let cost = c.rank;
    if (c.suit === view.trumpSuit) cost += 26;
    if (difficulty === 'hard') {
      // Strongly prefer defending with a rank already on table (doesn't introduce new throw-in ranks!)
      if (tableRanks.has(c.rank)) cost -= 5.5;
      // Slightly prefer keeping duplicate pairs intact unless already on table
      if ((rankCounts.get(c.rank) ?? 0) >= 2 && !tableRanks.has(c.rank)) cost += 2;
    } else {
      if (tableRanks.has(c.rank)) cost -= 2.5;
    }
    return { card: c, cost };
  });

  scored.sort((a, b) => a.cost - b.cost);
  return scored[0].card;
}

function chooseThrowInCard(
  hand: Card[],
  view: ClientGameView,
  personality: AiPersonalityId,
  difficulty: DifficultyLevel
): Card | null {
  const legal = hand.filter((c) =>
    isCardPlayableAsAttackOrThrowIn(
      c,
      {
        table: view.table,
        defenderInitialHandCount: view.defenderInitialHandCount,
        boutPhase: view.boutPhase,
        players: view.players.map((p) => ({ ...p, hand: [] })),
        attackerIndex: view.players.findIndex((p) => p.id === view.attackerId),
        defenderIndex: view.players.findIndex((p) => p.id === view.defenderId),
      },
      view.myPlayerId
    )
  );

  if (legal.length === 0) return null;

  const isEndgame = view.deckCount === 0;
  const defender = view.players.find((p) => p.id === view.defenderId);
  const defenderCards = defender?.cardCount ?? 6;

  const sorted = [...legal].sort(
    (a, b) => getCardValue(a, view.trumpSuit, hand) - getCardValue(b, view.trumpSuit, hand)
  );
  const candidate = sorted[0];
  const isTrump = candidate.suit === view.trumpSuit;

  // Easy AI: throws in greedily when non-trump, occasionally misses endgame trump pressure
  if (difficulty === 'easy') {
    if (!isTrump) return candidate;
    if (hand.length === 1) return candidate;
    return null;
  }

  if (view.boutPhase === 'TAKING') {
    if (!isTrump) {
      if (difficulty === 'hard') {
        // Hard AI sheds non-trumps up to Queen when defender is taking (free hand improvement!)
        if (isEndgame || candidate.rank <= 12 || hand.length > 4) return candidate;
        return null;
      }
      if (isEndgame || candidate.rank <= 11 || personality === 'fox' || personality === 'wildcard') {
        return candidate;
      }
      if (candidate.rank <= 12 && hand.length > 3) {
        return candidate;
      }
      return null;
    }
    if (isEndgame && hand.length === 1) {
      return candidate;
    }
    return null;
  }

  // ATTACKING phase throw-in
  if (isEndgame) {
    if (!isTrump) return candidate;
    if (difficulty === 'hard') {
      // Hard AI pushes low/mid trumps in endgame if defender is nearly out or bot can clear hand
      if (hand.length <= 2 || (defenderCards <= 3 && candidate.rank <= 11)) {
        return candidate;
      }
      return null;
    }
    if (hand.length === 1 || (defenderCards <= 2 && candidate.rank <= 9)) {
      return candidate;
    }
    return null;
  }

  // Mid-game with deck remaining
  if (isTrump) {
    if (difficulty === 'hard' && defenderCards <= 2 && candidate.rank <= 8 && hand.length <= 4) {
      return candidate;
    }
    if (personality === 'wildcard' && candidate.rank <= 8 && defenderCards <= 2) {
      return candidate;
    }
    return null;
  }

  const maxThrowRank =
    difficulty === 'hard'
      ? defenderCards <= 3
        ? 13
        : 11
      : personality === 'fox' || personality === 'wildcard'
      ? 12
      : personality === 'captain'
      ? 11
      : 10;

  if (candidate.rank <= maxThrowRank || hand.length > 6) {
    return candidate;
  }

  return null;
}

function chooseTransferCard(
  view: ClientGameView,
  personality: AiPersonalityId,
  difficulty: DifficultyLevel
): Card | null {
  if (view.variant !== 'perevodnoy' || view.boutPhase !== 'ATTACKING') return null;
  if (view.table.length === 0 || view.table.some((p) => p.defense !== null)) return null;

  const defenderIndex = view.players.findIndex((p) => p.id === view.defenderId);
  const legal = view.myHand.filter((c) =>
    canTransferWithCard(
      c,
      {
        variant: view.variant,
        table: view.table,
        boutPhase: view.boutPhase,
        players: view.players,
        defenderIndex,
      },
      view.myPlayerId
    )
  );
  if (legal.length === 0) return null;

  const sorted = [...legal].sort((a, b) => {
    const aTrump = a.suit === view.trumpSuit ? 1 : 0;
    const bTrump = b.suit === view.trumpSuit ? 1 : 0;
    if (aTrump !== bTrump) return aTrump - bTrump;
    return a.rank - b.rank;
  });

  const best = sorted[0];
  const isTrump = best.suit === view.trumpSuit;

  if (!isTrump) {
    if (difficulty === 'easy') {
      return Math.random() < 0.7 ? best : null;
    }
    return best;
  }

  // Trump transfer decisions
  if (difficulty === 'easy') {
    return view.myHand.length <= 2 ? best : null;
  }

  // Check if bot can beat all undefended cards cheaply without spending a trump
  const canBeatAllCheaply = view.table.every((pair) =>
    view.myHand.some(
      (c) => c.suit !== view.trumpSuit && canBeat(pair.attack, c, view.trumpSuit)
    )
  );

  if (difficulty === 'hard') {
    if (view.deckCount === 0 && best.rank <= 12) return best;
    if (!canBeatAllCheaply && best.rank <= 11) return best;
    if (view.table.length >= 2 && best.rank <= 10) return best;
    return null;
  }

  // Medium
  if (personality === 'wildcard' || personality === 'fox') {
    return best.rank <= 11 ? best : null;
  }
  return !canBeatAllCheaply && best.rank <= 10 ? best : null;
}

/**
 * Computes the next legal action for an AI bot using ONLY public information
 * plus the bot's own hand (`ClientGameView`). Never peeks at opponent hands or deck.
 */
export function decideBotAction(
  view: ClientGameView,
  personality: AiPersonalityId = 'strategist',
  difficulty: DifficultyLevel = 'medium'
): GameAction | null {
  if (view.boutPhase === 'GAME_OVER') return null;

  const myId = view.myPlayerId;
  const me = view.players.find((p) => p.id === myId);
  if (!me || me.isOut || view.myHand.length === 0) return null;

  const isDefender = view.defenderId === myId;

  // 1. Bot is Defender during ATTACKING
  if (isDefender && view.boutPhase === 'ATTACKING') {
    const transferCard = chooseTransferCard(view, personality, difficulty);
    if (transferCard) {
      return { type: 'transfer', cardId: transferCard.id };
    }

    const undefended = view.table.find((p) => p.defense === null);
    if (!undefended) return null;

    const defenseCard = chooseDefenseCard(view.myHand, undefended.attack, view, difficulty);
    if (!defenseCard || shouldStrategicallyTake(view, defenseCard, personality, difficulty)) {
      if (
        canPlayerTake(
          {
            table: view.table,
            boutPhase: view.boutPhase,
            players: view.players.map((p) => ({ ...p, hand: [] })),
            defenderIndex: view.players.findIndex((p) => p.id === view.defenderId),
          },
          myId
        )
      ) {
        return { type: 'takeCards' };
      }
      return null;
    }

    return {
      type: 'defend',
      cardId: defenseCard.id,
      targetPairId: undefended.id,
    };
  }

  // 2. Bot is Primary Attacker with empty table
  if (view.table.length === 0 && view.attackerId === myId && view.boutPhase === 'ATTACKING') {
    const lead = chooseLeadCard(
      view.myHand,
      view.trumpSuit,
      personality,
      view.deckCount,
      difficulty,
      view
    );
    return { type: 'attack', cardId: lead.id };
  }

  // 3. Bot is Attacker / Thrower during TAKING
  if (!isDefender && view.boutPhase === 'TAKING') {
    if (view.passedPlayerIds.includes(myId)) return null;
    const throwCard = chooseThrowInCard(view.myHand, view, personality, difficulty);
    if (throwCard) {
      return { type: 'throwIn', cardId: throwCard.id };
    }
    if (
      canPlayerFinishTake(
        {
          table: view.table,
          boutPhase: view.boutPhase,
          players: view.players.map((p) => ({ ...p, hand: [] })),
          defenderIndex: view.players.findIndex((p) => p.id === view.defenderId),
          passedPlayerIds: view.passedPlayerIds,
        },
        myId
      )
    ) {
      return { type: 'finishTake' };
    }
    return null;
  }

  // 4. Bot is Attacker / Thrower during ATTACKING
  if (!isDefender && view.boutPhase === 'ATTACKING' && view.table.length > 0) {
    const allDefended = allTableCardsDefended({ table: view.table });
    if (!allDefended) {
      return null;
    }
    if (view.passedPlayerIds.includes(myId)) {
      return null;
    }

    const throwCard = chooseThrowInCard(view.myHand, view, personality, difficulty);
    if (throwCard) {
      return { type: 'throwIn', cardId: throwCard.id };
    }

    if (
      canPlayerPass(
        {
          table: view.table,
          boutPhase: view.boutPhase,
          players: view.players.map((p) => ({ ...p, hand: [] })),
          defenderIndex: view.players.findIndex((p) => p.id === view.defenderId),
          passedPlayerIds: view.passedPlayerIds,
        },
        myId
      )
    ) {
      return { type: 'pass' };
    }
  }

  return null;
}
