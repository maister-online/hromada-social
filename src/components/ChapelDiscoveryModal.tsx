import React from 'react';
import { X, Radar, PackageCheck, Trophy } from 'lucide-react';
import { LOOT_MAP } from '../game/data';
import { detectorPhotoSearch } from '../game/detectorPhotoSearch';
import { CatalogPhoto } from './CatalogPhoto';

interface ChapelDiscoveryModalProps {
  itemId: string;
  vdi: number;
  metal: string;
  depthCm: number;
  foundDay?: number;
  onClose: () => void;
}

export const ChapelDiscoveryModal: React.FC<ChapelDiscoveryModalProps> = ({ itemId, vdi, metal, depthCm, foundDay = 1, onClose }) => {
  const [showcaseStatus, setShowcaseStatus] = React.useState('');
  React.useEffect(() => {
    const handleResult = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setShowcaseStatus(detail?.message ?? 'Статус публікації оновлено.');
    };
    window.addEventListener('polissia:showcase-result', handleResult);
    return () => window.removeEventListener('polissia:showcase-result', handleResult);
  }, []);
  const item = LOOT_MAP[itemId];
  if (!item) return null;
  const photo = detectorPhotoSearch(item.id, item.name);
  const rarityLabel: Record<string, string> = {
    common: 'звичайна',
    uncommon: 'незвичайна',
    rare: 'рідкісна',
    epic: 'епічна',
    legendary: 'легендарна',
  };
  const groupLabel: Record<string, string> = {
    scrap: 'Брухт',
    coins: 'Монети',
    jewelry: 'Прикраси',
    relics: 'Реліквії',
    artifacts: 'Артефакти',
  };

  return (
    <div className="dp-chapel-discovery fixed inset-0 z-[320] flex items-center justify-center overflow-y-auto bg-black/75 p-4 pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))]" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="chapel-discovery-title" className="rpg-window my-auto w-full max-w-sm p-5 text-center" onClick={(event) => event.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label="Закрити картку знахідки" className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
          <X className="h-4 w-4" />
        </button>
        <div className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-300">Знахідку знайдено · Забута каплиця</div>
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/10">
          <Radar className="h-9 w-9 text-emerald-200" />
        </div>
        <div className="mx-auto mb-3 h-36 w-full max-w-[260px] overflow-hidden rounded-xl border border-emerald-200/25 bg-black/40 shadow-lg">
          <CatalogPhoto query={photo.query} fallbackQueries={photo.fallback} src={photo.src} strict alt={item.name} className="h-full w-full rounded-md" />
        </div>
        <h2 id="chapel-discovery-title" className="text-xl font-black text-emerald-200">{item.name}</h2>
        <p className="dp-explanatory-copy mt-1 text-xs text-slate-300">{item.description}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-left text-[11px] text-slate-300">
          <div className="rounded-lg bg-white/5 p-2">Рідкість: <b className="text-amber-200">{rarityLabel[item.rarity] ?? item.rarity}</b></div>
          <div className="rounded-lg bg-white/5 p-2">Стан: <b className="text-emerald-200">100%</b></div>
          <div className="rounded-lg bg-white/5 p-2">Вага: <b>{item.weightKg < 1 ? Math.round(item.weightKg * 1000) + ' г' : item.weightKg.toFixed(2) + ' кг'}</b></div>
          <div className="rounded-lg bg-white/5 p-2">Група: <b>{groupLabel[item.marketGroup ?? ''] ?? 'Знахідка'}</b></div>
          <div className="rounded-lg bg-white/5 p-2">VDI: <b className="text-emerald-200">{vdi}</b></div>
          <div className="rounded-lg bg-white/5 p-2">Метал: <b>{metal}</b></div>
          <div className="rounded-lg bg-white/5 p-2">Глибина: <b>{depthCm} см</b></div>
          <div className="rounded-lg bg-white/5 p-2">Скупка: <b className="text-amber-200">₴ {item.sellValue.toLocaleString('uk-UA')}</b></div>
        </div>
        {(['epic', 'legendary'] as string[]).includes(item.rarity) && (
          <button
            type="button"
            onClick={() => { setShowcaseStatus('Надсилаю знахідку в чат…'); window.dispatchEvent(new CustomEvent('polissia:showcase-loot', { detail: {
              itemId: item.id,
              itemName: item.name,
              rarity: item.rarity,
              value: item.sellValue,
              weightKg: item.weightKg,
              conditionPct: 100,
              foundDay,
              category: item.marketGroup ?? 'Знахідка',
            } })); }}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-fuchsia-200/40 bg-fuchsia-500/15 px-4 text-sm font-extrabold text-fuchsia-100 active:scale-[.98]"
          >
            <Trophy className="h-4 w-4" /> ПОХВАЛИТИСЯ У ЧАТІ
          </button>
        )}
        {showcaseStatus && <p role="status" aria-live="polite" className="mt-2 text-xs font-semibold text-fuchsia-200">{showcaseStatus}</p>}
        <button type="button" onClick={onClose} className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-amber-200/40 bg-amber-500/20 px-4 text-sm font-extrabold text-amber-100">
          <PackageCheck className="h-4 w-4" /> ДО РЮКЗАКА
        </button>
        <p className="dp-explanatory-copy mt-2 text-[10px] text-slate-500">Предмет уже зараховано до розділу «Знахідки» у рюкзаку.</p>
      </section>
    </div>
  );
};
