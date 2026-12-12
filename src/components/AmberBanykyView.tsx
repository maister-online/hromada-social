import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flashlight, Shovel, Droplets, Gem, MapPinned } from 'lucide-react';
import type { AmberFractionId, AmberPiece, SaveState } from '../game/types';
import { Stalker3D } from './Stalker3D';

type Point = { x: number; y: number };
type Polygon = { id: string; points: Point[] };
type Spot = Point & { id: string };
type FractionRule = { id: AmberFractionId; label: string; chance: number; min: number; max: number };
type Props = { onBack: () => void; gameState: SaveState; locationId?: string; locationName?: string; imageUrl?: string; onResolveSpot: (id: string, pieces: AmberPiece[] | null) => void; onWashAmber: () => void };
const PHOTO = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Приблизити_b6658126_2K.jpg')}`;
const START = { x: 50, y: 78 };
const rand = (seed: number) => () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function spotsFor(id: string): Spot[] { const seed = Array.from(id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261); const r=rand(seed); return Array.from({length:48},(_,i)=>({id:`${id}-amber-${i+1}`,x:7+r()*86,y:13+r()*78})); }
const FRACTIONS: FractionRule[] = [
 {id:'minus',label:'Мінус',chance:72,min:0.1,max:1.99},
 {id:'two',label:'Двоєчка',chance:18,min:2,max:4.99},
 {id:'five',label:'П’ятірка',chance:6,min:5,max:9.99},
 {id:'ten',label:'Десятка',chance:2.4,min:10,max:19.99},
 {id:'twenty',label:'Двадцятка',chance:1,min:20,max:49.99},
 {id:'fifty',label:'П’ятдесятка',chance:0.45,min:50,max:99.99},
 {id:'hundred',label:'Сотка',chance:0.13,min:100,max:200},
 {id:'large',label:'Великий камінь',chance:0.02,min:201,max:0},
];
function piecesFor(spotId: string, locationId: string): AmberPiece[] {
 const seed=Array.from(spotId).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261);
 const r=rand(seed+0x51ed270b);
 const count=r()<.05?3:r()<.32?2:1;
 return Array.from({length:count},(_,i)=>{
  const roll=r()*100;
  let sum=0,rule=FRACTIONS[0];
  for(const candidate of FRACTIONS){sum+=candidate.chance;if(roll<sum){rule=candidate;break;}}
  const weight=rule.id==='large'?201+(-Math.log(Math.max(.000001,r()))*90):rule.min+r()*(rule.max-rule.min);
  return {uid:`${spotId}-piece-${i+1}`,weightG:Number(weight.toFixed(2)),fraction:rule.id,locationId,foundAt:Date.now()+i};
 });
}
const fractionName=(id:AmberFractionId)=>FRACTIONS.find(x=>x.id===id)?.label??'Бурштин';

function inside(p: Point, poly: Polygon) { let yes=false; for(let i=0,j=poly.points.length-1;i<poly.points.length;j=i++){const a=poly.points[i],b=poly.points[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<((b.x-a.x)*(p.y-a.y))/((b.y-a.y)||.000001)+a.x)yes=!yes;} return yes; }
function blocked(p: Point, polys: Polygon[]) { const r=.48; return polys.some(poly=>[{x:p.x,y:p.y},{x:p.x-r,y:p.y},{x:p.x+r,y:p.y},{x:p.x,y:p.y-r},{x:p.x,y:p.y+r}].some(q=>inside(q,poly))); }

export const AmberBanykyView: React.FC<Props> = ({onBack,gameState,locationId='amber-banyky-1',locationName='Бурштинові баньки',imageUrl=PHOTO,onResolveSpot,onWashAmber}) => {
 const mapRef=useRef<HTMLDivElement|null>(null), start=useRef<{id:number;x:number;y:number}|null>(null), velocity=useRef<Point>({x:0,y:0}), targetVector=useRef<Point>({x:0,y:0});
 const [player,setPlayer]=useState<Point>(START),[facing,setFacing]=useState(180),[moving,setMoving]=useState(false),[obstacles,setObstacles]=useState<Polygon[]>([]),[editing,setEditing]=useState(false),[draft,setDraft]=useState<Point[]>([]);
 const [uv,setUv]=useState(false),[target,setTarget]=useState<string|null>(null),[digging,setDigging]=useState(false),[pending,setPending]=useState<Spot|null>(null),[pendingPieces,setPendingPieces]=useState<AmberPiece[]>([]),[message,setMessage]=useState('Веди пальцем по фото, щоб рухати персонажа. УФ-ліхтар допоможе знайти бурштин.');
 const [imageFailed,setImageFailed]=useState(false);
 const spots=useMemo(()=>spotsFor(locationId),[locationId]), found=gameState.amberFindsByLocation?.[locationId]??[], raw=gameState.amberRawPieces??0;
 const available=spots.filter(s=>!found.includes(s.id));
 const nearest=available.map(s=>({...s,distance:Math.hypot((s.x-player.x)*.82,s.y-player.y)})).sort((a,b)=>a.distance-b.distance)[0];
 useEffect(()=>{setPlayer(START);setPending(null);setPendingPieces([]);setTarget(null);try{const a=JSON.parse(localStorage.getItem(`amber-obstacles-v1-${locationId}`)||'[]');setObstacles(Array.isArray(a)?a:[]);}catch{setObstacles([]);}},[locationId]);
 useEffect(()=>{let frame=0,last=0;const loop=(t:number)=>{if(last){const dt=Math.min((t-last)/1000,.05),v=velocity.current,k=1-Math.exp(-10*dt);v.x+=( (start.current?targetVector.current.x:0)-v.x)*k;v.y+=((start.current?targetVector.current.y:0)-v.y)*k;const m=Math.hypot(v.x,v.y);if(m>.012)setPlayer(p=>{const f=m>1?1/m:1,nx=Math.max(3,Math.min(97,p.x+v.x*f*3.9*dt)),ny=Math.max(3,Math.min(97,p.y+v.y*f*3.9*dt)),x=blocked({x:nx,y:p.y},obstacles)?p.x:nx,y=blocked({x,y:ny},obstacles)?p.y:ny;return{x,y};});}last=t;frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);return()=>cancelAnimationFrame(frame);},[obstacles]);
 useEffect(()=>{if(!digging)return;const timer=window.setTimeout(()=>{const s=spots.find(x=>x.id===target);if(s){const seed=s.id.split('').reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261);if(rand(seed)()<.68){const pieces=piecesFor(s.id,locationId);setPending(s);setPendingPieces(pieces);setMessage(`З піску випали шматочки бурштину: ${pieces.map(p=>`${fractionName(p.fraction)} · ${p.weightG.toFixed(2)} г`).join(', ')}. Збери знахідку!`);}else{onResolveSpot(s.id,null);setMessage('У цій ямці бурштину немає. Шукай далі.');}}setDigging(false);},2400);return()=>clearTimeout(timer);},[digging,target,spots,locationId,onResolveSpot]);
 const point=(e:React.PointerEvent<HTMLDivElement>):Point|null=>{const r=mapRef.current?.getBoundingClientRect();return r?{x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100}:null;};
 const down=(e:React.PointerEvent<HTMLDivElement>)=>{if((e.target as HTMLElement).closest('button'))return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);if(editing){const p=point(e);if(p)setDraft(d=>[...d,p]);return;}start.current={id:e.pointerId,x:e.clientX,y:e.clientY};velocity.current={x:0,y:0};targetVector.current={x:0,y:0};};
 const move=(e:React.PointerEvent<HTMLDivElement>)=>{if(editing||start.current?.id!==e.pointerId)return;e.preventDefault();const dx=e.clientX-start.current.x,dy=e.clientY-start.current.y,d=Math.hypot(dx,dy);if(d<9){velocity.current={x:0,y:0};setMoving(false);return;}const power=Math.min(1,(d-9)/54),v={x:dx/d*power,y:dy/d*power};targetVector.current=v;setMoving(true);setFacing(Math.atan2(v.y,v.x)*180/Math.PI+90);};
 const up=(e:React.PointerEvent<HTMLDivElement>)=>{if(start.current?.id===e.pointerId)start.current=null;targetVector.current={x:0,y:0};setMoving(false);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);};
 const scan=()=>{setUv(true);if(!nearest||nearest.distance>18){setTarget(null);setMessage('УФ-ліхтар не показує світіння. Перейди на іншу ділянку.');return;}setTarget(nearest.id);setMessage('Є бурштинове світіння! Підійди ближче до позначки та копай.');};
 const dig=()=>{if(!target||!nearest||nearest.id!==target||nearest.distance>8){setMessage('Знайди світіння УФ-ліхтарем і підійди до точки ближче.');return;}setUv(false);setDigging(true);setMessage('Копаєш лопатою…');};
 const collect=()=>{if(!pending)return;onResolveSpot(pending.id,pendingPieces);setPending(null);setPendingPieces([]);setTarget(null);setMessage('Шматочки бурштину зібрано. Тепер промий їх.');};
 const saveBarrier=()=>{if(draft.length<3){setMessage('Для контуру потрібно щонайменше три точки.');return;}const next=[...obstacles,{id:`amber-${Date.now()}`,points:draft}];setObstacles(next);localStorage.setItem(`amber-obstacles-v1-${locationId}`,JSON.stringify(next));setDraft([]);setEditing(false);setMessage('Перешкоду збережено тільки для цієї локації.');};
 return <main className="fixed inset-0 z-[90] h-[100dvh] w-screen overflow-hidden bg-[#090b08] text-white select-none">
  <div ref={mapRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="absolute inset-0 overflow-hidden" style={{touchAction:'none'}}>
   {!imageFailed?<img src={imageUrl} alt={locationName} onError={()=>setImageFailed(true)} draggable={false} className="absolute inset-0 h-full w-full object-cover object-center"/>:<div className="absolute inset-0 flex items-center justify-center bg-[#151b14]">Не вдалося завантажити фото.</div>}
   <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/45"/>
   {uv&&available.filter(s=>Math.hypot((s.x-player.x)*.82,s.y-player.y)<=18).map(s=><span key={s.id} className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_5px_2px_rgba(251,191,36,.8)]" style={{left:`${s.x}%`,top:`${s.y}%`}}/>)}
   {!uv&&target&&spots.filter(s=>s.id===target).map(s=><span key={s.id} className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-amber-200 shadow-[0_0_5px_2px_rgba(251,191,36,.9)]" style={{left:`${s.x}%`,top:`${s.y}%`}}/>)}
   {pending&&pendingPieces.map((piece,i)=><span key={piece.uid} title={`${fractionName(piece.fraction)} · ${piece.weightG.toFixed(2)} г`} className="pointer-events-none absolute z-20 h-2.5 w-2.5 rotate-45 rounded-[2px] border border-amber-100 bg-amber-300 shadow-[0_0_8px_3px_rgba(245,158,11,.75)]" style={{left:`calc(${pending.x}% + ${(i-(pendingPieces.length-1)/2)*12}px)`,top:`calc(${pending.y}% - ${8+Math.abs(i-(pendingPieces.length-1)/2)*7}px)`}}/>)}
   {obstacles.map(poly=><svg key={poly.id} className="pointer-events-none absolute inset-0 h-full w-full"><polygon points={poly.points.map(p=>`${p.x}%,${p.y}%`).join(' ')} fill="rgba(10,10,10,.35)" stroke="rgba(255,190,90,.7)" strokeWidth=".25" vectorEffect="non-scaling-stroke"/></svg>)}
   {draft.length>0&&<svg className="pointer-events-none absolute inset-0 h-full w-full"><polyline points={draft.map(p=>`${p.x}%,${p.y}%`).join(' ')} fill="none" stroke="#fbbf24" strokeWidth=".4"/></svg>}
   <div className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{left:`${player.x}%`,top:`${player.y}%`}}><Stalker3D walking={moving} searching={uv||digging} facing={facing} amberMode/><span className="mt-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold">ТИ</span></div>
  </div>
  <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 pt-[max(12px,env(safe-area-inset-top))]"><div className="rounded-xl border border-amber-100/20 bg-black/70 px-3 py-2"><div className="text-[9px] font-bold uppercase tracking-[.18em] text-amber-200">Дике Полісся · Видобуток</div><h1 className="text-base font-black">{locationName}</h1></div><button type="button" onClick={onBack} className="pointer-events-auto min-h-10 rounded-xl border border-white/30 bg-black/75 px-3 text-xs font-bold">← На карту</button></header>
  <div className="absolute bottom-[max(10px,env(safe-area-inset-bottom))] left-2 right-2 z-30 flex items-end justify-between gap-2">
   <div className="max-w-[52%] rounded-xl border border-white/15 bg-black/75 px-3 py-2 text-[10px] leading-relaxed shadow-xl"><div className="mb-1 font-black text-amber-200">СИРИЙ БУРШТИН: {raw}</div>{message}{editing&&<div className="mt-1 text-amber-200">Точок контуру: {draft.length}</div>}</div>
   <div className="flex flex-col gap-1.5">
    {pending?<button onClick={collect} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-200/60 bg-amber-500/90 px-3 text-[10px] font-black text-black"><Gem size={16}/> ЗІБРАТИ ({pendingPieces.length})</button>:<><button onClick={scan} disabled={digging} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200/60 bg-[#21163d]/95 px-3 text-[10px] font-black text-violet-100"><Flashlight size={17}/> УФ-ПОШУК</button><button onClick={dig} disabled={digging||!target} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-200/60 bg-[#39230e]/95 px-3 text-[10px] font-black text-amber-100"><Shovel size={17}/> КОПАТИ</button></>}
    <button onClick={onWashAmber} disabled={raw<=0} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-cyan-200/50 bg-[#09252b]/95 px-3 text-[10px] font-black text-cyan-100 disabled:opacity-40"><Droplets size={16}/> ПРОМИТИ ({raw})</button>
    <button onClick={()=>{setEditing(v=>!v);setDraft([]);setMessage('Натискай на фото, щоб позначити точки перешкоди.')}} className="min-h-9 rounded-lg border border-white/20 bg-black/75 px-2 text-[9px] font-bold"><MapPinned size={14} className="mr-1 inline"/>ПЕРЕШКОДИ</button>
    {editing&&<button onClick={saveBarrier} className="min-h-9 rounded-lg bg-amber-400 px-2 text-[9px] font-black text-black">ЗБЕРЕГТИ КОНТУР</button>}
   </div>
  </div>
  {digging&&<div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/35"><div className="rounded-2xl border border-amber-300/50 bg-black/90 px-7 py-5 text-center"><Shovel className="mx-auto mb-2 h-9 w-9 animate-bounce text-amber-200"/><div className="font-black tracking-widest text-amber-200">КОПАННЯ</div><div className="mt-1 text-xs text-white/70">Перевіряємо піщаний шар…</div></div></div>}
 </main>;
};
export default AmberBanykyView;
