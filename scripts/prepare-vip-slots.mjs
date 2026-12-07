import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const archive = path.join(root, 'dyke-polissia-vip-slots.zip');
const temp = path.join(root, '.tmp-vip-slots');
const target = path.join(root, 'games/vip-slots');
if (!fs.existsSync(archive)) throw new Error('Missing original VIP slots ZIP in repository root.');
fs.rmSync(temp, {recursive:true,force:true});
fs.rmSync(target, {recursive:true,force:true});
fs.mkdirSync(temp,{recursive:true});
try {
  execFileSync('unzip',['-q',archive,'-d',temp]);
  const source = fs.existsSync(path.join(temp,'src/App.tsx')) ? temp :
    fs.readdirSync(temp,{withFileTypes:true}).map(e=>path.join(temp,e.name)).find(p=>fs.existsSync(path.join(p,'src/App.tsx')));
  if (!source) throw new Error('ZIP does not contain src/App.tsx');
  fs.mkdirSync(target,{recursive:true});
  for (const name of ['src','index.html','tsconfig.json','package.json']) {
    if (!fs.existsSync(path.join(source,name))) throw new Error('Missing '+name+' in ZIP');
    fs.cpSync(path.join(source,name),path.join(target,name),{recursive:true});
  }
} finally { fs.rmSync(temp,{recursive:true,force:true}); }

// The ZIP stores image URLs as /src/assets/... . On GitHub Pages this absolute
// path escapes the project/game base and produces broken icons. Rewrite every
// source reference to Vite's configured BASE_URL before building.
const walk = (dir) => fs.readdirSync(dir,{withFileTypes:true}).flatMap((entry) => {
  const full = path.join(dir,entry.name);
  return entry.isDirectory() ? walk(full) : [full];
});
let rewrittenAssetRefs = 0;
for (const file of walk(path.join(target,'src')).filter((p) => /\\.(tsx?|jsx?|css)$/.test(p))) {
  let code = fs.readFileSync(file,'utf8');
  code = code.replace(/src="\\/src\\/assets\\/([^"]+)"/g, (_m,asset) => {
    rewrittenAssetRefs++;
    return 'src={`{import.meta.env.BASE_URL}src/assets/' + asset + '`}';
  });
  code = code.replace(/(['"])\\/src\\/assets\\/([^'"]+)\\1/g, (_m,_quote,asset) => {
    rewrittenAssetRefs++;
    return '`{import.meta.env.BASE_URL}src/assets/' + asset + '`';
  });
  fs.writeFileSync(file,code);
}
if (rewrittenAssetRefs === 0) throw new Error('No /src/assets image references were rewritten.');
console.log('Rewrote ' + rewrittenAssetRefs + ' game image URLs to the GitHub Pages base path.');

const adapter = String.raw`import type { WalletBalance, WalletTransaction } from '../types/slot';
import type { GameWalletAdapter, DebitStakeParams, CreditWinParams, RefundOnErrorParams } from './GameWalletAdapter';
const id = (p:string) => p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
export class ParentWalletAdapter implements GameWalletAdapter {
  private balance = 0;
  private history: WalletTransaction[] = [];
  private done = new Map<string,WalletTransaction>();
  setHostBalance(v:number) { if(Number.isFinite(v)&&v>=0) this.balance=Math.round(v*100)/100; }
  private send(delta:number) { if(window.parent!==window&&delta) window.parent.postMessage({type:'GAME_BALANCE_DELTA',delta},window.location.origin); }
  async getBalance():Promise<WalletBalance> { return {available:this.balance,currencyLabel:'ІГРОВІ ГРОШІ',isDemoMode:false}; }
  async debitStake(p:DebitStakeParams):Promise<WalletTransaction> {
    const old=this.done.get(p.idempotencyKey); if(old)return old;
    if(!Number.isFinite(p.amount)||p.amount<=0||this.balance<p.amount) throw new Error('Недостатньо ігрових грошей.');
    const before=this.balance; this.balance=Math.round((before-p.amount)*100)/100;
    const tx:WalletTransaction={id:id('DEB'),idempotencyKey:p.idempotencyKey,type:'DEBIT_STAKE',gameId:p.gameId,roundId:p.roundId,amount:p.amount,balanceBefore:before,balanceAfter:this.balance,timestamp:Date.now(),description:p.description??'Ставка',status:'COMPLETED'};
    this.history.unshift(tx);this.done.set(p.idempotencyKey,tx);this.send(-p.amount);return tx;
  }
  async creditWin(p:CreditWinParams):Promise<WalletTransaction> {
    const old=this.done.get(p.idempotencyKey);if(old)return old;
    if(!Number.isFinite(p.amount)||p.amount<0)throw new Error('Некоректний виграш.');
    const before=this.balance;this.balance=Math.round((before+p.amount)*100)/100;
    const tx:WalletTransaction={id:id('CRD'),idempotencyKey:p.idempotencyKey,type:'CREDIT_WIN',gameId:p.gameId,roundId:p.roundId,amount:p.amount,balanceBefore:before,balanceAfter:this.balance,timestamp:Date.now(),description:p.description??'Виграш',status:'COMPLETED'};
    this.history.unshift(tx);this.done.set(p.idempotencyKey,tx);this.send(p.amount);return tx;
  }
  async refundOnError(p:RefundOnErrorParams):Promise<WalletTransaction> {
    const old=this.done.get(p.idempotencyKey);if(old)return old;
    const before=this.balance;this.balance=Math.round((before+p.amount)*100)/100;
    const tx:WalletTransaction={id:id('REF'),idempotencyKey:p.idempotencyKey,type:'REFUND_ERROR',gameId:p.gameId,roundId:p.roundId,amount:p.amount,balanceBefore:before,balanceAfter:this.balance,timestamp:Date.now(),description:p.reason,status:'ROLLED_BACK'};
    this.history.unshift(tx);this.done.set(p.idempotencyKey,tx);this.send(p.amount);return tx;
  }
  async getHistory(limit=50):Promise<WalletTransaction[]> { return this.history.slice(0,limit); }
}`;
fs.mkdirSync(path.join(target,'src/wallet'),{recursive:true});
fs.writeFileSync(path.join(target,'src/wallet/ParentWalletAdapter.ts'),adapter);

const appPath=path.join(target,'src/App.tsx');
let app=fs.readFileSync(appPath,'utf8');
const importLine="import { DemoWalletAdapter, type GameWalletAdapter } from './wallet/GameWalletAdapter';";
if(!app.includes(importLine)) throw new Error('Wallet import not found.');
app=app.replace(importLine,importLine+"\nimport { ParentWalletAdapter } from './wallet/ParentWalletAdapter';");
const walletLine='  const walletAdapter: GameWalletAdapter = useMemo(() => new DemoWalletAdapter(10000), []);';
if(!app.includes(walletLine)) throw new Error('Demo wallet initialization not found.');
app=app.replace(walletLine,`  const requestedHostGame = new URLSearchParams(window.location.search).get('game');
  const isHostEmbedded = window.parent !== window && (requestedHostGame === 'aztec_gold' || requestedHostGame === 'crazy_monkey');
  const walletAdapter: GameWalletAdapter = useMemo(() => isHostEmbedded ? new ParentWalletAdapter() : new DemoWalletAdapter(10000), [isHostEmbedded]);`);
const screen = `  const [screen, setScreen] = useState<ScreenView>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return 'lobby';`;
if (!app.includes(screen)) throw new Error('Initial screen state not found.');
app = app.replace(screen, `  const [screen, setScreen] = useState<ScreenView>(() => {
    if (isHostEmbedded) return requestedHostGame === 'crazy_monkey' ? 'crazy_monkey' : 'aztec_gold';
    if (typeof window === 'undefined' || !window.localStorage) return 'lobby';`);
app=app.replace('  const [balance, setBalance] = useState<number>(10000);','  const [balance, setBalance] = useState<number>(isHostEmbedded ? 0 : 10000);');
app=app.replace("  const [currencyLabel, setCurrencyLabel] = useState<string>('КРД (ДЕМО)');","  const [currencyLabel, setCurrencyLabel] = useState<string>(isHostEmbedded ? 'ІГРОВІ ГРОШІ' : 'КРД (ДЕМО)');");
const sync = `  useEffect(() => {
    syncWalletState();
  }, [syncWalletState]);`;
if(!app.includes(sync)) throw new Error('Wallet sync effect not found.');
app=app.replace(sync,sync+`

  useEffect(() => {
    if (!isHostEmbedded || !(walletAdapter instanceof ParentWalletAdapter)) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const d = event.data;
      if (!d || (d.type !== 'GAME_HOST_INIT' && d.type !== 'GAME_HOST_BALANCE') || !Number.isFinite(d.balance)) return;
      walletAdapter.setHostBalance(d.balance);
      setCurrencyLabel('ІГРОВІ ГРОШІ');
      void syncWalletState();
    };
    window.addEventListener('message',receive);
    window.parent.postMessage({type:'GAME_READY'},window.location.origin);
    return () => window.removeEventListener('message',receive);
  },[isHostEmbedded,walletAdapter,syncWalletState]);`);
const recover=`  const handleHardRecover = useCallback(() => {
    setSandboxSession(null);
    setInBonus(false);
    setIsBusySpinning(false);
    setAztecState(DEFAULT_AZTEC_STATE);
    setMonkeyState(DEFAULT_MONKEY_STATE);
    setScreen('lobby');
  }, []);`;
if(!app.includes(recover)) throw new Error('Hard recovery handler not found.');
app=app.replace(recover,`  const handleHardRecover = useCallback(() => {
    setSandboxSession(null);setInBonus(false);setIsBusySpinning(false);
    setAztecState(DEFAULT_AZTEC_STATE);setMonkeyState(DEFAULT_MONKEY_STATE);
    if(isHostEmbedded) window.parent.postMessage({type:'GAME_EXIT'},window.location.origin);
    else setScreen('lobby');
  },[isHostEmbedded]);
  const handleBackToLobby = useCallback(() => {
    setInBonus(false);
    if(isHostEmbedded) window.parent.postMessage({type:'GAME_EXIT'},window.location.origin);
    else setScreen('lobby');
  },[isHostEmbedded]);`);
app=app.replace(/onBackToLobby=\\{\\(\\) => \\{[\\s\\S]*?setScreen\\('lobby'\\);[\\s\\S]*?\\}\\}/g,'onBackToLobby={handleBackToLobby}');
if(/onBackToLobby=\\{\\(\\) =>/.test(app)) throw new Error('Some back handlers remain unconnected.');
fs.writeFileSync(appPath,app);

const vite=`import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const projectRoot=path.dirname(fileURLToPath(import.meta.url));
const outputDir=path.resolve(projectRoot,'../../public/games/vip-slots');
export default defineConfig({root:projectRoot,base:'/hromada-social/games/vip-slots/',plugins:[react(),tailwindcss(),{name:'copy-slot-assets',apply:'build',closeBundle(){const src=path.resolve(projectRoot,'src/assets');const dest=path.resolve(outputDir,'src/assets');if(fs.existsSync(src))fs.cpSync(src,dest,{recursive:true,force:true});}}],resolve:{alias:{'@':projectRoot}},build:{outDir:outputDir,emptyOutDir:true}});
`;
fs.writeFileSync(path.join(target,'vite.config.ts'),vite);
console.log('Original Aztec Gold and Crazy Monkey extracted and connected to the shared game credits.');
