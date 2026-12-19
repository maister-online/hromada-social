import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flashlight, Shovel, MapPinned, Play, Check, Undo2, X, Trash2 } from 'lucide-react';
import type { AmberFractionId, AmberPiece, SaveState } from '../game/types';
import { Stalker3D } from './Stalker3D';

type Point = { x: number; y: number };
type Polygon = { id: string; points: Point[] };
type Spot = Point & { id: string };
type FractionRule = { id: AmberFractionId; label: string; chance: number; min: number; max: number };
type Props = { onBack: () => void; gameState: SaveState; locationId?: string; locationName?: string; imageUrl?: string; onResolveSpot: (id: string, pieces: AmberPiece[] | null) => void; };
const PHOTO = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Приблизити_b6658126_2K.jpg')}`;
const START = { x: 50, y: 78 };
const rand = (seed: number) => () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function spotsFor(id: string): Spot[] { const seed = Array.from(id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261); const r=rand(seed); return Array.from({length:240},(_,i)=>{const col=i%15,row=Math.floor(i/15);return{id:`${id}-amber-${i+1}`,x:5+col*(90/14)+(r()-.5)*1.4,y:7+row*(86/15)+(r()-.5)*1.4};}); }
function uvSpotHash(id: string): number { return Array.from(id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261)>>>0; }
const FRACTIONS: FractionRule[] = [
 {id:'minus',label:'Мінус',chance:90,min:0.1,max:1.99},
 {id:'two',label:'Двоєчка',chance:5,min:2,max:4.99},
 {id:'five',label:'П’ятірка',chance:3,min:5,max:9.99},
 {id:'ten',label:'Десятка',chance:1.5,min:10,max:19.99},
 {id:'twenty',label:'Двадцятка',chance:0.4,min:20,max:49.99},
 {id:'fifty',label:'П’ятдесятка',chance:0.08,min:50,max:99.99},
 {id:'hundred',label:'Сотка',chance:0.015,min:100,max:199.99},
 {id:'large',label:'Крупний камінь',chance:0.005,min:200,max:500},
];
function makePiece(id: string, locationId: string, rule: FractionRule, index = 0): AmberPiece {
 const seed=Array.from(id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261);
 const r=rand(seed+0x51ed270b+index*7919);
 const weight=rule.min+r()*(rule.max-rule.min);
 return {uid:`${id}-piece-${Date.now()}-${index}`,weightG:Number(weight.toFixed(2)),fraction:rule.id,locationId,foundAt:Date.now()+index};
}
function rollPiece(id: string, locationId: string, index = 0): AmberPiece {
 const roll=Math.random()*100;
 let sum=0,rule=FRACTIONS[0];
 for(const candidate of FRACTIONS){sum+=candidate.chance;if(roll<sum){rule=candidate;break;}}
 return makePiece(id,locationId,rule,index);
}
function digPiecesFor(spotId: string, locationId: string): AmberPiece[] {
 const count=10+Math.floor(Math.random()*6);
 const pieces=Array.from({length:count},(_,i)=>makePiece(spotId,locationId,FRACTIONS[0],i));
 const bonus=Math.random()*100;
 let bonusRule: FractionRule|undefined;
 if(bonus>=90&&bonus<95) bonusRule=FRACTIONS[1];
 else if(bonus>=95&&bonus<98) bonusRule=FRACTIONS[2];
 else if(bonus>=98) {
  const rare=Math.random()*100;
  bonusRule=rare<75?FRACTIONS[3]:rare<95?FRACTIONS[4]:rare<99?FRACTIONS[5]:rare<99.8?FRACTIONS[6]:FRACTIONS[7];
 }
 if(bonusRule) {
  const bonusCount=bonusRule.id==='two'?2:1;
  for(let i=0;i<bonusCount;i++) pieces.push(makePiece(`${spotId}-bonus`,locationId,bonusRule,count+i));
 }
 return pieces;
}
const fractionName=(id:AmberFractionId)=>FRACTIONS.find(x=>x.id===id)?.label??'Бурштин';

function inside(p: Point, poly: Polygon) { let yes=false; for(let i=0,j=poly.points.length-1;i<poly.points.length;j=i++){const a=poly.points[i],b=poly.points[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<((b.x-a.x)*(p.y-a.y))/((b.y-a.y)||.000001)+a.x)yes=!yes;} return yes; }
function blocked(p: Point, polys: Polygon[]) { const r=.48; return polys.some(poly=>[{x:p.x,y:p.y},{x:p.x-r,y:p.y},{x:p.x+r,y:p.y},{x:p.x,y:p.y-r},{x:p.x,y:p.y+r}].some(q=>inside(q,poly))); }

export const AmberBanykyView: React.FC<Props> = ({onBack,gameState,locationId='amber-banyky-1',locationName='Бурштинові баньки',imageUrl=PHOTO,onResolveSpot}) => {
 const mapRef=useRef<HTMLDivElement|null>(null), start=useRef<{id:number;x:number;y:number}|null>(null), velocity=useRef<Point>({x:0,y:0}), targetVector=useRef<Point>({x:0,y:0});
 const [player,setPlayer]=useState<Point>(START),[facing,setFacing]=useState(180),[moving,setMoving]=useState(false),[obstacles,setObstacles]=useState<Polygon[]>([]),[editing,setEditing]=useState(false),[drawing,setDrawing]=useState(false),[draft,setDraft]=useState<Point[]>([]),[draftCursor,setDraftCursor]=useState<Point|null>(null);
 const [uv,setUv]=useState(false),[digging,setDigging]=useState(false),[message,setMessage]=useState('Веди пальцем по фото, щоб рухати персонажа. УФ-ліхтар допоможе знайти бурштин.');
 const collectedRef=useRef<Set<string>>(new Set());
 const [imageFailed,setImageFailed]=useState(false);
 const spots=useMemo(()=>spotsFor(locationId),[locationId]), found=gameState.amberFindsByLocation?.[locationId]??[], cooldowns=gameState.amberSpotCooldownsByLocation?.[locationId]??{}, raw=gameState.amberRawPieces??0;
 const available=spots.filter(s=>!found.includes(s.id)||(cooldowns[s.id]??0)<=Date.now());
 const angle=facing*Math.PI/180,beamLength=13,beamHalfWidth=3.2,forwardX=Math.sin(angle),forwardY=-Math.cos(angle),sideX=Math.cos(angle),sideY=Math.sin(angle);
 const beamEnd={x:player.x+forwardX*beamLength/.82,y:player.y+forwardY*beamLength};
 const beamPoints=`${player.x},${player.y} ${beamEnd.x-sideX*beamHalfWidth/.82},${beamEnd.y-sideY*beamHalfWidth} ${beamEnd.x+sideX*beamHalfWidth/.82},${beamEnd.y+sideY*beamHalfWidth}`;
 const beamCandidates=uv?available.filter(s=>{const dx=(s.x-player.x)*.82,dy=s.y-player.y,along=dx*forwardX+dy*forwardY,across=Math.abs(-dx*forwardY+dy*forwardX);return along>0&&along<=beamLength&&across<=along/beamLength*beamHalfWidth;}):[];
 const illuminatedSpots=beamCandidates.length?beamCandidates.slice().sort((a,b)=>uvSpotHash(a.id)-uvSpotHash(b.id)).slice(0,Math.max(1,Math.ceil(beamCandidates.length*.08))):[];
 const nearest=(uv?illuminatedSpots:available).map(s=>({...s,distance:Math.hypot((s.x-player.x)*.82,s.y-player.y)})).sort((a,b)=>a.distance-b.distance)[0];
 useEffect(()=>{setPlayer(START);setUv(false);collectedRef.current.clear();try{const a=JSON.parse(localStorage.getItem(`amber-obstacles-v1-${locationId}`)||'[]');setObstacles(Array.isArray(a)?a:[]);}catch{setObstacles([]);}},[locationId]);
 useEffect(()=>{let frame=0,last=0;const loop=(t:number)=>{if(last){const dt=Math.min((t-last)/1000,.05),v=velocity.current,k=1-Math.exp(-10*dt);v.x+=( (start.current?targetVector.current.x:0)-v.x)*k;v.y+=((start.current?targetVector.current.y:0)-v.y)*k;const m=Math.hypot(v.x,v.y);if(m>.012)setPlayer(p=>{const f=m>1?1/m:1,nx=Math.max(3,Math.min(97,p.x+v.x*f*3.9*dt)),ny=Math.max(3,Math.min(97,p.y+v.y*f*3.9*dt)),x=blocked({x:nx,y:p.y},obstacles)?p.x:nx,y=blocked({x,y:ny},obstacles)?p.y:ny;return{x,y};});}last=t;frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);return()=>cancelAnimationFrame(frame);},[obstacles]);
 useEffect(()=>{if(!digging)return;const digId=`${locationId}-dig-${Date.now()}`;const timer=window.setTimeout(()=>{const pieces=digPiecesFor(digId,locationId);onResolveSpot(digId,pieces);setMessage(`Викопано! ${pieces.map(p=>`${fractionName(p.fraction)} · ${p.weightG.toFixed(2)} г`).join(', ')}. Бурштин додано до рюкзака.`);setDigging(false);},2400);return()=>clearTimeout(timer);},[digging,locationId,onResolveSpot]);
 const point=(e:React.PointerEvent<HTMLDivElement>):Point|null=>{const r=mapRef.current?.getBoundingClientRect();return r?{x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100}:null;};
 const down=(e:React.PointerEvent<HTMLDivElement>)=>{if((e.target as HTMLElement).closest('button'))return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);if(editing){if(drawing){const p=point(e);if(p)setDraft(d=>[...d,p]);}return;}start.current={id:e.pointerId,x:e.clientX,y:e.clientY};velocity.current={x:0,y:0};targetVector.current={x:0,y:0};};
 const move=(e:React.PointerEvent<HTMLDivElement>)=>{if(editing){if(drawing){const p=point(e);if(p)setDraftCursor(p);}return;}if(start.current?.id!==e.pointerId)return;e.preventDefault();const dx=e.clientX-start.current.x,dy=e.clientY-start.current.y,d=Math.hypot(dx,dy);if(d<9){velocity.current={x:0,y:0};setMoving(false);return;}const power=Math.min(1,(d-9)/54),v={x:dx/d*power,y:dy/d*power};targetVector.current=v;setMoving(true);setFacing(Math.atan2(v.y,v.x)*180/Math.PI+90);};
 const up=(e:React.PointerEvent<HTMLDivElement>)=>{if(start.current?.id===e.pointerId)start.current=null;targetVector.current={x:0,y:0};setMoving(false);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);};
 const scan=()=>{if(uv){setUv(false);setMessage('УФ-ліхтар вимкнено. Можна копати лопатою.');return;}setUv(true);setMessage('УФ-ліхтар увімкнено. Шукай світні точки й проходь поруч. Викопана точка відновлюється через 5 хвилин реального часу.');};
 useEffect(()=>{if(nearest&&(cooldowns[nearest.id]??0)<=Date.now())collectedRef.current.delete(nearest.id);if(!uv||digging||!nearest||nearest.distance>3.8||collectedRef.current.has(nearest.id))return;collectedRef.current.add(nearest.id);const piece=rollPiece(nearest.id,locationId);onResolveSpot(nearest.id,[piece]);setMessage(`Знайдено: ${fractionName(piece.fraction)} · ${piece.weightG.toFixed(2)} г. Точка відновиться через 5 хвилин.`);},[uv,digging,nearest,locationId,onResolveSpot,cooldowns]);
 const dig=()=>{if(uv||digging)return;setDigging(true);setMessage('Копаєш лопатою…');};
 const startBarrierDrawing=()=>{setDraft([]);setDraftCursor(null);setDrawing(true);setMessage('Малюй контур: торкайся карти в кожній точці. Потрібно щонайменше 3 точки.');};
 const finishBarrierDrawing=()=>{setDrawing(false);setDraftCursor(null);setMessage(draft.length>=3?'Контур готовий. Натисни «ЗБЕРЕГТИ».':'Додай ще точки — для перешкоди потрібно мінімум 3.');};
 const saveBarrier=()=>{if(draft.length<3){setMessage('Для контуру потрібно щонайменше три точки.');return;}const next=[...obstacles,{id:`amber-${Date.now()}`,points:draft}];try{localStorage.setItem(`amber-obstacles-v1-${locationId}`,JSON.stringify(next));setObstacles(next);setDraft([]);setDraftCursor(null);setDrawing(false);setEditing(false);setMessage('Перешкоду збережено для цієї локації.');}catch{setMessage('Не вдалося зберегти контур у пам’яті браузера.');}};
 const removeBarrier=(id:string)=>{const next=obstacles.filter(poly=>poly.id!==id);try{localStorage.setItem(`amber-obstacles-v1-${locationId}`,JSON.stringify(next));setObstacles(next);setMessage('Перешкоду видалено. Прохід у цьому місці вільний.');}catch{setMessage('Не вдалося оновити перешкоди в пам’яті браузера.');}};
 const removeAllBarriers=()=>{try{localStorage.removeItem(`amber-obstacles-v1-${locationId}`);setObstacles([]);setMessage('Усі перешкоди цієї локації видалено.');}catch{setMessage('Не вдалося видалити перешкоди з пам’яті браузера.');}};
 return <main className="amber-banyky-screen dp-amber-screen fixed inset-0 z-[90] h-[100dvh] w-screen overflow-hidden bg-[#090b08] text-white select-none">
  <div ref={mapRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="absolute inset-0 overflow-hidden" style={{touchAction:'none'}}>
   {!imageFailed?<img src={imageUrl} alt={locationName} onError={()=>setImageFailed(true)} draggable={false} className="absolute inset-0 h-full w-full object-cover object-center"/>:<div className="absolute inset-0 flex items-center justify-center bg-[#151b14]">Не вдалося завантажити фото.</div>}
   <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/45"/>
   {uv&&<>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] bg-black/70"/>
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6] h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="amberUvBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d9c5ff" stopOpacity=".24"/><stop offset="70%" stopColor="#a78bfa" stopOpacity=".16"/><stop offset="100%" stopColor="#8b5cf6" stopOpacity=".06"/></linearGradient></defs><polygon points={beamPoints} fill="url(#amberUvBeam)" stroke="#c4b5fd" strokeOpacity=".18" strokeWidth=".25" vectorEffect="non-scaling-stroke"/><circle cx={beamEnd.x} cy={beamEnd.y} r="1.7" fill="#c4b5fd" opacity=".12"/></svg>
   </>}
   {uv&&illuminatedSpots.map(s=><span key={s.id} aria-label="Бурштин під світлом УФ-ліхтаря" className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 h-[4px] w-[4px] rounded-full bg-violet-100 shadow-[0_0_3px_1px_rgba(196,181,253,.9),0_0_6px_2px_rgba(139,92,246,.55)]" style={{left:`${s.x}%`,top:`${s.y}%`}}><span className="absolute left-1/2 top-1/2 h-[2px] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"/></span>)}
   <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15] h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">{obstacles.map(poly=><g key={poly.id}><polygon points={poly.points.map(p=>`${p.x},${p.y}`).join(' ')} fill="rgba(8,12,8,.42)" stroke="#ffbd55" strokeWidth=".72" strokeDasharray="1.2 0.55" vectorEffect="non-scaling-stroke"/>{poly.points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r=".48" fill="#fff0bd" stroke="#8a4b12" strokeWidth=".18" vectorEffect="non-scaling-stroke"/>)}</g>)}{draft.length>0&&<><polyline points={[...draft,...(draftCursor?[draftCursor]:[])].map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#ffe36b" strokeWidth="1.05" strokeDasharray="1.4 .45" vectorEffect="non-scaling-stroke"/>{draft.map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r=".9" fill="#ffdf55" stroke="#321d08" strokeWidth=".25" vectorEffect="non-scaling-stroke"/><text x={p.x} y={p.y+.3} textAnchor="middle" fontSize="1.1" fill="#241505">{i+1}</text></g>)}</>}</svg>
   <div className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{left:`${player.x}%`,top:`${player.y}%`}}><Stalker3D walking={moving} searching={uv||digging} facing={facing} amberMode/><span className="mt-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold">ТИ</span></div>
  </div>
  <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 pt-[max(12px,env(safe-area-inset-top))]"><div className="rounded-xl border border-amber-100/20 bg-black/70 px-3 py-2"><div className="text-[9px] font-bold uppercase tracking-[.18em] text-amber-200">Дике Полісся · Видобуток</div><h1 className="text-base font-black">{locationName}</h1></div><button type="button" onClick={onBack} className="pointer-events-auto min-h-10 rounded-xl border border-white/30 bg-black/75 px-3 text-xs font-bold">← На карту</button></header>
  <div className="absolute bottom-[max(10px,env(safe-area-inset-bottom))] left-2 right-2 z-30 flex items-end justify-between gap-2">
   <div className="max-w-[52%] rounded-xl border border-white/15 bg-black/75 px-3 py-2 text-[10px] leading-relaxed shadow-xl"><div className="mb-1 font-black text-amber-200">СИРИЙ БУРШТИН: {raw}</div><span className="dp-explanatory-copy">{message}</span>{editing&&<div className="mt-1 text-amber-200">Режим перешкод: {drawing?'малювання':'редактор'} · точок: {draft.length}</div>}</div>
   <div className="flex flex-col gap-1.5">
    <button onClick={scan} disabled={digging} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200/60 bg-[#21163d]/95 px-3 text-[10px] font-black text-violet-100"><Flashlight size={17}/> {uv?'ВИМКНУТИ ЛІХТАР':'УВІМКНУТИ ЛІХТАР'}</button><button onClick={dig} disabled={digging||uv} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-200/60 bg-[#39230e]/95 px-3 text-[10px] font-black text-amber-100"><Shovel size={17}/> КОПАТИ</button>
    <button onClick={()=>{setEditing(v=>!v);setDrawing(false);setDraft([]);setDraftCursor(null);setMessage(editing?'Редактор перешкод закрито.':'Редактор перешкод відкрито. Натисни «ПОЧАТИ МАЛЮВАТИ».')}} className="min-h-10 rounded-lg border border-amber-200/50 bg-black/85 px-3 text-[10px] font-black"><MapPinned size={15} className="mr-1 inline"/> {editing?'ЗАКРИТИ РЕДАКТОР':'ПЕРЕШКОДИ'}</button>
    {editing&&<div className="min-w-[154px] rounded-xl border border-amber-200/30 bg-black/90 p-2 shadow-2xl">
      <div className="mb-1 text-center text-[9px] font-black text-amber-200">РЕДАКТОР · {obstacles.length} КОНТУРІВ</div>
      {!drawing&&<button onClick={startBarrierDrawing} className="flex min-h-10 w-full items-center justify-center gap-1 rounded-lg bg-emerald-500 px-2 text-[10px] font-black text-black"><Play size={14}/> ПОЧАТИ МАЛЮВАТИ</button>}
      {drawing&&<button onClick={finishBarrierDrawing} className="flex min-h-10 w-full items-center justify-center gap-1 rounded-lg bg-sky-400 px-2 text-[10px] font-black text-black"><Check size={14}/> ЗАВЕРШИТИ КОНТУР</button>}
      <div className="my-1 text-center text-[9px] text-white/80">Точок: {draft.length} · мінімум 3</div>
      {obstacles.length>0&&<div className="mt-2 max-h-32 space-y-1 overflow-y-auto rounded-lg border border-white/10 p-1"><div className="px-1 text-[9px] font-bold text-amber-200">НАЯВНІ ПЕРЕШКОДИ</div>{obstacles.map((poly,index)=><div key={poly.id} className="flex items-center justify-between gap-2 rounded bg-white/10 px-2 py-1"><span className="text-[9px]">Контур {index+1} · {poly.points.length} точок</span><button type="button" onClick={()=>removeBarrier(poly.id)} className="flex min-h-8 shrink-0 items-center gap-1 rounded bg-rose-700 px-2 text-[9px] font-black"><Trash2 size={12}/> ВИДАЛИТИ</button></div>)}</div>}
      {obstacles.length>1&&<button type="button" onClick={removeAllBarriers} className="min-h-9 w-full rounded-lg border border-rose-400/50 bg-rose-950/70 px-2 text-[9px] font-black text-rose-100">ВИДАЛИТИ ВСІ ПЕРЕШКОДИ</button>}
      <button onClick={()=>setDraft(d=>d.slice(0,-1))} disabled={!draft.length} className="mb-1 flex min-h-9 w-full items-center justify-center gap-1 rounded-lg border border-white/20 bg-white/10 text-[9px] font-bold disabled:opacity-30"><Undo2 size={13}/> СКАСУВАТИ ТОЧКУ</button>
      <button onClick={saveBarrier} disabled={drawing||draft.length<3} className="mb-1 min-h-10 w-full rounded-lg bg-amber-400 px-2 text-[10px] font-black text-black disabled:opacity-30">ЗБЕРЕГТИ ПЕРЕШКОДУ</button>
      <button onClick={()=>{setDraft([]);setDraftCursor(null);setDrawing(false);}} className="min-h-8 w-full rounded-lg border border-white/15 text-[9px] font-bold">ОЧИСТИТИ ЧЕРНЕТКУ</button>
      <button onClick={()=>{setDraft([]);setDraftCursor(null);setDrawing(false);setEditing(false);}} className="mt-1 flex min-h-8 w-full items-center justify-center gap-1 rounded-lg text-[9px] font-bold text-rose-200"><X size={13}/> СКАСУВАТИ</button>
    </div>}
   </div>
  </div>
  {digging&&<div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/35"><div className="rounded-2xl border border-amber-300/50 bg-black/90 px-7 py-5 text-center"><Shovel className="mx-auto mb-2 h-9 w-9 animate-bounce text-amber-200"/><div className="font-black tracking-widest text-amber-200">КОПАННЯ</div><div className="mt-1 text-xs text-white/70">Перевіряємо піщаний шар…</div></div></div>}
 </main>;
};
export default AmberBanykyView;
