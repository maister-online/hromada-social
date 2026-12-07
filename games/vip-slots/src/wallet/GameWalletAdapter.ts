import type { GameId, WalletBalance, WalletTransaction } from '../types/slot';

export interface DebitStakeParams {
  gameId: GameId;
  roundId: string;
  amount: number;
  idempotencyKey: string;
  description?: string;
}

export interface CreditWinParams {
  gameId: GameId;
  roundId: string;
  amount: number;
  idempotencyKey: string;
  description?: string;
}

export interface RefundOnErrorParams {
  gameId: GameId;
  roundId: string;
  originalDebitId: string;
  amount: number;
  idempotencyKey: string;
  reason: string;
}

/**
 * Уніфікований контракт підключення балансу ігрових коштів «Дикого Полісся».
 * У демонстраційному режимі використовується DemoWalletAdapter.
 * Після інтеграції з сервером застосунок використовує ServerWalletAdapter,
 * де всі списання, нарахування та повернення проходять виключно через захищений бекенд.
 */
export interface GameWalletAdapter {
  getBalance(): Promise<WalletBalance>;
  debitStake(params: DebitStakeParams): Promise<WalletTransaction>;
  creditWin(params: CreditWinParams): Promise<WalletTransaction>;
  refundOnError(params: RefundOnErrorParams): Promise<WalletTransaction>;
  getHistory(limit?: number): Promise<WalletTransaction[]>;
  resetDemoBalance?(): Promise<WalletBalance>;
}

const STORAGE_BALANCE_KEY = 'dp_vip_slots_demo_balance_v1';
const STORAGE_HISTORY_KEY = 'dp_vip_slots_demo_history_v1';
const DEFAULT_DEMO_BALANCE = 10000;

function generateTxId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export class DemoWalletAdapter implements GameWalletAdapter {
  private balance: number;
  private history: WalletTransaction[];
  private processedKeys = new Map<string, WalletTransaction>();

  constructor(initialBalance = DEFAULT_DEMO_BALANCE) {
    let loadedBalance = initialBalance;
    let loadedHistory: WalletTransaction[] = [];

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const rawBal = window.localStorage.getItem(STORAGE_BALANCE_KEY);
        if (rawBal !== null) {
          const parsed = Number(rawBal);
          if (Number.isFinite(parsed) && parsed >= 0) {
            loadedBalance = parsed;
          }
        }
        const rawHist = window.localStorage.getItem(STORAGE_HISTORY_KEY);
        if (rawHist) {
          const parsedHist = JSON.parse(rawHist);
          if (Array.isArray(parsedHist)) {
            loadedHistory = parsedHist;
          }
        }
      } catch {
        // Ignore storage read issues in restricted contexts
      }
    }

    this.balance = Math.round(loadedBalance * 100) / 100;
    this.history = loadedHistory;
    for (const tx of loadedHistory) {
      this.processedKeys.set(tx.idempotencyKey, tx);
    }
  }

  private persist(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(STORAGE_BALANCE_KEY, String(this.balance));
        window.localStorage.setItem(
          STORAGE_HISTORY_KEY,
          JSON.stringify(this.history.slice(0, 120))
        );
      } catch {
        // Ignore storage quota errors
      }
    }
  }

  async getBalance(): Promise<WalletBalance> {
    return {
      available: this.balance,
      currencyLabel: 'КРД (ДЕМО)',
      isDemoMode: true,
    };
  }

  async debitStake(params: DebitStakeParams): Promise<WalletTransaction> {
    const existing = this.processedKeys.get(params.idempotencyKey);
    if (existing) return existing;

    if (params.amount <= 0 || !Number.isFinite(params.amount)) {
      throw new Error('Некоректна сума ставки.');
    }
    if (this.balance < params.amount) {
      throw new Error('Недостатньо коштів на демонстраційному балансі.');
    }

    const before = this.balance;
    const after = Math.round((before - params.amount) * 100) / 100;
    this.balance = after;

    const tx: WalletTransaction = {
      id: generateTxId('DEB'),
      idempotencyKey: params.idempotencyKey,
      type: 'DEBIT_STAKE',
      gameId: params.gameId,
      roundId: params.roundId,
      amount: params.amount,
      balanceBefore: before,
      balanceAfter: after,
      timestamp: Date.now(),
      description: params.description ?? `Ставка в раунді ${params.roundId}`,
      status: 'COMPLETED',
    };

    this.history.unshift(tx);
    this.processedKeys.set(params.idempotencyKey, tx);
    this.persist();
    return tx;
  }

  async creditWin(params: CreditWinParams): Promise<WalletTransaction> {
    const existing = this.processedKeys.get(params.idempotencyKey);
    if (existing) return existing;

    if (params.amount < 0 || !Number.isFinite(params.amount)) {
      throw new Error('Некоректна сума виграшу.');
    }

    const before = this.balance;
    const after = Math.round((before + params.amount) * 100) / 100;
    this.balance = after;

    const tx: WalletTransaction = {
      id: generateTxId('CRD'),
      idempotencyKey: params.idempotencyKey,
      type: 'CREDIT_WIN',
      gameId: params.gameId,
      roundId: params.roundId,
      amount: params.amount,
      balanceBefore: before,
      balanceAfter: after,
      timestamp: Date.now(),
      description: params.description ?? `Виграш у раунді ${params.roundId}`,
      status: 'COMPLETED',
    };

    this.history.unshift(tx);
    this.processedKeys.set(params.idempotencyKey, tx);
    this.persist();
    return tx;
  }

  async refundOnError(params: RefundOnErrorParams): Promise<WalletTransaction> {
    const existing = this.processedKeys.get(params.idempotencyKey);
    if (existing) return existing;

    const before = this.balance;
    const after = Math.round((before + params.amount) * 100) / 100;
    this.balance = after;

    const tx: WalletTransaction = {
      id: generateTxId('REF'),
      idempotencyKey: params.idempotencyKey,
      type: 'REFUND_ERROR',
      gameId: params.gameId,
      roundId: params.roundId,
      amount: params.amount,
      balanceBefore: before,
      balanceAfter: after,
      timestamp: Date.now(),
      description: `Повернення ставки (${params.originalDebitId}): ${params.reason}`,
      status: 'ROLLED_BACK',
    };

    this.history.unshift(tx);
    this.processedKeys.set(params.idempotencyKey, tx);
    this.persist();
    return tx;
  }

  async getHistory(limit = 50): Promise<WalletTransaction[]> {
    return this.history.slice(0, limit);
  }

  async resetDemoBalance(): Promise<WalletBalance> {
    const before = this.balance;
    this.balance = DEFAULT_DEMO_BALANCE;
    const tx: WalletTransaction = {
      id: generateTxId('TOP'),
      idempotencyKey: `topup-${Date.now()}`,
      type: 'DEMO_TOPUP',
      gameId: 'lobby',
      roundId: 'DEMO-RESET',
      amount: DEFAULT_DEMO_BALANCE,
      balanceBefore: before,
      balanceAfter: DEFAULT_DEMO_BALANCE,
      timestamp: Date.now(),
      description: 'Поповнення демонстраційного балансу до 10 000',
      status: 'COMPLETED',
    };
    this.history.unshift(tx);
    this.persist();
    return this.getBalance();
  }
}

/**
 * Еталонна заготовка для майбутньої серверної інтеграції з бекендом «Дикого Полісся».
 * У продакшені спін, розрахунок виграшу та списання/нарахування виконуються на сервері.
 */
export class ServerWalletAdapter implements GameWalletAdapter {
  private readonly baseUrl: string;
  private readonly getAuthToken: () => string | null;

  constructor(baseUrl: string, getAuthToken: () => string | null) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.getAuthToken = getAuthToken;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const token = this.getAuthToken();
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`Wallet API Error (${res.status}): ${errText}`);
    }
    return res.json() as Promise<T>;
  }

  getBalance(): Promise<WalletBalance> {
    return this.request<WalletBalance>('/wallet/balance');
  }

  debitStake(params: DebitStakeParams): Promise<WalletTransaction> {
    return this.request<WalletTransaction>('/wallet/debit', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  creditWin(params: CreditWinParams): Promise<WalletTransaction> {
    return this.request<WalletTransaction>('/wallet/credit', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  refundOnError(params: RefundOnErrorParams): Promise<WalletTransaction> {
    return this.request<WalletTransaction>('/wallet/refund', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  getHistory(limit = 50): Promise<WalletTransaction[]> {
    return this.request<WalletTransaction[]>(`/wallet/history?limit=${limit}`);
  }
}
