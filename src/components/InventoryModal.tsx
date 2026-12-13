import React, { useMemo, useState } from 'react';
import { Check, Package, Sparkles, X, Share2, ShieldCheck, ScanSearch, Fish, Gem, Search, Anchor, Map, PackageOpen, Wrench, Utensils, FlaskConical } from 'lucide-react';
import {
  ACCESSORIES,
  BAITS,
  BOTTOM_RIGS,
  FEEDERS,
  FISH_MAP,
  FLAVORINGS,
  FLOATS,
  GEAR_ITEMS,
  GEAR_MAP,
  GROUNDBAITS,
  HOOKS,
  KEEPNET_UPGRADES,
  LINES,
  LOOT_ITEMS,
  LOOT_MAP,
  REELS,
  RODS,
  SINKERS,
} from '../game/data';
import { SaveState } from '../game/types';
import { FishIllustration } from './FishIllustration';
import { ItemIllustration } from './ItemIllustration';
import { CatalogPhoto } from './CatalogPhoto';
import { detectorPhotoSearch } from '../game/detectorPhotoSearch';
import { AMBER_FRACTION_LABELS } from '../game/amberEconomy';

export type InventoryTabId =
  | 'equipment'
  | 'rods'
  | 'reels'
  | 'lines'
  | 'floats'
  | 'hooks'
  | 'sinkers'
  | 'rigs'
  | 'baits'
  | 'lures'
  | 'fish'
  | 'wildlife'
  | 'gear'
  | 'amber'
  | 'amber-products'
  | 'finds'
  | 'artifacts'
  | 'misc'
  | 'valuable';

interface InventoryModalProps {
  gameState: SaveState;
  initialTab?: InventoryTabId;
  inFishing?: boolean;
  onEquipRod: (rodId: string) => void;
  onEquipReel: (reelId: string) => void;
  onEquipLine: (lineId: string) => void;
  onEquipFloat: (floatId: string) => void;
  onEquipHook: (hookId: string) => void;
  onEquipSinker: (sinkerId: string) => void;
  onEquipFeeder: (feederId: string) => void;
  onEquipBottomRig: (rigId: string) => void;
  onToggleAccessory: (accId: string) => void;
  onToggleGearItem: (gearId: string) => void;
  onEquipBait: (baitId: string) => void;
  onSelectFlavoring: (flavId: string) => void;
  onUseConsumable: (itemId: string) => void;
  onClose: () => void;
}

const TABS: { id: InventoryTabId; label: string }[] = [
  { id: 'equipment', label: 'Мій комплект' },
  { id: 'rods', label: 'Вудки' },
  { id: 'reels', label: 'Котушки' },
  { id: 'lines', label: 'Волосінь' },
  { id: 'floats', label: 'Поплавки' },
  { id: 'hooks', label: 'Гачки' },
  { id: 'sinkers', label: 'Грузила' },
  { id: 'rigs', label: 'Донки, фідери й аксесуари' },
  { id: 'baits', label: 'Наживки' },
  { id: 'lures', label: 'Приманки' },
  { id: 'fish', label: 'Риба' },
  { id: 'wildlife', label: 'Раки та живність' },
  { id: 'gear', label: 'Металошукач і магніт' },
  { id: 'amber', label: 'Бурштин' },
  { id: 'finds', label: 'Знахідки з водойм' },
  { id: 'artifacts', label: 'Аномальні артефакти' },
  { id: 'misc', label: 'Різне' },
  { id: 'valuable', label: 'Карти й особливі речі' },
  { id: 'amber-products', label: 'Готові бурштинові вироби' },
];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  gameState,
  initialTab = 'equipment',
  inFishing = false,
  onEquipRod,
  onEquipReel,
  onEquipLine,
  onEquipFloat,
  onEquipHook,
  onEquipSinker,
  onEquipFeeder,
  onEquipBottomRig,
  onToggleAccessory,
  onToggleGearItem,
  onEquipBait,
  onSelectFlavoring,
  onUseConsumable,
  onClose,
}) => {
  const [tab, setTab] = useState<InventoryTabId>(initialTab);
  const [findsFilter, setFindsFilter] = useState<'all' | 'scrap' | 'coins' | 'jewelry' | 'relics'>('all');
  const [gearFilter, setGearFilter] = useState<'all' | 'detector' | 'magnet'>('all');

  const amberPieces = gameState.amberRawFinds ?? [];
  const amberWeightTotal = amberPieces.reduce((sum, piece) => sum + (Number(piece.weightG) || 0), 0);
  const amberProducts = gameState.amberProducts ?? [];
  const detectorTools = GEAR_ITEMS.filter((g) => gameState.ownedGearIds.includes(g.id) && (g.id === 'gear_metal_detector' || g.id === 'gear_magnet_fishing'));
  const visibleDetectorTools = detectorTools.filter((g) => gearFilter === 'all' || (gearFilter === 'detector' ? g.id === 'gear_metal_detector' : g.id === 'gear_magnet_fishing'));
  const keepnetDef = KEEPNET_UPGRADES[gameState.keepnetLevel - 1] ?? KEEPNET_UPGRADES[0];
  const consumables = LOOT_ITEMS.filter((i) => i.category === 'consumable');
  const miscConsumables = consumables.filter((i) => i.id !== 'mdx_treasure_map');
  const valuableItems = consumables.filter((i) => i.id === 'mdx_treasure_map');
  const otherGearItems = GEAR_ITEMS.filter((g) => gameState.ownedGearIds.includes(g.id) && g.id !== 'gear_metal_detector' && g.id !== 'gear_magnet_fishing');
  const equippedGearItems = GEAR_ITEMS.filter((g) => gameState.ownedGearIds.includes(g.id) && gameState.equippedGearIds.includes(g.id));
  const equippedAccessories = ACCESSORIES.filter((item) => gameState.ownedAccessoryIds.includes(item.id) && gameState.equippedAccessoryIds.includes(item.id));

  const keepnetBonusKg = useMemo(
    () =>
      gameState.equippedGearIds.reduce(
        (sum, id) => sum + (GEAR_MAP[id]?.keepnetBonusKg ?? 0),
        0
      ),
    [gameState.equippedGearIds]
  );
  const totalKeepnetCap = (keepnetDef.capacityKg ?? 15) + keepnetBonusKg;
  const keepnetWeight = useMemo(
    () => gameState.keepnet.reduce((s, f) => s + f.weightKg, 0),
    [gameState.keepnet]
  );

  const fishInKeepnet = useMemo(
    () =>
      gameState.keepnet.filter((f) => {
        const sp = FISH_MAP[f.speciesId];
        const kind = f.faunaKind ?? sp?.faunaKind ?? (f.isMutant ? 'mutant' : 'fish');
        return kind === 'fish' || kind === 'mutant';
      }),
    [gameState.keepnet]
  );

  const wildlifeInKeepnet = useMemo(
    () =>
      gameState.keepnet.filter((f) => {
        const sp = FISH_MAP[f.speciesId];
        const kind = f.faunaKind ?? sp?.faunaKind ?? 'fish';
        return (
          kind === 'crayfish' ||
          kind === 'beetle' ||
          kind === 'insect' ||
          kind === 'wildlife'
        );
      }),
    [gameState.keepnet]
  );

  const relicsLoot = useMemo(
    () =>
      gameState.foundLoot.filter((e) => LOOT_MAP[e.itemId]?.category === 'relic'),
    [gameState.foundLoot]
  );
  const artifactsLoot = useMemo(
    () =>
      gameState.foundLoot.filter((e) => LOOT_MAP[e.itemId]?.category === 'artifact'),
    [gameState.foundLoot]
  );
  const filteredRelicsLoot = useMemo(
    () => findsFilter === 'all' ? relicsLoot : relicsLoot.filter((entry) => (LOOT_MAP[entry.itemId]?.marketGroup ?? 'relics') === findsFilter),
    [relicsLoot, findsFilter]
  );

  const durText = (id: string) => {
    const val = Math.round(gameState.itemDurability[id] ?? 100);
    return `${val}%`;
  };
  const durColor = (id: string) => {
    const val = gameState.itemDurability[id] ?? 100;
    if (val <= 20) return 'text-rose-400';
    if (val <= 55) return 'text-amber-300';
    return 'text-emerald-300';
  };

  const equipmentSlots: { label: string; name: string; tab: InventoryTabId; detail?: string }[] = [
    { label: 'Вудка', name: RODS.find((x) => x.id === gameState.equippedRodId)?.name ?? 'Не встановлено', tab: 'rods' },
    { label: 'Котушка', name: REELS.find((x) => x.id === gameState.equippedReelId)?.name ?? 'Не встановлено', tab: 'reels' },
    { label: 'Волосінь', name: LINES.find((x) => x.id === gameState.equippedLineId)?.name ?? 'Не встановлено', tab: 'lines' },
    { label: 'Поплавок', name: FLOATS.find((x) => x.id === gameState.equippedFloatId)?.name ?? 'Не встановлено', tab: 'floats' },
    { label: 'Гачок', name: HOOKS.find((x) => x.id === gameState.equippedHookId)?.name ?? 'Не встановлено', tab: 'hooks' },
    { label: 'Грузило', name: SINKERS.find((x) => x.id === gameState.equippedSinkerId)?.name ?? 'Не встановлено', tab: 'sinkers' },
    { label: 'Монтаж', name: BOTTOM_RIGS.find((x) => x.id === gameState.equippedBottomRigId)?.name ?? 'Не встановлено', tab: 'rigs' },
    { label: 'Годівниця', name: FEEDERS.find((x) => x.id === gameState.equippedFeederId)?.name ?? 'Не встановлено', tab: 'rigs' },
    { label: 'Наживка', name: BAITS.find((x) => x.id === gameState.equippedBaitId)?.name ?? 'Не встановлено', tab: 'baits' },
    { label: 'Ароматизатор', name: FLAVORINGS.find((x) => x.id === gameState.equippedFlavoringId)?.name ?? 'Без ароматизатора', tab: 'baits' },
  ];

  const countBadge = (id: InventoryTabId) => {
    switch (id) {
      case 'equipment':
        return [gameState.equippedRodId, gameState.equippedReelId, gameState.equippedLineId, gameState.equippedFloatId, gameState.equippedHookId, gameState.equippedSinkerId, gameState.equippedFeederId, gameState.equippedBaitId, gameState.equippedFlavoringId !== 'flav_none' ? gameState.equippedFlavoringId : '', gameState.equippedBottomRigId !== 'brig_none' ? gameState.equippedBottomRigId : ''].filter(Boolean).length + gameState.equippedGearIds.length + gameState.equippedAccessoryIds.length;
      case 'rods':
        return gameState.ownedRodIds.length;
      case 'reels':
        return gameState.ownedReelIds.length;
      case 'lines':
        return gameState.ownedLineIds.length;
      case 'floats':
        return gameState.ownedFloatIds.length;
      case 'hooks':
        return gameState.ownedHookIds.length;
      case 'sinkers':
        return gameState.ownedSinkerIds.length;
      case 'rigs':
        return gameState.ownedBottomRigIds.filter((x) => x !== 'brig_none').length + gameState.ownedFeederIds.length + gameState.ownedAccessoryIds.length;
      case 'baits':
        return Object.values(gameState.baitInventory).reduce((sum, qty) => sum + qty, 0) + Object.values(gameState.flavoringInventory).reduce((sum, qty) => sum + qty, 0) + Object.values(gameState.groundbaitInventory).reduce((sum, qty) => sum + qty, 0);
      case 'lures':
        return BAITS.filter((bait) => bait.category === 'lure').reduce((sum, bait) => sum + (gameState.baitInventory[bait.id] ?? 0), 0);
      case 'fish':
        return fishInKeepnet.length;
      case 'wildlife':
        return wildlifeInKeepnet.length;
      case 'gear':
        return gameState.ownedGearIds.filter((id) => id === 'gear_metal_detector' || id === 'gear_magnet_fishing').length;
      case 'amber':
        return amberPieces.length;
      case 'amber-products':
        return amberProducts.length;
      case 'misc':
        return otherGearItems.length + miscConsumables.reduce((sum, item) => sum + (gameState.consumableInventory[item.id] ?? 0), 0);
      case 'valuable':
        return valuableItems.reduce((sum, item) => sum + (gameState.consumableInventory[item.id] ?? 0), 0);
      case 'finds':
        return relicsLoot.length;
      case 'artifacts':
        return artifactsLoot.length;
      default:
        return null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#040706]/88"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[94dvh] panel-window inventory-modal-window rounded-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={`${import.meta.env.BASE_URL}assets/backpack-photo.svg`}
                alt="Польовий рюкзак сталкера"
                className="inventory-backpack-mark h-16 w-12 shrink-0 rounded-lg border border-[#b6a778]/50 bg-[#07100c] object-cover shadow-lg"
              />
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-black text-slate-100">ПОЛЬОВИЙ РЮКЗАК</h2>
                <p className="inventory-header-kicker mt-1 text-[9px] uppercase tracking-[0.18em]">СПОРЯДЖЕННЯ · ЗАПАСИ · ЗНАХІДКИ</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {keepnetDef.name} · Кредити {gameState.credits} · Бурштин {amberPieces.length} шт. · {amberWeightTotal.toFixed(1)} г
              {keepnetBonusKg > 0 ? ` (+${keepnetBonusKg} кг спорядження)` : ''} ·{' '}
              <span className="font-mono-num text-amber-300">
                {keepnetWeight.toFixed(1)}/{totalKeepnetCap} кг
              </span>{' '}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile btn-field min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl cursor-pointer"
            aria-label="Закрити інвентар"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Основні категорії рюкзака */}
        <div className="inventory-category-grid grid grid-cols-2 sm:grid-cols-4 gap-2 px-3 sm:px-4 py-3 shrink-0">
          {([
            { id: 'equipment', label: 'Екіпірування', icon: ShieldCheck, tabs: ['equipment'] },
            { id: 'detector', label: 'Металопошук', icon: ScanSearch, tabs: ['gear'] },
            { id: 'fishing', label: 'Рибалка', icon: Fish, tabs: ['rods', 'reels', 'lines', 'floats', 'hooks', 'sinkers', 'rigs', 'baits', 'lures'] },
            { id: 'amber', label: 'Бурштин', icon: Gem, tabs: ['amber', 'amber-products'] },
            { id: 'finds', label: 'Знахідки', icon: Search, tabs: ['finds', 'artifacts'] },
            { id: 'catch', label: 'Улов', icon: Anchor, tabs: ['fish', 'wildlife'] },
            { id: 'misc', label: 'Різне', icon: PackageOpen, tabs: ['misc', 'valuable'] },
          ] as const).map((group) => {
            const active = (group.tabs as readonly string[]).includes(tab);
            const total = group.tabs.reduce((sum, id) => sum + (countBadge(id as InventoryTabId) ?? 0), 0);
            const Icon = group.icon;
            return (
              <button key={group.id} type="button" onClick={() => setTab(group.tabs[0] as InventoryTabId)} aria-pressed={active}
                className={`inventory-category-tile flex min-h-[62px] items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer ${active ? 'is-active' : ''}`}>
                <span className="inventory-category-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] sm:text-xs font-black leading-tight">{group.label}</span>
                  <span className="mt-1 block text-[9px] font-mono-num opacity-70">{total} предметів</span>
                </span>
                <span className="inventory-category-arrow text-xs opacity-45">›</span>
              </button>
            );
          })}
        </div>

        {/* Підкатегорії вибраного розділу */}
        <div className="inventory-subcategory-rail flex items-center gap-2 px-3 sm:px-4 py-2 overflow-x-auto custom-scroll shrink-0">
          {TABS.filter((item) => {
            const groups: Record<string, string[]> = {
              equipment: ['equipment'], detector: ['gear'],
              fishing: ['rods', 'reels', 'lines', 'floats', 'hooks', 'sinkers', 'rigs', 'baits', 'lures'],
              amber: ['amber', 'amber-products'], finds: ['finds', 'artifacts'],
              catch: ['fish', 'wildlife'], misc: ['misc', 'valuable'],
            };
            const activeGroup = Object.keys(groups).find((groupId) => groups[groupId].includes(tab));
            return activeGroup ? groups[activeGroup].includes(item.id) : false;
          }).map((item) => {
            const active = tab === item.id;
            const cnt = countBadge(item.id);
            const Icon = item.id === 'equipment' ? ShieldCheck : item.id === 'gear' ? ScanSearch : item.id === 'amber' || item.id === 'amber-products' ? Gem : item.id === 'finds' ? Search : item.id === 'artifacts' ? Sparkles : item.id === 'fish' || item.id === 'wildlife' ? Fish : item.id === 'valuable' ? Map : item.id === 'misc' ? FlaskConical : item.id === 'baits' || item.id === 'lures' ? Utensils : item.id === 'rods' ? Anchor : Wrench;
            return (
              <button key={item.id} type="button" onClick={() => setTab(item.id)} aria-pressed={active}
                className={`inventory-subcategory-chip min-h-[39px] inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[10px] font-black whitespace-nowrap shrink-0 transition-all cursor-pointer ${active ? 'is-active' : ''}`}>
                <Icon className="h-3.5 w-3.5" />
                <span>{item.id === 'amber-products' ? 'Вироби' : item.label}</span>
                {cnt !== null && <span className="font-mono-num opacity-70">({cnt})</span>}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="inventory-content flex-1 overflow-y-auto custom-scroll p-3 sm:p-5 space-y-5">
          {tab === 'equipment' && (
            <section className="space-y-5">
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/25 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">Поточний комплект</div>
                    <div className="mt-1 text-sm font-semibold text-slate-100">Усе встановлене спорядження в одному місці</div>
                  </div>
                  <span className="rounded-lg bg-black/30 px-3 py-1.5 text-[11px] font-semibold text-emerald-200">
                    {gameState.equippedGearIds.length + gameState.equippedAccessoryIds.length} активних предметів
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {equipmentSlots.map((slot) => (
                    <button key={slot.label} type="button" onClick={() => setTab(slot.tab)}
                      className="flex min-h-[68px] items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#07100c] px-3 py-2.5 text-left hover:border-emerald-400/45">
                      <span className="min-w-0">
                        <span className="block text-[10px] uppercase tracking-wide text-slate-400">{slot.label}</span>
                        <span className="mt-0.5 block truncate text-xs font-semibold text-slate-100">{slot.name}</span>
                      </span>
                      <span className="shrink-0 rounded-md border border-white/10 px-2 py-1 text-[10px] font-bold text-emerald-300">ЗМІНИТИ</span>
                    </button>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-emerald-400/20 bg-[#06100b] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-emerald-200">НАДІТЕ СПОРЯДЖЕННЯ</h3>
                    <span className="text-[10px] text-slate-400">{equippedGearItems.length + equippedAccessories.length} активних</span>
                  </div>
                  {equippedGearItems.length === 0 && equippedAccessories.length === 0 ? (
                    <p className="text-xs text-slate-400">Наразі немає додаткового спорядження на персонажі.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {equippedGearItems.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/25 p-2.5">
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-slate-100">{item.name}</div>
                            <div className="text-[10px] text-emerald-300">НАДІТО · Стан {durText(item.id)}</div>
                          </div>
                          <button type="button" onClick={() => onToggleGearItem(item.id)} className="min-h-9 shrink-0 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 text-[10px] font-bold text-rose-200">ЗНЯТИ</button>
                        </div>
                      ))}
                      {equippedAccessories.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/25 p-2.5">
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-slate-100">{item.name}</div>
                            <div className="text-[10px] text-emerald-300">НАДІТО · Аксесуар</div>
                          </div>
                          <button type="button" onClick={() => onToggleAccessory(item.id)} className="min-h-9 shrink-0 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 text-[10px] font-bold text-rose-200">ЗНЯТИ</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <p className="mt-3 text-[10px] text-slate-400">Натисни «Змінити», щоб відкрити потрібну категорію та вибрати інший предмет із наявних.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-white/10 bg-[#070d0a] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-100">Аксесуари та захист</h3>
                    <button type="button" onClick={() => setTab('rigs')} className="text-[11px] font-bold text-sky-300">АКСЕСУАРИ →</button>
                  </div>
                  {ACCESSORIES.filter((a) => gameState.ownedAccessoryIds.includes(a.id)).length === 0 ? (
                    <p className="text-xs text-slate-400">Аксесуарів поки немає. Вони продаються у майстра Олега.</p>
                  ) : ACCESSORIES.filter((a) => gameState.ownedAccessoryIds.includes(a.id)).map((a) => {
                    const active = gameState.equippedAccessoryIds.includes(a.id);
                    return (
                      <div key={a.id} className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/20 p-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-100">{a.name}</div>
                          <div className="mt-0.5 text-[10px] text-slate-400">{a.description}</div>
                        </div>
                        <button type="button" onClick={() => onToggleAccessory(a.id)}
                          className={`min-h-9 shrink-0 rounded-lg px-3 text-[10px] font-bold ${active ? 'bg-sky-400/20 text-sky-200 border border-sky-400/40' : 'bg-white/5 text-slate-300 border border-white/10'}`}>
                          {active ? 'ЗНЯТИ' : 'ОСНАСТИТИ'}
                        </button>
                      </div>
                    );
                  })}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="rounded-lg border border-white/10 bg-black/20 p-2.5">
                      <div className="text-[10px] text-slate-400">Садок</div>
                      <div className="mt-1 text-xs font-semibold text-slate-100">{keepnetDef.name}</div>
                      <div className="text-[10px] text-amber-300">{totalKeepnetCap} кг місткість</div>
                    </div>
                    
                  </div>
                </div>
              </div>
            </section>
          )}

          {tab === 'rods' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Ваші вудки та спінінги ({gameState.ownedRodIds.length}/{RODS.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RODS.filter((r) => gameState.ownedRodIds.includes(r.id)).map((r) => {
                  const active = gameState.equippedRodId === r.id;
                  const broken = (gameState.itemDurability[r.id] ?? 100) <= 0;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onEquipRod(r.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-400/60'
                          : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                      }`}
                    >

                      <CatalogPhoto query={`fishing rod ${r.name}`} fallbackQueries={['fishing rod']} alt={r.name} className="w-full h-20 rounded-lg mb-2" />                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100">{r.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`font-mono-num text-xs font-bold ${durColor(r.id)}`}>
                            {broken ? 'ЗЛАМАНА!' : `Стан ${durText(r.id)}`}
                          </span>
                          {active && <Check className="w-4 h-4 text-emerald-400" />}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num mt-1">
                        {r.typeLabel} · {r.lengthM} м · {r.weightG} г · Тест {r.testRangeLabel}
                      </div>
                      <div className="text-[11px] text-amber-300 font-mono-num mt-0.5">
                        Навантаження до {r.maxLoadKg} кг · +{r.castBonusM} м закид
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'reels' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Ваші котушки ({gameState.ownedReelIds.length}/{REELS.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {REELS.filter((r) => gameState.ownedReelIds.includes(r.id)).map((r) => {
                  const active = gameState.equippedReelId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onEquipReel(r.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-400/60'
                          : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                      }`}
                    >

                      <CatalogPhoto query={`fishing reel ${r.name}`} fallbackQueries={['fishing reel']} alt={r.name} className="w-full h-20 rounded-lg mb-2" />                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100">{r.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`font-mono-num text-xs font-bold ${durColor(r.id)}`}>
                            {durText(r.id)}
                          </span>
                          {active && <Check className="w-4 h-4 text-emerald-400" />}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num mt-1">
                        Фрикціон {r.dragPowerKg} кг · Швидк. ×{r.retrieveSpeed} · Шпуля {r.lineCapacityM} м · {r.gearRatio}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'lines' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Волосінь, флюорокарбон і плетений шнур ({gameState.ownedLineIds.length}/{LINES.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LINES.filter((l) => gameState.ownedLineIds.includes(l.id)).map((l) => {
                  const active = gameState.equippedLineId === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onEquipLine(l.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-400/60'
                          : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                      }`}
                    >

                      <CatalogPhoto query={`fishing line spool ${l.name}`} fallbackQueries={['fishing line spool']} alt={l.name} className="w-full h-20 rounded-lg mb-2" />                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-100">{l.name}</span>
                        {active && <Check className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num mt-1">
                        Товщина {l.thicknessMm} мм · Довж. {l.lengthM} м · Розрив до {l.maxTensionKg} кг
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'floats' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Поплавки ({gameState.ownedFloatIds.length}/{FLOATS.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FLOATS.filter((f) => gameState.ownedFloatIds.includes(f.id)).map((f) => {
                  const active = gameState.equippedFloatId === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onEquipFloat(f.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-400/60'
                          : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                      }`}
                    >

                      <CatalogPhoto query={`fishing float ${f.name}`} fallbackQueries={['fishing float']} alt={f.name} className="w-full h-20 rounded-lg mb-2" />                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                            style={{ backgroundColor: f.tipHex }}
                          />
                          <span className="text-sm font-semibold text-slate-100 truncate">
                            {f.name}
                          </span>
                        </div>
                        {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Чутливість ×{f.biteSensitivityBonus} · Стійкість на течії ×{f.currentStability}
                        {f.nightGlow ? ' · Нічне світіння' : ''}
                        {f.electronic ? ' · Електронний сигнал' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'hooks' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Гачки ({gameState.ownedHookIds.length}/{HOOKS.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {HOOKS.filter((h) => gameState.ownedHookIds.includes(h.id)).map((h) => {
                  const active = gameState.equippedHookId === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onEquipHook(h.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-400/60'
                          : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                      }`}
                    >

                      <CatalogPhoto query={`fishing hook ${h.name}`} fallbackQueries={['fishing hook']} alt={h.name} className="w-full h-20 rounded-lg mb-2" />                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-100">{h.name}</span>
                        {active && <Check className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Кльов ×{h.biteRateBonus} · Утримання +{Math.round(h.hookRetentionBonus * 100)}% · Ризик зачепу ×{h.snagRiskMod}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'sinkers' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Грузила ({gameState.ownedSinkerIds.length}/{SINKERS.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SINKERS.filter((s) => gameState.ownedSinkerIds.includes(s.id)).map((s) => {
                  const active = gameState.equippedSinkerId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onEquipSinker(s.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-400/60'
                          : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                      }`}
                    >

                      <CatalogPhoto query={`fishing sinker ${s.name}`} fallbackQueries={['fishing sinker']} alt={s.name} className="w-full h-20 rounded-lg mb-2" />                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-100">{s.name}</span>
                        {active && <Check className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Вага {s.weightG} г · +{s.castBonusM} м до закиду · Стійкість дна ×{s.bottomStability}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'rigs' && (
            <div className="space-y-6">
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-300">
                  Донки та фідерні монтажі ({gameState.ownedBottomRigIds.filter((x) => x !== 'brig_none').length}/{BOTTOM_RIGS.length - 1})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {BOTTOM_RIGS.filter((r) => gameState.ownedBottomRigIds.includes(r.id)).map(
                    (r) => {
                      const active = gameState.equippedBottomRigId === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => onEquipBottomRig(r.id)}
                          className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-950/60 border-emerald-400/60'
                              : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                          }`}
                        >

                      <CatalogPhoto query={`fishing rig ${r.name}`} fallbackQueries={['fishing rig']} alt={r.name} className="w-full h-20 rounded-lg mb-2" />                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-100">{r.name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              {r.id !== 'brig_none' && (
                                <span className={`font-mono-num text-xs font-bold ${durColor(r.id)}`}>
                                  {durText(r.id)}
                                </span>
                              )}
                              {active && <Check className="w-4 h-4 text-emerald-400" />}
                            </div>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            До {r.maxLoadKg} кг · +{r.castBonusM} м закид · Кльов ×{r.biteRateBonus}
                            {r.hasElectronicAlarm ? ' · Сигналізатор' : ''}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </section>

              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-300">Годівниці</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FEEDERS.filter((f) => gameState.ownedFeederIds.includes(f.id)).map((f) => {
                    const active = gameState.equippedFeederId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onEquipFeeder(f.id)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-950/60 border-emerald-400/60'
                            : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                        }`}
                      >

                      <CatalogPhoto query={`fishing feeder ${f.name}`} fallbackQueries={['fishing feeder']} alt={f.name} className="w-full h-20 rounded-lg mb-2" />                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-100">{f.name}</span>
                          {active && <Check className="w-4 h-4 text-emerald-400" />}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          +{Math.round(f.biteRateBoost * 100)}% до кльову · +
                          {Math.round(f.weightBoost * 100)}% до ваги
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-300">
                  Додаткова фурнітура та сигналізатори (натисніть щоб увімкнути в монтаж)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ACCESSORIES.filter((a) => gameState.ownedAccessoryIds.includes(a.id)).length ===
                  0 ? (
                    <p className="text-xs text-slate-400 col-span-2">
                      Вертлюги, карабіни, повідці та сигналізатори продає Олег у Бункері «Щит-04».
                    </p>
                  ) : (
                    ACCESSORIES.filter((a) => gameState.ownedAccessoryIds.includes(a.id)).map(
                      (a) => {
                        const active = gameState.equippedAccessoryIds.includes(a.id);
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onToggleAccessory(a.id)}
                            className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                              active
                                ? 'bg-sky-950/60 border-sky-400/60'
                                : 'bg-[#070d0a] border-white/10 hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-slate-100">{a.name}</span>
                              <span className="text-[11px] font-semibold text-sky-300">
                                {active ? 'Увімкнено' : 'Вимкнено'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{a.description}</div>
                          </button>
                        );
                      }
                    )
                  )}
                </div>
              </section>
            </div>
          )}

          {tab === 'baits' && (
            <div className="space-y-6">
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-300">
                  Живі, рослинні та аномальні наживки (натисніть щоб встановити)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {BAITS.filter((b) => b.category !== 'lure').map((b) => {
                    const qty = gameState.baitInventory[b.id] ?? 0;
                    const active = gameState.equippedBaitId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={qty <= 0}
                        onClick={() => onEquipBait(b.id)}
                        className={`text-left p-3 rounded-xl border transition-colors ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/60 cursor-pointer'
                            : qty > 0
                              ? 'bg-[#070d0a] border-white/10 hover:border-white/25 cursor-pointer'
                              : 'bg-[#050806] border-white/5 opacity-45 cursor-not-allowed'
                        }`}
                      >

                      <CatalogPhoto query={`fishing bait ${b.name}`} fallbackQueries={['fishing bait']} alt={b.name} className="w-full h-20 rounded-lg mb-2" />                        <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-100">
                          <span className="truncate">{b.name}</span>
                          <span className="font-mono-num text-amber-300 shrink-0">{qty}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Кльов ×{b.biteSpeedBonus} · +{Math.round(b.mutantBonus * 100)}% мут.
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-300">
                  Ароматизатори й діпи (натисніть щоб застосувати на наживку)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {FLAVORINGS.map((fl) => {
                    const qty =
                      fl.id === 'flav_none' ? 1 : gameState.flavoringInventory[fl.id] ?? 0;
                    const active = gameState.equippedFlavoringId === fl.id;
                    return (
                      <button
                        key={fl.id}
                        type="button"
                        disabled={qty <= 0}
                        onClick={() => onSelectFlavoring(fl.id)}
                        className={`text-left p-3 rounded-xl border transition-colors ${
                          active
                            ? 'bg-emerald-950/60 border-emerald-400/60 cursor-pointer'
                            : qty > 0
                              ? 'bg-[#070d0a] border-white/10 hover:border-white/25 cursor-pointer'
                              : 'bg-[#050806] border-white/5 opacity-45 cursor-not-allowed'
                        }`}
                      >

                      <CatalogPhoto query={`fishing bait flavor ${fl.name}`} fallbackQueries={['fishing bait flavor']} alt={fl.name} className="w-full h-20 rounded-lg mb-2" />                        <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-100">
                          <span className="truncate">{fl.name}</span>
                          {fl.id !== 'flav_none' && (
                            <span className="font-mono-num text-teal-300 shrink-0">{qty}</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {fl.targetNote}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-300">Прикормки в запасі</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {GROUNDBAITS.map((g) => {
                    const qty = gameState.groundbaitInventory[g.id] ?? 0;
                    return (
                      <div
                        key={g.id}
                        className="p-3 rounded-xl border border-white/10 bg-[#070d0a] flex flex-col gap-2 text-xs"
                      >
                        <CatalogPhoto query={`fishing groundbait ${g.name}`} fallbackQueries={['fishing groundbait']} alt={g.name} className="w-full h-20 rounded-lg" />
                        <div className="flex w-full items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-slate-100">{g.name}</div>
                            <div className="text-[11px] text-slate-400">{g.targetNote}</div>
                          </div>
                          <span className="font-mono-num font-semibold text-teal-300">{qty} шт.</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {tab === 'lures' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Штучні приманки (багаторазові — витрачаються лише при обриві)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {BAITS.filter((b) => b.category === 'lure').map((b) => {
                  const qty = gameState.baitInventory[b.id] ?? 0;
                  const active = gameState.equippedBaitId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={qty <= 0}
                      onClick={() => onEquipBait(b.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors ${
                        active
                          ? 'bg-amber-950/55 border-amber-400/65 cursor-pointer'
                          : qty > 0
                            ? 'bg-[#070d0a] border-white/10 hover:border-white/25 cursor-pointer'
                            : 'bg-[#050806] border-white/5 opacity-45 cursor-not-allowed'
                      }`}
                    >

                      <CatalogPhoto query={`fishing lure ${b.name}`} fallbackQueries={['fishing lure', 'fishing bait']} alt={b.name} className="w-full h-20 rounded-lg mb-2" />                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-100">
                        <span className="truncate">{b.name}</span>
                        <span className="font-mono-num text-amber-300 shrink-0">{qty} шт.</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Кльов ×{b.biteSpeedBonus} · Хижак ×{b.predatorBonus ?? 1.2}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'fish' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Риба та мутанти у садку ({fishInKeepnet.length} шт.)
              </h3>
              {fishInKeepnet.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#070d0a] border border-white/10 rounded-xl">
                  У садку поки немає риби.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {fishInKeepnet.map((f) => {
                    const sp = FISH_MAP[f.speciesId];
                    if (!sp) return null;
                    return (
                      <div
                        key={f.uid}
                        className="p-3.5 rounded-xl border border-white/12 bg-[#070d0a] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-16 h-11 bg-[#040706] border border-white/10 rounded overflow-hidden shrink-0">
                            <FishIllustration species={sp} className="w-full h-full" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {sp.name}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono-num">
                              {f.weightKg} кг · {f.lengthCm} см
                            </div>
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-amber-300 shrink-0">
                          ~₴ {f.value}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === 'wildlife' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Раки, жуки, комахи та водна живність у садку ({wildlifeInKeepnet.length} шт.)
              </h3>
              {wildlifeInKeepnet.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#070d0a] border border-white/10 rounded-xl">
                  Ви ще не зловили раків чи іншої водної живності. Ловіть біля дна й заростей — Тарас і Віктор дорого цінують такі екземпляри!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {wildlifeInKeepnet.map((f) => {
                    const sp = FISH_MAP[f.speciesId];
                    if (!sp) return null;
                    return (
                      <div
                        key={f.uid}
                        className="p-3.5 rounded-xl border border-white/12 bg-[#070d0a] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-16 h-11 bg-[#040706] border border-white/10 rounded overflow-hidden shrink-0">
                            <FishIllustration species={sp} className="w-full h-full" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {sp.name}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono-num">
                              {f.weightKg} кг · {f.lengthCm} см
                            </div>
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-amber-300 shrink-0">
                          ~₴ {f.value}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === 'gear' && (
            <section className="space-y-4">
              <div className="inventory-section-heading flex items-center justify-between gap-3"><div><div className="text-[9px] font-black uppercase tracking-[0.2em]">ПОШУКОВЕ СПОРЯДЖЕННЯ</div><h3 className="mt-1 text-base font-black">Металопошук</h3><p className="mt-1 text-[10px] text-slate-400">Металошукач і магніт — різні інструменти. Одночасно можна оснастити тільки один.</p></div><ScanSearch className="h-7 w-7 text-amber-200" /></div>
              <div className="inventory-find-filters flex flex-wrap gap-2">{([{id:'all',label:'Усе спорядження',count:detectorTools.length},{id:'detector',label:'Металошукач',count:detectorTools.filter(g=>g.id==='gear_metal_detector').length},{id:'magnet',label:'Магніт',count:detectorTools.filter(g=>g.id==='gear_magnet_fishing').length}] as const).map(filter => <button key={filter.id} type="button" onClick={() => setGearFilter(filter.id)} className={`inventory-filter-chip rounded-lg border px-3 py-2 text-[10px] font-black ${gearFilter === filter.id ? 'is-active' : ''}`}>{filter.label} ({filter.count})</button>)}</div>
              {detectorTools.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#070d0a] border border-white/10 rounded-xl">
                  Металошукач і пошуковий магніт поки не додані до спорядження.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {visibleDetectorTools.map((g) => {
                    const active = gameState.equippedGearIds.includes(g.id);
                    const otherToolActive = gameState.equippedGearIds.some((id) => (id === 'gear_metal_detector' || id === 'gear_magnet_fishing') && id !== g.id);
                    return (
                      <div key={g.id} className="rounded-xl border border-white/12 bg-[#070d0a] p-3.5">
                        <CatalogPhoto query={g.id === 'gear_metal_detector' ? 'handheld metal detector search coil' : 'double sided neodymium fishing magnet with rope'} fallbackQueries={g.id === 'gear_metal_detector' ? ['metal detector equipment'] : ['magnet fishing rope magnet']} alt={g.name} className="w-full h-28 rounded-lg mb-3" />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-100">{g.name}</span>
                          <span className="text-[10px] text-slate-400">{durText(g.id)}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">{g.description}</p>
                        <p className="mt-1 text-[11px] text-amber-200">{g.effectLabel}</p>
                        <button type="button" onClick={() => onToggleGearItem(g.id)} className={`mt-3 min-h-10 w-full rounded-lg border px-3 py-2 text-xs font-bold ${active ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-200'}`}>
                          {active ? 'ЗНЯТИ' : 'ОДЯГНУТИ'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === 'misc' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <h3 className="font-semibold text-slate-200">Аптечки, їжа, напої та витратники</h3>
                </div>
                {miscConsumables.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-[#070d0a] p-6 text-center text-xs text-slate-400">Поки немає витратних предметів.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {miscConsumables.map((item) => {
                      const qty = gameState.consumableInventory[item.id] ?? 0;
                      return (
                        <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070d0a] p-3.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded border border-white/10 bg-[#040706] p-1">
                              <ItemIllustration item={item} className="h-9 w-12" />
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-slate-100">{item.name} ({qty} шт.)</div>
                              <div className="text-[11px] text-emerald-300">{item.effectLabel}</div>
                            </div>
                          </div>
                          <button type="button" disabled={qty <= 0} onClick={() => onUseConsumable(item.id)} className={`min-h-10 shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold ${qty > 0 ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'cursor-not-allowed bg-slate-800 text-slate-500'}`}>
                            ВИКОРИСТАТИ
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                {inFishing && <p className="text-[11px] text-slate-400">Провізію та Антирад можна поповнити у Тараса й Олега в Бункері «Щит-04».</p>}
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-200">Інше спорядження</h3>
                {otherGearItems.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-[#070d0a] p-6 text-center text-xs text-slate-400">Іншого спорядження поки немає. Наявні предмети з’являться тут після придбання.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {otherGearItems.map((g) => {
                      const active = gameState.equippedGearIds.includes(g.id);
                      return (
                        <div key={g.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070d0a] p-3.5">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-100">{g.name}</div>
                            <div className="mt-1 text-[11px] text-slate-400">{g.effectLabel} · Стан {durText(g.id)}</div>
                          </div>
                          <button type="button" onClick={() => onToggleGearItem(g.id)} className={`min-h-9 shrink-0 rounded-lg border px-3 text-[10px] font-bold ${active ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-300'}`}>
                            {active ? 'ЗНЯТИ' : 'ОДЯГНУТИ'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === 'valuable' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-200">Карти та особливі предмети</h3>
              {valuableItems.length === 0 ? (
                <p className="rounded-xl border border-white/10 bg-[#070d0a] p-6 text-center text-xs text-slate-400">Особливих предметів поки немає.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {valuableItems.map((item) => {
                    const qty = gameState.consumableInventory[item.id] ?? 0;
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-300/20 bg-[#100e08] p-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded border border-amber-200/20 bg-[#040706]">
                            <CatalogPhoto query="antique treasure map parchment historical map" fallbackQueries={['old hand drawn treasure map parchment', 'historical map parchment']} alt={item.name} className="h-full w-full rounded" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-amber-100">{item.name} ({qty} шт.)</div>
                            <div className="mt-1 text-[11px] text-amber-200/80">{item.effectLabel}</div>
                            <div className="mt-1 text-[10px] text-slate-400">{item.description}</div>
                          </div>
                        </div>
                        <button type="button" disabled={qty <= 0} onClick={() => onUseConsumable(item.id)} className={`min-h-10 shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold ${qty > 0 ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'cursor-not-allowed bg-slate-800 text-slate-500'}`}>
                          ВИКОРИСТАТИ
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === 'amber' && (
            <section className="space-y-4">
              <div className="rounded-xl border border-amber-300/25 bg-[#171006] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-amber-100">СИРИЙ БУРШТИН</h3>
                    <p className="mt-1 text-[11px] text-amber-100/65">Сирець обліковується партіями за фракціями. Кількість показана у штуках, загальна маса — у грамах. Обмін валюти доступний тільки для сирцю.</p>
                    <p className="mt-1 text-[10px] font-bold text-amber-300">Баланс валюти: {(gameState.amberShards ?? 0).toLocaleString('uk-UA', { maximumFractionDigits: 6 })} Бурштину</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black tabular-nums text-amber-200">{amberPieces.length.toLocaleString('uk-UA')} шт.</div>
                    <div className="text-[10px] text-amber-100/65">{amberWeightTotal.toFixed(2)} г загалом</div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([
                  ['minus','Мінус','до 2 г'],
                  ['two','Двоєчка','2–5 г'],
                  ['five','П’ятірка','5–10 г'],
                  ['ten','Десятка','10–20 г'],
                  ['twenty','Двадцятка','20–50 г'],
                  ['fifty','П’ятдесятка','50–100 г'],
                  ['hundred','Сотка','100–200 г'],
                  ['large','Крупний камінь','від 200 г'],
                ] as const).map(([id,label,range]) => {
                  const pieces = amberPieces.filter(piece => piece.fraction === id);
                  const weight = pieces.reduce((sum,piece) => sum + piece.weightG,0);
                  return <div key={id} className="rounded-lg border border-amber-200/15 bg-black/35 p-2.5">
                    <div className="text-[10px] font-bold text-amber-100">{label}</div>
                    <div className="mt-0.5 text-[9px] text-white/45">{range}</div>
                    <div className="mt-1 text-sm font-black text-amber-200">{pieces.length.toLocaleString('uk-UA')} шт.</div>
                    <div className="text-[10px] text-white/65">{weight.toFixed(2)} г</div>
                  </div>;
                })}
              </div>

            </section>
          )}

          {tab === 'amber-products' && (
            <section className="space-y-4">
              <div className="inventory-section-heading flex items-center justify-between gap-3"><div><div className="text-[9px] font-black uppercase tracking-[0.2em]">МАЙСТЕРНЯ · ГОТОВА ПРОДУКЦІЯ</div><h3 className="mt-1 text-base font-black">Бурштинові прикраси та вироби</h3></div><Gem className="h-7 w-7 text-amber-300" /></div>
              <p className="text-[11px] text-slate-400">Готові вироби — окремі предмети інвентарю. Їх можна продати на центральному базарі за гривні; це не валюта «Бурштин».</p>
              {amberProducts.length === 0 ? <div className="inventory-empty-state"><Gem className="mx-auto mb-2 h-9 w-9" /><b>Готових виробів поки немає</b><p>Забери їх у майстерні після завершення роботи.</p></div> : <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{amberProducts.map(product => <article key={product.uid} className="inventory-item-card flex items-center justify-between gap-3 rounded-xl border px-3 py-3"><div className="flex min-w-0 items-center gap-3"><div className="inventory-item-art flex h-14 w-14 shrink-0 items-center justify-center rounded-lg"><Gem className="h-8 w-8 text-amber-300" /></div><div className="min-w-0"><b className="block truncate text-xs">{product.name}</b><span className="mt-1 block text-[10px] text-slate-400">{product.category} · {AMBER_FRACTION_LABELS[product.fraction]} · {product.weightG.toFixed(2)} г</span></div></div><b className="shrink-0 text-xs text-amber-200">₴ {Math.round(product.marketValueUah).toLocaleString('uk-UA')}</b></article>)}</div>}
            </section>
          )}

          {tab === 'finds' && (
            <div className="space-y-6">
              {gameState.foundLoot.some((entry) => entry.uid.startsWith('md_bunker_') && typeof entry.mapX === 'number' && typeof entry.mapY === 'number') && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-200">Карта розкопок у підземному бункері</span>
                    <span className="text-slate-400">{gameState.foundLoot.filter((entry) => entry.uid.startsWith('md_bunker_') && typeof entry.mapX === 'number' && typeof entry.mapY === 'number').length} точок</span>
                  </div>
                  <div className="relative mx-auto aspect-[16/9] w-full max-w-3xl overflow-hidden rounded-xl border border-amber-200/25 bg-[#101812]">
                    <img src={`${import.meta.env.BASE_URL}assets/${encodeURIComponent('Вид_зверху_90_градусів_1e997aa4_2K.jpg')}`} alt="План підземного бункера з позначеними місцями знахідок" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-black/15" />
                    {gameState.foundLoot.filter((entry) => entry.uid.startsWith('md_bunker_') && typeof entry.mapX === 'number' && typeof entry.mapY === 'number').map((entry, index) => {
                      const def = LOOT_MAP[entry.itemId];
                      return (
                        <div key={entry.uid} title={def?.name ?? 'Знахідка'} className="absolute z-10 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-amber-100 bg-amber-400 text-[9px] font-black text-black shadow-[0_0_12px_rgba(251,191,36,.8)]" style={{ left: `${entry.mapX}%`, top: `${entry.mapY}%` }}>
                          {index + 1}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-500">Мітки показують фактичні місця, де персонаж викопав предмети. Фото й характеристики кожної знахідки — у списку нижче.</p>
                </section>
              )}
              <section className="space-y-3">
                <div className="inventory-find-filters flex flex-wrap gap-2">{([{id:'all',label:'Усі'},{id:'scrap',label:'Брухт'},{id:'coins',label:'Монети'},{id:'jewelry',label:'Прикраси'},{id:'relics',label:'Реліквії'}] as const).map(filter => <button key={filter.id} type="button" onClick={() => setFindsFilter(filter.id)} className={`inventory-filter-chip rounded-lg border px-3 py-2 text-[10px] font-black ${findsFilter === filter.id ? 'is-active' : ''}`}>{filter.label}</button>)}</div>
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                    <Package className="w-4 h-4 text-amber-300" />
                    Знахідки ({filteredRelicsLoot.length})
                  </span>
                  <span className="text-slate-400">Продаються Баризі на Ринку в Бункері</span>
                </div>
                {filteredRelicsLoot.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 bg-[#070d0a] border border-white/10 rounded-xl">
                    У цій підкатегорії поки немає предметів.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {filteredRelicsLoot.map((entry) => {
                      const def = LOOT_MAP[entry.itemId];
                      if (!def) return null;
                      return (
                        <div
                          key={entry.uid}
                          className="p-3.5 rounded-xl border border-white/12 bg-[#070d0a] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-24 h-20 bg-[#040706] border border-white/10 rounded-lg p-1 shrink-0 overflow-hidden">
                              {(() => { const photo = detectorPhotoSearch(def.id, def.name); return <CatalogPhoto query={photo.query} fallbackQueries={photo.fallback} src={photo.src} alt={def.name} className="w-full h-full rounded-md" />; })()}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-100 truncate">
                                {def.name}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                День {entry.foundDay} · Стан {entry.conditionPct ?? 100}% · {def.weightKg < 1 ? `${Math.round(def.weightKg * 1000)} г` : `${def.weightKg.toFixed(2)} кг`}
                              </div>
                              <div className="mt-0.5 text-[10px] text-amber-200/80">
                                {({ common: 'Звичайна', uncommon: 'Незвичайна', rare: 'Рідкісна', epic: 'Епічна', legendary: 'Легендарна' } as Record<string, string>)[def.rarity]} · {def.marketGroup === 'scrap' ? 'Брухт' : def.marketGroup === 'coins' ? 'Монети' : def.marketGroup === 'jewelry' ? 'Прикраси' : def.marketGroup === 'relics' ? 'Реліквія' : 'Артефакт'}
                              </div>
                              <div className="mt-0.5 text-[10px] leading-snug text-slate-500 line-clamp-2">{def.description}</div>
                              {(def.rarity === 'epic' || def.rarity === 'legendary') && <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('polissia:showcase-loot', { detail: { itemId: def.id, itemName: def.name, rarity: def.rarity, value: entry.value, weightKg: def.weightKg, conditionPct: entry.conditionPct ?? 100, foundDay: entry.foundDay, category: def.marketGroup ?? 'знахідка' } }))} className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-300/10 px-2.5 text-[10px] font-bold text-amber-100 active:scale-95"><Share2 className="h-3.5 w-3.5" /> Похвалитися в чаті</button>}
                              {entry.contents && entry.contents.length > 0 && (
                                <div className="mt-2 rounded-lg border border-amber-300/20 bg-amber-300/5 p-2">
                                  <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-amber-200">Вміст знахідки</div>
                                  <ul className="space-y-0.5">
                                    {entry.contents.map((content) => (
                                      <li key={content.itemId} className="flex items-start justify-between gap-2 text-[10px] text-slate-300">
                                        <span>{LOOT_MAP[content.itemId]?.name ?? 'Невідомий предмет'}</span>
                                        <b className="shrink-0 text-amber-100">×{content.count}</b>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          </div>
                          <span className="font-mono-num text-xs font-semibold text-amber-300 shrink-0">
                            ₴ {entry.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === 'artifacts' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                  Аномальні артефакти ({artifactsLoot.length})
                </span>
                <span className="text-slate-400">Висока ціна у Бариги на Підпільному ринку</span>
              </div>
              {artifactsLoot.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#070d0a] border border-white/10 rounded-xl">
                  Артефактів поки немає. Шукайте їх на дні аномальних зон — у Томашгороді, Сновидовичах, Боровому та Блажовому!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {artifactsLoot.map((entry) => {
                    const def = LOOT_MAP[entry.itemId];
                    if (!def) return null;
                    return (
                      <div
                        key={entry.uid}
                        className="p-3.5 rounded-xl border border-cyan-400/35 bg-[#091815] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-24 h-20 bg-[#040706] border border-white/10 rounded-lg p-1 shrink-0 overflow-hidden">
                            {(() => { const photo = detectorPhotoSearch(def.id, def.name); return <CatalogPhoto query={photo.query} fallbackQueries={photo.fallback} src={photo.src} alt={def.name} className="w-full h-full rounded-md" />; })()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-cyan-100 truncate">
                              {def.name}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              Аномальний артефакт · День {entry.foundDay} · {def.rarity === 'legendary' ? 'Легендарний' : def.rarity === 'epic' ? 'Епічний' : 'Рідкість: ' + def.rarity}
                            </div>
                            {(def.rarity === 'epic' || def.rarity === 'legendary') && <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('polissia:showcase-loot', { detail: { itemId: def.id, itemName: def.name, rarity: def.rarity, value: entry.value, weightKg: def.weightKg, conditionPct: entry.conditionPct ?? 100, foundDay: entry.foundDay, category: def.marketGroup ?? 'знахідка' } }))} className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-300/10 px-2.5 text-[10px] font-bold text-amber-100 active:scale-95"><Share2 className="h-3.5 w-3.5" /> Похвалитися в чаті</button>}
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-amber-300 shrink-0">
                          ₴ {entry.value}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
