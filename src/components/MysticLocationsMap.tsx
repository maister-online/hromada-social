import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import mysticLocationsMap from '../../Placing_mystic_locations_on_map_43be5d85_2K.jpg';

type Zone = { id: number; name: string; x: number; y: number; w: number; h: number };

const FIREBASE_PROJECT_ID = 'rokitne--yahmyrov';
const FIRESTORE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/gameConfig/ihorevaPushchaMap`;
const BUNKER_TOP_VIEW_URL = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Вид_зверху_90_градусів_1e997aa4_2K.jpg')}`;

const DEFAULT_ZONES: Zone[] = [
  { id: 1, name: 'Старий дуб', x: 5, y: 8, w: 25, h: 19 },
  { id: 2, name: 'Княжий курган', x: 37, y: 6, w: 25, h: 19 },
  { id: 3, name: 'Чорне болото', x: 69, y: 8, w: 25, h: 19 },
  { id: 4, name: 'Забута каплиця', x: 5, y: 39, w: 25, h: 19 },
  { id: 5, name: 'Дерево шепоту', x: 37, y: 39, w: 25, h: 19 },
  { id: 6, name: 'Підземний бункер', x: 69, y: 39, w: 25, h: 19 },
  { id: 7, name: 'Зниклий хутір', x: 5, y: 72, w: 25, h: 19 },
  { id: 8, name: 'Чорне озеро', x: 37, y: 72, w: 25, h: 19 },
  { id: 9, name: 'Криниця бажань', x: 69, y: 72, w: 25, h: 19 },
];

export const MysticLocationsMap: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [zones, setZones] = useState<Zone[]>(DEFAULT_ZONES);
  const [showBunkerPhoto, setShowBunkerPhoto] = useState(false);
  const [bunkerPhotoFailed, setBunkerPhotoFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(FIRESTORE_URL)
      .then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(`Firestore: ${response.status}`);
        return response.json();
      })
      .then((document) => {
        if (!active) return;
        const json = document?.fields?.zonesJson?.stringValue;
        if (json) {
          const parsed = JSON.parse(json) as Zone[];
          if (Array.isArray(parsed) && parsed.length === 9) {
            setZones(parsed.map((zone, index) => ({ ...DEFAULT_ZONES[index], ...zone, id: index + 1 })));
          }
        }
      })
      .catch((error) => console.error('Не вдалося завантажити збережені координати карти:', error));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!showBunkerPhoto) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowBunkerPhoto(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBunkerPhoto]);

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#080d0b] select-none">
      <div className="absolute inset-0 flex items-center justify-center p-1">
        <div className="relative inline-block max-h-full max-w-full">
          <img src={mysticLocationsMap} alt="Карта Ігоревої пущі" className="block max-h-[100dvh] max-w-[100vw] h-auto w-auto object-contain" draggable={false} />
          {zones.map((zone) => (
            <div
              key={zone.id}
              className={zone.id === 6
                ? "absolute rounded-md border border-amber-200/30 bg-amber-300/[0.04] transition-colors hover:bg-amber-300/15"
                : "absolute rounded-md border border-transparent bg-transparent"}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
            >
              {zone.id === 6 && (
                <button
                  type="button"
                  onClick={() => { setBunkerPhotoFailed(false); setShowBunkerPhoto(true); }}
                  aria-label="Відкрити фото: Підземний бункер"
                  title="Відкрити фото бункера"
                  className="absolute inset-0 z-10 cursor-pointer rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200"
                />
              )}
              <span className="pointer-events-none absolute left-1 right-1 top-1 rounded-sm bg-black/55 px-1.5 py-1 text-center text-[10px] font-extrabold leading-tight text-[#f4dfad] shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-xs" style={{ fontFamily: '"Cormorant SC", "Palatino Linotype", Georgia, serif', letterSpacing: '0.045em', textShadow: '0 1px 1px #000, 0 0 5px #000' }}>
                {zone.id}. {zone.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {showBunkerPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-2 sm:p-5"
          onClick={() => setShowBunkerPhoto(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Фото локації Підземний бункер"
        >
          <button
            type="button"
            onClick={() => setShowBunkerPhoto(false)}
            aria-label="Закрити фото"
            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/70 text-white shadow-xl"
          >
            <X className="h-6 w-6" />
          </button>
          {!bunkerPhotoFailed ? (
            <img
              src={BUNKER_TOP_VIEW_URL}
              alt="Вид на локацію Підземний бункер зверху"
              onError={() => setBunkerPhotoFailed(true)}
              onClick={(event) => event.stopPropagation()}
              className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
              draggable={false}
            />
          ) : (
            <div className="max-w-sm rounded-xl border border-amber-200/20 bg-[#101711] p-5 text-center text-white" onClick={(event) => event.stopPropagation()}>
              <p className="font-bold text-amber-100">Фото бункера поки не завантажилося</p>
              <p className="mt-2 text-xs leading-relaxed text-white/60">Перевір шлях до файла в public/assets. Після появи файла за цим шляхом фото відкриватиметься тут.</p>
              <button type="button" onClick={() => setBunkerPhotoFailed(false)} className="mt-4 rounded-lg border border-white/20 px-4 py-2 text-xs font-bold">Спробувати ще раз</button>
            </div>
          )}
        </div>
      )}

      <button type="button" onClick={onBack}
        className="absolute bottom-3 left-3 z-30 rounded-lg border border-white/25 bg-black/80 px-3 py-2 text-xs font-semibold text-white shadow-lg"
        style={{ paddingBottom: 'max(.5rem, env(safe-area-inset-bottom))' }}>Назад</button>
    </div>
  );
};
