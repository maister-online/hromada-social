import React, { useEffect, useState } from 'react';
import { DetectorBunkerView } from './DetectorBunkerView';
import { FoundLootEntry, LootItemDef, SaveState } from '../game/types';
import mysticLocationsMap from '../../Placing_mystic_locations_on_map_43be5d85_2K.jpg';
import blackSwampPhoto from '../../Зроби_мега_чітке_фото_7daaab95_2K.jpg';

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

interface MysticLocationsMapProps {
  onBack: () => void;
  gameState: SaveState;
  muted: boolean;
  onFindLoot: (item: LootItemDef, entry: FoundLootEntry) => void;
  onRecordMiss: (spotId: string) => void;
  onDamageTackle: (deltas: Record<string, number>) => void;
  onOpenInventory: () => void;
  onUpgradeDetector: () => void;
  onConsumeTreasureMap: () => void;
}

export const MysticLocationsMap: React.FC<MysticLocationsMapProps> = ({ onBack, gameState, muted, onFindLoot, onRecordMiss, onDamageTackle, onOpenInventory, onUpgradeDetector, onConsumeTreasureMap }) => {
  const [zones, setZones] = useState<Zone[]>(DEFAULT_ZONES);
  const [showBunkerGame, setShowBunkerGame] = useState(false);
  const [showBlackSwamp, setShowBlackSwamp] = useState(false);
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [photoFrame, setPhotoFrame] = useState(() => {
    try {
      const saved = localStorage.getItem('blackSwampPhotoFrame');
      return saved ? JSON.parse(saved) as { zoom: number; x: number; y: number } : { zoom: 1, x: 50, y: 50 };
    } catch {
      return { zoom: 1, x: 50, y: 50 };
    }
  });
  const savePhotoFrame = () => {
    try {
      localStorage.setItem('blackSwampPhotoFrame', JSON.stringify(photoFrame));
      setPhotoEditorOpen(false);
    } catch (error) {
      console.error('Не вдалося зберегти кадрування фото Чорного болота:', error);
    }
  };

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
    if (!showBunkerGame) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowBunkerGame(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBunkerGame]);

  return (
    <div className="fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-[#080d0b] select-none">
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={mysticLocationsMap}
          alt="Карта Ігоревої пущі"
          className="absolute inset-0 block h-full w-full object-fill"
          draggable={false}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/30" />
        {!showBlackSwamp && zones.map((zone) => (
            <div
              key={zone.id}
              className={zone.id === 6
                ? "absolute rounded-md border border-amber-200/30 bg-amber-300/[0.04] transition-colors hover:bg-amber-300/15"
                : "absolute rounded-md border border-transparent bg-transparent"}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
            >
              {zone.id === 3 && (
                <button
                  type="button"
                  onClick={() => setShowBlackSwamp(true)}
                  aria-label="Відкрити локацію Чорне болото"
                  title="Відкрити Чорне болото"
                  className="absolute inset-0 z-10 cursor-pointer rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-200"
                />
              )}
              {zone.id === 6 && (
                <button
                  type="button"
                  onClick={() => setShowBunkerGame(true)}
                  aria-label="Почати пошук металошукачем: Підземний бункер"
                  title="Дослідити бункер металошукачем"
                  className="absolute inset-0 z-10 cursor-pointer rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200"
                />
              )}
              <span className="pointer-events-none absolute left-1 right-1 top-1 rounded-sm bg-black/55 px-1.5 py-1 text-center text-[10px] font-extrabold leading-tight text-[#f4dfad] shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-xs" style={{ fontFamily: '"Cormorant SC", "Palatino Linotype", Georgia, serif', letterSpacing: '0.045em', textShadow: '0 1px 1px #000, 0 0 5px #000' }}>
                {zone.id}. {zone.name}
              </span>
            </div>
          ))}
      </div>

      {showBlackSwamp && (
        <section className="fixed inset-0 z-[80] overflow-hidden bg-[#030806]">
          <img
            src={blackSwampPhoto}
            alt="Чорне болото — Сновидовичі"
            draggable={false}
            className="absolute inset-0 h-full w-full select-none object-cover"
            style={{
              objectPosition: `${photoFrame.x}% ${photoFrame.y}%`,
              transform: `scale(${photoFrame.zoom})`,
              transformOrigin: `${photoFrame.x}% ${photoFrame.y}%`,
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/55" />
          <header className="absolute left-3 right-3 top-3 z-10 flex items-start justify-between gap-2">
            <div className="rounded-lg border border-emerald-300/30 bg-black/70 px-3 py-2 shadow-xl backdrop-blur-md">
              <h2 className="text-sm font-extrabold tracking-wider text-emerald-100">ЧОРНЕ БОЛОТО</h2>
              <p className="text-[10px] text-emerald-100/75">Сновидовичі · Ігорева пуща</p>
            </div>
            <button type="button" onClick={() => setPhotoEditorOpen((value) => !value)}
              className="min-h-10 rounded-lg border border-amber-200/40 bg-black/75 px-3 py-2 text-xs font-bold text-amber-100 shadow-xl backdrop-blur-md">
              {photoEditorOpen ? 'Закрити налаштування' : 'Налаштувати фото'}
            </button>
          </header>
          {photoEditorOpen && (
            <div className="absolute right-3 top-20 z-20 w-[min(290px,calc(100vw-24px))] space-y-3 rounded-xl border border-emerald-300/30 bg-[#06100deF] p-3 text-xs text-emerald-50 shadow-2xl backdrop-blur-md">
              <div className="font-bold tracking-wide text-emerald-200">КАДРУВАННЯ ФОТО</div>
              <label className="block">Масштаб · {photoFrame.zoom.toFixed(2)}×
                <input type="range" min="1" max="2.2" step="0.01" value={photoFrame.zoom}
                  onChange={(event) => setPhotoFrame((value) => ({ ...value, zoom: Number(event.target.value) }))}
                  className="mt-1 w-full accent-emerald-400" />
              </label>
              <label className="block">Позиція по горизонталі · {photoFrame.x}%
                <input type="range" min="0" max="100" value={photoFrame.x}
                  onChange={(event) => setPhotoFrame((value) => ({ ...value, x: Number(event.target.value) }))}
                  className="mt-1 w-full accent-emerald-400" />
              </label>
              <label className="block">Позиція по вертикалі · {photoFrame.y}%
                <input type="range" min="0" max="100" value={photoFrame.y}
                  onChange={(event) => setPhotoFrame((value) => ({ ...value, y: Number(event.target.value) }))}
                  className="mt-1 w-full accent-emerald-400" />
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setPhotoFrame({ zoom: 1, x: 50, y: 50 })}
                  className="min-h-10 flex-1 rounded-lg border border-white/20 px-2 font-semibold">Скинути</button>
                <button type="button" onClick={savePhotoFrame}
                  className="min-h-10 flex-1 rounded-lg border border-emerald-300/50 bg-emerald-900/70 px-2 font-bold text-emerald-100">Зберегти</button>
              </div>
              <p className="text-[10px] leading-relaxed text-emerald-100/60">Збережене кадрування залишиться на цьому пристрої.</p>
            </div>
          )}
          <button type="button" onClick={() => { setShowBlackSwamp(false); setPhotoEditorOpen(false); }}
            className="absolute bottom-[max(14px,env(safe-area-inset-bottom))] left-3 z-20 min-h-11 rounded-lg border border-white/30 bg-black/85 px-4 py-3 text-xs font-bold text-white shadow-xl backdrop-blur">
            ← Назад до карти
          </button>
        </section>
      )}

      {showBunkerGame && (
        <DetectorBunkerView
          mapImageUrl={BUNKER_TOP_VIEW_URL}
          gameState={gameState}
          muted={muted}
          onFindLoot={onFindLoot}
          onRecordMiss={onRecordMiss}
          onDamageTackle={onDamageTackle}
          onOpenInventory={onOpenInventory}
          onUpgradeDetector={onUpgradeDetector}
          onConsumeTreasureMap={onConsumeTreasureMap}
          onBack={() => setShowBunkerGame(false)}
        />
      )}

      {!showBunkerGame && !showBlackSwamp && (
        <button type="button" onClick={onBack}
          className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-3 z-[90] rounded-lg border border-white/25 bg-black/85 px-4 py-3 text-xs font-bold text-white shadow-xl backdrop-blur"
          style={{ paddingBottom: 'max(.5rem, env(safe-area-inset-bottom))' }}>Назад</button>
      )}
    </div>
  );
};
