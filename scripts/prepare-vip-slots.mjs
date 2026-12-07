import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const repo = process.cwd();
const archive = path.join(repo, 'dyke-polissia-vip-slots.zip');
const target = path.join(repo, 'games/vip-slots');
const temp = path.join(repo, '.tmp-vip-slots');
if (!fs.existsSync(archive)) throw new Error('VIP slot source archive is missing.');
fs.rmSync(target, { recursive: true, force: true });
fs.rmSync(temp, { recursive: true, force: true });
fs.mkdirSync(temp, { recursive: true });
execFileSync('unzip', ['-q', archive, '-d', temp]);
fs.cpSync(path.join(temp, 'src'), path.join(target, 'src'), { recursive: true });
fs.copyFileSync(path.join(temp, 'index.html'), path.join(target, 'index.html'));
fs.copyFileSync(path.join(temp, 'tsconfig.json'), path.join(target, 'tsconfig.json'));
fs.rmSync(temp, { recursive: true, force: true });

const adapter = [
"import type { WalletBalance, WalletTransaction } from '../types/slot';",
"import type { GameWalletAdapter, DebitStakeParams, CreditWinParams, RefundOnErrorParams } from './GameWalletAdapter';",
"",
"function makeId(prefix: string): string { return prefix + '-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase(); }",
"",
"/** The parent game owns the authoritative player balance. */",
"export class ParentWalletAdapter implements GameWalletAdapter {",
"  private balance = 0;",
"  private history: WalletTransaction[] = [];",
"  private processed = new Map<string, WalletTransaction>();",
"  setHostBalance(value: number): void { if (Number.isFinite(value) && value >= 0) this.balance = Math.round(value * 100) / 100; }",
"  private publish(delta: number): void { if (window.parent !== window && delta !== 0) window.parent.postMessage({ type: 'GAME_BALANCE_DELTA', delta }, window.location.origin); }",
"  async getBalance(): Promise<WalletBalance> { return { available: this.balance, currencyLabel: 'ІГРОВІ ГРОШІ', isDemoMode: false }; }",
"  async debitStake(p: DebitStakeParams): Promise<WalletTransaction> {",
"    const old = this.processed.get(p.idempotencyKey); if (old) return old;",
"    if (!Number.isFinite(p.amount) || p.amount <= 0) throw new Error('Некоректна сума ставки.');",
"    if (this.balance < p.amount) throw new Error('Недостатньо ігрових грошей.');",
"    const before = this.balance; this.balance = Math.round((before - p.amount) * 100) / 100;",
"    const tx: WalletTransaction = { id: makeId('DEB'), idempotencyKey: p.idempotencyKey, type: 'DEBIT_STAKE', gameId: p.gameId, roundId: p.roundId, amount: p.amount, balanceBefore: before, balanceAfter: this.balance, timestamp: Date.now(), description: p.description ?? 'Ставка', status: 'COMPLETED' };",
"    this.history.unshift(tx); this.processed.set(p.idempotencyKey, tx); this.publish(-p.amount); return tx;",
"  }",
"  async creditWin(p: CreditWinParams): Promise<WalletTransaction> {",
"    const old = this.processed.get(p.idempotencyKey); if (old) return old;",
"    if (!Number.isFinite(p.amount) || p.amount < 0) throw new Error('Некоректна сума виграшу.');",
"    const before = this.balance; this.balance = Math.round((before + p.amount) * 100) / 100;",
"    const tx: WalletTransaction = { id: makeId('CRD'), idempotencyKey: p.idempotencyKey, type: 'CREDIT_WIN', gameId: p.gameId, roundId: p.roundId, amount: p.amount, balanceBefore: before, balanceAfter: this.balance, timestamp: Date.now(), description: p.description ?? 'Виграш', status: 'COMPLETED' };",
"    this.history.unshift(tx); this.processed.set(p.idempotencyKey, tx); this.publish(p.amount); return tx;",
"  }",
"  async refundOnError(p: RefundOnErrorParams): Promise<WalletTransaction> {",
"    const old = this.processed.get(p.idempotencyKey); if (old) return old;",
"    const before = this.balance; this.balance = Math.round((before + p.amount) * 100) / 100;",
"    const tx: WalletTransaction = { id: makeId('REF'), idempotencyKey: p.idempotencyKey, type: 'REFUND_ERROR', gameId: p.gameId, roundId: p.roundId, amount: p.amount, balanceBefore: before, balanceAfter: this.balance, timestamp: Date.now(), description: p.reason, status: 'ROLLED_BACK' };",
"    this.history.unshift(tx); this.processed.set(p.idempotencyKey, tx); this.publish(p.amount); return tx;",
"  }",
"  async getHistory(limit = 50): Promise<WalletTransaction[]> { return this.history.slice(0, limit); }",
"}"
].join('\n');
fs.writeFileSync(path.join(target, 'src/wallet/ParentWalletAdapter.ts'), adapter);

const appPath = path.join(target, 'src/App.tsx');
let app = fs.readFileSync(appPath, 'utf8');
const walletImport = "import { DemoWalletAdapter, type GameWalletAdapter } from './wallet/GameWalletAdapter';";
if (!app.includes(walletImport)) throw new Error('Could not locate wallet import in VIP slot App.tsx.');
app = app.replace(walletImport, walletImport + "\nimport { ParentWalletAdapter } from './wallet/ParentWalletAdapter';");
const walletLine = '  const walletAdapter: GameWalletAdapter = useMemo(() => new DemoWalletAdapter(10000), []);';
if (!app.includes(walletLine)) throw new Error('Could not locate wallet adapter in VIP slot App.tsx.');
app = app.replace(walletLine, "  const requestedHostGame = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('game') : null;\n  const isHostEmbedded = typeof window !== 'undefined' && window.parent !== window && (requestedHostGame === 'aztec_gold' || requestedHostGame === 'crazy_monkey');\n  const walletAdapter: GameWalletAdapter = useMemo(() => isHostEmbedded ? new ParentWalletAdapter() : new DemoWalletAdapter(10000), [isHostEmbedded]);");
const screenAnchor = "  const [screen, setScreen] = useState<ScreenView>(() => {\n    if (typeof window === 'undefined' || !window.localStorage) return 'lobby';";
if (!app.includes(screenAnchor)) throw new Error('Could not locate initial screen state.');
app = app.replace(screenAnchor, "  const [screen, setScreen] = useState<ScreenView>(() => {\n    if (isHostEmbedded) return requestedHostGame === 'crazy_monkey' ? 'crazy_monkey' : 'aztec_gold';\n    if (typeof window === 'undefined' || !window.localStorage) return 'lobby';");
app = app.replace("  const [balance, setBalance] = useState<number>(10000);", "  const [balance, setBalance] = useState<number>(isHostEmbedded ? 0 : 10000);");
app = app.replace("  const [currencyLabel, setCurrencyLabel] = useState<string>('КРД (ДЕМО)');", "  const [currencyLabel, setCurrencyLabel] = useState<string>(isHostEmbedded ? 'ІГРОВІ ГРОШІ' : 'КРД (ДЕМО)');");
const syncAnchor = "  useEffect(() => {\n    syncWalletState();\n  }, [syncWalletState]);";
if (!app.includes(syncAnchor)) throw new Error('Could not locate wallet synchronization effect.');
app = app.replace(syncAnchor, syncAnchor + "\n\n  useEffect(() => {\n    if (!isHostEmbedded || !(walletAdapter instanceof ParentWalletAdapter)) return;\n    const receiveHostBalance = (event: MessageEvent) => {\n      if (event.origin !== window.location.origin || event.source !== window.parent) return;\n      const data = event.data;\n      if (!data || (data.type !== 'GAME_HOST_INIT' && data.type !== 'GAME_HOST_BALANCE') || !Number.isFinite(data.balance)) return;\n      walletAdapter.setHostBalance(data.balance);\n      setCurrencyLabel('ІГРОВІ ГРОШІ');\n      void syncWalletState();\n    };\n    window.addEventListener('message', receiveHostBalance);\n    window.parent.postMessage({ type: 'GAME_READY' }, window.location.origin);\n    return () => window.removeEventListener('message', receiveHostBalance);\n  }, [isHostEmbedded, walletAdapter, syncWalletState]);");
const recoverAnchor = "  const handleHardRecover = useCallback(() => {\n    setSandboxSession(null);\n    setInBonus(false);\n    setIsBusySpinning(false);\n    setAztecState(DEFAULT_AZTEC_STATE);\n    setMonkeyState(DEFAULT_MONKEY_STATE);\n    setScreen('lobby');\n  }, []);";
if (!app.includes(recoverAnchor)) throw new Error('Could not locate hard-recovery callback.');
app = app.replace(recoverAnchor, "  const handleHardRecover = useCallback(() => {\n    setSandboxSession(null);\n    setInBonus(false);\n    setIsBusySpinning(false);\n    setAztecState(DEFAULT_AZTEC_STATE);\n    setMonkeyState(DEFAULT_MONKEY_STATE);\n    if (isHostEmbedded) window.parent.postMessage({ type: 'GAME_EXIT' }, window.location.origin);\n    else setScreen('lobby');\n  }, [isHostEmbedded]);\n\n  const handleBackToLobby = useCallback(() => {\n    setInBonus(false);\n    if (isHostEmbedded) window.parent.postMessage({ type: 'GAME_EXIT' }, window.location.origin);\n    else setScreen('lobby');\n  }, [isHostEmbedded]);");
app = app.replace("onBackToLobby={() => {\n              setInBonus(false);\n              setScreen('lobby');\n            }}", "onBackToLobby={handleBackToLobby}");
app = app.replace("onBackToLobby={() => {\n                setInBonus(false);\n                setScreen('lobby');\n              }}", "onBackToLobby={handleBackToLobby}");
app = app.replace("onBackToLobby={() => {\n                  setInBonus(false);\n                  setScreen('lobby');\n                }}", "onBackToLobby={handleBackToLobby}");
if ((app.match(/onBackToLobby=\{\(\) =>/g) || []).length) throw new Error('An embedded back-to-lobby handler was not replaced.');
fs.writeFileSync(appPath, app);

const viteConfig = "import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nimport tailwindcss from '@tailwindcss/vite';\nimport fs from 'node:fs';\nimport path from 'node:path';\nimport { fileURLToPath } from 'node:url';\nconst projectRoot = path.dirname(fileURLToPath(import.meta.url));\nconst outputDir = path.resolve(projectRoot, '../../public/games/vip-slots');\nexport default defineConfig({ root: projectRoot, base: '/hromada-social/games/vip-slots/', plugins: [react(), tailwindcss(), { name: 'copy-vip-slot-assets', apply: 'build', closeBundle() { const source = path.resolve(projectRoot, 'src/assets'); const destination = path.resolve(outputDir, 'src/assets'); if (fs.existsSync(source)) fs.cpSync(source, destination, { recursive: true, force: true }); } }], resolve: { alias: { '@': projectRoot } }, build: { outDir: outputDir, emptyOutDir: true } });\n";
fs.writeFileSync(path.join(target, 'vite.config.ts'), viteConfig);

console.log('Extracted original Aztec Gold and Crazy Monkey source and configured the shared parent-wallet bridge.');
