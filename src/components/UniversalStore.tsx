import React, { useState } from 'react';
import { ArrowLeft, Coins, X } from 'lucide-react';
import {
  BAITS, FEEDERS, FLAVORINGS, FLOATS, GEAR_ITEMS, GROUNDBAITS, HOOKS, LINES, LOOT_ITEMS, REELS, RODS, SINKERS,
} from '../game/data';
import type { SaveState } from '../game/types';

type StoreCategory = 'fishing' | 'bait' | 'equipment' | 'consumables';
type StoreSubcategory =
  | 'rods' | 'reels' | 'lines' | 'floats' | 'feeder' | 'hooks' | 'sinkers'
  | 'baits' | 'lures' | 'groundbaits' | 'flavorings'
  | 'gear' | 'supplies';

interface UniversalStoreProps {
  gameState: SaveState;
  onClose: () => void;
  onBuyRod: (id: string) => void;
  onBuyReel: (id: string) => void;
  onBuyLine: (id: string) => void;
  onBuyFloat: (id: string) => void;
  onBuyFeeder: (id: string) => void;
  onBuyHook: (id: string) => void;
  onBuySinker: (id: string) => void;
  onBuyBottomRig: (id: string) => void;
  onBuyGear: (id: string) => void;
  onBuyPremiumGear: (id: string) => void;
  onBuyBait: (id: string) => void;
  onBuyFlavoring: (id: string) => void;
  onBuyGroundbait: (id: string) => void;
  onBuyConsumable: (id: string) => void;
}

const asset = (path: string) => import.meta.env.BASE_URL + path;

const CATEGORIES: {
  id: StoreCategory;
  title: string;
  subtitle: string;
  image: string;
  icon: string;
  subcategories: { id: StoreSubcategory; title: string; description: string; icon: string }[];
}[] = [
  {
    id: 'fishing',
    title: 'Рибальські снасті',
    subtitle: 'Вудки, котушки, волосінь та складові оснастки',
    image: asset('assets/fish/carp_mirror.jpg'),
    icon: '51_fishing_tab.webp',
    subcategories: [
      { id: 'rods', title: 'Вудилища', description: 'Поплавкові, спінінгові та фідерні моделі', icon: '14_classic_rod.webp' },
      { id: 'reels', title: 'Котушки', description: 'Усі моделі з різною тягою, швидкістю та місткістю', icon: '18_tackle.webp' },
      { id: 'lines', title: 'Волосінь', description: 'Три класи міцності', icon: '15_fishing_line.webp' },
      { id: 'floats', title: 'Поплавки', description: 'Звичайний і нічний', icon: '12_float_rod.webp' },
      { id: 'feeder', title: 'Годівниця', description: 'Готова годівниця з вбудованою оснасткою', icon: '13_feeder_rod.webp' },
      { id: 'hooks', title: 'Гачки', description: 'Для поплавкової снасті; у фідері входять до комплекту годівниці', icon: '18_tackle.webp' },
      { id: 'sinkers', title: 'Грузила', description: 'Для поплавкової снасті; у фідері входять до комплекту годівниці', icon: '18_tackle.webp' },
    ],
  },
  {
    id: 'bait',
    title: 'Наживки та підгодовування',
    subtitle: 'Наживки, приманки, прикормки й ароматизатори',
    image: asset('assets/fish/carp_mirror.jpg'),
    icon: '16_bait.webp',
    subcategories: [
      { id: 'baits', title: 'Наживки', description: 'Живі, рослинні та спеціальні', icon: '16_bait.webp' },
      { id: 'lures', title: 'Приманки', description: 'Штучні приманки для спінінга', icon: '18_tackle.webp' },
      { id: 'groundbaits', title: 'Прикормки', description: 'Суміші для підгодовування', icon: '17_groundbait.webp' },
      { id: 'flavorings', title: 'Ароматизатори', description: 'Діпи та добавки до наживки', icon: '16_bait.webp' },
    ],
  },
  {
    id: 'equipment',
    title: 'Пошукове спорядження',
    subtitle: 'Металошукач і пошуковий магніт',
    image: asset('assets/backpack-photo.svg'),
    icon: '22_metal_detector.webp',
    subcategories: [
      { id: 'gear', title: 'Металошукач і магніт', description: 'Два окремі пошукові інструменти', icon: '22_metal_detector.webp' },
    ],
  },
  {
    id: 'consumables',
    title: 'Витратні товари',
    subtitle: 'Корисні непродовольчі предмети для мандрівок',
    image: asset('assets/backpack-stalker.svg'),
    icon: '06_storage.webp',
    subcategories: [
      { id: 'supplies', title: 'Витратники', description: 'Предмети, які використовуються під час гри', icon: '06_storage.webp' },
    ],
  },
];

type StoreItem = {
  id: string;
  name: string;
  price: number;
  detail: string;
  owned: boolean;
  currency?: 'gold' | 'amber';
  icon?: string;
  buy: () => void;
};

export const UniversalStore: React.FC<UniversalStoreProps> = ({
  gameState, onClose, onBuyRod, onBuyReel, onBuyLine, onBuyFloat, onBuyFeeder, onBuyHook, onBuySinker, onBuyBottomRig,
  onBuyGear, onBuyPremiumGear, onBuyBait, onBuyFlavoring, onBuyGroundbait, onBuyConsumable,
}) => {
  const [storeOpen, setStoreOpen] = useState(false);
  const [category, setCategory] = useState<StoreCategory | null>(null);
  const [subcategory, setSubcategory] = useState<StoreSubcategory | null>(null);
  const activeCategory = CATEGORIES.find((item) => item.id === category);
  const activeSubcategory = activeCategory?.subcategories.find((item) => item.id === subcategory);

  const rows: StoreItem[] = (() => {
    if (!subcategory) return [];
    if (subcategory === 'rods') {
      return [...RODS]
        .sort((a, b) => a.testMinG - b.testMinG || a.testMaxG - b.testMaxG)
        .map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          detail: `Тест ${item.testRangeLabel} · ${item.typeLabel} · ${item.lengthM} м · до ${item.maxLoadKg} кг · закид +${item.castBonusM} м`,
          owned: gameState.ownedRodIds.includes(item.id) || gameState.equippedRodId === item.id,
          buy: () => onBuyRod(item.id),
          icon: item.type === 'spinning' ? '11_spinning_rod.webp' : item.type === 'feeder' ? '13_feeder_rod.webp' : '12_float_rod.webp',
        }));
    }
    if (subcategory === 'reels') return REELS
      
      .map((item) => ({ id: item.id, name: item.name, price: item.price, detail: 'Котушка', owned: gameState.ownedReelIds.includes(item.id), buy: () => onBuyReel(item.id) }));
    if (subcategory === 'lines') return LINES
      .filter((item) => ['line_mono_4', 'line_medium', 'line_kevlar_40'].includes(item.id))
      .map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        detail: item.id === 'line_mono_4'
          ? `Клас до 5 кг · фактичний розрив ${item.maxTensionKg} кг`
          : item.id === 'line_medium'
            ? `Клас 5–50 кг · фактичний розрив ${item.maxTensionKg} кг`
            : `Клас 50+ кг · фактичний розрив ${item.maxTensionKg} кг`,
        owned: gameState.ownedLineIds.includes(item.id),
        buy: () => onBuyLine(item.id),
      }));
    if (subcategory === 'floats') return FLOATS
      
      .map((item) => ({ id: item.id, name: item.name, price: item.price, detail: 'Поплавок', owned: gameState.ownedFloatIds.includes(item.id), buy: () => onBuyFloat(item.id) }));
    if (subcategory === 'feeder') return FEEDERS
      .filter((item) => item.id === 'feeder_spring' || item.id === 'feeder_mesh')
      .map((item) => ({ id: item.id, name: item.name, price: item.price, detail: 'Годівниця', owned: gameState.ownedFeederIds.includes(item.id) || gameState.equippedFeederId === item.id, buy: () => onBuyFeeder(item.id) }));
    if (subcategory === 'hooks') return HOOKS
      .map((item) => ({ id: item.id, name: item.name, price: item.price, detail: 'Гачок', owned: gameState.ownedHookIds.includes(item.id), buy: () => onBuyHook(item.id) }));
    if (subcategory === 'sinkers') return SINKERS
      .map((item) => ({ id: item.id, name: item.name, price: item.price, detail: 'Грузило', owned: gameState.ownedSinkerIds.includes(item.id), buy: () => onBuySinker(item.id) }));
    if (subcategory === 'baits') return BAITS
      .filter((item) => item.category !== 'lure')
      .map((item) => ({ id: item.id, name: item.name, price: item.pricePerPack, detail: 'Упаковка · ' + item.packSize + ' шт. · у рюкзаку: ' + (gameState.baitInventory[item.id] ?? 0), owned: false, buy: () => onBuyBait(item.id) }));
    if (subcategory === 'lures') return BAITS
      .filter((item) => item.category === 'lure')
      .map((item) => ({ id: item.id, name: item.name, price: item.pricePerPack, detail: 'Штучна приманка · ' + item.packSize + ' шт. · у рюкзаку: ' + (gameState.baitInventory[item.id] ?? 0), owned: false, buy: () => onBuyBait(item.id) }));
    if (subcategory === 'flavorings') return FLAVORINGS
      .filter((item) => item.pricePerPack > 0)
      .map((item) => ({ id: item.id, name: item.name, price: item.pricePerPack, detail: 'Ароматизатор · ' + item.packSize + ' доз', owned: false, buy: () => onBuyFlavoring(item.id) }));
    if (subcategory === 'groundbaits') return GROUNDBAITS
      .map((item) => ({ id: item.id, name: item.name, price: item.pricePerPack, detail: 'Прикормка · ' + item.packSize + ' пачки · у запасі: ' + (gameState.groundbaitInventory[item.id] ?? 0), owned: false, buy: () => onBuyGroundbait(item.id) }));
    if (subcategory === 'gear') return GEAR_ITEMS.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.goldPrice ? item.goldPrice : item.amberPrice ? item.amberPrice : item.price,
      currency: item.goldPrice ? 'gold' as const : item.amberPrice ? 'amber' as const : undefined,
      detail: item.goldPrice ? 'Особливе спорядження · золоті монети' : item.amberPrice ? 'Особливе спорядження · бурштинова валюта' : 'Пошукове спорядження',
      owned: gameState.ownedGearIds.includes(item.id),
      buy: () => item.goldPrice || item.amberPrice ? onBuyPremiumGear(item.id) : onBuyGear(item.id),
    }));
    return LOOT_ITEMS
      .filter((item) => item.category === 'consumable' && !!item.buyPrice)
      .map((item) => ({ id: item.id, name: item.name, price: item.buyPrice ?? 0, detail: 'Витратний предмет', owned: false, buy: () => onBuyConsumable(item.id) }));
  })();

  const goToCategories = () => {
    setCategory(null);
    setSubcategory(null);
  };
  const goToSubcategories = () => setSubcategory(null);

  return (
    <section className="universal-store-screen absolute inset-0 z-40 flex items-center justify-center bg-transparent p-3 text-white" aria-label="Універсальний магазин — купівля товарів">
      {!storeOpen ? (
        <>
        <button type="button" onClick={onClose} aria-label="Повернутися до міста" className="absolute right-3 top-[max(12px,env(safe-area-inset-top))] z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-amber-100/35 bg-black/65 text-amber-50 shadow-lg backdrop-blur-sm"><X className="h-5 w-5" /></button>
        <button type="button" onClick={() => setStoreOpen(true)} className="relative z-10 rounded-2xl border border-amber-200/45 bg-[#211a10]/95 px-8 py-5 text-base font-black text-amber-100 shadow-2xl backdrop-blur-md">
          <span className="block text-[10px] font-bold tracking-[.2em] text-amber-200/65">УНІВЕРСАЛЬНИЙ МАГАЗИН</span>
          <span className="mt-1 block">КУПИТИ ТОВАРИ</span>
        </button>
        </>
      ) : (
      <div className="relative z-10 flex max-h-[min(84dvh,760px)] w-[min(94vw,560px)] flex-col overflow-hidden rounded-2xl border border-amber-200/35 bg-[#17140f]/95 text-white shadow-[0_18px_60px_rgba(0,0,0,.72)] backdrop-blur-xl">
      <header className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-amber-200/20 bg-black/45 px-3 py-3 shadow-lg backdrop-blur-md">
        <div className="min-w-0">
          <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/75">РОКИТНЕ · ПОЛІССЯ</p>
          <h2 className="text-base font-black text-amber-50">Універсальний магазин</h2>
          <p className="dp-explanatory-copy text-[10px] text-white/55">Тільки купівля товарів</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="flex items-center gap-1 rounded-lg border border-amber-200/20 bg-black/35 px-2.5 py-2 text-xs font-black text-amber-100"><Coins className="h-3.5 w-3.5" />₴ {gameState.credits.toLocaleString('uk-UA')}</span>
          <button type="button" onClick={onClose} aria-label="Закрити магазин" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-black/40"><X className="h-5 w-5" /></button>
        </div>
      </header>

      {!category ? (
        <div className="relative z-10 mx-auto grid min-h-0 w-full flex-1 grid-cols-2 content-start gap-2 overflow-y-auto p-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          {CATEGORIES.map((item) => (
            <button key={item.id} type="button" onClick={() => setCategory(item.id)} className="group relative min-h-[118px] overflow-hidden rounded-xl border border-amber-100/25 bg-[#17150f] text-left shadow-[0_8px_24px_rgba(0,0,0,.5)]">
              <img src={item.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/5" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <img src={asset(`icons/game/${item.icon}`)} alt="" aria-hidden="true" className="absolute right-3 top-3 h-12 w-12 rounded-lg object-cover shadow-lg" loading="lazy" />
                <h3 className="text-sm font-black leading-tight text-amber-50">{item.title}</h3>
                <p className="dp-explanatory-copy mt-1 text-[10px] leading-snug text-white/75">{item.subtitle}</p>
                <span className="mt-2 inline-block rounded-md border border-amber-100/30 bg-black/40 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-amber-100">Відкрити категорії →</span>
              </div>
            </button>
          ))}
        </div>
      ) : !subcategory ? (
        <div className="relative z-10 mx-auto min-h-0 w-full flex-1 overflow-y-auto p-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          <button type="button" onClick={goToCategories} className="mb-3 flex items-center gap-2 rounded-lg border border-amber-100/20 bg-white/5 px-3 py-2 text-xs font-bold text-amber-100"><ArrowLeft className="h-4 w-4" /> Усі розділи магазину</button>
          <h3 className="mb-3 text-sm font-black text-amber-100">{activeCategory?.title}</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeCategory?.subcategories.map((item) => (
              <button key={item.id} type="button" onClick={() => setSubcategory(item.id)} className="rounded-xl border border-amber-100/20 bg-white/[.055] p-4 text-left shadow-lg">
                <span className="flex items-center gap-3"><img src={asset(`icons/game/${item.icon}`)} alt="" aria-hidden="true" className="h-10 w-10 shrink-0 rounded-md object-cover" loading="lazy" /><span className="block text-sm font-black text-white">{item.title}</span></span>
                <span className="dp-explanatory-copy mt-1 block text-[11px] text-white/55">{item.description}</span>
                <span className="mt-3 inline-block text-[10px] font-black uppercase tracking-wider text-amber-200">Відкрити каталог →</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative z-10 mx-auto min-h-0 w-full flex-1 overflow-y-auto p-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          <button type="button" onClick={goToSubcategories} className="mb-3 flex items-center gap-2 rounded-lg border border-amber-100/20 bg-white/5 px-3 py-2 text-xs font-bold text-amber-100"><ArrowLeft className="h-4 w-4" /> {activeCategory?.title}</button>
          <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-black text-amber-100">{activeSubcategory?.title}</h3><span className="text-[10px] text-white/50">{rows.length} товарів</span></div>
          <div className="space-y-2">
            {rows.map((item) => {
              const insufficient = item.currency === 'gold'
                ? (gameState.goldCoins ?? 0) < item.price
                : item.currency === 'amber'
                  ? (gameState.amberShards ?? 0) < item.price
                  : gameState.credits < item.price;
              return (
                <article key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.055] p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {item.icon && <img src={`${import.meta.env.BASE_URL}icons/game/${item.icon}`} alt="" aria-hidden="true" className="h-12 w-12 shrink-0 rounded-lg object-cover" loading="lazy" />}
                    <div className="min-w-0">
                    <h4 className="truncate text-xs font-black text-white">{item.name}</h4>
                    <p className="dp-explanatory-copy mt-1 text-[10px] text-white/55">{item.detail}</p>
                    <p className="mt-1 text-xs font-black text-amber-200">{item.currency === 'gold' ? 'Золото' : item.currency === 'amber' ? 'Бурштин' : '₴'} {item.price.toLocaleString('uk-UA')}</p>
                    </div>
                  </div>
                  <button type="button" disabled={item.owned || insufficient} onClick={item.buy} className="shrink-0 rounded-lg bg-amber-400 px-3 py-2 text-[10px] font-black text-[#171108] disabled:bg-white/10 disabled:text-white/40">
                    {item.owned ? 'Уже є' : insufficient ? 'Не вистачає' : 'Купити'}
                  </button>
                </article>
              );
            })}
            {!rows.length && <p className="rounded-xl border border-white/10 bg-white/5 p-4 text-center text-xs text-white/60">У цій категорії поки немає товарів.</p>}
          </div>
        </div>
      )}
      </div>
      )}
    </section>
  );
};
