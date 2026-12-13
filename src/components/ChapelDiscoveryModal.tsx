import React from 'react';
import { X, ScanSearch, PackageCheck } from 'lucide-react';
import { LOOT_MAP } from '../game/data';
import { detectorPhotoSearch } from '../game/detectorPhotoSearch';
import { CatalogPhoto } from './CatalogPhoto';
import { ItemIllustration } from './ItemIllustration';

interface ChapelDiscoveryModalProps {
  itemId: string;
  vdi: number;
  metal: string;
  depthCm: number;
  onClose: () => void;
}

export const ChapelDiscoveryModal: React.FC<ChapelDiscoveryModalProps> = ({
  itemId,
  vdi,
  metal,
  depthCm,
  onClose,
}) => {
  const item = LOOT_MAP[itemId];
  if (!item) return null;
  const photo = detectorPhotoSearch(item.id, item.name);
  const rarityLabel: Record<string, string> = {
    common: 'Звичайна',
    uncommon: 'Незвичайна',
    rare: 'Рідкісна',
    epic: 'Епічна',
    legendary: 'Легендарна',
  };

  return (
    <div className="fixed inset-0 z-[320] flex items-center justify-center overflow-y-auto bg-black/85 p-3 pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))]" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="chapel-discovery-title" className="relative my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-amber-300/40 bg-[#101812] shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-amber-200/15 bg-[#17231a] px-4 py-3">
          <div className="flex items-center gap-2 text-amber-200">
            <ScanSearch className="h-5 w-5" />
            <span className="text-[10px] font-black tracking-[.18em]">МЕТАЛОШУКАЧ · ЗНАХІДКА</span>
          </div>
          <button type="button" onClick={onClose} aria-label="Закрити картку знахідки" className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/25 text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Забута каплиця</p>
              <h2 id="chapel-discovery-title" className="mt-1 text-xl font-black leading-tight text-white">{item.name}</h2>
              <p className="mt-1 text-xs text-amber-200">{rarityLabel[item.rarity] ?? item.rarity}</p>
            </div>
            <span className="shrink-0 rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-sm font-black tabular-nums text-amber-200">₴ {item.sellValue.toLocaleString('uk-UA')}</span>
          </div>

          <div className="overflow-hidden rounded-xl border border-white/15 bg-[#050906]">
            {photo.src ? (
              <CatalogPhoto query={photo.query} fallbackQueries={photo.fallback} src={photo.src} strict alt={item.name} className="h-56 w-full sm:h-64" emptyLabel="Фото цього предмета поки відсутнє в музейному каталозі" />
            ) : (
              <div className="flex h-56 items-center justify-center bg-gradient-to-br from-[#18231b] to-[#050906] sm:h-64">
                <ItemIllustration item={item} className="h-40 w-52" />
              </div>
            )}
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-300">{item.description}</p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-white/10 bg-black/25 p-2.5 text-center">
              <span className="block text-[9px] uppercase tracking-wide text-slate-400">VDI</span>
              <strong className="mt-1 block text-xl font-black tabular-nums text-emerald-300">{vdi}</strong>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/25 p-2.5 text-center">
              <span className="block text-[9px] uppercase tracking-wide text-slate-400">Метал</span>
              <strong className="mt-1 block text-xs font-bold text-slate-100">{metal}</strong>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/25 p-2.5 text-center">
              <span className="block text-[9px] uppercase tracking-wide text-slate-400">Глибина</span>
              <strong className="mt-1 block text-xl font-black tabular-nums text-amber-200">{depthCm} см</strong>
            </div>
          </div>

          <button type="button" onClick={onClose} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-500/15 px-4 text-sm font-black text-emerald-100 active:scale-[.99]">
            <PackageCheck className="h-5 w-5" /> ДО РЮКЗАКА
          </button>
          <p className="mt-2 text-center text-[10px] text-slate-500">Предмет уже зараховано до розділу «Знахідки» у рюкзаку.</p>
        </div>
      </section>
    </div>
  );
};
