import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ALL_FAUNA_CATALOG } from '../game/catalogFauna';
import { DETECTOR_LOOT_CATALOG } from '../game/catalogDetector';
import { LootItemDef, FishSpeciesDef } from '../game/types';
import { CatalogPhoto } from './CatalogPhoto';
import { detectorPhotoSearch } from '../game/detectorPhotoSearch';

type MainTab = 'items' | 'fish';
type ItemGroup = 'all' | 'scrap' | 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
type FishGroup = 'all' | 'normal' | 'mutants' | 'other';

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
  { id: 'all', label: 'Усі риби' },
  { id: 'normal', label: 'Звичайні риби' },
  { id: 'mutants', label: 'Мутанти' },
  { id: 'other', label: 'Інше' },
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
  const [fishGroup, setFishGroup] = useState<FishGroup>('all');
  const [query, setQuery] = useState('');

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
            <h2 className="text-lg font-bold text-amber-100">Галерея знахідок і риб</h2>
            <p className="dp-explanatory-copy text-[11px] text-slate-400">Повний довідник предметів металошукача та риб Полісся</p>
          </div>
          <button onClick={onClose} aria-label="Закрити галерею" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/30"><X size={19}/></button>
        </header>

        <div className="shrink-0 border-b border-white/10 bg-[#060d09] p-3">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button onClick={() => { setMainTab('items'); setQuery(''); }} className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${mainTab === 'items' ? 'gallery-tab-active border-amber-300/50 bg-amber-900/40 text-amber-100' : 'border-white/10 bg-white/5 text-slate-300'}`}>Предмети металошукачем</button>
            <button onClick={() => { setMainTab('fish'); setQuery(''); }} className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${mainTab === 'fish' ? 'gallery-tab-active border-emerald-300/50 bg-emerald-900/40 text-emerald-100' : 'border-white/10 bg-white/5 text-slate-300'}`}>Риби</button>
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
                return <article key={item.id} className="overflow-hidden rounded-xl border border-white/10 bg-[#0d1912]">
                  <div className="aspect-[4/3] bg-black/30 p-1.5">
                    <CatalogPhoto query={preciseQuery} src={photo.src} alt={item.name} strict={group !== 'scrap'} emptyLabel="Точне фото ще не додано" className="h-full w-full rounded-lg"/>
                  </div>
                  <div className="p-2.5">
                    <div className="mb-1 text-[9px] uppercase tracking-wide text-amber-300/80">{getItemTypeLabel(item)} · {ITEM_GROUPS.find((g) => g.id === group)?.label}</div>
                    <h3 className="text-xs font-semibold leading-snug text-slate-100">{item.name}</h3>
                    <p className="dp-explanatory-copy mt-1 line-clamp-2 text-[10px] leading-snug text-slate-500">{item.description}</p>
                  </div>
                </article>;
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
                return <article key={species.id} className="overflow-hidden rounded-xl border border-white/10 bg-[#0d1912]">
                  <div className="aspect-[4/3] bg-black/30 p-1.5">
                    {mutantPhoto ? <div className="flex h-full items-center justify-center p-3 text-center text-[11px] text-cyan-200/80">Аномальний вид — реальне фото не використовується</div> : <CatalogPhoto query={search} alt={species.name} strict emptyLabel="Точне фото цього виду ще не додано" className="h-full w-full rounded-lg"/>}
                  </div>
                  <div className="p-2.5">
                    <div className={`mb-1 text-[9px] uppercase tracking-wide ${mutant ? 'text-cyan-300' : 'text-emerald-300'}`}>{fishLike ? (mutant ? 'Мутант' : 'Прісноводна риба') : getOtherSpeciesLabel(species)}</div>
                    <h3 className="text-xs font-semibold leading-snug text-slate-100">{species.name}</h3>
                    <p className="mt-1 text-[10px] italic text-slate-500">{species.latinName}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{species.minWeightKg}–{species.maxWeightKg} кг</p>
                  </div>
                </article>;
              })}
            </div> : <p className="dp-explanatory-copy p-8 text-center text-sm text-slate-400">Риб за таким запитом не знайдено.</p>
          )}
        </div>
      </section>
    </div>
  );
};
