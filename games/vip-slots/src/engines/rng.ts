export interface RngProvider {
  next(): number; // [0, 1)
  nextInt(maxExclusive: number): number; // [0, maxExclusive - 1]
  pick<T>(items: readonly T[]): T;
}

/**
 * Криптографічно безпечний генератор випадкових чисел для ігрового режиму.
 * Працює як у браузері (window.crypto), так і в Node.js.
 */
export class CryptoRng implements RngProvider {
  private buf = new Uint32Array(1);

  next(): number {
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(this.buf);
      return this.buf[0] / 4294967296;
    }
    return Math.random();
  }

  nextInt(maxExclusive: number): number {
    if (maxExclusive <= 0) return 0;
    return Math.floor(this.next() * maxExclusive);
  }

  pick<T>(items: readonly T[]): T {
    return items[this.nextInt(items.length)];
  }
}

/**
 * Швидкий високоякісний генератор Mulberry32 з фіксованим seed
 * для відтворюваних симуляцій на 1 000 000+ обертань без кореляції між барабанами.
 */
export class SeededFastRng implements RngProvider {
  private state: number;

  constructor(seed = 20260711) {
    this.state = seed >>> 0 || 1;
  }

  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(maxExclusive: number): number {
    return (this.next() * maxExclusive) | 0;
  }

  pick<T>(items: readonly T[]): T {
    return items[this.nextInt(items.length)];
  }
}

export const defaultRng = new CryptoRng();
