import React, { useMemo, useState } from 'react';
import { Search, X, Info, MapPin, Waves, Fish, Pickaxe, Anchor } from 'lucide-react';
import { ALL_FAUNA_CATALOG } from '../game/catalogFauna';
import { DETECTOR_LOOT_CATALOG } from '../game/catalogDetector';
import { LootItemDef, FishSpeciesDef } from '../game/types';
import { BAITS, LOCATIONS, LOOT_ITEMS } from '../game/data';
import { CatalogPhoto } from './CatalogPhoto';
import { detectorPhotoSearch } from '../game/detectorPhotoSearch';
import { isBaitCompatibleWithSpecies } from '../game/fishingRules';

type MainTab = 'items' | 'fish';
type ItemGroup = 'all' | 'scrap' | 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
type FishGroup = 'normal' | 'mutants' | 'other';

const ITEM_GROUPS: { id: ItemGroup; label: string }[] = [
  { id: 'all', label: 'Усі знахідки' },
  { id: 'scrap', label: 'Сміття та брухт' },
  { id: 'common', label: 'Звичайні' },
  { id: 'uncommon', label: 'Незвичайні' },
  { id: 'rare', label: 'Рідкісні' },
  { id: 'epic', label: 'Епічні' },
  { id: 'legendary', label: 'Легендарні' },
];

const FISH_GROUPS: { id: FishGroup; label: string }[] = [
  { id: 'normal', label: 'Звичайні риби' },
  { id: 'mutants', label: 'Мутанти' },
  { id: 'other', label: 'Живність' },
];

function getItemGroup(item: LootItemDef): Exclude<ItemGroup, 'all'> {
  if (item.marketGroup === 'scrap') return 'scrap';
  return item.rarity;
}

function getItemTypeLabel(item: LootItemDef): string {
  if (item.marketGroup === 'scrap') return 'Сміття та брухт';
  if (item.marketGroup === 'coins') return 'Монета';
  if (item.marketGroup === 'jewelry') return 'Прикраса';
  if (item.marketGroup === 'artifacts' || item.category === 'artifact') return 'Артефакт';
  return 'Реліквія та знахідка';
}

function getFishingMethods(species: FishSpeciesDef) {
  return {
    float: BAITS.filter((bait) => isBaitCompatibleWithSpecies(species, bait, 'float')),
    feeder: BAITS.filter((bait) => isBaitCompatibleWithSpecies(species, bait, 'bottom')),
    spinning: BAITS.filter((bait) => isBaitCompatibleWithSpecies(species, bait, 'spinning')),
  };
}

function getSpeciesLocations(species: FishSpeciesDef) {
  return Object.values(LOCATIONS).filter((location) =>
    !location.isCity && !location.isBunker && !location.is3D &&
    location.speciesIds.includes(species.id)
  );
}

function getTimeLabel(time: FishSpeciesDef['preferredTime']) {
  return ({ day: 'День', night: 'Ніч', dusk: 'Сутінки', any: 'У будь-який час' })[time];
}

function getDepthLabel(depth: FishSpeciesDef['preferredDepth']) {
  return ({ surface: 'Поверхня', mid: 'Середній шар', bottom: 'Дно', any: 'Будь-яка глибина' })[depth ?? 'any'];
}

function getSpeciesKind(species: FishSpeciesDef) {
  return species.faunaKind ?? (species.isMutant ? 'mutant' : 'fish');
}

function isFishSpecies(species: FishSpeciesDef) {
  const kind = getSpeciesKind(species);
  return kind === 'fish' || (kind === 'mutant' && species.silhouetteKey !== 'crayfish' && !species.id.includes('crayfish'));
}

function getOtherSpeciesLabel(species: FishSpeciesDef) {
  const kind = getSpeciesKind(species);
  if (kind === 'crayfish' || species.id.includes('crayfish')) return 'Рак';
  if (kind === 'beetle') return 'Водяний жук';
  if (kind === 'insect') return 'Водяна комаха';
  if (kind === 'wildlife') return species.isMutant ? 'Мутант · живність' : 'Водяна та прибережна живність';
  return 'Інша живність';
}


interface Props { onClose: () => void; }

export const HomeGalleryModal: React.FC<Props> = ({ onClose }) => {
  const [mainTab, setMainTab] = useState<MainTab>('items');
  const [itemGroup, setItemGroup] = useState<ItemGroup>('all');
  const [fishGroup, setFishGroup] = useState<FishGroup>('normal');
  const [query, setQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<FishSpeciesDef | null>(null);
  const [selectedItem, setSelectedItem] = useState<LootItemDef | null>(null);

  const items = useMemo(() => {
    const all = DETECTOR_LOOT_CATALOG
      .filter((item) => item.category !== 'consumable' || item.id.startsWith('mdx_'));
    const q = query.trim().toLocaleLowerCase('uk-UA');
    return all.filter((item) => {
      if (itemGroup !== 'all' && getItemGroup(item) !== itemGroup) return false;
      return !q || item.name.toLocaleLowerCase('uk-UA').includes(q) || item.description.toLocaleLowerCase('uk-UA').includes(q) || item.id.toLowerCase().includes(q);
    });
  }, [itemGroup, query]);

  const fish = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('uk-UA');
    return ALL_FAUNA_CATALOG.filter((species) => {
      const kind = getSpeciesKind(species);
      const fishLike = isFishSpecies(species);
      const mutant = species.isMutant || kind === 'mutant';
      if (fishGroup === 'normal' && (!fishLike || mutant)) return false;
      if (fishGroup === 'mutants' && (!fishLike || !mutant)) return false;
      if (fishGroup === 'other' && fishLike) return false;
      return !q || species.name.toLocaleLowerCase('uk-UA').includes(q) || species.latinName.toLowerCase().includes(q) || species.description.toLocaleLowerCase('uk-UA').includes(q);
    });
  }, [fishGroup, query]);

  const subGroups = mainTab === 'items' ? ITEM_GROUPS : FISH_GROUPS;
  const selectedGroup = mainTab === 'items' ? itemGroup : fishGroup;
  const setGroup = (value: string) => mainTab === 'items' ? setItemGroup(value as ItemGroup) : setFishGroup(value as FishGroup);

  return (
    <div className="dp-home-gallery fixed inset-0 z-[120] flex items-center justify-center bg-[#020604]/90 p-2 sm:p-4" onClick={onClose}>
      <section className="home-gallery-window rpg-window flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-[#09120e] text-slate-100 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-[#3b3020] to-[#101a14] px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-lg font-bold text-amber-100">Галерея знахідок, риб і живності</h2>
            <p className="dp-explanatory-copy text-[11px] text-slate-400">Довідник улову, наживок, снастей і знахідок Полісся</p>
          </div>
          <button onClick={onClose} aria-label="Закрити галерею" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/30"><X size={19}/></button>
        </header>

        <div className="shrink-0 border-b border-white/10 bg-[#060d09] p-3">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button onClick={() => { setMainTab('items'); setQuery(''); }} className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${mainTab === 'items' ? 'gallery-tab-active border-amber-300/50 bg-amber-900/40 text-amber-100' : 'border-white/10 bg-white/5 text-slate-300'}`}>Предмети металошукачем</button>
            <button onClick={() => { setMainTab('fish'); setQuery(''); }} className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${mainTab === 'fish' ? 'gallery-tab-active border-emerald-300/50 bg-emerald-900/40 text-emerald-100' : 'border-white/10 bg-white/5 text-slate-300'}`}>Риби та живність</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {subGroups.map((group) => <button key={group.id} onClick={() => setGroup(group.id)} className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${selectedGroup === group.id ? 'border-emerald-300/50 bg-emerald-800/60 text-emerald-100' : 'border-white/10 bg-white/5 text-slate-300'}`}>{group.label}</button>)}
          </div>
          <div className="relative mt-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={mainTab === 'items' ? 'Пошук предмета за назвою…' : 'Пошук виду за назвою або латинською назвою…'} className="w-full rounded-lg border border-white/10 bg-black/35 py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-emerald-400/50"/>
          </div>
          <div className="mt-2 text-[10px] text-slate-500">{mainTab === 'items' ? `Предметів у вибірці: ${items.length}` : `Видів у вибірці: ${fish.length}`} · Фото завантажуються з того самого вебджерела, що й у рюкзаку</div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {mainTab === 'items' ? (
            items.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {items.map((item) => {
                const group = getItemGroup(item);
                const photo = detectorPhotoSearch(item.id, item.name);
                const preciseQuery = photo.query;
                return <button type="button" key={item.id} onClick={() => setSelectedItem(item)} className="group overflow-hidden rounded-xl border border-white/10 bg-[#0d1912] text-left transition hover:border-amber-300/50 focus:outline-none focus:ring-2 focus:ring-amber-300/60">
                  <div className="aspect-[4/3] bg-black/30 p-1.5">
                    <CatalogPhoto query={preciseQuery} src={photo.src} alt={item.name} strict={group !== 'scrap'} emptyLabel="Точне фото ще не додано" className="h-full w-full rounded-lg"/>
                  </div>
                  <div className="p-2.5">
                    <div className="mb-1 text-[9px] uppercase tracking-wide text-amber-300/80">{getItemTypeLabel(item)} · {ITEM_GROUPS.find((g) => g.id === group)?.label}</div>
                    <h3 className="text-xs font-semibold leading-snug text-slate-100">{item.name}</h3>
                    <p className="dp-explanatory-copy mt-1 line-clamp-2 text-[10px] leading-snug text-slate-500">{item.description}</p>
                    <div className="mt-2 flex items-center justify-end gap-1 text-[10px] font-semibold text-amber-200"><Info size={12}/> Як знайти</div>
                  </div>
                </button>;
              })}
            </div> : <p className="dp-explanatory-copy p-8 text-center text-sm text-slate-400">Предметів за таким запитом не знайдено.</p>
          ) : (
            fish.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {fish.map((species) => {
                const kind = getSpeciesKind(species);
                const mutant = species.isMutant || kind === 'mutant';
                const fishLike = isFishSpecies(species);
                const search = species.latinName.trim();
                const mutantPhoto = mutant;
                return <button type="button" key={species.id} onClick={() => setSelectedSpecies(species)} className="group overflow-hidden rounded-xl border border-white/10 bg-[#0d1912] text-left transition hover:border-emerald-300/50 focus:outline-none focus:ring-2 focus:ring-emerald-300/60">
                  <div className="aspect-[4/3] bg-black/30 p-1.5">
                    {mutantPhoto ? <div className="flex h-full items-center justify-center p-3 text-center text-[11px] text-cyan-200/80">Аномальний вид — реальне фото не використовується</div> : <CatalogPhoto query={search} alt={species.name} strict emptyLabel="Точне фото цього виду ще не додано" className="h-full w-full rounded-lg"/>}
                  </div>
                  <div className="p-2.5">
                    <div className={`mb-1 text-[9px] uppercase tracking-wide ${mutant ? 'text-cyan-300' : 'text-emerald-300'}`}>{fishLike ? (mutant ? 'Мутант' : 'Прісноводна риба') : getOtherSpeciesLabel(species)}</div>
                    <h3 className="text-xs font-semibold leading-snug text-slate-100">{species.name}</h3>
                    <p className="mt-1 text-[10px] italic text-slate-500">{species.latinName}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{species.minWeightKg}–{species.maxWeightKg} кг</p>
                    <div className="mt-2 flex items-center justify-end gap-1 text-[10px] font-semibold text-emerald-200"><Info size={12}/> Де і як спіймати</div>
                  </div>
                </button>;
              })}
            </div> : <p className="dp-explanatory-copy p-8 text-center text-sm text-slate-400">Видів за таким запитом не знайдено.</p>
          )}
        </div>
      </section>

      {(selectedSpecies || selectedItem) && (
        <div className="fixed inset-0 z-[145] flex items-center justify-center bg-black/80 p-3 sm:p-5" onClick={() => { setSelectedSpecies(null); setSelectedItem(null); }}>
          <section className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-200/30 bg-[#101a13] text-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#263323] px-4 py-3">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">{selectedSpecies ? 'Довідка про улов' : 'Довідка про знахідку'}</div>
                <h3 className="truncate text-base font-bold text-white">{selectedSpecies?.name ?? selectedItem?.name}</h3>
              </div>
              <button type="button" onClick={() => { setSelectedSpecies(null); setSelectedItem(null); }} aria-label="Закрити довідку" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/30"><X size={19}/></button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {selectedSpecies ? (() => {
                const methods = getFishingMethods(selectedSpecies);
                const locations = getSpeciesLocations(selectedSpecies);
                const methodCount = Number(methods.float.length > 0) + Number(methods.feeder.length > 0) + Number(methods.spinning.length > 0);
                return <div className="space-y-4">
                  <div className="grid grid-cols-[112px_1fr] gap-3 sm:grid-cols-[160px_1fr]">
                    <div className="aspect-square overflow-hidden rounded-xl border border-white/10 bg-black/30 p-1">
                      {selectedSpecies.isMutant || getSpeciesKind(selectedSpecies) === 'mutant'
                        ? <div className="flex h-full items-center justify-center p-2 text-center text-xs text-cyan-200">Аномальний вид</div>
                        : <CatalogPhoto query={selectedSpecies.latinName.trim()} alt={selectedSpecies.name} strict emptyLabel="Фото ще не додано" className="h-full w-full rounded-lg"/>}
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs italic text-slate-300">{selectedSpecies.latinName}</p>
                      <p className="text-sm leading-relaxed text-slate-200">{selectedSpecies.description}</p>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="rounded-lg bg-white/10 px-2 py-1">Вага: {selectedSpecies.minWeightKg}–{selectedSpecies.maxWeightKg} кг</span>
                        {selectedSpecies.minLengthCm != null && selectedSpecies.maxLengthCm != null && <span className="rounded-lg bg-white/10 px-2 py-1">Довжина: {selectedSpecies.minLengthCm}–{selectedSpecies.maxLengthCm} см</span>}
                        <span className="rounded-lg bg-white/10 px-2 py-1">Глибина: {getDepthLabel(selectedSpecies.preferredDepth)}</span>
                        <span className="rounded-lg bg-white/10 px-2 py-1">Час: {getTimeLabel(selectedSpecies.preferredTime)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-300/20 bg-emerald-950/25 p-3">
                    <h4 className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-100"><MapPin size={16}/> Де ловиться</h4>
                    {locations.length
                      ? <div className="flex flex-wrap gap-2">{locations.map((location) => <span key={location.id} className="rounded-lg border border-white/10 bg-black/20 px-2.5 py-1.5 text-xs">{location.name}</span>)}</div>
                      : <p className="text-xs text-amber-100">Цей вид поки не прив’язаний до жодної доступної водойми в каталозі.</p>}
                  </div>

                  <div className="space-y-3">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-amber-100"><Anchor size={16}/> Як спіймати</h4>
                    {methods.float.length > 0 && <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-white"><Waves size={15}/> Поплавкова вудка</div>
                      <p className="mb-2 text-[11px] text-slate-300">Підходять зазначені в каталозі природні, рослинні та аномальні наживки.</p>
                      <div className="flex flex-wrap gap-1.5">{methods.float.map((bait) => <span key={bait.id} className="rounded-md bg-emerald-900/50 px-2 py-1 text-xs text-emerald-100">{bait.name}</span>)}</div>
                    </div>}
                    {methods.feeder.length > 0 && <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-white"><Anchor size={15}/> Донка / фідер</div>
                      <p className="mb-2 text-[11px] text-slate-300">Донна снасть із наживками, сумісними з цим видом.</p>
                      <div className="flex flex-wrap gap-1.5">{methods.feeder.map((bait) => <span key={bait.id} className="rounded-md bg-emerald-900/50 px-2 py-1 text-xs text-emerald-100">{bait.name}</span>)}</div>
                    </div>}
                    {methods.spinning.length > 0 && <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-white"><Fish size={15}/> Спінінг</div>
                      <p className="mb-2 text-[11px] text-slate-300">Штучні приманки, які визначені для цього виду.</p>
                      <div className="flex flex-wrap gap-1.5">{methods.spinning.map((bait) => <span key={bait.id} className="rounded-md bg-sky-900/50 px-2 py-1 text-xs text-sky-100">{bait.name}</span>)}</div>
                    </div>}
                    {methodCount === 0 && <p className="rounded-xl border border-amber-200/20 bg-amber-950/20 p-3 text-xs text-amber-100">Для цього виду в каталозі ще не задано сумісної наживки та способу лову. Не підбираємо їх навмання.</p>}
                  </div>
                  {selectedSpecies.habitat && <p className="text-xs text-slate-300"><strong className="text-white">Місце тримання:</strong> {selectedSpecies.habitat}</p>}
                  {selectedSpecies.behavior && <p className="text-xs text-slate-300"><strong className="text-white">Поведінка:</strong> {selectedSpecies.behavior}</p>}
                  {selectedSpecies.anomalyNote && <p className="rounded-lg border border-cyan-300/20 bg-cyan-950/20 p-3 text-xs text-cyan-100">{selectedSpecies.anomalyNote}</p>}
                </div>;
              })() : selectedItem && (
                <div className="space-y-4">
                  <div className="grid grid-cols-[112px_1fr] gap-3 sm:grid-cols-[160px_1fr]">
                    <div className="aspect-square overflow-hidden rounded-xl border border-white/10 bg-black/30 p-1">
                      {(() => { const photo = detectorPhotoSearch(selectedItem.id, selectedItem.name); return <CatalogPhoto query={photo.query} src={photo.src} alt={selectedItem.name} strict={selectedItem.rarity !== 'common'} emptyLabel="Точне фото ще не додано" className="h-full w-full rounded-lg"/>; })()}
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm leading-relaxed text-slate-200">{selectedItem.description}</p>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="rounded-lg bg-white/10 px-2 py-1">Рідкість: {ITEM_GROUPS.find((g) => g.id === selectedItem.rarity)?.label ?? selectedItem.rarity}</span>
                        <span className="rounded-lg bg-white/10 px-2 py-1">Вага: {selectedItem.weightKg} кг</span>
                        <span className="rounded-lg bg-white/10 px-2 py-1">Базова оцінка: {selectedItem.sellValue} ₴</span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-300/20 bg-amber-950/20 p-3">
                    <h4 className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-100"><Pickaxe size={16}/> Як знайти</h4>
                    <p className="text-xs leading-relaxed text-slate-200">Цю знахідку шукають металошукачем: проскануй сигнал на пошуковій точці та розкопай позначене місце. Рідкість предмета визначає категорію випадіння; покращення рівня металошукача підвищує шанси на цінніші категорії.</p>
                    <p className="mt-2 text-xs text-slate-300">У грі точки генеруються трьох типів: старе подвір’я — 25%, стара оселя — 25%, поле — 50%. Усі типи можуть містити знахідки з цього каталогу; окремої прив’язки більшості предметів до конкретної водойми чи населеного пункту немає.</p>
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-semibold text-white">Шанс категорій за рівнем металошукача (після 28% порожньої ями):</p>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[390px] border-collapse text-[10px] text-slate-200">
                          <thead><tr className="border-b border-white/10 text-slate-400"><th className="px-1.5 py-1 text-left">Рівень</th><th className="px-1.5 py-1">Брухт</th><th className="px-1.5 py-1">Звич./незвич.</th><th className="px-1.5 py-1">Рідкісні</th><th className="px-1.5 py-1">Епічні</th><th className="px-1.5 py-1">Легендарні</th></tr></thead>
                          <tbody>
                            {[
                              ['1', '46%', '12%', '9%', '3,5%', '1,5%'],
                              ['2', '44%', '12,5%', '10%', '4%', '1,5%'],
                              ['3', '42%', '13%', '11%', '4,5%', '1,5%'],
                              ['4', '40%', '13,5%', '12%', '5%', '1,5%'],
                              ['5', '38%', '14%', '13%', '5,5%', '1,5%'],
                            ].map((row) => <tr key={row[0]} className="border-b border-white/5"><td className="px-1.5 py-1 font-semibold">{row[0]}</td>{row.slice(1).map((value, index) => <td key={index} className="px-1.5 py-1 text-center">{value}</td>)}</tr>)}
                          </tbody>
                        </table>
                      </div>
                      <p className="text-[11px] text-slate-400">Це шанси категорій серед усіх спроб; 28% окремо припадає на порожню яму. Усередині категорії предмети мають різну вагу випадіння, тому відсоток категорії не є особистим шансом саме цієї речі.</p>
                    </div>
                    {selectedItem.id === 'mdx_treasure_map' && <p className="mt-2 text-xs text-amber-100">Карта діє на одне наступне розкопування: підвищує шанси корисних категорій на 50%, не змінюючи 28% порожньої ями. На старому подвір’ї та біля старої оселі її вага у виборі предметів утричі більша, ніж на полі.</p>}
                  </div>
                  {selectedItem.containerContents?.length ? <p className="text-xs text-slate-300"><strong className="text-white">Що може бути всередині:</strong> {selectedItem.containerContents.map((id) => LOOT_ITEMS.find((item) => item.id === id)?.name ?? id).join(', ')}</p> : null}
                  {selectedItem.category === 'consumable' && selectedItem.effectLabel && <p className="rounded-lg border border-emerald-300/20 bg-emerald-950/20 p-3 text-xs text-emerald-100">{selectedItem.effectLabel}</p>}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
