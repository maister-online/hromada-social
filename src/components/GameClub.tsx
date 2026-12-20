import React, { useEffect, useRef, useState } from 'react';
import gameClubPhoto from '../../Gaming_club_with_card_games_f1fd2929_2K.jpg';
import monkeyGameCard from '../../games/vip-slots/src/assets/images/crazy_monkey_card_1796620079205.jpg';

const pokerGameCard = 'https://www.pakutaso.com/shared/img/thumb/CARD0I9A0255_TP_V.jpg';
const durakGameCard = 'https://www.flashplayer.ru/img/tagscreen/karty-durak-2.jpg';
const blackjackGameCard = 'https://old.admin.cseventservice.com/media/img/products/l/2267-blackjacktisch-1438206277.png';

// Golden Sun pyramid artwork for the Pyramids game tile.
const aztecGameCard = 'https://images.prismic.io/fanduel-canada-casino/ZDljNDUxOTItNmM5MS00ZjhhLWI1YjYtNDQ4ZDY0NGYyNTUx_4b7a0ce1-7e3a-474a-9359-0fcc3e9ee827_eldoradothelostcity_bg.jpg?auto=format%2Ccompress';
import { ArrowLeft, Coins, Crown, Dices, Gem, Trophy, Volume2, VolumeX, X, Zap } from 'lucide-react';

type Game = 'lobby'|'blackjack'|'poker'|'aztec'|'monkey'|'durak';
type Card = { rank:string; suit:string; value:number };

const suits = ['♠','♥','♦','♣'];
const deck = ():Card[] => suits.flatMap(s=>['2','3','4','5','6','7','8','9','10','J','Q','K','A'].map(r=>({rank:r,suit:s,value:r==='A'?14:['J','Q','K'].includes(r)?10:Number(r)})));
const shuffle = <T,>(a:T[]):T[] => { const b=[...a]; for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];} return b; };
const fmt = (n:number) => Math.floor(n).toLocaleString('uk-UA');

export const GameClub:React.FC<{onClose:()=>void;credits:number;onChangeCredits:(delta:number)=>void;userId:string;playerName:string;playerAvatar:string}> = ({onClose,credits,onChangeCredits,userId,playerName,playerAvatar}) => {
 const [game,setGame]=useState<Game>('lobby');

 const [bet,setBet]=useState(25);
 const [message,setMessage]=useState('Обери стіл і випробуй удачу');
 const [player,setPlayer]=useState<Card[]>([]);
 const [dealer,setDealer]=useState<Card[]>([]);
 const [revealed,setRevealed]=useState(false);
 const [win,setWin]=useState(0);
 const [soundOn,setSoundOn]=useState(true);
 const [jackpotPool,setJackpotPool]=useState(32500);
 const [jackpotWin,setJackpotWin]=useState<{id:string;amount:number;gameId:string;timestamp:number}|null>(null);
 const durakFrameRef = useRef<HTMLIFrameElement | null>(null);
 const externalGameFrameRef = useRef<HTMLIFrameElement | null>(null);
 const jackpotApi = 'https://hromada-durak-server.onrender.com/api/jackpot';
 const refreshJackpot = async () => {
  try {
   const response = await fetch(jackpotApi + '/state', { cache: 'no-store' });
   if (!response.ok) return;
   const data = await response.json();
   if (Number.isFinite(data.pool)) setJackpotPool(Number(data.pool));
  } catch { /* the card games remain playable while the shared service wakes */ }
 };
 const processJackpotStake = async (stake:number, gameId:string, target?:Window|null, suppliedRoundId?:string, stakeAlreadyDebited=false) => {
  if (!Number.isFinite(stake) || stake <= 0) return;
  const roundId = suppliedRoundId || globalThis.crypto?.randomUUID?.() || `round-${Date.now()}-${Math.random()}`;
  try {
   const response = await fetch(jackpotApi + '/roll', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({stake,gameId,roundId,playerId:userId})
   });
   if (!response.ok) return;
   const data = await response.json();
   if (Number.isFinite(data.pool)) setJackpotPool(Number(data.pool));
   if (data.winEvent && Number.isFinite(data.winEvent.amount)) {
    if (data.duplicate) return;
    const event = data.winEvent;
    onChangeCredits(Number(event.amount));
    setJackpotWin({id:String(event.id),amount:Number(event.amount),gameId:String(event.gameId),timestamp:Number(event.timestamp)||Date.now()});
    target?.postMessage({type:'GAME_JACKPOT_RESULT',winEvent:event,balance:Math.max(0,credits+(stakeAlreadyDebited?0:-stake)+Number(event.amount)),jackpotPool:Number(data.pool)},window.location.origin);
   } else {
    target?.postMessage({type:'GAME_JACKPOT_STATE',jackpotPool:Number(data.pool)},window.location.origin);
   }
  } catch { /* a server wake-up or network error must not undo the already settled game round */ }
 };
 useEffect(()=>{void refreshJackpot();const timer=window.setInterval(()=>void refreshJackpot(),5000);return ()=>window.clearInterval(timer);},[]);
 useEffect(()=>{
  if(!jackpotWin)return;
  const timer=window.setTimeout(()=>setJackpotWin(null),7000);
  return ()=>window.clearTimeout(timer);
 },[jackpotWin]);
 const jackpotOverlay = jackpotWin ? <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/85 px-4 backdrop-blur-md" role="status" aria-live="assertive"><div className="w-full max-w-lg rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-[#573506] via-[#211505] to-black p-8 text-center shadow-[0_0_80px_rgba(251,191,36,.8)]"><div className="animate-bounce text-6xl">🏆</div><div className="mt-3 animate-pulse text-5xl font-black tracking-widest text-amber-300">JACKPOT!</div><div className="mt-4 text-4xl font-black text-white">₴ {fmt(jackpotWin.amount)}</div><div className="mt-3 font-extrabold tracking-widest text-emerald-300">ВИГРАШ ЗАРАХОВАНО НА БАЛАНС</div><div className="mt-5 text-xs text-amber-100/70">СПІЛЬНИЙ JACKPOT · ROYAL POLISSIA</div><button className="mt-6 rounded-xl border border-amber-200/40 bg-amber-300 px-6 py-3 font-black text-black" onClick={()=>setJackpotWin(null)}>ПРОДОВЖИТИ</button></div></div> : null;
 const sendDurakHostInit = () => {
  durakFrameRef.current?.contentWindow?.postMessage({
   type: 'DURAK_HOST_INIT',
   playerId: userId,
   name: playerName,
   avatarId: playerAvatar || 'maksym',
   balance: credits,
   jackpotPool,
  }, window.location.origin);
 };
 useEffect(() => {
  const receiveDurakMessage = (event: MessageEvent) => {
   if (event.origin !== window.location.origin || event.source !== durakFrameRef.current?.contentWindow) return;
   const data = event.data;
   if (!data || typeof data.type !== 'string') return;
   if (data.type === 'DURAK_READY') {
    sendDurakHostInit();
    return;
   }
   if (data.type === 'DURAK_BALANCE_DELTA' && Number.isFinite(data.delta)) {
    const delta = Math.trunc(data.delta);
    if (delta !== 0) onChangeCredits(delta);
   }
  };
  window.addEventListener('message', receiveDurakMessage);
  return () => window.removeEventListener('message', receiveDurakMessage);
 }, [onChangeCredits,credits,userId,playerName,playerAvatar,jackpotPool,game]);
 useEffect(() => {
  sendDurakHostInit();
 }, [credits,userId,playerName,playerAvatar,jackpotPool]);

 const sendExternalGameInit = () => {
  const frame = externalGameFrameRef.current?.contentWindow;
  if (!frame) return;
  frame.postMessage({ type:'GAME_HOST_AUDIO_STATE', active:true }, window.location.origin);
  frame.postMessage({
   type:'GAME_HOST_INIT', playerId:userId, name:playerName, avatarId:playerAvatar || 'maksym', balance:credits
  }, window.location.origin);
 };
 useEffect(() => () => {
  // Stop the slot soundtrack before the club iframe is removed.
  externalGameFrameRef.current?.contentWindow?.postMessage(
   { type:'GAME_HOST_AUDIO_STATE', active:false }, window.location.origin
  );
 }, []);
 useEffect(() => {
  const receiveGameMessage = (event:MessageEvent) => {
   if(event.origin!==window.location.origin || event.source!==externalGameFrameRef.current?.contentWindow) return;
   const data=event.data;
   if(!data || typeof data.type!=='string') return;
   if(data.type==='GAME_READY'){sendExternalGameInit();return;}
   if(data.type==='GAME_EXIT'){reset('lobby');return;}
   if(data.type==='GAME_JACKPOT_ROLL' && Number.isFinite(data.totalBet) && data.totalBet > 0){
    void processJackpotStake(Number(data.totalBet),typeof data.gameId==='string'?data.gameId:(game==='aztec'?'aztec_gold':'crazy_monkey'),externalGameFrameRef.current?.contentWindow,data.roundId,true);
    return;
   }
   if(data.type==='GAME_BALANCE_DELTA' && Number.isFinite(data.delta)){
    const delta=Math.round(Number(data.delta)*100)/100;
    if(delta!==0) onChangeCredits(delta);
   }
  };
  window.addEventListener('message',receiveGameMessage);
  return ()=>window.removeEventListener('message',receiveGameMessage);
 },[onChangeCredits,credits,userId,playerName,playerAvatar,jackpotPool,game]);
 useEffect(()=>{sendExternalGameInit();},[credits,userId,playerName,playerAvatar,jackpotPool]);
 const sfx=(kind:'spin'|'win'|'lose'|'card'|'click')=>{if(!soundOn)return;try{const Ctx=window.AudioContext||(window as any).webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const now=ctx.currentTime;const notes=kind==='win'?[660,880,1100]:kind==='lose'?[220,165]:kind==='card'?[520,680]:kind==='click'?[440]:[180,240,320,420,520];notes.forEach((hz,i)=>{const o=ctx.createOscillator();const gain=ctx.createGain();o.type=kind==='spin'?'triangle':'sine';o.frequency.setValueAtTime(hz,now+i*(kind==='spin'? 0.075:.11));gain.gain.setValueAtTime(.0001,now+i*(kind==='spin'? 0.075:.11));gain.gain.exponentialRampToValueAtTime(kind==='win'?.09:.045,now+i*(kind==='spin'? 0.075:.11)+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+i*(kind==='spin'? 0.075:.11)+.12);o.connect(gain);gain.connect(ctx.destination);o.start(now+i*(kind==='spin'? 0.075:.11));o.stop(now+i*(kind==='spin'? 0.075:.11)+.13);});window.setTimeout(()=>void ctx.close(),1200);}catch{}};
 const reset=(g:Game)=>{if(g==='lobby')externalGameFrameRef.current?.contentWindow?.postMessage({type:'GAME_HOST_AUDIO_STATE',active:false},window.location.origin);sfx('click');setGame(g);setMessage('Обери ставку та починай гру');setPlayer([]);setDealer([]);setRevealed(false);setWin(0);};
 const pay=(n:number,msg:string)=>{if(n>0)onChangeCredits(n);setWin(n);setMessage(msg);sfx(n>0?'win':'lose');};
 const start=(g:Game)=>reset(g);
 const card=(c:Card,i:number)=><div key={i} className={'club-playing-card '+(['♥','♦'].includes(c.suit)?'is-red':'')}><b>{c.rank}</b><span>{c.suit}</span><small>{c.suit}</small></div>;
 const value=(h:Card[])=>h.reduce((s,c)=>s+(c.rank==='A'?11:c.value>10?10:c.value),0);
 const charge=()=>{if(credits<bet)return false;onChangeCredits(-bet);setWin(0);return true;};
 const games=[
  {id:'poker' as Game,name:'Покер',desc:'Картковий стіл та комбінації',icon:pokerGameCard,tag:'POKER'},
  {id:'durak' as Game,name:'Дурень',desc:'Підкидний · колода 36 карт',icon:durakGameCard,tag:'36 КАРТ'},
  {id:'blackjack' as Game,name:'Блекджек',desc:'21 проти дилера',icon:blackjackGameCard,tag:'21'},
  {id:'aztec' as Game,name:'Піраміди',desc:'Ігровий автомат · 5 барабанів · бонус пірамід',icon:aztecGameCard,tag:'ПІРАМІДИ'},
  {id:'monkey' as Game,name:'Шалена мавпа',desc:'Ігровий автомат · мавпячий бонус · супергра',icon:monkeyGameCard,tag:'ШАЛЕНА МАВПА'}
];
 const paylines:number[][]=[
  [0,0,0,0,0],[1,1,1,1,1],[2,2,2,2,2],
  [0,1,0,1,0],[2,1,2,1,2],[0,0,1,0,0],[2,2,1,2,2],
  [1,0,0,0,1],[1,2,2,2,1],[0,1,1,1,0],[2,1,1,1,2],
  [0,1,2,1,0],[2,1,0,1,2],[1,0,1,2,1],[1,2,1,0,1]
 ];
 const dealBlackjack=()=>{if(!charge())return;sfx('card');const d=shuffle(deck());const p=d.slice(0,2),q=d.slice(2,4);setPlayer(p);setDealer(q);setRevealed(false);if(value(p)===21){setRevealed(true);pay(bet*2.5,'Блекджек! Виплата 2,5×');}else setMessage('Візьми карту або зупинися');};
 const hit=()=>{sfx('card');const h=[...player,shuffle(deck())[0]];setPlayer(h);if(value(h)>21){setRevealed(true);pay(0,'Перебір! Дилер переміг');}};
 const stand=()=>{sfx('card');const d=dealer.slice();while(value(d)<17)d.push(shuffle(deck())[0]);setDealer(d);setRevealed(true);const p=value(player),v=value(d);pay(v>21||p>v?bet*2:p===v?bet:0,v>21||p>v?'Ти переміг дилера!':p===v?'Нічия — ставку повернуто':'Дилер переміг');};
 const dealPoker=()=>{if(!charge())return;sfx('card');setPlayer(shuffle(deck()).slice(0,5));setDealer(shuffle(deck()).slice(0,5));setRevealed(false);setMessage('Порівняй комбінації з рукою дилера');};
 const rank=(h:Card[])=>{const v=h.map(c=>c.value).sort((a,b)=>b-a),m=new Map<number,number>();v.forEach(x=>m.set(x,(m.get(x)||0)+1));const g=[...m.values()].sort((a,b)=>b-a),flush=h.every(c=>c.suit===h[0].suit),straight=v[0]-v[4]===4&&new Set(v).size===5;return straight&&flush?8:g[0]===4?7:g[0]===3&&g[1]===2?6:flush?5:straight?4:g[0]===3?3:g[0]===2&&g[1]===2?2:g[0]===2?1:0;};
 const finishPoker=()=>{setRevealed(true);const p=rank(player),d=rank(dealer);pay(p>d?bet*3:p===d?bet:0,p>d?'Твоя комбінація сильніша! ×3':p===d?'Нічия — ставку повернуто':'Дилер зібрав сильнішу комбінацію');};
 const title=games.find(g=>g.id===game)?.name||'Ігровий клуб';
 if(game==='aztec'||game==='monkey') return <main className="gameclub-screen gameclub-embedded-screen fixed inset-0 z-[220] overflow-hidden bg-[#060908] text-white">
  <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 border-b border-amber-400/25 bg-[#09100c]/95 px-3 sm:px-5" style={{height:'calc(52px + env(safe-area-inset-top))',paddingTop:'env(safe-area-inset-top)'}}>
   <button type="button" onClick={()=>reset('lobby')} className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-bold text-amber-100"><ArrowLeft size={16}/><span>Ігровий клуб</span></button>
   <div className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold tracking-[.12em] text-stone-300">{game==='aztec'?'AZTEC GOLD · ПІРАМІДИ':'CRAZY MONKEY · МАВПИ'}</span><span className="block truncate text-[9px] text-emerald-200/80">Спільний ігровий баланс «Дикого Полісся»</span></div>
   <div className="text-right"><div className="text-[9px] font-black tracking-widest text-amber-300">JACKPOT ₴ {fmt(jackpotPool)}</div><div className="text-xs font-bold text-amber-200">₴ {fmt(credits)}</div></div><button type="button" onClick={onClose} aria-label="Повернутися до міста" title="До міста" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-amber-100"><X size={19}/></button>
  </div>
  <iframe ref={externalGameFrameRef} onLoad={sendExternalGameInit} className="absolute inset-x-0 bottom-0 w-full border-0 bg-[#060908]" style={{top:'calc(52px + env(safe-area-inset-top))',height:'calc(100dvh - 52px - env(safe-area-inset-top))'}} src={`${import.meta.env.BASE_URL}games/vip-slots/index.html?game=${game==='aztec'?'aztec_gold':'crazy_monkey'}`} title={game==='aztec'?'Піраміди':'Шалена мавпа'} allow="fullscreen; autoplay" allowFullScreen />
  {jackpotOverlay}
 </main>;
 if(game==='durak') return <main className="gameclub-screen gameclub-embedded-screen fixed inset-0 z-[220] overflow-hidden bg-[#060908] text-white">
  <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 border-b border-amber-400/25 bg-[#09100c]/95 px-3 sm:px-5" style={{height:'calc(52px + env(safe-area-inset-top))',paddingTop:'env(safe-area-inset-top)'}}>
   <button type="button" onClick={()=>reset('lobby')} className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-bold text-amber-100 hover:bg-white/10"><ArrowLeft size={16}/><span>Ігровий клуб</span></button>
   <div className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold tracking-[.12em] text-stone-300">ПІДКИДНИЙ ДУРЕНЬ</span><span className="block truncate text-[9px] text-emerald-200/80">Ігрові гроші з «Дикого Полісся» спільні з усіма іграми</span></div><button type="button" onClick={onClose} aria-label="Повернутися до міста" title="До міста" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-amber-100"><X size={19}/></button>
  </div>
  <iframe ref={durakFrameRef} onLoad={sendDurakHostInit} className="absolute inset-x-0 bottom-0 w-full border-0 bg-[#060908]" style={{top:'calc(52px + env(safe-area-inset-top))',height:'calc(100dvh - 52px - env(safe-area-inset-top))'}} src={`${import.meta.env.BASE_URL}games/durak/index.html`} title="Підкидний дурень — преміум карткова гра" allow="fullscreen; autoplay; gamepad" allowFullScreen />
  
 </main>;
 return <main className="gameclub-screen fixed inset-0 z-[120] overflow-y-auto text-white"><div className="gameclub-ambient"><img src={gameClubPhoto} alt="Інтер’єр ігрового клубу з картковими столами" /></div>
 <header className="gameclub-header"><button className="club-back" onClick={game==='lobby'?onClose:()=>reset('lobby')} aria-label={game==='lobby'?'Повернутися до міста':'Повернутися до залу клубу'}>{game==='lobby'?<X size={18}/>:<ArrowLeft size={18}/>}<span>{game==='lobby'?'До міста':'Зал клубу'}</span></button><div className="club-brand"><span className="club-brand-mark"><Crown size={19}/></span><div><b>ROYAL POLISSIA</b><small>ІГРОВИЙ КЛУБ · РОКИТНЕ</small></div></div><div className="club-header-tools"><button className="club-sound" onClick={()=>setSoundOn(v=>!v)} aria-label="Звук клубу">{soundOn?<Volume2 size={17}/>:<VolumeX size={17}/>}</button><div className="club-wallet"><Coins size={16}/><b>₴ {fmt(credits)}</b><small>БАЛАНС</small></div>{game!=='lobby'&&<button className="club-sound" onClick={onClose} aria-label="Закрити ігровий клуб" title="До міста"><X size={17}/></button>}</div></header>
 <div className="gameclub-content">{game==='lobby'?<>
 <section aria-label="Окремі ігри клубу">
  <div className="club-section-title"><div><small>ROYAL POLISSIA · GAME HALL</small><h2>Оберіть гру</h2></div><span>НАТИСНІТЬ ДЛЯ ВХОДУ</span></div>
  <div className="club-game-grid">{games.map(g=><button key={g.id} type="button" className={'club-game-tile '+(g.id==='aztec'?'tile-seka':g.id==='monkey'?'tile-roulette':g.id==='blackjack'?'tile-blackjack':g.id==='poker'?'tile-poker':'')} aria-label={'Відкрити '+g.name} title={g.name} onClick={()=>start(g.id)}>
   <span className="club-tile-art"><img src={g.icon} alt="" loading="eager" /></span><span className="club-tile-tag">{g.tag}</span><b>{g.name}</b><small className="dp-explanatory-copy">{g.desc}</small><span className="club-tile-enter">ВІДКРИТИ ГРУ →</span>
  </button>)}</div>
 </section>
 </>:<section className="club-table-view"><div className="club-table-heading"><div><small>ROYAL POLISSIA · TABLE {games.findIndex(g=>g.id===game)+1}</small><h1>{title}</h1></div><div className="club-bet-controls"><label>СТАВКА</label><div>{[10,25,50,100].map(n=><button key={n} className={bet===n?'selected':''} onClick={()=>setBet(n)}>{n}</button>)}</div></div></div>
 <div className={'club-felt felt-'+game}>
 {game==='blackjack'&&<><div className="club-hand-label">ДИЛЕР {revealed&&dealer.length?'· '+value(dealer):''}</div><div className="club-cards">{dealer.map((c,i)=>revealed||i===0?card(c,i):<div className="club-card-back" key={i}>♛</div>)}</div><div className="club-hand-label player-label">ТВОЇ КАРТИ · {value(player)}</div><div className="club-cards">{player.map(card)}</div></>}
 {game==='poker'&&<><div className="club-hand-label">ТВОЯ РУКА</div><div className="club-cards poker-cards">{player.map(card)}</div>{revealed&&<><div className="club-hand-label">ДИЛЕР</div><div className="club-cards poker-cards">{dealer.map(card)}</div></>}</>}
 </div>
 <div className="club-result"><span>{win>0?<Trophy size={18}/>:<Dices size={18}/>}</span><div><b>{message}</b><small className="dp-explanatory-copy">{win>0?'Виграш: +₴'+fmt(win):'Удачі за столом'}</small></div></div>
 <div className="club-actions">
 {game==='blackjack'&&player.length===0&&<button className="club-play" disabled={credits<bet} onClick={dealBlackjack}>РОЗДАТИ КАРТИ · {bet}</button>}
 {game==='blackjack'&&player.length>0&&!revealed&&<><button className="club-secondary" onClick={hit}>ВЗЯТИ КАРТУ</button><button className="club-play" onClick={stand}>ЗУПИНИТИСЯ</button></>}
 {game==='poker'&&player.length===0&&<button className="club-play" disabled={credits<bet} onClick={dealPoker}>РОЗДАТИ · {bet}</button>}
 {game==='poker'&&player.length>0&&!revealed&&<button className="club-play" onClick={finishPoker}>ВІДКРИТИ РАУНД</button>}
 {revealed&&<button className="club-secondary" onClick={()=>reset(game)}>ЩЕ РАУНД</button>}
 </div>{credits<bet&&<div className="club-low-balance">Недостатньо ігрових гривень для цієї ставки.</div>}</section>}</div>{jackpotOverlay}
 {game!=='lobby'&&<footer className="gameclub-footer"><span>♛ ROYAL POLISSIA</span><span>ВІРТУАЛЬНА ГРА · БЕЗ РЕАЛЬНИХ ГРОШЕЙ</span></footer>}</main>;
};
