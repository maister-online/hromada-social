import React, { useState } from 'react';
import { ArrowLeft, Backpack, BarChart3, BookOpen, Box, House, Images, Package, Trophy, X } from 'lucide-react';
import { FISH_MAP, LOCATIONS, LOOT_MAP, RODS, REELS, LINES } from '../game/data';
import { CaughtFish, FoundLootEntry, SaveState, SavedTackleSet } from '../game/types';
import { BestiaryModal } from './BestiaryModal';
import { HomeGalleryModal } from './HomeGalleryModal';

interface Props {
  gameState: SaveState; savedTackleSets: SavedTackleSet[]; discovered: SaveState['discovered']; onBack: () => void; onOpenInventory: () => void;
  onSaveTackleSet: (name: string) => void; onEquipTackleSet: (set: SavedTackleSet) => void;
  onDeleteTackleSet: (id: string) => void; onUseConsumable: (id: string) => void; onRest: () => void;
  onStoreFish: (uid: string) => void; onTakeFish: (uid: string) => void;
  onStoreLoot: (uid: string) => void; onTakeLoot: (uid: string) => void;
  onMountFish: (uid: string) => void; onUnmountFish: (uid: string) => void;
  onMountLoot: (uid: string) => void; onUnmountLoot: (uid: string) => void;
}
export const HomeView: React.FC<Props> = (p) => {
  const [opened,setOpened]=useState<'storage'|'trophies'|'gear'|'progress'|null>(null);
  const [showBestiary,setShowBestiary]=useState(false);
  const [showGallery,setShowGallery]=useState(false);
  const [tab,setTab]=useState<'fish'|'loot'|'currencies'>('fish');
  const [setName,setSetName]=useState('');
  const toggle=(key:'storage'|'trophies'|'gear'|'progress')=>setOpened(prev=>prev===key?null:key);
  const fishName=(f:CaughtFish)=>FISH_MAP[f.speciesId]?.name ?? 'Невідома риба';
  const lootName=(l:FoundLootEntry)=>LOOT_MAP[l.itemId]?.name ?? 'Знахідка';
  const panel='absolute left-1/2 top-1/2 z-40 flex max-h-[calc(100dvh-150px)] w-[min(420px,calc(100vw-24px))] home-egypt-panel rpg-window -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-amber-200/50 bg-[#101a15]/[.98] text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,.85)] backdrop-blur-xl';
  const header=(key:'storage'|'trophies'|'gear'|'progress',title:string,icon:React.ReactNode)=><div className="rpg-window-header flex shrink-0 items-center justify-between border-b border-amber-200/25 bg-gradient-to-r from-[#594323] via-[#2a2116] to-[#17120c] px-3 py-3"><div className="flex items-center gap-2 text-sm font-bold text-amber-100">{icon}{title}</div><button onClick={()=>toggle(key)} aria-label="Закрити вікно" className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-200/35 bg-black/35 text-amber-100 hover:bg-amber-900/50"><X size={18}/></button></div>;
  const row=(name:string,detail:string,action:string,fn:()=>void)=><div className="flex items-center justify-between gap-2 border-b border-white/5 px-3 py-2 text-xs"><div className="min-w-0"><b className="block truncate">{name}</b><span className="dp-explanatory-copy text-slate-400">{detail}</span></div><button onClick={fn} className="shrink-0 rounded-md border border-emerald-300/30 px-2 py-1 text-emerald-200 hover:bg-emerald-900/40">{action}</button></div>;
  const loc=(id:string)=>LOCATIONS[id as keyof typeof LOCATIONS]?.name ?? id;
  return <main className="home-egypt-screen dp-home-screen fixed inset-0 z-[95] overflow-hidden bg-[#070d0b] text-white">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-cover bg-center" style={{backgroundImage:`linear-gradient(rgba(4,10,7,.32), rgba(4,10,7,.48)), url('${import.meta.env.BASE_URL}assets/home/1111_напиши_чіткіше_у_книзі_a9b756a9_2K.jpg')`}}/>
    <div className="absolute left-3 top-[max(12px,env(safe-area-inset-top))] z-30 flex items-center gap-2 rounded-lg bg-black/55 px-3 py-2 backdrop-blur"><House size={18} className="text-amber-200"/><span className="text-sm font-bold">Мій дім · День {p.gameState.day}</span><button onClick={p.onBack} className="ml-2 flex items-center gap-1 rounded bg-white/10 px-2 py-1 text-xs"><ArrowLeft size={14}/>Карта</button></div>
    <div className="absolute bottom-[max(12px,env(safe-area-inset-bottom))] left-3 z-30 flex max-w-[calc(100vw-24px)] flex-wrap gap-2">
      <button onClick={p.onOpenInventory} className="home-egypt-action flex items-center gap-2 rounded-lg border border-emerald-300/50 bg-[#26372b]/90 px-3 py-2 text-xs font-bold text-emerald-100 shadow-lg"><img src={`${import.meta.env.BASE_URL}icons/game/07_equipment.webp`} alt="" aria-hidden="true" className="h-6 w-6 rounded object-cover"/>Рюкзак</button>
      <button onClick={()=>setShowBestiary(true)} className="flex items-center gap-2 rounded-lg border border-amber-300/60 bg-[#241b11]/90 px-3 py-2 text-xs font-bold text-amber-100 shadow-lg"><img src={`${import.meta.env.BASE_URL}icons/game/01_bestiary.webp`} alt="" aria-hidden="true" className="h-6 w-6 rounded object-cover"/>Бестіарій</button>
      <button onClick={()=>setShowGallery(true)} className="home-egypt-action flex items-center gap-2 rounded-lg border border-cyan-300/50 bg-[#102c30]/90 px-3 py-2 text-xs font-bold text-cyan-100 shadow-lg"><img src={`${import.meta.env.BASE_URL}icons/game/05_gallery.webp`} alt="" aria-hidden="true" className="h-6 w-6 rounded object-cover"/>Галерея</button>
      <button onClick={()=>toggle('storage')} className="flex items-center gap-2 rounded-lg border border-amber-200/40 bg-black/65 px-3 py-2 text-xs font-bold shadow-lg"><img src={`${import.meta.env.BASE_URL}icons/game/06_storage.webp`} alt="" aria-hidden="true" className="h-6 w-6 rounded object-cover"/>Сховище</button>
      <button onClick={()=>toggle('trophies')} className="flex items-center gap-2 rounded-lg border border-amber-200/40 bg-black/65 px-3 py-2 text-xs font-bold shadow-lg"><img src={`${import.meta.env.BASE_URL}icons/game/09_rewards.webp`} alt="" aria-hidden="true" className="h-6 w-6 rounded object-cover"/>Трофейна кімната</button>
      <button onClick={()=>toggle('gear')} className="flex items-center gap-2 rounded-lg border border-amber-200/40 bg-black/65 px-3 py-2 text-xs font-bold shadow-lg"><img src={`${import.meta.env.BASE_URL}icons/game/07_equipment.webp`} alt="" aria-hidden="true" className="h-6 w-6 rounded object-cover"/>Робочий стіл</button><button onClick={()=>toggle('progress')} className="flex items-center gap-2 rounded-lg border border-amber-200/40 bg-black/65 px-3 py-2 text-xs font-bold shadow-lg"><img src={`${import.meta.env.BASE_URL}icons/game/08_stats.webp`} alt="" aria-hidden="true" className="h-6 w-6 rounded object-cover"/>Особистий прогрес</button>
    </div>
    {opened === 'storage'&&<section className={panel} >
      {header('storage','Сховище предметів',<Box size={16}/>)}
      <div className="flex gap-1 p-2">{(['fish','loot','currencies'] as const).map(t=><button key={t} onClick={()=>setTab(t)} className={`flex-1 rounded px-2 py-1.5 text-[11px] ${tab===t?'bg-emerald-700':'bg-white/5 text-slate-300'}`}>{t==='fish'?'Риба':t==='loot'?'Знахідки':'Ресурси'}</button>)}</div>
      <div className="max-h-[48vh] overflow-y-auto">
        {tab==='fish'&&<>{p.gameState.keepnet.map(f=>row(fishName(f),`${f.weightKg.toFixed(2)} кг · ${loc(f.locationId)}`,'До дому',()=>p.onStoreFish(f.uid)))}{p.gameState.homeStoredFish.map(f=>row(fishName(f),`${f.weightKg.toFixed(2)} кг · День ${f.caughtDay}`,'У садок',()=>p.onTakeFish(f.uid)))}{!p.gameState.keepnet.length&&!p.gameState.homeStoredFish.length&&<p className="p-3 text-xs text-slate-400">Поки немає риби для зберігання.</p>}</>}
        {tab==='loot'&&<>{p.gameState.foundLoot.map(l=>row(lootName(l),`${loc(l.locationId)} · День ${l.foundDay}`,'У скриню',()=>p.onStoreLoot(l.uid)))}{p.gameState.homeStoredLoot.map(l=>row(lootName(l),`Знахідка · День ${l.foundDay}`,'Забрати',()=>p.onTakeLoot(l.uid)))}{!p.gameState.foundLoot.length&&!p.gameState.homeStoredLoot.length&&<p className="p-3 text-xs text-slate-400">Скриня поки порожня.</p>}</>}
        {tab==='currencies'&&<div className="space-y-2 p-3 text-xs"><p>Гривні: <b>₴ {p.gameState.credits.toLocaleString('uk-UA')}</b></p><p>Золоті монети: <b>{p.gameState.goldCoins}</b></p><p>Бурштин: <b>{p.gameState.amberShards}</b></p><p className="dp-explanatory-copy text-slate-400">Грошові ресурси зберігаються на рахунку персонажа.</p></div>}
      </div>
    </section>}
    {opened === 'trophies'&&<section className={panel} >
      {header('trophies','Кімната трофеїв',<Trophy size={16}/>)}
      <div className="max-h-[55vh] overflow-y-auto">
        <div className="border-b border-white/10 px-3 py-2 text-[11px] font-bold text-amber-200">Риба на стенді</div>
        {p.gameState.homeStoredFish.map(f=>row(fishName(f),`${f.weightKg.toFixed(2)} кг · ${f.lengthCm} см · День ${f.caughtDay}`,'Виставити',()=>p.onMountFish(f.uid)))}
        {p.gameState.homeTrophyFish.map(f=>row(fishName(f),`${f.weightKg.toFixed(2)} кг · ${f.lengthCm} см · ${loc(f.locationId)}`,'Зняти',()=>p.onUnmountFish(f.uid)))}
        <div className="border-y border-white/10 px-3 py-2 text-[11px] font-bold text-amber-200">Монети та артефакти у вітрині</div>
        {p.gameState.homeStoredLoot.map(l=>row(lootName(l),`Знахідка · ${loc(l.locationId)}`,'У вітрину',()=>p.onMountLoot(l.uid)))}
        {p.gameState.homeTrophyLoot.map(l=>row(lootName(l),`День ${l.foundDay} · ${loc(l.locationId)}`,'Зняти',()=>p.onUnmountLoot(l.uid)))}
        <p className="dp-explanatory-copy px-3 py-2 text-[10px] text-slate-400">Після виставлення предмет зникає зі сховища. Знятий трофей повертається назад.</p>
      </div>
    </section>}
    {opened === 'gear'&&<section className={panel} >
      {header('gear','Робочий стіл',<Package size={16}/>)}
      <div className="max-h-[55vh] overflow-y-auto p-3 text-xs">
        <p className="mb-2 text-emerald-200">Наявне спорядження</p>
        <p>Вудилища: {p.gameState.ownedRodIds.map(id=>RODS.find(x=>x.id===id)?.name??id).join(', ')||'—'}</p>
        <p className="mt-1">Котушки: {p.gameState.ownedReelIds.map(id=>REELS.find(x=>x.id===id)?.name??id).join(', ')||'—'}</p>
        <p className="mt-1">Ліски: {p.gameState.ownedLineIds.map(id=>LINES.find(x=>x.id===id)?.name??id).join(', ')||'—'}</p>
        <div className="my-3 border-t border-white/10 pt-2"><p className="mb-2 text-emerald-200">Збережені комплекти</p>
          <div className="mb-2 flex gap-1"><input value={setName} onChange={e=>setSetName(e.target.value)} placeholder="Назва комплекту" className="min-w-0 flex-1 rounded bg-black/40 px-2 py-1.5"/><button onClick={()=>{p.onSaveTackleSet(setName);setSetName('')}} className="rounded bg-emerald-700 px-2">Зберегти</button></div>
          {(p.savedTackleSets??[]).map(s=><div key={s.id} className="mb-1 flex items-center justify-between gap-2"><span className="truncate">{s.name}</span><span className="flex gap-1"><button onClick={()=>p.onEquipTackleSet(s)} className="rounded bg-emerald-800 px-2 py-1">Взяти</button><button onClick={()=>p.onDeleteTackleSet(s.id)} className="rounded bg-rose-900 px-2 py-1">×</button></span></div>)}
        </div>
      </div>
    </section>}
    {opened === 'progress'&&<section className={panel} >
      {header('progress','Особистий прогрес',<BarChart3 size={16}/>)}
      <div className="space-y-2 p-3 text-xs">
        <div className="flex items-center justify-between"><span className="dp-explanatory-copy text-slate-400">Рівень персонажа</span><b className="text-amber-200">{p.gameState.level}</b></div>
        <div className="h-2 overflow-hidden rounded-full bg-black/50"><div className="h-full rounded-full bg-emerald-500" style={{width: Math.max(0,Math.min(100,(p.gameState.xp%250)/250*100))+'%'}}/></div>
        <div className="flex justify-between text-[10px] text-slate-400"><span>{p.gameState.xp} XP</span><span>До наступного рівня: {250-(p.gameState.xp%250)} XP</span></div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="rounded-lg bg-white/5 p-2"><span className="dp-explanatory-copy text-slate-400">Спіймано риби</span><b className="mt-1 block text-base">{p.gameState.totalCaughtCount}</b></div>
          <div className="rounded-lg bg-white/5 p-2"><span className="dp-explanatory-copy text-slate-400">Зароблено</span><b className="mt-1 block text-base">₴ {p.gameState.totalEarnedCredits.toLocaleString('uk-UA')}</b></div>
          <div className="rounded-lg bg-white/5 p-2"><span className="dp-explanatory-copy text-slate-400">Риб у трофеях</span><b className="mt-1 block text-base">{p.gameState.homeTrophyFish.length}</b></div>
          <div className="rounded-lg bg-white/5 p-2"><span className="dp-explanatory-copy text-slate-400">Знахідок у вітрині</span><b className="mt-1 block text-base">{p.gameState.homeTrophyLoot.length}</b></div>
        </div>
        <p className="dp-explanatory-copy text-[10px] text-slate-500">Статистика оновлюється разом із збереженням гри.</p>
      </div>
    </section>}
    {showBestiary && <BestiaryModal discovered={p.discovered} onClose={()=>setShowBestiary(false)} />}
    {showGallery && <HomeGalleryModal onClose={()=>setShowGallery(false)} />}
  </main>;
};
