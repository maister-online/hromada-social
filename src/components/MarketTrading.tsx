import React, { useMemo, useState } from 'react';
import { Coins, MessageCircle, X, Move, Maximize2, ShoppingBag } from 'lucide-react';
import { ACCESSORIES, BAITS, BOTTOM_RIGS, FEEDERS, FISH_MAP, FLAVORINGS, FLOATS, GEAR_ITEMS, GROUNDBAITS, HOOKS, LINES, LOOT_MAP, REELS, RODS, SINKERS } from '../game/data';
import type { SaveState } from '../game/types';

type Bubble = { id: 'buyer' | 'seller'; x: number; y: number; width: number; height: number; tail: 'left' | 'right' };
type Props = {
  gameState: SaveState;
  onSellFish: (uid: string, finalPrice?: number) => void;
  onSellLoot: (uid: string, finalPrice?: number) => void;
  onSellInventory: (kind: string, itemId: string, finalPrice: number) => void;
  onClose: () => void;
};

const DEFAULT_BUBBLES: Bubble[] = [
  { id: 'buyer', x: 4, y: 17, width: 40, height: 17, tail: 'left' },
  { id: 'seller', x: 56, y: 39, width: 40, height: 17, tail: 'right' },
];
const STORAGE_KEY = 'wild-polissya-market-bubbles-v1';
const BLOCKED_LOOT_IDS = new Set(['loot_amber', 'loot_coin', 'mdx_treasure_map', 'treasure_map']);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export const MarketTrading: React.FC<Props> = ({ gameState, onSellFish, onSellLoot, onSellInventory, onClose }) => {
  const [editor, setEditor] = useState(false);
  const [bubbles, setBubbles] = useState<Bubble[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Bubble[];
        if (Array.isArray(parsed) && parsed.length === 2 && parsed.every(b => ['buyer','seller'].includes(b.id) && [b.x,b.y,b.width,b.height].every(Number.isFinite))) return parsed;
      }
    } catch { /* use defaults */ }
    return DEFAULT_BUBBLES;
  });
  const [drag, setDrag] = useState<{ id: Bubble['id']; mode: 'move' | 'resize'; x: number; y: number; box: Bubble } | null>(null);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<{ kind: 'fish' | 'loot' | 'inventory'; uid: string; name: string; price: number; itemKind?: string } | null>(null);
  const [offer, setOffer] = useState(0);
  const [status, setStatus] = useState('');
  const [showGoods, setShowGoods] = useState(false);

  const goods = useMemo(() => {
    const fish = gameState.keepnet.filter(f => !f.isMutant).map(f => ({
      kind: 'fish' as const, uid: f.uid, name: FISH_MAP[f.speciesId]?.name ?? f.speciesId,
      detail: `${f.weightKg.toFixed(2)} кг · ${f.lengthCm} см`, price: Math.max(1, f.value), category: 'Улов',
    }));
    const loot = gameState.foundLoot.filter(l => {
      const def = LOOT_MAP[l.itemId];
      if (!def || def.category === 'consumable' || BLOCKED_LOOT_IDS.has(l.itemId)) return false;
      const text = (l.itemId + ' ' + def.name).toLowerCase();
      return !/бурштин|amber|золот(?:а монет|і монети)|gold coin|монет|карт|map|мутант/.test(text);
    }).map(l => ({
      kind: 'loot' as const, uid: l.uid, name: LOOT_MAP[l.itemId]?.name ?? l.itemId,
      detail: 'Знахідка', price: Math.max(1, l.value), category: 'Знахідки',
    }));
    const stock = (kind: string, entries: { id: string; name: string; price: number }[], counts: Record<string, number>) =>
      entries.filter(item => (counts[item.id] ?? 0) > 0 && !BLOCKED_LOOT_IDS.has(item.id) && !/бурштин|amber|монет|карт|map|мутант/i.test(item.id + ' ' + item.name))
        .map(item => ({ kind: 'inventory' as const, uid: item.id, itemKind: kind, name: item.name, detail: `У наявності: ${counts[item.id]}`, price: Math.max(1, Math.round(item.price * 0.5)), category: 'Рюкзак' }));
    const owned = (kind: string, entries: { id: string; name: string; price: number }[], ids: string[], equipped: string[]) =>
      entries.filter(item => ids.includes(item.id) && !equipped.includes(item.id))
        .map(item => ({ kind: 'inventory' as const, uid: item.id, itemKind: kind, name: item.name, detail: 'Спорядження · не встановлено', price: Math.max(1, Math.round(item.price * 0.5)), category: 'Спорядження' }));
    const consumables = Object.entries(gameState.consumableInventory).filter(([id, qty]) => qty > 0 && !BLOCKED_LOOT_IDS.has(id)).flatMap(([id, qty]) => {
      const def = LOOT_MAP[id];
      if (!def || /бурштин|amber|золот(?:а монет|і монети)|gold coin|монет|карт|map|мутант/i.test(id + ' ' + def.name)) return [];
      return [{ kind: 'inventory' as const, uid: id, itemKind: 'consumable', name: def.name, detail: `У наявності: ${qty}`, price: Math.max(1, Math.round(def.sellValue * 0.5)), category: 'Рюкзак' }];
    });
    const stockItems = [
      ...stock('bait', BAITS.map(item => ({ ...item, price: item.pricePerPack })), gameState.baitInventory),
      ...stock('flavoring', FLAVORINGS.map(item => ({ ...item, price: item.pricePerPack })), gameState.flavoringInventory),
      ...stock('groundbait', GROUNDBAITS.map(item => ({ ...item, price: item.pricePerPack })), gameState.groundbaitInventory),
      ...consumables,
    ];
    const gear = [
      ...owned('rod', RODS, gameState.ownedRodIds, [gameState.equippedRodId]),
      ...owned('reel', REELS, gameState.ownedReelIds, [gameState.equippedReelId]),
      ...owned('line', LINES, gameState.ownedLineIds, [gameState.equippedLineId]),
      ...owned('float', FLOATS, gameState.ownedFloatIds, [gameState.equippedFloatId]),
      ...owned('hook', HOOKS, gameState.ownedHookIds, [gameState.equippedHookId]),
      ...owned('sinker', SINKERS, gameState.ownedSinkerIds, [gameState.equippedSinkerId]),
      ...owned('feeder', FEEDERS, gameState.ownedFeederIds, [gameState.equippedFeederId]),
      ...owned('accessory', ACCESSORIES, gameState.ownedAccessoryIds, gameState.equippedAccessoryIds),
      ...owned('bottomRig', BOTTOM_RIGS, gameState.ownedBottomRigIds, [gameState.equippedBottomRigId]),
      ...owned('gear', GEAR_ITEMS, gameState.ownedGearIds, gameState.equippedGearIds),
    ];
    return [...fish, ...loot, ...stockItems, ...gear];
  }, [gameState]);

  const saveBubbles = (next: Bubble[]) => {
    setBubbles(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* local save may be unavailable */ }
  };
  const pointerStart = (id: Bubble['id'], mode: 'move' | 'resize', e: React.PointerEvent<HTMLElement>) => {
    if (!editor) return;
    e.preventDefault(); e.stopPropagation();
    const box = bubbles.find(b => b.id === id);
    if (!box) return;
    setDrag({ id, mode, x: e.clientX, y: e.clientY, box });
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!editor || !drag) return;
    const dx = (e.clientX - drag.x) / window.innerWidth * 100;
    const dy = (e.clientY - drag.y) / window.innerHeight * 100;
    saveBubbles(bubbles.map(b => {
      if (b.id !== drag.id) return b;
      if (drag.mode === 'move') return { ...b, x: clamp(drag.box.x + dx, 0, 100 - b.width), y: clamp(drag.box.y + dy, 7, 100 - b.height) };
      return { ...b, width: clamp(drag.box.width + dx, 25, 75), height: clamp(drag.box.height + dy, 12, 36) };
    }));
  };

  const startDialogue = () => { setStep(1); setStatus(''); setSelected(null); setShowGoods(false); };
  const chooseGoods = () => { setShowGoods(true); setStatus(''); setStep(2); };
  const chooseItem = (item: typeof goods[number]) => {
    setSelected(item); setOffer(Math.max(1, Math.round(item.price * 0.85))); setStep(3); setShowGoods(false); setStatus('');
  };
  const accept = () => {
    if (!selected || offer <= 0 || offer > selected.price * 1.5) return;
    if (selected.kind === 'fish') onSellFish(selected.uid, offer);
    else if (selected.kind === 'loot') onSellLoot(selected.uid, offer);
    else onSellInventory(selected.itemKind ?? '', selected.uid, offer);
    setStatus(`Домовилися! «${selected.name}» продано за ₴ ${offer}.`);
    setSelected(null); setStep(4);
  };

  const buyerLine = step === 0 ? 'Добридень! Що сьогодні маєте на продаж?' :
    step === 1 ? 'Покажіть, що привезли. Може, щось цікаве знайду.' :
    step === 2 ? 'О, непоганий товар. Скільки хочете?' :
    step === 3 ? `За «${selected?.name ?? 'товар'}» дам ₴ ${offer}. Зійдемося?` :
    'Гарна угода. Заходьте ще!';
  const sellerLine = step === 0 ? 'Підходьте, добрий товар із Полісся!' :
    step === 1 ? 'Є свіжий улов і різні знахідки. Дивіться.' :
    step === 2 ? 'Оберіть товар у списку.' :
    step === 3 ? 'Можемо трохи поторгуватися.' :
    status || 'Дякую за покупку!';

  return (
    <section className="absolute inset-0 z-30 overflow-hidden" aria-label="Торгівля на ринку">
      <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/75 pointer-events-none" />
      <div className="absolute left-3 top-[max(62px,env(safe-area-inset-top))] z-40 rounded-xl border border-amber-200/30 bg-[#100d08]/85 px-3 py-2 text-amber-50 shadow-xl backdrop-blur">
        <div className="flex items-center gap-2"><ShoppingBag className="h-4 w-4 text-amber-300"/><div><p className="text-[9px] font-black tracking-widest text-amber-200">ТОРГІВЛЯ</p><p className="text-xs font-bold">Ваш прилавок</p></div></div>
      </div>
      <div className="absolute right-3 top-[max(62px,env(safe-area-inset-top))] z-40 flex gap-2">
        <button type="button" onClick={() => { setEditor(v => !v); setDrag(null); }} className="rounded-xl border border-amber-200/35 bg-[#171108]/90 px-3 py-2 text-[10px] font-black text-amber-100 shadow-lg">{editor ? 'Завершити налаштування' : 'Налаштувати хмаринки'}</button>
        <button type="button" onClick={onClose} aria-label="Закрити ринок" className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-black/65 text-white"><X className="h-5 w-5"/></button>
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none" onPointerMove={pointerMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        {bubbles.map(b => <article key={b.id} style={{ left: b.x+'%', top: b.y+'%', width: b.width+'%', minHeight: b.height+'%' }} className={`pointer-events-auto absolute rounded-[22px] border-[3px] border-[#49351f] bg-[linear-gradient(145deg,#fff8e7,#e9d5ad)] p-3 text-[#352719] shadow-[0_8px_28px_rgba(0,0,0,.55),inset_0_0_0_2px_rgba(255,255,255,.7)] ${b.id === 'buyer' ? 'rounded-bl-md' : 'rounded-br-md'}`}>
            <div className="flex items-center gap-2"><MessageCircle className="h-3.5 w-3.5 text-[#986a32]"/><span className="text-[9px] font-black uppercase tracking-widest">{b.id === 'buyer' ? 'Покупець' : 'Ви · продавець'}</span>{editor && <button onPointerDown={e => pointerStart(b.id,'move',e)} className="ml-auto flex items-center gap-1 text-[9px] font-bold text-[#76552e]"><Move className="h-3 w-3"/>Рухати</button>}</div>
            <p className="mt-1.5 text-[clamp(11px,2.7vw,15px)] font-bold leading-snug">{b.id === 'buyer' ? buyerLine : sellerLine}</p>
            {editor && <button onPointerDown={e => pointerStart(b.id,'resize',e)} className="absolute bottom-1 right-1 flex h-7 w-7 touch-none items-center justify-center rounded bg-[#79552c]/15 text-[#694a27]"><Maximize2 className="h-4 w-4"/></button>}
            <span className={`absolute -bottom-[12px] ${b.id === 'buyer' ? 'left-5' : 'right-5'} h-5 w-5 rotate-45 border-b-[3px] border-r-[3px] border-[#49351f] bg-[#ead8b5]`}/>
          </article>)}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-h-[43dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-200/35 bg-[#100e0a]/95 p-3 text-white shadow-[0_-10px_35px_rgba(0,0,0,.6)] backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between"><p className="text-[10px] font-black tracking-[.18em] text-amber-200">ПРИЛАВОК · РОЗМОВА З ПОКУПЦЕМ</p><span className="flex items-center gap-1 text-xs font-black text-amber-100"><Coins className="h-3.5 w-3.5"/>{gameState.credits} ₴</span></div>
          {editor ? <p className="rounded-lg bg-amber-300/10 p-2 text-[10px] text-amber-100">Перетягни хмаринку за «Рухати», зміни розмір за куток. Позиції збережуться на цьому пристрої.</p> :
            showGoods ? <div className="space-y-1.5">{goods.length ? goods.map(item => <button key={item.uid} type="button" onClick={() => chooseItem(item)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-100/15 bg-white/[.06] px-3 py-2 text-left hover:bg-amber-200/10"><span className="min-w-0"><b className="block truncate text-xs">{item.name}</b><small className="text-[10px] text-white/55">{item.category} · {item.detail}</small></span><b className="shrink-0 text-xs text-amber-200">₴ {item.price}</b></button>) : <p className="p-3 text-center text-xs text-white/60">Немає доступного товару. Мутантів, бурштину, карт і золотих монет тут не приймають.</p>}</div> :
            selected ? <div className="space-y-2"><p className="text-xs">Покупець пропонує торг за <b>{selected.name}</b>. Початкова оцінка: ₴ {selected.price}.</p><div className="flex items-center gap-2"><label className="text-[10px] text-white/60" htmlFor="market-offer">Ціна</label><input id="market-offer" type="number" min="1" max={Math.round(selected.price*1.5)} value={offer} onChange={e => setOffer(Number(e.target.value))} className="min-w-0 flex-1 rounded-lg border border-amber-100/25 bg-black/40 px-3 py-2 text-sm font-bold text-amber-100"/></div><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setOffer(selected.price)} className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-[10px] font-bold">Повна ціна</button><button type="button" onClick={accept} disabled={offer < 1 || offer > selected.price*1.5} className="rounded-lg bg-amber-500 px-3 py-2 text-[10px] font-black text-black disabled:opacity-40">Погодитися · ₴ {offer}</button></div><button type="button" onClick={() => { setSelected(null); setStep(2); setShowGoods(true); }} className="w-full rounded-lg border border-white/15 px-3 py-2 text-[10px]">Інший товар</button></div> :
            <div className="grid grid-cols-2 gap-2">{step === 0 ? <><button type="button" onClick={startDialogue} className="rounded-xl border border-amber-100/25 bg-white/[.06] px-3 py-3 text-xs font-bold text-amber-50">Поговорити з покупцем</button><button type="button" onClick={() => { setShowGoods(true); setStatus(''); setStep(2); setSelected(null); }} className="rounded-xl bg-amber-500 px-3 py-3 text-xs font-black text-black">Продати товар ({goods.length})</button></> : <><button type="button" onClick={chooseGoods} className="rounded-xl bg-amber-500 px-3 py-3 text-xs font-black text-black">Продати товар ({goods.length})</button><button type="button" onClick={() => { setStep(0); setStatus(''); setSelected(null); setShowGoods(false); }} className="rounded-xl border border-white/15 px-3 py-3 text-xs font-bold">Завершити розмову</button></>}</div>}
          {!editor && <p className="mt-2 text-[9px] text-white/40">Можна продавати звичайний улов, дозволені знахідки, запаси та неекіпіроване спорядження. Мутантів, бурштин, карти та золоті монети не приймають.</p>}
        </div>
      </div>
    </section>
  );
};
