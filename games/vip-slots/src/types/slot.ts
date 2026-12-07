export type GameId = 'aztec_gold' | 'crazy_monkey';

export type ScreenView = 'lobby' | GameId;

export interface AudioSettings {
  volume: number; // 0.0 to 1.0
  muted: boolean;
}

export interface LineWin {
  lineIndex: number; // 0-based
  symbolId: string;
  count: number;
  payout: number;
  direction: 'ltr' | 'rtl' | 'scatter';
  positions: Array<[number, number]>; // [reelIndex, rowIndex]
}

export interface SpinEvaluation {
  grid: string[][]; // [5][3] -> grid[reel][row]
  stopIndices: number[]; // length 5
  lineWins: LineWin[];
  scatterWin: LineWin | null;
  totalWin: number;
  bonusTriggered: boolean;
  bonusTriggerCount: number;
  bonusPositions: Array<[number, number]>;
  freeSpinsAwarded: number;
  multiplierApplied: number;
}

export type WalletTransactionType = 'DEBIT_STAKE' | 'CREDIT_WIN' | 'REFUND_ERROR' | 'DEMO_TOPUP';

export interface WalletTransaction {
  id: string;
  idempotencyKey: string;
  type: WalletTransactionType;
  gameId: GameId | 'lobby';
  roundId: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  timestamp: number;
  description: string;
  status: 'COMPLETED' | 'ROLLED_BACK';
}

export interface WalletBalance {
  available: number;
  currencyLabel: string;
  isDemoMode: boolean;
}

export interface GameMathStats {
  gameId: GameId;
  title: string;
  spinsSimulated: number;
  totalStaked: number;
  totalReturned: number;
  rtpPercent: number;
  baseRtpPercent: number;
  bonusRtpPercent: number;
  hitFrequencyPercent: number;
  bonusFrequencyPercent: number;
  bonusOneInSpins: number;
  maxWinMultiplier: number;
  stdDeviation: number;
  volatilityLabel: string;
  winDistribution: {
    zero: number;
    under1x: number;
    from1xTo5x: number;
    from5xTo20x: number;
    from20xTo100x: number;
    over100x: number;
  };
}
