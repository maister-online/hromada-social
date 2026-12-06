import React, { useEffect, useState } from 'react';
import { ArrowLeft, Coins, Crown, Dices, Gem, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';

type Game = 'lobby'|'slots'|'roulette'|'blackjack'|'poker'|'seka';
type Card = { rank:string; suit:string; value:number };
const suits = ['♠','♥','♦','♣'];
const deck = ():Card[] => suits.flatMap(s=>['2','3','4','5','6','7','8','9','10','J','Q','K','A'].map(r=>({rank:r,suit:s,value:r==='A'?14:['J','Q','K'].includes(r)?10:Number(r)})));
const shuffle = <T,>(a:T[]):T[] => { const b=[...a]; for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];} return b; };
const fmt = (n:number) => Math.floor(n).toLocaleString('uk-UA');
const initial = 1000;

export const GameClub:React.FC<{onClose:()=>void;credits:number;onBuyChips:(cost:number,amount:number)=>void}> = ({onClose,credits,onBuyChips}) => {
 const [game,setGame]=useState<Game>('lobby');
 const [chips,setChips]=useState(()=>{try{const saved=localStorage.getItem('polissia_gameclub_chips_v2');if(saved!==null){const n=Number(saved);return Number.isFinite(n)&&n>=0?n:initial;}const old=localStorage.getItem('polissia_gameclub_chips');const legacy=old===null?initial:Number(old);return Number.isFinite(legacy)&&legacy>0?legacy:initial;}catch{return initial;}});
 const [bet,setBet]=useState(25);
 const [message,setMessage]=useState('Обери стіл і випробуй удачу');
 const [reels,setReels]=useState(['✦','7','✦']);
 const [roulette,setRoulette]=useState<number|null>(null);
 const [choice,setChoice]=useState<'red'|'black'|'green'>('red');
 const [player,setPlayer]=useState<Card[]>([]);
 const [dealer,setDealer]=useState<Card[]>([]);
 const [revealed,setRevealed]=useState(false);
 const [win,setWin]=useState(0);
 const [shopOpen,setShopOpen]=useState(false);
 const [soundOn,setSoundOn]=useState(true);
 const [buyMessage,setBuyMessage]=useState('');
 const [spinning,setSpinning]=useState(false);
 useEffect(()=>{try{localStorage.setItem('polissia_gameclub_chips_v2',String(chips));}catch{}},[chips]);
 const sfx=(kind:'spin'|'win'|'lose'|'card'|'click')=>{if(!soundOn)return;try{const Ctx=window.AudioContext||(window as any).webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const now=ctx.currentTime;const notes=kind==='win'?[660,880,1100]:kind==='lose'?[220,165]:kind==='card'?[520,680]:kind==='click'?[440]:[180,240,320,420,520];notes.forEach((hz,i)=>{const o=ctx.createOscillator();const gain=ctx.createGain();o.type=kind==='spin'?'triangle':'sine';o.frequency.setValueAtTime(hz,now+i*(kind==='spin'? 0.075:.11));gain.gain.setValueAtTime(.0001,now+i*(kind==='spin'? 0.075:.11));gain.gain.exponentialRampToValueAtTime(kind==='win'?.09:.045,now+i*(kind==='spin'? 0.075:.11)+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+i*(kind==='spin'? 0.075:.11)+.12);o.connect(gain);gain.connect(ctx.destination);o.start(now+i*(kind==='spin'? 0.075:.11));o.stop(now+i*(kind==='spin'? 0.075:.11)+.13);});window.setTimeout(()=>void ctx.close(),1200);}catch{}};
 const buyPack=(cost:number,amount:number)=>{if(credits<cost){setBuyMessage('Недостатньо ігрових гривень. Зароби їх у грі.');sfx('lose');return;}onBuyChips(cost,amount);setChips(v=>v+amount);setBuyMessage('Успішно придбано '+fmt(amount)+' фішок!');sfx('win');};
 const reset=(g:Game)=>{sfx('click');setGame(g);setMessage('Обери ставку та починай гру');setPlayer([]);setDealer([]);setRevealed(false);setRoulette(null);setWin(0);};
 const pay=(n:number,msg:string)=>{setChips(v=>v+n);setWin(n);setMessage(msg);sfx(n>0?'win':'lose');};
 const start=(g:Game)=>reset(g);
 const card=(c:Card,i:number)=><div key={i} className={'club-playing-card '+(['♥','♦'].includes(c.suit)?'is-red':'')}><b>{c.rank}</b><span>{c.suit}</span><small>{c.suit}</small></div>;
 const value=(h:Card[])=>h.reduce((s,c)=>s+(c.rank==='A'?11:c.value>10?10:c.value),0);
 const sekaValue=(h:Card[])=>h.reduce((s,c)=>s+(c.rank==='A'?11:c.value>10?10:c.value),0);
 const charge=()=>{if(chips<bet)return false;setChips(v=>v-bet);setWin(0);return true;};
 const games=[{id:'slots' as Game,name:'Слотові автомати',desc:'Барабани та джекпот',icon:'🎰',tag:'JACKPOT'},{id:'roulette' as Game,name:'Рулетка',desc:'Червоне, чорне або зеро',icon:'🎡',tag:'EUROPEAN'},{id:'blackjack' as Game,name:'Блекджек',desc:'21 проти дилера',icon:'🂡',tag:'21'},{id:'poker' as Game,name:'Покер',desc:'П’ятикарткова комбінація',icon:'♠',tag:'POKER'},{id:'seka' as Game,name:'Сєка',desc:'Три карти проти суперника',icon:'🃏',tag:'СЄКА'}];
 const playSlots=()=>{if(!charge()||spinning)return;setSpinning(true);sfx('spin');const s=['𓂀','𓃭','𓆣','𓇳','𓊝','𓋹','👑'];const r=Array.from({length:3},()=>s[Math.floor(Math.random()*s.length)]);setReels(r);const n=r.every(x=>x==='👑')?bet*15:r.every(x=>x===r[0])?bet*7:r.filter(x=>x==='𓂀').length===2?bet*3:r.filter(x=>x==='𓇳').length>=2?bet*2:0;window.setTimeout(()=>{setSpinning(false);pay(n,n?'Пірамідальний джекпот! '+r.join(' ')+' · +'+fmt(n)+' фішок':'Символи '+r.join(' ')+' · спробуй ще раз');},950);};
 const playRoulette=()=>{if(!charge())return;sfx('spin');const n=Math.floor(Math.random()*37);setRoulette(n);const color=n===0?'green':n%2?'red':'black';const nwin=color===choice?bet*(color==='green'?14:2):0;pay(nwin,'Випало '+n+' · '+color+(nwin?' · +'+fmt(nwin)+' фішок':' · ставка не зіграла'));};
 const dealBlackjack=()=>{if(!charge())return;sfx('card');const d=shuffle(deck());const p=d.slice(0,2),q=d.slice(2,4);setPlayer(p);setDealer(q);setRevealed(false);if(value(p)===21){setRevealed(true);pay(bet*2.5,'Блекджек! Виплата 2,5×');}else setMessage('Візьми карту або зупинися');};
 const hit=()=>{sfx('card');const h=[...player,shuffle(deck())[0]];setPlayer(h);if(value(h)>21){setRevealed(true);pay(0,'Перебір! Дилер переміг');}};
 const stand=()=>{sfx('card');const d=dealer.slice();while(value(d)<17)d.push(shuffle(deck())[0]);setDealer(d);setRevealed(true);const p=value(player),v=value(d);pay(v>21||p>v?bet*2:p===v?bet:0,v>21||p>v?'Ти переміг дилера!':p===v?'Нічия — ставку повернуто':'Дилер переміг');};
 const dealPoker=()=>{if(!charge())return;sfx('card');setPlayer(shuffle(deck()).slice(0,5));setDealer(shuffle(deck()).slice(0,5));setRevealed(false);setMessage('Порівняй комбінації з рукою дилера');};
 const rank=(h:Card[])=>{const v=h.map(c=>c.value).sort((a,b)=>b-a),m=new Map<number,number>();v.forEach(x=>m.set(x,(m.get(x)||0)+1));const g=[...m.values()].sort((a,b)=>b-a),flush=h.every(c=>c.suit===h[0].suit),straight=v[0]-v[4]===4&&new Set(v).size===5;return straight&&flush?8:g[0]===4?7:g[0]===3&&g[1]===2?6:flush?5:straight?4:g[0]===3?3:g[0]===2&&g[1]===2?2:g[0]===2?1:0;};
 const finishPoker=()=>{setRevealed(true);const p=rank(player),d=rank(dealer);pay(p>d?bet*3:p===d?bet:0,p>d?'Твоя комбінація сильніша! ×3':p===d?'Нічия — ставку повернуто':'Дилер зібрав сильнішу комбінацію');};
 const dealSeka=()=>{if(!charge())return;sfx('card');setPlayer(shuffle(deck()).slice(0,3));setDealer(shuffle(deck()).slice(0,3));setRevealed(false);setMessage('Порівняй суму трьох карт');};
 const finishSeka=()=>{setRevealed(true);const p=sekaValue(player),d=sekaValue(dealer);pay(p>d?bet*2:p===d?bet:0,p>d?'Сєка за тобою! ×2':p===d?'Нічия — ставку повернуто':'Суперник переміг');};
 const title=games.find(g=>g.id===game)?.name||'Ігровий клуб';
 return <main className="gameclub-screen fixed inset-0 z-[120] overflow-y-auto text-white"><div className="gameclub-ambient"/>
 <header className="gameclub-header"><button className="club-back" onClick={()=>game==='lobby'?onClose():reset('lobby')}><ArrowLeft size={18}/><span>{game==='lobby'?'До міста':'Зал клубу'}</span></button><div className="club-brand"><span className="club-brand-mark"><Crown size={19}/></span><div><b>ROYAL POLISSIA</b><small>ІГРОВИЙ КЛУБ · РОКИТНЕ</small></div></div><div className="club-header-tools"><button className="club-sound" onClick={()=>setSoundOn(v=>!v)} aria-label="Звук клубу">{soundOn?<Volume2 size={17}/>:<VolumeX size={17}/>}</button><div className="club-wallet"><Coins size={16}/><b>{fmt(chips)}</b><small>ФІШОК</small></div></div></header>
 <div className="gameclub-content">{game==='lobby'?<>
 <section className="club-hero"><div className="club-kicker"><span/> PRIVATE GAME ROOM</div><h1>ВЕЧІР <em>ВЕЛИКОЇ ГРИ</em></h1><p>Обери стіл. Відчуй атмосферу клубу. Грай за віртуальні фішки.</p><div className="club-hero-stats"><span><Gem size={15}/> Віртуальні фішки</span><span><Zap size={15}/> Миттєва гра</span></div><button className="club-buy-hero" onClick={()=>setShopOpen(true)}>✦ ПОПОВНИТИ ФІШКИ</button></section><section className="club-currency-strip"><div><small>ТВОЇ ІГРОВІ ГРИВНІ</small><b>₴ {fmt(credits)}</b></div><div><small>БАЛАНС ФІШОК</small><b>◈ {fmt(chips)}</b></div><button onClick={()=>setShopOpen(true)}>КУПИТИ ФІШКИ</button></section>
 <div className="club-section-title"><div><small>ВИБІР ГРИ</small><h2>Зали та столи</h2></div><span>05 ІГОР</span></div>
 <div className="club-game-grid">{games.map(g=><button key={g.id} className={'club-game-tile tile-'+g.id} onClick={()=>start(g.id)}><span className="club-tile-art">{g.icon}</span><span className="club-tile-tag">{g.tag}</span><b>{g.name}</b><small>{g.desc}</small><span className="club-tile-enter">УВІЙТИ ↗</span></button>)}</div>
 <div className="club-notice"><span>ⓘ</span><p>Розважальні мініігри. Фішки віртуальні, зберігаються на цьому пристрої та не мають грошової вартості. Без депозитів, виведення коштів чи обміну на реальні цінності.</p></div>
 </>:<section className="club-table-view"><div className="club-table-heading"><div><small>ROYAL POLISSIA · TABLE {games.findIndex(g=>g.id===game)+1}</small><h1>{title}</h1></div><div className="club-bet-controls"><label>СТАВКА</label><div>{[10,25,50,100].map(n=><button key={n} className={bet===n?'selected':''} onClick={()=>setBet(n)}>{n}</button>)}</div></div></div>
 <div className={'club-felt felt-'+game}>
 {game==='slots'&&<><div className="pyramid-slot-scene"><div className="pyramid-skyline"><span>☼</span><i>𓂀</i><b>𓆣</b></div><div className="pyramid-art"><span>𓃭</span><strong>𓇳</strong><span>𓋹</span></div><div className="slot-machine pyramid-machine"><div className="slot-top"><Crown size={18}/> PHARAOH PYRAMID JACKPOT <Crown size={18}/></div><div className={'slot-reels '+(spinning?'is-spinning':'')}>{reels.map((r,i)=><div key={i}>{r}</div>)}</div><div className="slot-payline">𓂀 · 𓇳 · 👑  JACKPOT ×15</div></div><p className="club-table-hint">Скарби фараонів · три однакові символи до ×15</p></div></>}
 {game==='roulette'&&<><div className="roulette-wheel"><div className="roulette-number">{roulette===null?'0':roulette}</div><div className="roulette-caption">EUROPEAN ROULETTE</div></div><div className="roulette-options">{(['red','black','green'] as const).map(v=><button key={v} className={'roulette-'+v+(choice===v?' chosen':'')} onClick={()=>setChoice(v)}>{v==='red'?'ЧЕРВОНЕ':v==='black'?'ЧОРНЕ':'ЗЕРО'}</button>)}</div><p className="club-table-hint">Колір ×2 · Зеро ×14</p></>}
 {game==='blackjack'&&<><div className="club-hand-label">ДИЛЕР {revealed&&dealer.length?'· '+value(dealer):''}</div><div className="club-cards">{dealer.map((c,i)=>revealed||i===0?card(c,i):<div className="club-card-back" key={i}>♛</div>)}</div><div className="club-hand-label player-label">ТВОЇ КАРТИ · {value(player)}</div><div className="club-cards">{player.map(card)}</div></>}
 {game==='poker'&&<><div className="club-hand-label">ТВОЯ РУКА</div><div className="club-cards poker-cards">{player.map(card)}</div>{revealed&&<><div className="club-hand-label">ДИЛЕР</div><div className="club-cards poker-cards">{dealer.map(card)}</div></>}</>}
 {game==='seka'&&<><div className="club-hand-label">СУПЕРНИК {revealed?'· '+sekaValue(dealer)+' ОЧКІВ':''}</div><div className="club-cards">{dealer.map((c,i)=>revealed?card(c,i):<div className="club-card-back" key={i}>♛</div>)}</div><div className="club-hand-label player-label">ТВОЇ КАРТИ · {sekaValue(player)} ОЧКІВ</div><div className="club-cards">{player.map(card)}</div></>}
 </div>
 <div className="club-result"><span>{win>0?<Trophy size={18}/>:<Dices size={18}/>}</span><div><b>{message}</b><small>{win>0?'Виграш: +'+fmt(win)+' фішок':'Удачі за столом'}</small></div></div>
 <div className="club-actions">
 {game==='slots'&&<button className="club-play pyramid-spin-button" disabled={chips<bet||spinning} onClick={playSlots}>{spinning?'✦ БАРАБАНИ КРУТЯТЬСЯ…':'𓇳 ВІДКРИТИ СКАРБ · '+bet}</button>}
 {game==='roulette'&&<button className="club-play" disabled={chips<bet} onClick={playRoulette}>ЗРОБИТИ СТАВКУ · {bet}</button>}
 {game==='blackjack'&&player.length===0&&<button className="club-play" disabled={chips<bet} onClick={dealBlackjack}>РОЗДАТИ КАРТИ · {bet}</button>}
 {game==='blackjack'&&player.length>0&&!revealed&&<><button className="club-secondary" onClick={hit}>ВЗЯТИ КАРТУ</button><button className="club-play" onClick={stand}>ЗУПИНИТИСЯ</button></>}
 {game==='poker'&&player.length===0&&<button className="club-play" disabled={chips<bet} onClick={dealPoker}>РОЗДАТИ · {bet}</button>}
 {game==='poker'&&player.length>0&&!revealed&&<button className="club-play" onClick={finishPoker}>ВІДКРИТИ РАУНД</button>}
 {game==='seka'&&player.length===0&&<button className="club-play" disabled={chips<bet} onClick={dealSeka}>РОЗДАТИ · {bet}</button>}
 {game==='seka'&&player.length>0&&!revealed&&<button className="club-play" onClick={finishSeka}>ВІДКРИТИ КАРТИ</button>}
 {(revealed||game==='slots'&&message!=='Обери ставку та починай гру')&&<button className="club-secondary" onClick={()=>reset(game)}>ЩЕ РАУНД</button>}
 </div>{chips<bet&&<div className="club-low-balance">Недостатньо фішок для цієї ставки. <button onClick={()=>setShopOpen(true)}>Купити фішки за ₴</button></div>}</section>}</div>
 <footer className="gameclub-footer"><span>♛ ROYAL POLISSIA</span><span>ВІРТУАЛЬНА ГРА · БЕЗ РЕАЛЬНИХ ГРОШЕЙ</span></footer>{shopOpen&&<div className="club-shop-overlay" role="dialog" aria-modal="true"><section className="club-shop-panel"><button className="club-shop-close" onClick={()=>{setShopOpen(false);setBuyMessage('');}}>×</button><div className="club-kicker">ROYAL POLISSIA · EXCHANGE</div><h2>Каса фішок</h2><p>Обмінюй ігрові гривні персонажа на клубні фішки.</p><div className="club-shop-balance">Доступно: <b>₴ {fmt(credits)}</b></div><div className="club-packages">{[{cost:100,amount:1000,label:'СТАРТОВИЙ'},{cost:500,amount:5500,label:'ПОПУЛЯРНИЙ'},{cost:1000,amount:12000,label:'МАКСИМАЛЬНИЙ'}].map(pack=><button key={pack.cost} disabled={credits<pack.cost} onClick={()=>buyPack(pack.cost,pack.amount)}><small>{pack.label}</small><b>◈ {fmt(pack.amount)}</b><span>за ₴ {fmt(pack.cost)}</span></button>)}</div>{buyMessage&&<div className="club-shop-message">{buyMessage}</div>}<small className="club-shop-footnote">Фішки — лише внутрішня ігрова валюта. Їх не можна вивести чи обміняти на реальні гроші.</small></section></div>}</main>;
};
