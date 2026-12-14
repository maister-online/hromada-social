import React, { useState } from 'react';
import { ArrowLeft, Coins, X } from 'lucide-react';
import {
  BAITS, FEEDERS, FLAVORINGS, FLOATS, GEAR_ITEMS, GROUNDBAITS, LINES, LOOT_ITEMS, REELS, RODS,
} from '../game/data';
import type { SaveState } from '../game/types';

type StoreCategory = 'fishing' | 'bait' | 'equipment' | 'consumables';

interface UniversalStoreProps {
  gameState: SaveState;
  onClose: () => void;
  onBuyRod: (id: string) => void;
  onBuyReel: (id: string) => void;
  onBuyLine: (id: string) => void;
  onBuyFloat: (id: string) => void;
  onBuyFeeder: (id: string) => void;
  onBuyGear: (id: string) => void;
  onBuyPremiumGear: (id: string) => void;
  onBuyBait: (id: string) => void;
  onBuyFlavoring: (id: string) => void;
  onBuyGroundbait: (id: string) => void;
  onBuyConsumable: (id: string) => void;
}

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

const CATEGORIES: { id: StoreCategory; title: string; subtitle: string; image: string }[] = [
  { id: 'fishing', title: 'Рибальське спорядження', subtitle: 'Вудки, котушки, волосінь та оснащення', image: asset('assets/fish/carp_mirror.jpg') },
  { id: 'bait', title: 'Наживки та прикормки', subtitle: 'Наживки, ароматизатори й прикормки', image: asset('assets/fish/carp_mirror.jpg') },
  { id: 'equipment', title: 'Спорядження', subtitle: 'Металошукач, магніт та інше обладнання', image: asset('assets/backpack-photo.svg') },
  { id: 'consumables', title: 'Витратні товари', subtitle: 'Корисні предмети для мандрівок', image: asset('assets/backpack-stalker.svg') },
];

type StoreItem = { id: string; name: string; price: number; detail: string; owned: boolean; currency?: 'gold' | 'amber'; buy: () => void };

export const UniversalStore: React.FC<UniversalStoreProps> = ({
  gameState, onClose, onBuyRod, onBuyReel, onBuyLine, onBuyFloat, onBuyFeeder,
  onBuyGear, onBuyPremiumGear, onBuyBait, onBuyFlavoring, onBuyGroundbait, onBuyConsumable,
}) => {
  const [category, setCategory] = useState<StoreCategory | null>(null);

  const rows: StoreItem[] = (() => {
    if (!category) return [];
    if (category === 'fishing') return [
      ...RODS.filter(item => ['rod_bamboo', 'rod_spin'].includes(item.id)).map(item => ({ id: item.id, name: item.name, price: item.price, detail: 'Вудилище', owned: gameState.ownedRodIds.includes(item.id), buy: () => onBuyRod(item.id) })),
      ...REELS.filter(item => ['reel_simple', 'reel_spinning', 'reel_heavy'].includes(item.id)).map(item => ({ id: item.id, name: item.name, price: item.price, detail: 'Котушка', owned: gameState.ownedReelIds.includes(item.id), buy: () => onBuyReel(item.id) })),
      ...LINES.filter(item => ['line_mono_4', 'line_medium', 'line_kevlar_40'].includes(item.id)).map(item => ({ id: item.id, name: item.name, price: item.price, detail: 'Волосінь', owned: gameState.ownedLineIds.includes(item.id), buy: () => onBuyLine(item.id) })),
      ...FLOATS.filter(item => ['float_wood', 'float_night_glow'].includes(item.id)).map(item => ({ id: item.id, name: item.name, price: item.price, detail: 'Поплавок', owned: gameState.ownedFloatIds.includes(item.id), buy: () => onBuyFloat(item.id) })),
      ...FEEDERS.filter(item => item.id === 'feeder_spring').map(item => ({ id: item.id, name: item.name, price: item.price, detail: 'Годівниця', owned: gameState.ownedFeederIds.includes(item.id), buy: () => onBuyFeeder(item.id) })),
    ];
    if (category === 'bait') return [
      ...BAITS.map(item => ({ id: item.id, name: item.name, price: item.pricePerPack, detail: `Упаковка · ${item.packSize} шт.`, owned: false, buy: () => onBuyBait(item.id) })),
      ...FLAVORINGS.filter(item => item.pricePerPack > 0).map(item => ({ id: item.id, name: item.name, price: item.pricePerPack, detail: `Ароматизатор · ${item.packSize} доз`, owned: false, buy: () => onBuyFlavoring(item.id) })),
      ...GROUNDBAITS.map(item => ({ id: item.id, name: item.name, price: item.pricePerPack, detail: `Прикормка · ${item.packSize} пачки`, owned: false, buy: () => onBuyGroundbait(item.id) })),
    ];
    if (category === 'equipment') return GEAR_ITEMS.map(item => ({
      id: item.id, name: item.name, price: item.goldPrice ? item.goldPrice : item.amberPrice ? item.amberPrice : item.price,
      currency: item.goldPrice ? 'gold' as const : item.amberPrice ? 'amber' as const : undefined,
      detail: item.goldPrice ? 'Особливе спорядження · золоті монети' : item.amberPrice ? 'Особливе спорядження · бурштинова валюта' : 'Спорядження',
      owned: gameState.ownedGearIds.includes(item.id),
      buy: () => item.goldPrice || item.amberPrice ? onBuyPremiumGear(item.id) : onBuyGear(item.id),
    }));
    return LOOT_ITEMS.filter(item => item.category === 'consumable' && !!item.buyPrice).map(item => ({
      id: item.id, name: item.name, price: item.buyPrice ?? 0, detail: 'Витратний предмет',
      owned: (gameState.consumableInventory[item.id] ?? 0) > 0, buy: () => onBuyConsumable(item.id),
    }));
  })();

  return (
    <section className="absolute inset-0 z-40 overflow-hidden bg-[#080b08]/95 text-white" aria-label="Універсальний магазин — купівля товарів">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(103,78,39,.28),transparent_60%)] pointer-events-none" />
      <header className="relative z-10 flex items-center justify-between gap-3 border-b border-amber-200/20 bg-black/45 px-3 py-3 pt-[max(12px,env(safe-area-inset-top))] shadow-lg backdrop-blur-md">
        <div className="min-w-0">
          <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/75">РОКИТНЕ · ПОЛІССЯ</p>
          <h2 className="text-base font-black text-amber-50">Універсальний магазин</h2>
          <p className="text-[10px] text-white/55">Тільки купівля товарів</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="flex items-center gap-1 rounded-lg border border-amber-200/20 bg-black/35 px-2.5 py-2 text-xs font-black text-amber-100"><Coins className="h-3.5 w-3.5" />₴ {gameState.credits.toLocaleString('uk-UA')}</span>
          <button type="button" onClick={onClose} aria-label="Закрити магазин" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-black/40"><X className="h-5 w-5" /></button>
        </div>
      </header>

      {!category ? (
        <div className="relative z-10 mx-auto grid h-[calc(100%-76px)] w-full max-w-3xl grid-cols-2 content-start gap-3 overflow-y-auto p-3 pb-[max(18px,env(safe-area-inset-bottom))]">
          {CATEGORIES.map(item => (
            <button key={item.id} type="button" onClick={() => setCategory(item.id)} className="group relative min-h-[190px] overflow-hidden rounded-2xl border border-amber-100/25 bg-[#17150f] text-left shadow-[0_8px_24px_rgba(0,0,0,.5)]">
              <img src={item.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/5" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <h3 className="text-sm font-black leading-tight text-amber-50">{item.title}</h3>
                <p className="mt-1 text-[10px] leading-snug text-white/75">{item.subtitle}</p>
                <span className="mt-2 inline-block rounded-md border border-amber-100/30 bg-black/40 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-amber-100">Відкрити каталог →</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="relative z-10 mx-auto h-[calc(100%-76px)] w-full max-w-3xl overflow-y-auto p-3 pb-[max(18px,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setCategory(null)} className="mb-3 flex items-center gap-2 rounded-lg border border-amber-100/20 bg-white/5 px-3 py-2 text-xs font-bold text-amber-100"><ArrowLeft className="h-4 w-4" /> Усі категорії</button>
          <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-black text-amber-100">{CATEGORIES.find(item => item.id === category)?.title}</h3><span className="text-[10px] text-white/50">{rows.length} товарів</span></div>
          <div className="space-y-2">
            {rows.map(item => (
              <article key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.055] p-3">
                <div className="min-w-0">
                  <h4 className="truncate text-xs font-black text-white">{item.name}</h4>
                  <p className="mt-1 text-[10px] text-white/55">{item.detail}</p>
                  <p className="mt-1 text-xs font-black text-amber-200">{item.currency === 'gold' ? 'Золото' : item.currency === 'amber' ? 'Бурштин' : '₴'} {item.price.toLocaleString('uk-UA')}</p>
                </div>
                <button type="button" disabled={item.owned || (item.currency === 'gold' ? (gameState.goldCoins ?? 0) < item.price : item.currency === 'amber' ? (gameState.amberShards ?? 0) < item.price : gameState.credits < item.price)} onClick={item.buy} className="shrink-0 rounded-lg bg-amber-400 px-3 py-2 text-[10px] font-black text-[#171108] disabled:bg-white/10 disabled:text-white/40">
                  {item.owned ? 'Уже є' : (item.currency === 'gold' ? (gameState.goldCoins ?? 0) < item.price : item.currency === 'amber' ? (gameState.amberShards ?? 0) < item.price : gameState.credits < item.price) ? 'Не вистачає' : 'Купити'}
                </button>
              </article>
            ))}
            {!rows.length && <p className="rounded-xl border border-white/10 bg-white/5 p-4 text-center text-xs text-white/60">У цій категорії поки немає товарів.</p>}
          </div>
        </div>
      )}
    </section>
  );
};
