import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DetectorBunkerView } from './DetectorBunkerView';
import { Box, X } from 'lucide-react';
import { FoundLootEntry, LootItemDef, SaveState } from '../game/types';
import { LOOT_ITEMS } from '../game/data';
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
  onConsumeTreasureMap: () => void;
}

export const MysticLocationsMap: React.FC<MysticLocationsMapProps> = ({ onBack, gameState, muted, onFindLoot, onRecordMiss, onDamageTackle, onConsumeTreasureMap }) => {
  const [zones, setZones] = useState<Zone[]>(DEFAULT_ZONES);
  const [activeZone, setActiveZone] = useState<Zone | null>(null);
  const [showChapel3D, setShowChapel3D] = useState(false);
  const chapelFrameRef = useRef<HTMLIFrameElement | null>(null);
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

  const sendChapelSync = useCallback(() => {
    const chapelLootEntries = [
      ...gameState.foundLoot,
      ...gameState.homeStoredLoot,
      ...gameState.homeTrophyLoot,
    ];
    const relicIds = [...new Set(chapelLootEntries
      .filter((entry) => entry.uid.startsWith('forgotten-chapel:'))
      .map((entry) => entry.uid.slice('forgotten-chapel:'.length)))];
    const lootItems = LOOT_ITEMS
      .filter((item) =>
        (item.id.startsWith('md_') || item.id.startsWith('mdx_')) &&
        item.category !== 'consumable'
      )
      .map(({ id, name, category, rarity, sellValue, description, accentColor, iconKey, marketGroup }) => ({
        id, name, category, rarity, sellValue, description, accentColor, iconKey, marketGroup,
      }));
    chapelFrameRef.current?.contentWindow?.postMessage(
      { type: 'polissia:chapel-sync-found', relicIds, lootItems, detectorLevel: gameState.detectorLevel },
      window.location.origin
    );
  }, [gameState.foundLoot, gameState.homeStoredLoot, gameState.homeTrophyLoot, gameState.detectorLevel]);

  useEffect(() => {
    if (!showChapel3D) return;
    const handleChapelReady = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== chapelFrameRef.current?.contentWindow) return;
      const message = event.data as { type?: string } | null;
      if (message?.type === 'polissia:chapel-ready') sendChapelSync();
    };
    window.addEventListener('message', handleChapelReady);
    return () => window.removeEventListener('message', handleChapelReady);
  }, [showChapel3D, sendChapelSync]);

  return (
    <div className="mystic-location-interface dp-mystic-screen fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-[#080d0b] select-none">
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={mysticLocationsMap}
          alt="Карта Ігоревої пущі"
          className="absolute inset-0 block h-full w-full object-fill"
          draggable={false}
        />
        {!activeZone && zones.map((zone) => (
            <div
              key={zone.id}
              className="absolute rounded-none border-0 bg-transparent"
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
            >
              <button
                type="button"
                onClick={() => setActiveZone(zone)}
                aria-label={`Почати пошук металошукачем: ${zone.name}`}
                title={`Дослідити: ${zone.name}`}
                className="mystic-transition-window absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-none border-0 bg-transparent p-0 shadow-none outline-none ring-0 focus:border-0 focus:bg-transparent focus:shadow-none focus:outline-none focus:ring-0 focus-visible:border-0 focus-visible:outline-none" style={{ border: "none", outline: "none", boxShadow: "none" }}
              />
              <span className="pointer-events-none absolute left-1 right-1 top-1 rounded-sm bg-transparent px-1.5 py-1 text-center text-[10px] font-extrabold leading-tight text-[#f4dfad] sm:text-xs" style={{ fontFamily: '"Cormorant SC", "Palatino Linotype", Georgia, serif', letterSpacing: '0.045em', textShadow: '0 1px 2px rgba(0,0,0,.95)' }}>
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
          clearPhotoOverlay
          gameState={gameState}
          muted={muted}
          onFindLoot={onFindLoot}
          onRecordMiss={onRecordMiss}
          onDamageTackle={onDamageTackle}
          onConsumeTreasureMap={onConsumeTreasureMap}
          onBack={() => setActiveZone(null)}
        />
      )}

      {activeZone?.id === 4 && !showChapel3D && (
        <button
          type="button"
          onClick={() => setShowChapel3D(true)}
          aria-label="Перейти до 3D-локації Забута каплиця"
          title="Відкрити 3D-локацію"
          className="fixed right-3 top-[max(4.5rem,calc(env(safe-area-inset-top)+4rem))] z-[160] flex h-11 w-11 items-center justify-center rounded-full border border-amber-200/70 bg-[#211607]/90 text-amber-100 shadow-[0_4px_18px_rgba(0,0,0,.65)] backdrop-blur active:scale-95"
        >
          <Box className="h-5 w-5" />
        </button>
      )}

      {activeZone?.id === 4 && showChapel3D && (
        <div className="fixed inset-0 z-[220] bg-[#0e1410]">
          <iframe
            title="Забута каплиця — 3D-локація"
            src={`${import.meta.env.BASE_URL}assets/forgotten-chapel/dist/index.html`}
            className="absolute inset-0 h-[100dvh] w-screen border-0 bg-[#0e1410]"
            allow="autoplay; fullscreen"
            referrerPolicy="same-origin"
            ref={chapelFrameRef}
            onLoad={() => sendChapelSync()}
          />
          <button
            type="button"
            onClick={() => setShowChapel3D(false)}
            aria-label="Повернутися до 2D-карти каплиці"
            title="Назад до 2D"
            className="fixed right-3 top-[max(12px,env(safe-area-inset-top))] z-[230] flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white shadow-xl backdrop-blur"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {!activeZone && (
        <button type="button" onClick={onBack}
          className="mystic-map-back fixed bottom-[max(14px,env(safe-area-inset-bottom))] right-3 z-[90] rounded-lg border border-white/25 bg-black/85 px-4 py-3 text-xs font-bold text-white shadow-xl backdrop-blur"
          style={{ paddingBottom: 'max(.5rem, env(safe-area-inset-bottom))' }}>Назад</button>
      )}
    </div>
  );
};
