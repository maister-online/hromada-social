export type SuperGameId = 'monkey-super-game';

export interface SuperGameBetInput {
  /** Bet per single active line (e.g. 1, 2, 5, 10, 25) */
  lineBet: number;
  /** Number of active paylines (e.g. 1, 3, 5, 7, 9) */
  activeLines: number;
  /** Total bet = lineBet * activeLines */
  totalBet: number;
  /** Current host machine balance (credits) prior to bonus payout */
  balance: number;
  /** Unique session token provided by the host machine to prevent double payouts */
  sessionId: string;
}

export interface SuperGameResult {
  sessionId: string;
  gameId: SuperGameId;
  /** Final bonus payout in credits to add once to the host balance */
  totalWin: number;
  /** Effective multiplier relative to totalBet */
  totalMultiplier: number;
  /** Unix timestamp (ms) when the game settled */
  finalizedAt: number;
  /** Game-specific audit breakdown */
  details: {
    lineBet: number;
    activeLines: number;
    totalBet: number;
    roundsCompleted: number;
    superPrizeWon: boolean;
    summaryLabel: string;
  };
}

export interface SuperGameModuleProps {
  bet: SuperGameBetInput;
  /**
   * Called strictly ONCE when the bonus game finishes and settles its win.
   * Host slot machine must credit `result.totalWin` keyed by `result.sessionId`.
   */
  onComplete: (result: SuperGameResult) => void;
  /** Optional callback to start a new bonus session from within the test harness */
  onRequestNewSession?: () => void;
}

/**
 * Computes exact integer credits from a multiplier and host bet input.
 * Ensures displayed wins and settled wins always match identically.
 */
export function calculateCreditWin(totalBet: number, multiplier: number): number {
  const safeBet = Math.max(1, Math.round(totalBet));
  const safeMult = Math.max(0, multiplier);
  return Math.round(safeBet * safeMult);
}
