import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Package, Sparkles, X, Share2, ShieldCheck, ScanSearch, Fish, Gem, Search, Anchor, Map, PackageOpen, Wrench, Utensils, FlaskConical } from 'lucide-react';
import {
  BAITS,
  FEEDERS,
  FISH_MAP,
  HOOKS,
  SINKERS,
  FLAVORINGS,
  FLOATS,
  GEAR_ITEMS,
  GEAR_MAP,
  GROUNDBAITS,
  KEEPNET_UPGRADES,
  LINES,
  LOOT_ITEMS,
  LOOT_MAP,
  REELS,
  RODS,
} from '../game/data';
import { RodType, SaveState } from '../game/types';
import { FishIllustration } from './FishIllustration';
import { ItemIllustration } from './ItemIllustration';
import { CatalogPhoto } from './CatalogPhoto';
import { detectorPhotoSearch } from '../game/detectorPhotoSearch';
import { AMBER_FRACTION_LABELS } from '../game/amberEconomy';
import { getWildlifeBaitRecipe, getWildlifeBaitYield } from '../game/wildlifeBaitProcessing';

export type InventoryTabId =
  | 'equipment'
  | 'rods'
  | 'reels'
  | 'lines'
  | 'floats'
  | 'rigs'
  | 'baits'
  | 'groundbaits'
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
  onEquipFeeder: (feederId: string) => void;
  onEquipHook: (hookId: string) => void;
  onEquipSinker: (sinkerId: string) => void;
  onEquipBottomRig: (rigId: string) => void;
  onToggleGearItem: (gearId: string) => void;
  onEquipBait: (baitId: string) => void;
  onThrowGroundbait: (groundbaitId: string) => void;
  onSelectFlavoring: (flavId: string) => void;
  onUseConsumable: (itemId: string) => void;
  onProcessWildlife: (uid: string) => boolean;
  onClose: () => void;
}

const TABS: { id: InventoryTabId; label: string }[] = [
  { id: 'equipment', label: 'Мій комплект' },
  { id: 'rods', label: 'Вудки' },
  { id: 'reels', label: 'Котушки' },
  { id: 'lines', label: 'Волосінь' },
  { id: 'floats', label: 'Поплавки' },
  { id: 'rigs', label: 'Годівниця' },
  { id: 'baits', label: 'Наживки' },
  { id: 'groundbaits', label: 'Прикормка' },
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

const INVENTORY_TAB_ICONS: Partial<Record<InventoryTabId, string>> = {
  equipment: '07_equipment.webp', rods: '11_spinning_rod.webp', reels: '18_tackle.webp',
  lines: '15_fishing_line.webp', floats: '12_float_rod.webp', rigs: '13_feeder_rod.webp',
  baits: '16_bait.webp', groundbaits: '17_groundbait.webp', lures: '18_tackle.webp',
  fish: '21_catch.webp', wildlife: '01_bestiary.webp', gear: '22_metal_detector.webp',
  amber: '26_raw_amber.webp', 'amber-products': '28_amber_jewelry.webp',
  finds: '25_treasures.webp', artifacts: '01_bestiary.webp', misc: '06_storage.webp', valuable: '09_rewards.webp',
};

const INVENTORY_GROUPS = [
  { id: 'equipment', label: 'Екіпірування', icon: '49_gear_tab.webp', tabs: ['equipment'] },
  { id: 'detector', label: 'Металопошук', icon: '50_detecting_tab.webp', tabs: ['gear'] },
  { id: 'fishing', label: 'Рибалка', icon: '51_fishing_tab.webp', tabs: ['rods', 'reels', 'lines', 'floats', 'rigs', 'baits', 'groundbaits', 'lures'] },
  { id: 'amber', label: 'Бурштин', icon: '52_amber_tab.webp', tabs: ['amber', 'amber-products'] },
  { id: 'finds', label: 'Знахідки', icon: '53_finds_tab.webp', tabs: ['finds', 'artifacts'] },
  { id: 'catch', label: 'Улов', icon: '54_catch_tab.webp', tabs: ['fish', 'wildlife'] },
  { id: 'misc', label: 'Різне', icon: '55_misc_tab.webp', tabs: ['misc', 'valuable'] },
] as const;

type InventoryGroupId = typeof INVENTORY_GROUPS[number]['id'];

function getInventoryGroup(tabId: InventoryTabId): InventoryGroupId {
  return INVENTORY_GROUPS.find((group) => (group.tabs as readonly string[]).includes(tabId))?.id ?? 'equipment';
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  gameState,
  initialTab = 'equipment',
  inFishing = false,
  onEquipRod,
  onEquipReel,
  onEquipLine,
  onEquipFloat,
  onEquipFeeder,
  onEquipHook,
  onEquipSinker,
  onEquipBottomRig,
  onToggleGearItem,
  onEquipBait,
  onThrowGroundbait,
  onSelectFlavoring,
  onUseConsumable,
  onProcessWildlife,
  onClose,
}) => {
  const [tab, setTab] = useState<InventoryTabId>(initialTab);
  const [activeGroup, setActiveGroup] = useState<InventoryGroupId>(() => getInventoryGroup(initialTab));
  const [menuLevel, setMenuLevel] = useState<'categories' | 'subcategories' | 'items'>(() => initialTab === 'equipment' ? 'categories' : 'items');
  const [findsFilter, setFindsFilter] = useState<'all' | 'scrap' | 'coins' | 'jewelry' | 'relics'>('all');
  const [gearFilter, setGearFilter] = useState<'all' | 'detector' | 'magnet'>('all');
  const [selectedRodType, setSelectedRodType] = useState<RodType | null>(() => RODS.find((rod) => rod.id === gameState.equippedRodId)?.type ?? null);
  const [activeEquipmentComponent, setActiveEquipmentComponent] = useState<string | null>(null);
  // Keep the currently equipped rod visible even if an older save omitted it from ownedRodIds.
  const ownedRodIds: string[] = [...new Set([...(gameState.ownedRodIds ?? []), gameState.equippedRodId])]
    .filter((id) => RODS.some((rod) => rod.id === id));
  // A saved equipped feeder is authoritative if an older save omitted it from ownedFeederIds.
  const feederCatalogIds: string[] = ['feeder_spring', 'feeder_mesh'];
  const ownedFeederIds: string[] = [...new Set([...(gameState.ownedFeederIds ?? []), gameState.equippedFeederId])]
    .filter((id) => feederCatalogIds.includes(id));

  const amberPieces = gameState.amberRawFinds ?? [];
  const amberWeightTotal = amberPieces.reduce((sum, piece) => sum + (Number(piece.weightG) || 0), 0);
  const amberProducts = gameState.amberProducts ?? [];
  const detectorTools = GEAR_ITEMS.filter((g) => gameState.ownedGearIds.includes(g.id) && (g.id === 'gear_metal_detector' || g.id === 'gear_magnet_fishing'));
  const visibleDetectorTools = detectorTools.filter((g) => gearFilter === 'all' || (gearFilter === 'detector' ? g.id === 'gear_metal_detector' : g.id === 'gear_magnet_fishing'));
  const keepnetDef = KEEPNET_UPGRADES[gameState.keepnetLevel - 1] ?? KEEPNET_UPGRADES[0];
  const consumables = LOOT_ITEMS.filter((i) => i.category === 'consumable');
  const miscConsumables = consumables.filter((i) => i.id !== 'mdx_treasure_map');
  const valuableItems = consumables.filter((i) => i.id === 'mdx_treasure_map');
  const equippedGearItems = GEAR_ITEMS.filter((g) => gameState.ownedGearIds.includes(g.id) && gameState.equippedGearIds.includes(g.id));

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
        const isMutantWildlife = f.isMutant &&
          ['crayfish', 'leech', 'frog', 'beetle'].some((part) => f.speciesId.includes(part));
        return kind === 'fish' || (kind === 'mutant' && !isMutantWildlife);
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
          kind === 'wildlife' ||
          (f.isMutant && ['crayfish', 'leech', 'frog', 'beetle'].some((part) => f.speciesId.includes(part)))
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

  const countBadge = (id: InventoryTabId) => {
    switch (id) {
      case 'equipment':
        return [gameState.equippedRodId, gameState.equippedReelId, gameState.equippedLineId, gameState.equippedFloatId, ['feeder_spring', 'feeder_mesh'].includes(gameState.equippedFeederId) ? gameState.equippedFeederId : '', gameState.equippedBaitId, gameState.equippedFlavoringId !== 'flav_none' ? gameState.equippedFlavoringId : ''].filter(Boolean).length + gameState.equippedGearIds.length;
      case 'rods':
        return ownedRodIds.length;
      case 'reels':
        return gameState.ownedReelIds.filter((id) => REELS.some((item) => item.id === id)).length;
      case 'lines':
        return gameState.ownedLineIds.filter((id) => LINES.some((item) => item.id === id)).length;
      case 'floats':
        return gameState.ownedFloatIds.filter((id) => FLOATS.some((item) => item.id === id)).length;
      case 'rigs':
        return ownedFeederIds.length;
      case 'baits':
        return Object.values(gameState.baitInventory).reduce((sum, qty) => sum + qty, 0) + Object.values(gameState.flavoringInventory).reduce((sum, qty) => sum + qty, 0);
      case 'groundbaits':
        return Object.values(gameState.groundbaitInventory).reduce((sum, qty) => sum + qty, 0);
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
        return miscConsumables.reduce((sum, item) => sum + (gameState.consumableInventory[item.id] ?? 0), 0);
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

  const renderEquipmentOptions = (
    key: string,
    label: string,
    items: { id: string; name: string }[],
    equippedId: string,
    onChoose: (id: string) => void,
  ) => (
    <div className="overflow-hidden rounded-lg border border-white/10">
      <button type="button" onClick={() => setActiveEquipmentComponent(activeEquipmentComponent === key ? null : key)}
        aria-expanded={activeEquipmentComponent === key}
        className="flex min-h-11 w-full items-center justify-between gap-3 bg-black/20 px-3 py-2.5 text-left">
        <span className="text-xs font-semibold text-slate-100">{label}</span>
        <span className="text-[10px] font-bold text-emerald-300">{activeEquipmentComponent === key ? 'ЗАКРИТИ' : 'ВИБРАТИ'}</span>
      </button>
      {activeEquipmentComponent === key && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-white/10 p-2">
          {items.length === 0 ? (
            <p className="dp-explanatory-copy col-span-full p-2 text-xs text-slate-400">У рюкзаку немає придбаних предметів цього типу.</p>
          ) : items.map((item) => (
            <button key={item.id} type="button" onClick={() => onChoose(item.id)} aria-pressed={equippedId === item.id}
              className={`rounded-lg border p-2.5 text-left text-xs ${equippedId === item.id ? 'border-emerald-400/50 bg-emerald-950/40 text-emerald-200' : 'border-white/10 bg-black/20 text-slate-200'}`}>
              {item.name} {equippedId === item.id ? '· ВСТАНОВЛЕНО' : '· ВСТАНОВИТИ'}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="dp-inventory-screen fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#040706]/88"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dp-inventory-title"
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
                <h2 id="dp-inventory-title" className="font-display text-xl sm:text-2xl font-black text-slate-100">ПОЛЬОВИЙ РЮКЗАК</h2>
                <p className="dp-explanatory-copy inventory-header-kicker mt-1 text-[9px] uppercase tracking-[0.18em]">СПОРЯДЖЕННЯ · ЗАПАСИ · ЗНАХІДКИ</p>
              </div>
            </div>
            <p className="dp-explanatory-copy text-xs text-slate-400 mt-0.5">
              {keepnetDef.name} · У садку {gameState.keepnet.length} екз. · Кредити {gameState.credits} · Бурштин {amberPieces.length} шт. · {amberWeightTotal.toFixed(1)} г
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

        {menuLevel !== 'items' && (
          <div className="inventory-navigation flex-1 min-h-0 overflow-y-auto custom-scroll px-3 py-3 sm:px-5">
            {menuLevel === 'categories' ? (
              <div className="inventory-category-grid grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                {INVENTORY_GROUPS.map((group) => {
                  const total = group.tabs.reduce((sum, id) => sum + (countBadge(id as InventoryTabId) ?? 0), 0);
                  const iconSrc = `${import.meta.env.BASE_URL}icons/game/${group.icon}`;
                  return (
                    <button key={group.id} type="button"
                      onClick={() => { setActiveGroup(group.id); setTab(group.tabs[0] as InventoryTabId); setMenuLevel('subcategories'); }}
                      className="inventory-category-tile flex min-h-[76px] items-center gap-3 px-3 py-3 text-left transition-colors"
                      aria-label={group.label}>
                      <span className="inventory-category-icon flex h-11 w-11 shrink-0 items-center justify-center"><img src={iconSrc} alt="" aria-hidden="true" className="h-10 w-10 rounded-md object-cover" loading="lazy" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="dp-section-heading block text-xs sm:text-sm font-bold leading-tight">{group.label}</span>
                        <span className="mt-1 block text-[10px] font-mono-num opacity-65">{total} предметів</span>
                      </span>
                      <span className="inventory-category-arrow text-lg opacity-55">›</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3 border-b border-amber-100/15 pb-3">
                  <button type="button" onClick={() => setMenuLevel('categories')}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1.5 text-[11px] font-bold text-amber-100/80">
                    <ArrowLeft className="h-4 w-4" /> Усі розділи
                  </button>
                  <span className="text-[10px] uppercase tracking-[.18em] text-amber-200/70">Розділ рюкзака</span>
                  <span className="dp-section-heading text-xs font-bold">{INVENTORY_GROUPS.find((group) => group.id === activeGroup)?.label}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TABS.filter((item) => (INVENTORY_GROUPS.find((group) => group.id === activeGroup)?.tabs as readonly string[] | undefined)?.includes(item.id)).map((item) => {
                    const cnt = countBadge(item.id);
                    const Icon = item.id === 'equipment' ? ShieldCheck : item.id === 'gear' ? ScanSearch : item.id === 'amber' || item.id === 'amber-products' ? Gem : item.id === 'finds' ? Search : item.id === 'artifacts' ? Sparkles : item.id === 'fish' || item.id === 'wildlife' ? Fish : item.id === 'valuable' ? Map : item.id === 'misc' ? FlaskConical : item.id === 'baits' || item.id === 'lures' ? Utensils : item.id === 'rods' ? Anchor : Wrench;
                    const tabIcon = INVENTORY_TAB_ICONS[item.id];
                    return (
                      <button key={item.id} type="button"
                        onClick={() => { setTab(item.id); setMenuLevel('items'); }}
                        className="inventory-subcategory-chip flex min-h-[58px] items-center gap-3 px-3 py-3 text-left transition-colors">
                        {tabIcon ? <img src={`${import.meta.env.BASE_URL}icons/game/${tabIcon}`} alt="" aria-hidden="true" className="h-8 w-8 shrink-0 rounded-md object-cover" loading="lazy" /> : <Icon className="h-5 w-5 shrink-0" />}
                        <span className="dp-section-heading min-w-0 flex-1 text-xs font-bold">{item.id === 'amber-products' ? 'Готові вироби' : item.label}</span>
                        {cnt !== null && <span className="font-mono-num text-xs opacity-65">{cnt}</span>}
                        <span className="text-lg opacity-50">›</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {menuLevel === 'items' && (
          <div className="inventory-item-navigation flex items-center justify-between gap-3 px-4 py-2">
            <button type="button" onClick={() => setMenuLevel('subcategories')}
              className="inline-flex min-h-10 items-center gap-2 text-xs font-bold text-amber-100/85">
              <ArrowLeft className="h-4 w-4" /> До підкатегорій
            </button>
            <span className="truncate text-xs font-bold text-[#f0dfbd]">{TABS.find((item) => item.id === tab)?.label}</span>
          </div>
        )}

        {/* Body */}
        {menuLevel === 'items' && (
        <div className="inventory-content flex-1 overflow-y-auto custom-scroll p-3 sm:p-5 space-y-5">
          {INVENTORY_TAB_ICONS[tab] && (
            <div className="inventory-active-category flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3 py-2">
              <img src={`${import.meta.env.BASE_URL}icons/game/${INVENTORY_TAB_ICONS[tab]}`} alt="" aria-hidden="true" className="h-10 w-10 shrink-0 rounded-md object-cover" />
              <span className="text-sm font-bold text-white">{TABS.find((item) => item.id === tab)?.label}</span>
            </div>
          )}
          {tab === 'equipment' && (
            <section className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-[#07100c] p-4">
                <h3 className="text-sm font-bold text-slate-100">Вибери тип вудки</h3>
                <p className="dp-explanatory-copy mt-1 text-xs text-slate-400">Після вибору побачиш тільки свої вудки та складові для цього типу лову.</p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {([
                    { id: 'float' as const, label: 'Поплавкова вудка' },
                    { id: 'feeder' as const, label: 'Фідерна вудка' },
                    { id: 'spinning' as const, label: 'Спінінг' },
                  ]).map((choice) => (
                    <button key={choice.id} type="button" onClick={() => setSelectedRodType(choice.id)}
                      className={`min-h-12 rounded-lg border px-3 py-3 text-left text-xs font-bold ${selectedRodType === choice.id ? 'border-emerald-400/60 bg-emerald-950/50 text-emerald-200' : 'border-white/10 bg-black/20 text-slate-200'}`}>
                      {choice.label}
                    </button>
                  ))}
                </div>
              </div>

              {selectedRodType && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-slate-100">
                      {selectedRodType === 'float' ? 'Поплавкові вудки' : selectedRodType === 'feeder' ? 'Фідерні вудки' : 'Спінінги'}
                    </h3>
                    <button type="button" onClick={() => setSelectedRodType(null)} className="text-xs font-semibold text-amber-200">Змінити тип</button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {RODS.filter((rod) => rod.type === selectedRodType && ownedRodIds.includes(rod.id)).map((rod) => {
                      const active = gameState.equippedRodId === rod.id;
                      return (
                        <button key={rod.id} type="button" onClick={() => onEquipRod(rod.id)} aria-pressed={active}
                          className={`rounded-lg border p-3 text-left ${active ? 'border-emerald-400/60 bg-emerald-950/40' : 'border-white/10 bg-black/20'}`}>
                          <span className="block text-xs font-bold text-slate-100">{rod.name}</span>
                          <span className="mt-1 block text-[10px] text-slate-400">{rod.typeLabel} · {rod.lengthM} м · тест {rod.testRangeLabel}</span>
                          <span className="dp-small-action-copy mt-2 block text-[10px] font-bold text-emerald-300">{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                        </button>
                      );
                    })}
                  </div>
                  {RODS.filter((rod) => rod.type === selectedRodType && ownedRodIds.includes(rod.id)).length === 0 && (
                    <p className="dp-explanatory-copy rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-slate-400">У рюкзаку немає придбаних вудок цього типу.</p>
                  )}

                  {(selectedRodType === 'feeder' || RODS.some((rod) => rod.type === selectedRodType && gameState.ownedRodIds.includes(rod.id))) && (
                    <div className="space-y-3 rounded-xl border border-emerald-400/20 bg-[#07100c] p-4">
                      <h3 className="text-sm font-bold text-emerald-200">Налаштування комплекту</h3>
                      {renderEquipmentOptions('reel', 'Котушка', REELS.filter((item) => gameState.ownedReelIds.includes(item.id)), gameState.equippedReelId, onEquipReel)}
                      {renderEquipmentOptions('line', 'Волосінь', LINES.filter((item) => gameState.ownedLineIds.includes(item.id)), gameState.equippedLineId, onEquipLine)}
                      {selectedRodType === 'float' && (
                        <>
                          {renderEquipmentOptions('float', 'Поплавок', FLOATS.filter((item) => gameState.ownedFloatIds.includes(item.id)), gameState.equippedFloatId, onEquipFloat)}
                          {renderEquipmentOptions('hook', 'Гачок', HOOKS.filter((item) => gameState.ownedHookIds.includes(item.id)), gameState.equippedHookId, onEquipHook)}
                          {renderEquipmentOptions('sinker', 'Грузило', SINKERS.filter((item) => gameState.ownedSinkerIds.includes(item.id)), gameState.equippedSinkerId, onEquipSinker)}
                          {renderEquipmentOptions('bait', 'Наживка', BAITS.filter((item) => item.category !== 'lure' && (gameState.baitInventory[item.id] ?? 0) > 0).map((item) => ({ id: item.id, name: item.name + ' · ' + gameState.baitInventory[item.id] + ' шт.' })), gameState.equippedBaitId, onEquipBait)}
                          <div className="overflow-hidden rounded-lg border border-white/10">
                            <div className="bg-black/20 px-3 py-2.5 text-xs font-semibold text-slate-100">Прикормка</div>
                            <div className="space-y-2 border-t border-white/10 p-2">
                              {GROUNDBAITS.filter((item) => (gameState.groundbaitInventory[item.id] ?? 0) > 0).length === 0 ? <p className="dp-explanatory-copy p-2 text-xs text-slate-400">Прикормки немає в запасі.</p> : GROUNDBAITS.filter((item) => (gameState.groundbaitInventory[item.id] ?? 0) > 0).map((item) => {
                                const active = gameState.activeGroundbaitByLoc[gameState.currentLocationId]?.groundbaitId === item.id;
                                return <button key={item.id} type="button" disabled={!inFishing} onClick={() => onThrowGroundbait(item.id)} className={active ? 'w-full rounded-lg border border-emerald-400/50 bg-emerald-950/40 p-2.5 text-left text-xs text-emerald-200 disabled:opacity-40' : 'w-full rounded-lg border border-white/10 bg-black/20 p-2.5 text-left text-xs text-slate-200 disabled:opacity-40'}>
                                  {item.name} · {gameState.groundbaitInventory[item.id]} пач. — {active ? 'АКТИВНА' : 'ЗАКОРМИТИ ТОЧКУ'}
                                </button>;
                              })}
                            </div>
                          </div>
                        </>
                      )}
                      {selectedRodType === 'feeder' && (
                        <>
                          <div className="overflow-hidden rounded-lg border border-white/10">
                            <div className="bg-black/20 px-3 py-2.5 text-xs font-semibold text-slate-100">Годівниця</div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-white/10 p-2">
                              {FEEDERS.filter((item) => feederCatalogIds.includes(item.id) && ownedFeederIds.includes(item.id)).map((item) => {
                                const active = gameState.equippedFeederId === item.id;
                                return (
                                  <button key={item.id} type="button" onClick={() => onEquipFeeder(item.id)} aria-pressed={active}
                                    className={`rounded-lg border p-2.5 text-left text-xs ${active ? 'border-emerald-400/50 bg-emerald-950/40 text-emerald-200' : 'border-white/10 bg-black/20 text-slate-200'}`}>
                                    <span className="block font-semibold">{item.name}</span>
                                    <span className="mt-1 block text-[10px] font-bold text-emerald-300">{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                                  </button>
                                );
                              })}
                              {FEEDERS.filter((item) => feederCatalogIds.includes(item.id) && ownedFeederIds.includes(item.id)).length === 0 && (
                                <p className="dp-explanatory-copy col-span-full p-2 text-xs text-slate-400">Придбаних годівниць немає. Купівля доступна тільки в магазині.</p>
                              )}
                            </div>
                          </div>
                          <p className="dp-explanatory-copy rounded-lg border border-emerald-400/20 bg-emerald-950/20 p-3 text-[11px] text-emerald-200">Готова оснастка: гачок і грузило вже входять до комплекту годівниці. Окремо встановлювати їх не потрібно.</p>
                          {renderEquipmentOptions('bait', 'Наживка', BAITS.filter((item) => item.category !== 'lure' && (gameState.baitInventory[item.id] ?? 0) > 0).map((item) => ({ id: item.id, name: item.name + ' · ' + gameState.baitInventory[item.id] + ' шт.' })), gameState.equippedBaitId, onEquipBait)}
                          <div className="overflow-hidden rounded-lg border border-white/10">
                            <div className="bg-black/20 px-3 py-2.5 text-xs font-semibold text-slate-100">Прикормка</div>
                            <div className="space-y-2 border-t border-white/10 p-2">
                              {GROUNDBAITS.filter((item) => (gameState.groundbaitInventory[item.id] ?? 0) > 0).length === 0 ? <p className="dp-explanatory-copy p-2 text-xs text-slate-400">Прикормки немає в запасі.</p> : GROUNDBAITS.filter((item) => (gameState.groundbaitInventory[item.id] ?? 0) > 0).map((item) => {
                                const active = gameState.activeGroundbaitByLoc[gameState.currentLocationId]?.groundbaitId === item.id;
                                return <button key={item.id} type="button" disabled={!inFishing} onClick={() => onThrowGroundbait(item.id)} className={active ? 'w-full rounded-lg border border-emerald-400/50 bg-emerald-950/40 p-2.5 text-left text-xs text-emerald-200 disabled:opacity-40' : 'w-full rounded-lg border border-white/10 bg-black/20 p-2.5 text-left text-xs text-slate-200 disabled:opacity-40'}>
                                  {item.name} · {gameState.groundbaitInventory[item.id]} пач. — {active ? 'АКТИВНА' : 'ЗАКОРМИТИ ТОЧКУ'}
                                </button>;
                              })}
                            </div>
                          </div>
                        </>
                      )}
                      {renderEquipmentOptions(
                        'lure',
                        'Штучна приманка · блешня / воблер',
                        BAITS.filter((item) => item.category === 'lure' && (gameState.baitInventory[item.id] ?? 0) > 0)
                          .map((item) => ({ id: item.id, name: `${item.name} · ${gameState.baitInventory[item.id]} шт.` })),
                        gameState.equippedBaitId,
                        onEquipBait,
                      )}
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {tab === 'rods' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Вудки ({ownedRodIds.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RODS.filter((r) => ownedRodIds.includes(r.id)).map((r) => {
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
                Котушки ({gameState.ownedReelIds.filter((id) => REELS.some((item) => item.id === id)).length})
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
                Волосінь ({gameState.ownedLineIds.filter((id) => LINES.some((item) => item.id === id)).length})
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
                Поплавки ({gameState.ownedFloatIds.filter((id) => FLOATS.some((item) => item.id === id)).length})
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

          {tab === 'rigs' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">Годівниця</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FEEDERS.filter((f) => feederCatalogIds.includes(f.id) && ownedFeederIds.includes(f.id)).map((f) => {
                  const active = gameState.equippedFeederId === f.id;
                  return (
                    <button key={f.id} type="button" onClick={() => onEquipFeeder(f.id)} aria-pressed={active}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${active ? 'bg-emerald-950/60 border-emerald-400/60' : 'bg-[#070d0a] border-white/10 hover:border-white/25'}`}>
                      <CatalogPhoto query={f.id === 'feeder_spring' ? 'fishing spring feeder' : 'fishing cage feeder'} fallbackQueries={['fishing feeder']} alt={f.name} className="w-full h-24 rounded-lg mb-2" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100">{f.name}</span>
                        <span className={`dp-small-action-copy text-[10px] font-bold ${active ? 'text-emerald-300' : 'text-slate-400'}`}>{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                      </div>
                      <div className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{f.description}</div>
                    </button>
                  );
                })}
                {FEEDERS.filter((f) => feederCatalogIds.includes(f.id) && ownedFeederIds.includes(f.id)).length === 0 && (
                  <p className="dp-explanatory-copy col-span-full rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-slate-400">У рюкзаку немає придбаних годівниць. Придбати їх можна тільки в магазині.</p>
                )}
              </div>
            </section>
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
                        <div className="dp-explanatory-copy text-[11px] text-slate-400 mt-0.5 truncate">
                          {fl.targetNote}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

            </div>
          )}

          {tab === 'groundbaits' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">Прикормка для закорму поточної водойми</h3>
              {!inFishing && <p className="dp-explanatory-copy text-[11px] text-slate-400">Закормити точку можна безпосередньо на локації риболовлі.</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {GROUNDBAITS.map((item) => {
                  const qty = gameState.groundbaitInventory[item.id] ?? 0;
                  const active = gameState.activeGroundbaitByLoc[gameState.currentLocationId]?.groundbaitId === item.id;
                  return (
                    <button key={item.id} type="button" disabled={!inFishing || qty <= 0} onClick={() => onThrowGroundbait(item.id)}
                      className={`rounded-xl border p-3 text-left disabled:opacity-40 ${active ? 'border-emerald-400/60 bg-emerald-950/40' : 'border-white/10 bg-black/20'}`}>
                      <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-100">{item.name}</span><span className="text-xs font-mono-num text-amber-300">{qty} пач.</span></div>
                      <p className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{item.targetNote}</p>
                      <span className="dp-small-action-copy mt-2 block text-[10px] font-bold text-emerald-300">{active ? 'АКТИВНА НА ЦІЙ ТОЧЦІ' : 'ЗАКОРМИТИ ТОЧКУ'}</span>
                    </button>
                  );
                })}
              </div>
            </section>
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
                        className="p-3.5 rounded-xl border border-white/12 bg-[#070d0a] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-16 h-11 bg-[#040706] border border-white/10 rounded overflow-hidden shrink-0">
                              <FishIllustration species={sp} className="w-full h-full" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-100 truncate">{sp.name}</div>
                              <div className="text-[11px] text-slate-400 font-mono-num">{f.weightKg} кг · {f.lengthCm} см</div>
                            </div>
                          </div>
                          <span className="font-mono-num text-xs font-semibold text-amber-300 shrink-0">~₴ {f.value}</span>
                        </div>
                        {(() => {
                          const recipe = getWildlifeBaitRecipe(f.speciesId);
                          const output = recipe ? BAITS.find((bait) => bait.id === recipe.baitId) : undefined;
                          const amount = recipe ? getWildlifeBaitYield(f.speciesId, f) : 0;
                          if (!recipe || amount <= 0) return null;
                          return (
                            <button
                              type="button"
                              onClick={() => onProcessWildlife(f.uid)}
                              className="w-full min-h-10 rounded-lg border border-emerald-300/30 bg-emerald-900/30 px-3 py-2 text-left text-xs font-semibold text-white"
                            >
                              Переробити → {output?.name ?? 'наживка'} · +{amount} шт.
                            </button>
                          );
                        })()}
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
                        className="p-3.5 rounded-xl border border-white/12 bg-[#070d0a] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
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
                        {(() => {
                          const recipe = getWildlifeBaitRecipe(f.speciesId);
                          const output = recipe ? BAITS.find((bait) => bait.id === recipe.baitId) : undefined;
                          const amount = recipe ? getWildlifeBaitYield(f.speciesId, f) : 0;
                          if (!recipe || amount <= 0) return null;
                          return (
                            <button
                              type="button"
                              onClick={() => onProcessWildlife(f.uid)}
                              className="w-full min-h-10 rounded-lg border border-emerald-300/30 bg-emerald-900/30 px-3 py-2 text-left text-xs font-semibold text-white"
                            >
                              Переробити → {output?.name ?? 'наживка'} · +{amount} шт.
                            </button>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === 'gear' && (
            <section className="space-y-4">
              <div className="inventory-section-heading flex items-center justify-between gap-3"><div><div className="text-[9px] font-black uppercase tracking-[0.2em]">ПОШУКОВЕ СПОРЯДЖЕННЯ</div><h3 className="mt-1 text-base font-black">Металопошук</h3><p className="dp-explanatory-copy mt-1 text-[10px] text-slate-400">Металошукач і магніт — різні інструменти. Одночасно можна оснастити тільки один.</p></div><ScanSearch className="h-7 w-7 text-amber-200" /></div>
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
                          <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-100">
                            <img src={`${import.meta.env.BASE_URL}icons/game/${g.id === 'gear_metal_detector' ? '22_metal_detector.webp' : '18_tackle.webp'}`} alt="" aria-hidden="true" className="h-9 w-9 shrink-0 rounded-md object-cover" />
                            {g.name}
                          </span>
                          <span className="text-[10px] text-slate-400">{durText(g.id)}</span>
                        </div>
                        <p className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{g.description}</p>
                        <p className="dp-explanatory-copy mt-1 text-[11px] text-amber-200">{g.effectLabel}</p>
                        <button type="button" onClick={() => onToggleGearItem(g.id)} className={`mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold ${active ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-200'}`}>
                          <img src={`${import.meta.env.BASE_URL}icons/game/${active ? '39_sell.webp' : '38_buy.webp'}`} alt="" aria-hidden="true" className="h-5 w-5 rounded object-cover" />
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
                  <p className="dp-explanatory-copy rounded-xl border border-white/10 bg-[#070d0a] p-6 text-center text-xs text-slate-400">Поки немає витратних предметів.</p>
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
                {inFishing && <p className="dp-explanatory-copy text-[11px] text-slate-400">Провізію та Антирад можна поповнити у Тараса й Олега в Бункері «Щит-04».</p>}
              </section>


            </div>
          )}

          {tab === 'valuable' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-200">Карти та особливі предмети</h3>
              {valuableItems.length === 0 ? (
                <p className="dp-explanatory-copy rounded-xl border border-white/10 bg-[#070d0a] p-6 text-center text-xs text-slate-400">Особливих предметів поки немає.</p>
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
                            <div className="dp-explanatory-copy mt-1 text-[10px] text-slate-400">{item.description}</div>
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
                    <p className="dp-explanatory-copy mt-1 text-[11px] text-amber-100/65">Сирець обліковується партіями за фракціями. Кількість показана у штуках, загальна маса — у грамах. Обмін валюти доступний тільки для сирцю.</p>
                    <p className="dp-explanatory-copy mt-1 text-[10px] font-bold text-amber-300">Баланс валюти: {(gameState.amberShards ?? 0).toLocaleString('uk-UA', { maximumFractionDigits: 6 })} Бурштину</p>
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
              <p className="dp-explanatory-copy text-[11px] text-slate-400">Готові вироби — окремі предмети інвентарю. Їх можна продати на центральному базарі за гривні; це не валюта «Бурштин».</p>
              {amberProducts.length === 0 ? <div className="inventory-empty-state"><Gem className="mx-auto mb-2 h-9 w-9" /><b>Готових виробів поки немає</b><p className="dp-explanatory-copy">Забери їх у майстерні після завершення роботи.</p></div> : <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{amberProducts.map(product => <article key={product.uid} className="inventory-item-card flex items-center justify-between gap-3 rounded-xl border px-3 py-3"><div className="flex min-w-0 items-center gap-3"><div className="inventory-item-art flex h-14 w-14 shrink-0 items-center justify-center rounded-lg"><Gem className="h-8 w-8 text-amber-300" /></div><div className="min-w-0"><b className="block truncate text-xs">{product.name}</b><span className="mt-1 block text-[10px] text-slate-400">{product.category} · {AMBER_FRACTION_LABELS[product.fraction]} · {product.weightG.toFixed(2)} г</span></div></div><b className="shrink-0 text-xs text-amber-200">₴ {Math.round(product.marketValueUah).toLocaleString('uk-UA')}</b></article>)}</div>}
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
                  <p className="dp-explanatory-copy text-[10px] text-slate-500">Мітки показують фактичні місця, де персонаж викопав предмети. Фото й характеристики кожної знахідки — у списку нижче.</p>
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
                              <div className="dp-explanatory-copy text-[11px] text-slate-400">
                                День {entry.foundDay} · Стан {entry.conditionPct ?? 100}% · {def.weightKg < 1 ? `${Math.round(def.weightKg * 1000)} г` : `${def.weightKg.toFixed(2)} кг`}
                              </div>
                              <div className="mt-0.5 text-[10px] text-amber-200/80">
                                {({ common: 'Звичайна', uncommon: 'Незвичайна', rare: 'Рідкісна', epic: 'Епічна', legendary: 'Легендарна' } as Record<string, string>)[def.rarity]} · {def.marketGroup === 'scrap' ? 'Брухт' : def.marketGroup === 'coins' ? 'Монети' : def.marketGroup === 'jewelry' ? 'Прикраси' : def.marketGroup === 'relics' ? 'Реліквія' : 'Артефакт'}
                              </div>
                              <div className="dp-explanatory-copy mt-0.5 text-[10px] leading-snug text-slate-500 line-clamp-2">{def.description}</div>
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
        )}
      </div>
    </div>
  );
};
