import React, { useEffect, useState } from 'react';
import { DetectorBunkerView } from './DetectorBunkerView';
import { FoundLootEntry, LootItemDef, SaveState } from '../game/types';
import mysticLocationsMap from '../../Placing_mystic_locations_on_map_43be5d85_2K.jpg';
import blackSwampPhoto from '../../Зроби_мега_чітке_фото_7daaab95_2K.jpg';
import triznaRiverPhoto from '../../Зроби_ігрову_якість_і_кольори_5af0e7e7_2K.jpg';
import wishingWellPhoto from '../../Ігрова_графіка_якість_різкізть._3fa318bd_2K.jpg';
import blackLakeSnovydovychiPhoto from '../../Прибери._Катери_з_води_5ef0e18f_2K.jpg';
import missingVillagePhoto from '../../Прибери_високе_дерево_у_дома_6fa9e7d1_2K.jpg';
import oldOakSnovydovychiPhoto from '../../Дуб_Сновидовичи_0ede9f3a_2K.jpg';

type Zone = { id: number; name: string; x: number; y: number; w: number; h: number };

const FIREBASE_PROJECT_ID = 'rokitne--yahmyrov';
const FIRESTORE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/gameConfig/ihorevaPushchaMap`;
const BUNKER_TOP_VIEW_URL = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Вид_зверху_90_градусів_1e997aa4_2K.jpg')}`;
const ORANGE_FOREST_PHOTO_URL = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Сновидовичи_Оранжевий_ліс_babdeb55_2K.jpg')}`;
const FORGOTTEN_CHAPEL_PHOTO_URL = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Сновидовичи_Забута_каплиця_dcdfee70_2K.jpg')}`;

const DEFAULT_ZONES: Zone[] = [
  { id: 1, name: 'Старий дуб', x: 5, y: 8, w: 25, h: 19 },
  { id: 2, name: 'Річка Тризна', x: 37, y: 6, w: 25, h: 19 },
  { id: 3, name: 'Чорне болото', x: 69, y: 8, w: 25, h: 19 },
  { id: 4, name: 'Забута каплиця', x: 5, y: 39, w: 25, h: 19 },
  { id: 5, name: 'Оранжевий ліс', x: 37, y: 39, w: 25, h: 19 },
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
  const [activeZone, setActiveZone] = useState<Zone | null>(null);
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
            setZones(parsed.map((zone, index) => ({ ...DEFAULT_ZONES[index], ...zone, id: index + 1, ...(index === 1 ? { name: 'Річка Тризна' } : {}) })));
          }
        }
      })
      .catch((error) => console.error('Не вдалося завантажити збережені координати карти:', error));
    return () => { active = false; };
  }, []);

  return (
    <div className="mystic-location-interface fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-[#080d0b] select-none">
      {!activeZone && (
        <button type="button" onClick={onOpenInventory}
          className="fixed right-3 top-[max(14px,env(safe-area-inset-top))] z-[95] flex h-14 w-14 items-center justify-center rounded-full border border-amber-300/55 bg-[#111b15]/95 p-1 shadow-xl backdrop-blur-md"
          aria-label={`Відкрити рюкзак. Знахідок: ${gameState.foundLoot.length}`} title={`Рюкзак · ${gameState.foundLoot.length}`}>
          <img src={`${import.meta.env.BASE_URL}assets/рюкзак.webp`} alt="" className="h-11 w-11 rounded-full object-contain border-2 border-amber-300/70 bg-[#182018] p-1 shadow-lg" />
        </button>
      )}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={mysticLocationsMap}
          alt="Карта Ігоревої пущі"
          className="absolute inset-0 block h-full w-full object-fill"
          draggable={false}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/30" />
        {!activeZone && zones.map((zone) => (
            <div
              key={zone.id}
              className={zone.id === 6
                ? "absolute rounded-md border border-amber-200/30 bg-amber-300/[0.04] transition-colors hover:bg-amber-300/15"
                : "absolute rounded-md border border-transparent bg-transparent"}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
            >
              <button
                type="button"
                onClick={() => setActiveZone(zone)}
                aria-label={`Почати пошук металошукачем: ${zone.name}`}
                title={`Дослідити: ${zone.name}`}
                className="absolute inset-0 z-10 cursor-pointer rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-200"
              />
              <span className="pointer-events-none absolute left-1 right-1 top-1 rounded-sm bg-black/55 px-1.5 py-1 text-center text-[10px] font-extrabold leading-tight text-[#f4dfad] shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-xs" style={{ fontFamily: '"Cormorant SC", "Palatino Linotype", Georgia, serif', letterSpacing: '0.045em', textShadow: '0 1px 1px #000, 0 0 5px #000' }}>
                {zone.id}. {zone.name}
              </span>
            </div>
          ))}
      </div>

      {activeZone && (
        <DetectorBunkerView
          key={activeZone.id}
          mapImageUrl={activeZone.id === 1 ? oldOakSnovydovychiPhoto : activeZone.id === 4 ? FORGOTTEN_CHAPEL_PHOTO_URL : activeZone.id === 5 ? ORANGE_FOREST_PHOTO_URL : activeZone.id === 6 ? BUNKER_TOP_VIEW_URL : activeZone.id === 2 ? triznaRiverPhoto : activeZone.id === 7 ? missingVillagePhoto : activeZone.id === 8 ? blackLakeSnovydovychiPhoto : activeZone.id === 9 ? wishingWellPhoto : blackSwampPhoto}
          locationId={activeZone.id === 6 ? 'bunker' : `zone-${activeZone.id}`}
          locationName={activeZone.name}
          gameState={gameState}
          muted={muted}
          onFindLoot={onFindLoot}
          onRecordMiss={onRecordMiss}
          onDamageTackle={onDamageTackle}
          onOpenInventory={onOpenInventory}
          onUpgradeDetector={onUpgradeDetector}
          onConsumeTreasureMap={onConsumeTreasureMap}
          onBack={() => setActiveZone(null)}
        />
      )}

      {!activeZone && (
        <button type="button" onClick={onBack}
          className="mystic-map-back fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-3 z-[90] rounded-lg border border-white/25 bg-black/85 px-4 py-3 text-xs font-bold text-white shadow-xl backdrop-blur"
          style={{ paddingBottom: 'max(.5rem, env(safe-area-inset-bottom))' }}>Назад</button>
      )}
    </div>
  );
};
