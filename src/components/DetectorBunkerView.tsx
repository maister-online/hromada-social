import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Footprints, Pickaxe, Radar, ScanSearch, Signal, X } from 'lucide-react';
import { LOOT_ITEMS } from '../game/data';
import { FoundLootEntry, LootItemDef, SaveState } from '../game/types';
import { CatalogPhoto } from './CatalogPhoto';
import { Stalker3D } from './Stalker3D';
import { detectorPhotoSearch as getDetectorPhoto } from '../game/detectorPhotoSearch';
import { ZONE_9_OBSTACLES } from '../game/zone9Obstacles';
import { ZONE_7_OBSTACLES } from '../game/zone7Obstacles';
import { ZONE_1_OBSTACLES } from '../game/zone1Obstacles';
import { ZONE_4_OBSTACLES } from '../game/zone4Obstacles';
import { ZONE_5_OBSTACLES } from '../game/zone5Obstacles';
import { BUNKER_OBSTACLES } from '../game/bunkerObstacles';
import { ZONE_2_OBSTACLES } from '../game/zone2Obstacles';
import { MagnetSearchEditor } from './MagnetSearchEditor';
import { ZONE_3_MAGNET_BLOCKED_ZONES, ZONE_3_MAGNET_CASTING_ZONES } from '../game/magnetNoWalkZones';
import { ZONE_8_MAGNET_CASTING_ZONES, ZONE_8_MAGNET_SEARCH_ZONES } from '../game/zone8MagnetZones';

type DetectorTarget = {
  id: string;
  x: number;
  y: number;
  depth: string;
  siteType: 'farmstead' | 'oldHouse' | 'field';
};

const DETECTOR_JUNK_IDS = [
  'md_nail','md_screw','md_beercap','md_milkfoil','md_wire','md_can_tab','md_button',
  'md_bullet_case','md_can','md_pipe','md_plate','md_chain','md_hinge','md_poker',
  'md_stove_frame','md_rail','md_stove_door','md_bearing','md_spade_piece','md_iron_weight',
  'md_brass_shell','md_rail_spike','md_bullet_belt','md_pipe_wrench','md_mil_radio_part',
  'md_mil_shovel_head','md_mil_shell_casing_large','md_house_padlock'
];

const DETECTOR_CYCLE_MS = 5 * 60 * 1000;
const DETECTOR_TARGET_COUNT = 500;

function createDetectorTargets(cycle: number, locationId: string): DetectorTarget[] {
  const locationSeed = Array.from(locationId).reduce((seed, char) => Math.imul(seed ^ char.charCodeAt(0), 16777619), 2166136261);
  const random = seededRandom((cycle ^ 0x5f3759df ^ locationSeed) >>> 0);
  return Array.from({ length: DETECTOR_TARGET_COUNT }, (_, index): DetectorTarget => {
    const siteRoll = random();
    return {
      // Новий ID кожного п'ятихвилинного циклу: старі розкопки не блокують нові точки.
      id: `${locationId === 'bunker' ? 'bunker' : locationId}-spot-${index + 1}-c${cycle}`,
      x: 8 + random() * 84,
      y: 8 + random() * 84,
      depth: (['мілко', 'середньо', 'глибоко', 'дуже глибоко'] as const)[Math.floor(random() * 4)],
      siteType: siteRoll < 0.25 ? 'farmstead' : siteRoll < 0.5 ? 'oldHouse' : 'field',
    };
  });
}

function detectorSpotIndex(targetId: string): number {
  return Number(targetId.match(/-spot-(\d+)/)?.[1]) || 1;
}

function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weightedDetectorPick(pool: LootItemDef[], random: () => number, historicSite = false): LootItemDef {
  const weight = (item: LootItemDef) => {
    const id = item.id;
    if (id === 'mdx_treasure_map') return historicSite ? 4.2 : 1.4;
    if (['md_nail','md_screw','md_beercap','md_milkfoil','md_can_tab','md_button'].includes(id)) return 6.5;
    if (['md_wire','md_bullet_case','md_spoon','md_key'].includes(id)) return 2.2;
    if (id === 'md_ussr_silver_ruble') return 1.2;
    if (id.includes('ussr') || id.includes('mil_')) return 2.4;
    if (id.includes('poland') || id.includes('polish')) return 1.6;
    if (id.includes('imperial') || id.includes('catherine')) return 1.2;
    if (id.includes('roman')) return 0.18;
    if (id.includes('ukraine')) return 0.35;
    if (['md_stove_frame','md_rail','md_stove_door','md_poker','md_spade_piece','md_iron_weight'].includes(id)) return 0.22;
    return 0.7;
  };
  const total = pool.reduce((sum, item) => sum + weight(item), 0);
  let roll = random() * total;
  for (const item of pool) {
    roll -= weight(item);
    if (roll <= 0) return item;
  }
  return pool[pool.length - 1];
}

function rollDetectorLoot(random: () => number, detectorLevel = 1, treasureMapActive = false, historicSite = false): LootItemDef | null {
  const detectorItems = LOOT_ITEMS.filter((item) => item.id.startsWith('md_') || item.id.startsWith('mdx_'));
  const junkPool = detectorItems.filter((item) => DETECTOR_JUNK_IDS.includes(item.id) || item.id.startsWith('mdx_junk_'));
  const commonPool = detectorItems.filter((item) =>
    !DETECTOR_JUNK_IDS.includes(item.id) && !item.id.startsWith('mdx_junk_') && (item.rarity === 'common' || item.rarity === 'uncommon')
  );
  const rarePool = detectorItems.filter((item) => item.rarity === 'rare');
  const epicPool = detectorItems.filter((item) => item.rarity === 'epic');
  const legendaryPool = detectorItems.filter((item) => item.rarity === 'legendary');

  // Порожня яма — 28%: частіше знаходимо звичайний металобрухт.
  // На кожному рівні сума категорій знахідок дорівнює 72%; рідкісні
  // предмети залишаються рідкісними, а апгрейд поступово покращує шанси.
  const EMPTY_PIT_CHANCE = 28;
  const chancesByLevel = [
    { junk: 64.5, common: 6, rare: 1.1, epic: 0.3, legendary: 0.1 },
    { junk: 63, common: 7, rare: 1.5, epic: 0.4, legendary: 0.1 },
    { junk: 60.5, common: 8.5, rare: 2.2, epic: 0.6, legendary: 0.2 },
    { junk: 57.5, common: 10, rare: 3.2, epic: 0.9, legendary: 0.4 },
    { junk: 55, common: 11, rare: 4, epic: 1.4, legendary: 0.6 },
  ];
  const baseChances = chancesByLevel[Math.max(1, Math.min(5, detectorLevel)) - 1];
  const baseNormal = baseChances.common + baseChances.rare + baseChances.epic + baseChances.legendary;
  const bonusNormal = treasureMapActive ? baseNormal * 1.5 : baseNormal;
  const chances = treasureMapActive
    ? { ...baseChances, junk: Math.max(0, baseChances.junk - (bonusNormal - baseNormal)), common: baseChances.common * 1.5, rare: baseChances.rare * 1.5, epic: baseChances.epic * 1.5, legendary: baseChances.legendary * 1.5 }
    : baseChances;
  const roll = random() * 100;
  if (roll < EMPTY_PIT_CHANCE) return null;
  const findRoll = roll - EMPTY_PIT_CHANCE;
  const pool = findRoll < chances.junk ? junkPool
    : findRoll < chances.junk + chances.common ? commonPool
    : findRoll < chances.junk + chances.common + chances.rare ? rarePool
    : findRoll < chances.junk + chances.common + chances.rare + chances.epic ? epicPool
    : legendaryPool;
  return weightedDetectorPick(pool.length ? pool : junkPool, random, historicSite);
}

function rollContainerContents(item: LootItemDef, random: () => number): { itemId: string; count: number }[] {
  const available = [...(item.containerContents ?? [])];
  if (!available.length) return [];
  const wanted = Math.min(available.length, 2 + Math.floor(random() * 4));
  const contents: { itemId: string; count: number }[] = [];
  while (contents.length < wanted && available.length) {
    const index = Math.floor(random() * available.length);
    const [itemId] = available.splice(index, 1);
    contents.push({ itemId, count: 1 + Math.floor(random() * 3) });
  }
  return contents;
}

// Результат точки стабільний для конкретного рівня приладу, але кращий прилад
// змінює шанси категорій. Тому вже знайдені предмети не змінюються, а ще не розкопані — так.
function detectorLootForSpot(targetId: string, detectorLevel: number): LootItemDef | null {
  const index = Number(targetId.replace('bunker-spot-', '')) || 1;
  return rollDetectorLoot(seededRandom(index + 73021), detectorLevel);
}

function detectorPhotoSearch(item: LootItemDef) {
  return getDetectorPhoto(item.id, item.name);
}

type ObstaclePoint = { x: number; y: number };
const MAGNET_LOOT_IDS = ['loot_metal_scrap','loot_horseshoe','loot_old_weapon','loot_cartridge','loot_tin_can','loot_pot','loot_bucket','loot_chain','loot_bicycle','loot_knife','loot_keys','loot_old_reel','loot_radio','loot_dogtag','md_nail','md_screw','md_beercap','md_wire','md_can_tab','md_button','md_bullet_case','md_can','md_pipe','md_plate','md_hinge','md_poker','md_stove_frame','md_rail','md_stove_door','md_bearing'];
function randomPointInsidePolygon(polygon: ObstaclePolygon): ObstaclePoint | null {
  const xs = polygon.points.map(point => point.x), ys = polygon.points.map(point => point.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  for (let attempt = 0; attempt < 500; attempt++) {
    const point = { x: minX + Math.random() * (maxX - minX), y: minY + Math.random() * (maxY - minY) };
    if (pointInsideObstacle(point, polygon)) return point;
  }
  return null;
}

type ObstaclePolygon = { id: string; points: ObstaclePoint[] };

function pointInsideObstacle(point: ObstaclePoint, polygon: ObstaclePolygon): boolean {
  let inside = false;
  const points = polygon.points;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    const crosses = ((a.y > point.y) !== (b.y > point.y)) &&
      (point.x < ((b.x - a.x) * (point.y - a.y)) / ((b.y - a.y) || 0.000001) + a.x);
    if (crosses) inside = !inside;
  }
  return inside;
}

// Перевіряємо не лише центр персонажа, а й точки навколо його корпуса.
// Це не дає проходити крізь тонкі контури та торкатися перешкоди плечем.
function isPlayerBlocked(x: number, y: number, polygons: ObstaclePolygon[]): boolean {
  const radius = 0.48; // відсотки розміру карти
  const samples: ObstaclePoint[] = [
    { x, y },
    { x: x - radius, y }, { x: x + radius, y },
    { x, y: y - radius }, { x, y: y + radius },
    { x: x - radius * 0.707, y: y - radius * 0.707 },
    { x: x + radius * 0.707, y: y - radius * 0.707 },
    { x: x - radius * 0.707, y: y + radius * 0.707 },
    { x: x + radius * 0.707, y: y + radius * 0.707 },
  ];
  return polygons.some((polygon) => samples.some((sample) => pointInsideObstacle(sample, polygon)));
}

const obstacleStorageKey = (locationId: string) => `detector-obstacles-v1-${locationId}`;
const isSnovydovychiLocation = (locationId: string) => locationId === 'bunker' || /^zone-[1-9]$/.test(locationId);

// Базові контури належать тільки «Криниці бажань» (zone-9).
// Інші локації починаються порожніми та зберігають власні перешкоди окремо.
const isZone9TemplateObstacle = (candidate: ObstaclePolygon) =>
  ZONE_9_OBSTACLES.some((template) =>
    template.id === candidate.id &&
    JSON.stringify(template.points) === JSON.stringify(candidate.points)
  );

const getDefaultObstacles = (locationId: string): ObstaclePolygon[] => {
  const source = locationId === 'zone-9' ? ZONE_9_OBSTACLES : locationId === 'zone-7' ? ZONE_7_OBSTACLES : locationId === 'zone-1' ? ZONE_1_OBSTACLES : locationId === 'zone-4' ? ZONE_4_OBSTACLES : locationId === 'zone-5' ? ZONE_5_OBSTACLES : locationId === 'bunker' ? BUNKER_OBSTACLES : locationId === 'zone-2' ? ZONE_2_OBSTACLES : [];
  return source.map((item) => ({ id: item.id, points: item.points.map((point) => ({ x: point.x, y: point.y })) }));
};

interface DetectorBunkerViewProps {
  mapImageUrl: string;
  locationId: string;
  locationName: string;
  gameState: SaveState;
  muted: boolean;
  onFindLoot: (item: LootItemDef, entry: FoundLootEntry) => void;
  onRecordMiss: (spotId: string) => void;
  onDamageTackle: (deltas: Record<string, number>) => void;
  onBack: () => void;
  onConsumeTreasureMap: () => void;
}

export const DetectorBunkerView: React.FC<DetectorBunkerViewProps> = ({
  mapImageUrl,
  locationId,
  locationName,
  gameState,
  muted,
  onFindLoot,
  onRecordMiss,
  onDamageTackle,
  onBack,
  onConsumeTreasureMap,
}) => {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const mapPointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ distance: number; zoom: number; panX: number; panY: number; midX: number; midY: number } | null>(null);
  const [player, setPlayer] = useState(() => (locationId === 'zone-4' || locationId === 'zone-5') ? { x: 72, y: 90 } : (locationId === 'zone-3' || locationId === 'zone-7' || locationId === 'zone-1') ? { x: 20, y: 75 } : { x: 50, y: 50 });
  const magnetBlockedZonesRef = useRef<ObstaclePolygon[]>([]);
  const magnetCastingZonesRef = useRef<ObstaclePolygon[]>([]);
  const [obstacleEditor, setObstacleEditor] = useState(false);
  const [magnetEditorOpen, setMagnetEditorOpen] = useState(false);
  const [magnetCasting, setMagnetCasting] = useState(false);
  const [magnetAimMode, setMagnetAimMode] = useState(false);
  const [magnetTarget, setMagnetTarget] = useState<ObstaclePoint | null>(null);
  const magnetTargetRef = useRef<ObstaclePoint | null>(null);
  const magnetReelTimer = useRef<number | null>(null);
  const magnetReelPointer = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);
  const magnetResolving = useRef(false);
  const magnetCastCount = useRef(0);
  const [obstaclePanelOpen, setObstaclePanelOpen] = useState(true);
  const [obstacles, setObstacles] = useState<ObstaclePolygon[]>([]);
  const [draftObstacle, setDraftObstacle] = useState<ObstaclePoint[]>([]);
  const [draftCursorPoint, setDraftCursorPoint] = useState<ObstaclePoint | null>(null);
  const obstaclesRef = useRef<ObstaclePolygon[]>([]);
  const drawingObstacleRef = useRef(false);
  const obstacleFileRef = useRef<HTMLInputElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [readyTargetId, setReadyTargetId] = useState<string | null>(null);
  const [status, setStatus] = useState('Веди позначку пальцем. Скануй, знайди сильний сигнал і копай точно на ньому.');
  const [imageFailed, setImageFailed] = useState(false);
  const [cycleNow, setCycleNow] = useState(() => Math.floor(Date.now() / DETECTOR_CYCLE_MS));
  const [digging, setDigging] = useState(false);
  const [moveVector, setMoveVector] = useState({ x: 0, y: 0 });
  const moveVectorRef = useRef({ x: 0, y: 0 });
  const [facing, setFacing] = useState(180);
  const [result, setResult] = useState<{ item: LootItemDef | null; message: string; value?: number; conditionPct?: number } | null>(null);
  const digTimer = useRef<number | null>(null);
  const pointerActive = useRef(false);
  const detectorLevel = 1;
  const detectorStats = { range: 27, maxDepth: 1, precision: 0.82 };
  const depthLabels = ['мілко', 'середньо', 'глибоко', 'дуже глибоко'];
  const detectorTargets = useMemo(() => createDetectorTargets(cycleNow, locationId), [cycleNow, locationId]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(obstacleStorageKey(locationId));
      // Кожна локація читає тільки власний ключ. Лише zone-9 має вбудований стартовий шаблон.
      const parsed = raw ? JSON.parse(raw) : getDefaultObstacles(locationId);
      const valid = Array.isArray(parsed)
        ? parsed.filter((item: any) => Array.isArray(item.points) && item.points.length >= 3 && item.points.every((p: any) => Number.isFinite(p.x) && Number.isFinite(p.y)))
        : [];
      // Прибираємо з інших локацій старі копії шаблону, які могли бути збережені
      // попередньою версією редактора. Власні намальовані контури залишаються.
      const isolated = locationId === 'zone-9'
        ? valid
        : valid.filter((item) => !isZone9TemplateObstacle(item));
      if (raw && isolated.length !== valid.length) {
        window.localStorage.setItem(obstacleStorageKey(locationId), JSON.stringify(isolated));
      }
      setObstacles(isolated);
      obstaclesRef.current = isolated;
    } catch {
      const fallback = getDefaultObstacles(locationId);
      setObstacles(fallback);
      obstaclesRef.current = fallback;
    }
    setDraftObstacle([]);
    setObstacleEditor(false);
  }, [locationId]);

  // Magnet landing/search polygons are water or swamp areas: the player cannot walk into them.
  // Shoreline casting polygons are intentionally not blocked.
  useEffect(() => {
    const loadMagnetZones = () => {
      try {
        const raw = window.localStorage.getItem(`magnet-zones-v4-${locationId}`);
        const parsed = raw ? JSON.parse(raw) : null;
        const saved = parsed?.version === 4 && parsed?.locationId === locationId ? parsed : null;
        const searchSource = saved && Array.isArray(saved.searchZones)
          ? saved.searchZones
          : locationId === 'zone-3' ? ZONE_3_MAGNET_BLOCKED_ZONES : locationId === 'zone-8' ? ZONE_8_MAGNET_SEARCH_ZONES : [];
        const castingSource = saved && Array.isArray(saved.castingZones)
          ? saved.castingZones
          : locationId === 'zone-3' ? ZONE_3_MAGNET_CASTING_ZONES : locationId === 'zone-8' ? ZONE_8_MAGNET_CASTING_ZONES : [];
        const validZones = (source: any[]) => source.filter((zone: any) =>
          zone && Array.isArray(zone.points) && zone.points.length >= 3 &&
          zone.points.every((point: any) => Number.isFinite(point.x) && Number.isFinite(point.y))
        );
        magnetBlockedZonesRef.current = validZones(searchSource);
        magnetCastingZonesRef.current = validZones(castingSource);
      } catch {
        magnetBlockedZonesRef.current = locationId === 'zone-3' ? ZONE_3_MAGNET_BLOCKED_ZONES : locationId === 'zone-8' ? ZONE_8_MAGNET_SEARCH_ZONES : [];
        magnetCastingZonesRef.current = locationId === 'zone-3' ? ZONE_3_MAGNET_CASTING_ZONES : locationId === 'zone-8' ? ZONE_8_MAGNET_CASTING_ZONES : [];
      }
    };
    loadMagnetZones();
    const onZonesUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ locationId?: string }>).detail;
      if (!detail?.locationId || detail.locationId === locationId) loadMagnetZones();
    };
    window.addEventListener('magnet-zones-updated', onZonesUpdated);
    return () => window.removeEventListener('magnet-zones-updated', onZonesUpdated);
  }, [locationId]);

  // Spawn on the bank in Black Swamp, outside both magnet landing polygons.
  useEffect(() => {
    setPlayer(locationId === 'zone-4' || locationId === 'zone-5' ? { x: 72, y: 90 } : locationId === 'zone-3' || locationId === 'zone-7' || locationId === 'zone-1' ? { x: 20, y: 75 } : locationId === 'zone-8' ? { x: 10, y: 90 } : { x: 50, y: 50 });
  }, [locationId]);

  const magnetEquipped = gameState.equippedGearIds.includes('gear_magnet_fishing') && !gameState.equippedGearIds.includes('gear_metal_detector');
  const detectorEquipped = gameState.equippedGearIds.includes('gear_metal_detector') && !magnetEquipped;

  // Магнітна зона сама активує вибір точки — кнопка закидання не потрібна.
  useEffect(() => {
    if (locationId !== 'zone-3' && locationId !== 'zone-8') return;
    const equipped = magnetEquipped;
    if (!equipped || magnetCasting || magnetTarget || digging || result) {
      if (!equipped && magnetAimMode) setMagnetAimMode(false);
      return;
    }
    const inside = magnetCastingZonesRef.current.some(zone => pointInsideObstacle(player, zone));
    if (inside && !magnetAimMode) { setMagnetAimMode(true); setStatus('ЗОНА ЗАКИДАННЯ МАГНІТУ. Торкнись води, щоб вибрати точку.'); }
    else if (!inside && magnetAimMode) { setMagnetAimMode(false); setStatus('Підійди до позначеної зони на березі для закидання магніту.'); }
  }, [locationId, player.x, player.y, magnetEquipped, magnetCasting, magnetTarget, magnetAimMode, digging, result]);

  const saveObstacles = () => {
    try {
      window.localStorage.setItem(obstacleStorageKey(locationId), JSON.stringify(obstacles));
      setStatus(`Збережено перешкод: ${obstacles.length}. Дані залишаться на цьому пристрої.`);
    } catch {
      setStatus('Не вдалося зберегти перешкоди у пам’яті браузера. Експортуй JSON-файл.');
    }
  };

  const exportObstacles = () => {
    const payload = { version: 1, locationId, locationName, coordinateSystem: 'map-percent', obstacles };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pereshkody-${locationId}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatus(`Експортовано ${obstacles.length} перешкод. Надішли мені цей JSON-файл, і я зможу точно перенести координати в гру.`);
  };

  const importObstacles = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.locationId !== locationId || !Array.isArray(parsed.obstacles)) throw new Error('wrong location');
      const valid = parsed.obstacles.filter((item: any) => Array.isArray(item.points) && item.points.length >= 3 && item.points.every((p: any) => Number.isFinite(p.x) && Number.isFinite(p.y)));
      setObstacles(valid);
      obstaclesRef.current = valid;
      setDraftObstacle([]);
      setStatus(`Імпортовано контурів: ${valid.length}.`);
    } catch {
      setStatus('Файл не підходить для цієї локації або має неправильний формат.');
    }
  };

  const mapPointFromEvent = (event: React.PointerEvent<HTMLDivElement>): ObstaclePoint | null => {
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: Math.max(0, Math.min(100, ((event.clientX - rect.left - mapPan.x) / mapZoom / rect.width) * 100)), y: Math.max(0, Math.min(100, ((event.clientY - rect.top - mapPan.y) / mapZoom / rect.height) * 100)) };
  };

  // Цикл перемикається за реальним часом кожні 5 хвилин, навіть якщо вікно гри відкрите.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const nextCycle = Math.floor(Date.now() / DETECTOR_CYCLE_MS);
      setCycleNow((current) => current === nextCycle ? current : nextCycle);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const availableTargets = useMemo(
    () => detectorTargets.filter((target) =>
      depthLabels.indexOf(target.depth) + 1 <= detectorStats.maxDepth &&
      !gameState.foundLoot.some((entry) => entry.uid === `md_${locationId}_${target.id}`) &&
      !(gameState.detectorMissedSpotIds ?? []).includes(target.id)
    ),
    [detectorTargets, gameState.foundLoot, gameState.detectorMissedSpotIds, detectorStats.maxDepth]
  );

  const nearest = useMemo(() => {
    if (!availableTargets.length) return null;
    return availableTargets
      .map((target) => ({
        ...target,
        distance: Math.hypot((target.x - player.x) * 0.82, target.y - player.y),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
  }, [availableTargets, player]);

  // Координати карти задані у відсотках, а дальність приладу — у метрах.
  // Переводимо дальність у масштаб карти (1 м ≈ 1.5 умовної одиниці),
  // щоб сигнал змінювався плавно й не залишався майже всюди слабким.
  const signalRangeOnMap = detectorStats.range * 1.5;
  const signalStrength = nearest ? Math.max(0, Math.min(1, 1 - nearest.distance / signalRangeOnMap)) : 0;
  const displayedSignalStrength = scanning ? signalStrength : 0;
  const foundCount = detectorTargets.filter((target) =>
    gameState.foundLoot.some((entry) => entry.uid === `md_${locationId}_${target.id}`) ||
    (gameState.detectorMissedSpotIds ?? []).includes(target.id)
  ).length;
  const detectorDurability = Math.round(gameState.itemDurability.gear_metal_detector ?? 100);
  const playerInMagnetCastingZone = (locationId === 'zone-3' || locationId === 'zone-8') && magnetCastingZonesRef.current.some(zone => pointInsideObstacle(player, zone));
  const magnetRopeLengthMeters = magnetTarget ? Math.hypot((magnetTarget.x - player.x) * 0.82, magnetTarget.y - player.y) / 1.5 : 0;
  // Дальність закидання збільшена приблизно до 15 метрів.
  const magnetMaxCastDistance = 22.5;
  const canDig = Boolean(detectorEquipped && detectorDurability > 0 && nearest && signalStrength >= detectorStats.precision && readyTargetId === nearest.id);

  // Рух з інерцією: плавний розгін/гальмування, однакова швидкість по діагоналі
  // та незалежність від FPS. Керування не телепортує персонажа по карті.
  useEffect(() => {
    // Усі дев'ять локацій карти Сновидовичів використовують спільний рух персонажа.
    let frame = 0;
    let previousTime = 0;
    const velocity = { x: 0, y: 0 };
    const speed = 3.9; // трохи швидший, плавний рух у відсотках карти за секунду
    const tick = (time: number) => {
      if (previousTime) {
        const delta = Math.min((time - previousTime) / 1000, 0.05);
        const target = moveVectorRef.current;
        const blend = 1 - Math.exp(-10 * delta);
        velocity.x += (target.x - velocity.x) * blend;
        velocity.y += (target.y - velocity.y) * blend;
        const magnitude = Math.hypot(velocity.x, velocity.y);
        if (magnitude > 0.012) {
          // Захист від швидшого руху по діагоналі через похибки джойстика.
          const factor = magnitude > 1 ? 1 / magnitude : 1;
          setPlayer(current => {
            const dx = velocity.x * factor * speed * delta;
            const dy = velocity.y * factor * speed * delta;
            const desiredX = Math.max(3, Math.min(97, current.x + dx));
            const desiredY = Math.max(3, Math.min(97, current.y + dy));
            // Водойма непрохідна для персонажа в обох локаціях; берегова зона
            // використовується лише як місце, звідки дозволено закидати магніт.
            const isBlockedAt = (x: number, y: number) =>
              isPlayerBlocked(x, y, obstaclesRef.current) ||
              isPlayerBlocked(x, y, magnetBlockedZonesRef.current);

            // Окремо перевіряємо осі: якщо стіна перекриває рух по діагоналі,
            // персонаж зможе ковзати вздовж неї, а не застрягатиме.
            const nextX = isBlockedAt(desiredX, current.y)
              ? current.x
              : desiredX;
            const nextY = isBlockedAt(nextX, desiredY)
              ? current.y
              : desiredY;

            return { x: nextX, y: nextY };
          });
          setScanning(false);
          setReadyTargetId(null);
        }
      }
      previousTime = time;
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [locationId]);

  // Drag-anywhere touch control: finger displacement sets walking direction,
  // while the animation loop handles smooth acceleration and collision checks.
  const moveTouchStart = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const updateTouchMovement = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = moveTouchStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const distance = Math.hypot(dx, dy);
    const deadZone = 9;
    if (distance <= deadZone) {
      moveVectorRef.current = { x: 0, y: 0 };
      setMoveVector({ x: 0, y: 0 });
      return;
    }
    const strength = Math.min(1, (distance - deadZone) / 54);
    const vector = { x: (dx / distance) * strength, y: (dy / distance) * strength };
    moveVectorRef.current = vector;
    setMoveVector(vector);
    setFacing(Math.atan2(vector.y, vector.x) * 180 / Math.PI + 90);
    setScanning(false);
    setReadyTargetId(null);
  };
  const stopTouchMovement = () => {
    moveTouchStart.current = null;
    moveVectorRef.current = { x: 0, y: 0 };
    setMoveVector({ x: 0, y: 0 });
  };

  const completeMagnetRetrieval = (target: ObstaclePoint) => {
    if (magnetResolving.current) return;
    magnetResolving.current = true;
    magnetReelPointer.current = null;
    if (magnetReelTimer.current !== null) window.clearInterval(magnetReelTimer.current);
    magnetReelTimer.current = null;
    setMagnetCasting(true);
    setStatus('Магніт біля берега. Витягуємо мотузку й перевіряємо знахідку…');
    window.setTimeout(() => {
      magnetCastCount.current += 1;
      onDamageTackle({ gear_magnet_fishing: -1.5 });
      const roll = Math.random() * 100;
      if (roll < 32) {
        setResult({ item: null, message: 'Магніт повернувся порожнім. На дні мул, каміння або немагнітний бруд. Спробуй іншу точку.' });
        setStatus('Промах. Можна закидати ще раз.');
      } else {
        const pool = MAGNET_LOOT_IDS.map(id => LOOT_ITEMS.find(item => item.id === id)).filter((item): item is LootItemDef => Boolean(item));
        const common = pool.filter(item => item.rarity === 'common');
        const uncommon = pool.filter(item => item.rarity === 'uncommon');
        const rare = pool.filter(item => item.rarity === 'rare');
        const selectedPool = roll < 82 ? common : roll < 96 ? uncommon : rare;
        const choices = selectedPool.length ? selectedPool : pool;
        if (!choices.length) setResult({ item: null, message: 'Магніт зачепився за мул і повернувся без знахідки.' });
        else {
          // Зазвичай магніт тягне одну річ. Кілька предметів — рідкісна знахідка:
          // 2 предмети трапляються частіше, а 5 — винятково рідко.
          const multiRoll = Math.random() * 100;
          const itemCount = multiRoll < 80 ? 1 : multiRoll < 93 ? 2 : multiRoll < 98 ? 3 : multiRoll < 99.7 ? 4 : 5;
          const foundItems = Array.from({ length: itemCount }, () => choices[Math.floor(Math.random() * choices.length)]);
          const firstItem = foundItems[0];
          const conditionPct = 45 + Math.floor(Math.random() * 56);
          const value = Math.round(firstItem.sellValue * (0.45 + conditionPct / 200));
          const timestamp = Date.now();
          foundItems.forEach((item, index) => {
            const itemCondition = index === 0 ? conditionPct : 45 + Math.floor(Math.random() * 56);
            const itemValue = Math.round(item.sellValue * (0.45 + itemCondition / 200));
            const entry: FoundLootEntry = {
              uid: 'magnet_' + locationId + '_' + timestamp + '_' + magnetCastCount.current + '_' + index,
              itemId: item.id, locationId: 'snovydovychi', foundDay: gameState.day,
              value: itemValue, depthLayer: 'bottom', conditionPct: itemCondition,
              mapX: target.x, mapY: target.y,
            };
            onFindLoot(item, entry);
          });
          const names = foundItems.map(item => item.name);
          const message = itemCount === 1
            ? 'Магніт витягнув: ' + names[0] + '. Предмет додано до рюкзака.'
            : 'Рідкісна подвійна знахідка! Магніт витягнув ' + itemCount + ' предмети: ' + names.join(', ') + '. Усі предмети додано до рюкзака.';
          setResult({ item: firstItem, value, conditionPct, message });
          setStatus(itemCount === 1
            ? 'Знайдено: ' + names[0] + '.'
            : 'Рідкісна знахідка: одразу ' + itemCount + ' предмети!');
        }
      }
      magnetTargetRef.current = null;
      setMagnetTarget(null);
      setMagnetCasting(false);
      setMagnetAimMode(false);
      magnetResolving.current = false;
    }, 1600);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (digging || result) return;
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, textarea, select, [role="dialog"], [data-ui-window]')) return;
    event.preventDefault();
    mapPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (mapPointers.current.size === 2) {
      // Два пальці зарезервовані для масштабування: рух персонажа зупиняємо.
      pointerActive.current = false;
      stopTouchMovement();
      // Два пальці завжди керують масштабом, навіть коли відкритий редактор перешкод.
      // Якщо почали малювати одним пальцем, скасовуємо незавершений контур.
      if (obstacleEditor) {
        drawingObstacleRef.current = false;
        setDraftObstacle([]);
      }
      const pts = [...mapPointers.current.values()];
      const midX = (pts[0].x + pts[1].x) / 2, midY = (pts[0].y + pts[1].y) / 2;
      pinchStart.current = { distance: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y), zoom: mapZoom, panX: mapPan.x, panY: mapPan.y, midX, midY };
      pointerActive.current = false;
      return;
    }
    // Закидання перевіряється безпосередньо в момент дотику до водойми,
    // а не лише через режим прицілювання, який міг не встигнути активуватися.
    if (magnetEquipped && (locationId === 'zone-3' || locationId === 'zone-8') && !magnetCasting && !magnetTarget) {
      const point = mapPointFromEvent(event);
      const inWater = point && magnetBlockedZonesRef.current.some(zone => pointInsideObstacle(point, zone));
      if (point && inWater) {
        // Закид дозволений лише з окресленої берегової зони, як у «Чорному болоті».
        // Самої близькості до води недостатньо: персонаж має фізично стояти в casting polygon.
        const playerAtCastingBank = magnetCastingZonesRef.current.some(zone => pointInsideObstacle(player, zone));
        if (!playerAtCastingBank) {
          setMagnetAimMode(false);
          setStatus('Підійди до позначеної берегової зони, звідти можна закидати магніт.');
          return;
        }
        const distance = Math.hypot((point.x - player.x) * 0.82, point.y - player.y);
        if (distance > magnetMaxCastDistance) {
          setStatus('Точка закидання надто далеко. Максимальна дальність магніту — приблизно 15 метрів.');
          return;
        }
        magnetTargetRef.current = point;
        setMagnetTarget(point);
        setMagnetAimMode(false);
        setMagnetCasting(true);
        setStatus('Магніт у воді. Утримуй палець на екрані, щоб рівномірно витягувати його.');
        event.currentTarget.setPointerCapture(event.pointerId);
        return;
      }
    }
    if (magnetTarget && magnetCasting) {
      // Утримуй палець у будь-якому місці карти: магніт повільно сам підтягується до берега.
      magnetReelPointer.current = { pointerId: event.pointerId, lastX: event.clientX, lastY: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
      if (magnetReelTimer.current !== null) window.clearInterval(magnetReelTimer.current);
      let previousReelTime = 0;
      magnetReelTimer.current = window.setInterval(() => {
        const current = magnetTargetRef.current;
        if (!current || magnetResolving.current) return;
        const now = performance.now();
        const delta = previousReelTime ? Math.min((now - previousReelTime) / 1000, 0.05) : 0.016;
        previousReelTime = now;
        const dx = player.x - current.x;
        const dy = player.y - current.y;
        const metricDx = dx * 0.82;
        const remaining = Math.hypot(metricDx, dy);
        const step = Math.min(1.40 * delta, remaining);
        const next = {
          x: current.x + (metricDx / Math.max(remaining, 0.001)) * step / 0.82,
          y: current.y + (dy / Math.max(remaining, 0.001)) * step,
        };
        magnetTargetRef.current = next;
        setMagnetTarget(next);
        if (remaining - step <= 1.4) completeMagnetRetrieval(next);
      }, 16);
      setStatus('Утримуй палець на екрані — магніт рівномірно підтягується. Відпусти, щоб зупинити.');
      return;
    }
    if (obstacleEditor) {
      const point = mapPointFromEvent(event);
      if (point) { drawingObstacleRef.current = true; setDraftObstacle([point]); setDraftCursorPoint(point); }
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    pointerActive.current = true;
    moveTouchStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    moveVectorRef.current = { x: 0, y: 0 };
    setMoveVector({ x: 0, y: 0 });
    setStatus('Веди пальцем у будь-якому напрямку — персонаж рухатиметься плавно.');
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mapPointers.current.has(event.pointerId)) mapPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinchStart.current && mapPointers.current.size >= 2) {
      const pts = [...mapPointers.current.values()];
      const midX = (pts[0].x + pts[1].x) / 2, midY = (pts[0].y + pts[1].y) / 2;
      const distance = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = mapRef.current?.getBoundingClientRect();
      if (rect) {
        const nextZoom = Math.max(1, Math.min(4, pinchStart.current.zoom * distance / Math.max(1, pinchStart.current.distance)));
        const ratio = nextZoom / pinchStart.current.zoom;
        setMapZoom(nextZoom);
        if (nextZoom <= 1.001) {
          // At the default 100% view every location photo stays perfectly centered.
          setMapPan({ x: 0, y: 0 });
        } else {
          const rawX = midX - rect.left - (pinchStart.current.midX - rect.left - pinchStart.current.panX) * ratio;
          const rawY = midY - rect.top - (pinchStart.current.midY - rect.top - pinchStart.current.panY) * ratio;
          // Only the enlarged photo may be panned; never expose empty space around it.
          const maxX = rect.width * (nextZoom - 1) / 2;
          const maxY = rect.height * (nextZoom - 1) / 2;
          setMapPan({ x: Math.max(-maxX, Math.min(maxX, rawX)), y: Math.max(-maxY, Math.min(maxY, rawY)) });
        }
      }
      return;
    }
    if (obstacleEditor && drawingObstacleRef.current) {
      event.preventDefault();
      const point = mapPointFromEvent(event);
      if (point) {
        setDraftCursorPoint(point);
        setDraftObstacle(current => {
          const last = current[current.length - 1];
          if (last && Math.hypot(point.x - last.x, point.y - last.y) < 0.35) return current;
          return [...current, point];
        });
      }
      return;
    }
    // Підтягування магніту виконується повільно таймером, поки палець утримується на екрані.
    if (!pointerActive.current) return;
    event.preventDefault();
    updateTouchMovement(event);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    mapPointers.current.delete(event.pointerId);
    if (mapPointers.current.size < 2) pinchStart.current = null;
    if (mapPointers.current.size > 0 && !obstacleEditor) {
      pointerActive.current = false;
      return;
    }
    if (obstacleEditor && drawingObstacleRef.current) {
      drawingObstacleRef.current = false;
      if (draftObstacle.length >= 3) {
        const next = [...obstaclesRef.current, { id: `obstacle-${Date.now()}`, points: draftObstacle }];
        obstaclesRef.current = next;
        setObstacles(next);
        setStatus('Контур додано. Можеш намалювати наступну перешкоду або зберегти всі контури.');
      } else setStatus('Для перешкоди потрібно обвести замкнену ділянку хоча б трьома точками.');
      setDraftObstacle([]);
      setDraftCursorPoint(null);
    }
    pointerActive.current = false;
    if (magnetReelPointer.current?.pointerId === event.pointerId) {
      magnetReelPointer.current = null;
      if (magnetReelTimer.current !== null) window.clearInterval(magnetReelTimer.current);
      magnetReelTimer.current = null;
    }
    if (moveTouchStart.current?.pointerId === event.pointerId) stopTouchMovement();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const playSignal = (strength: number) => {
    if (muted) return;
    try {
      const AudioContextClass = window.AudioContext;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 260 + strength * 920;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.07, context.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.16);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.17);
      oscillator.onended = () => void context.close();
    } catch {
      // Audio is optional; the visual signal remains available.
    }
  };

  const scanGround = () => {
    if (!detectorEquipped) {
      setScanning(false);
      setReadyTargetId(null);
      setStatus('Металошукач не екіпірований. Одягни його в рюкзаку, щоб сканувати місцевість.');
      return;
    }
    if (detectorDurability <= 0) {
      setScanning(false);
      setReadyTargetId(null);
      setStatus('Металошукач зношений. Спочатку відремонтуй його.');
      return;
    }
    if (!availableTargets.length) {
      setStatus(foundCount < DETECTOR_TARGET_COUNT ? 'Усі доступні для цього рівня сигнали перевірені. Покращ металошукач, щоб відкрити глибші шари.' : 'У цій зоні знайдено всі предмети.');
      return;
    }
    setScanning(true);
    playSignal(signalStrength);
    if (signalStrength >= detectorStats.precision && nearest) {
      setReadyTargetId(nearest.id);
      setStatus(`Сильний сигнал! Під котушкою є метал. Глибина залягання: ${nearest.depth}. Можна копати.`);
    } else if (signalStrength >= 0.35) {
      setReadyTargetId(null);
      setStatus('Є відгук. Повільно зміщуйся в напрямку сильнішого сигналу й скануй ще раз.');
    } else {
      setReadyTargetId(null);
      setStatus('Слабкий або відсутній сигнал. Перейди на іншу ділянку та повтори сканування.');
    }
  };

  const playDigSound = () => {
    if (muted) return;
    try {
      const context = new window.AudioContext();
      const duration = 2.9;
      const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const t = i / context.sampleRate;
        const pulse = Math.max(0, Math.sin(t * Math.PI * 5)) * 0.55;
        data[i] = (Math.random() * 2 - 1) * pulse * (0.65 + 0.35 * Math.sin(t * 17));
      }
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = 850;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.32, context.currentTime + 0.08);
      gain.gain.setValueAtTime(0.24, context.currentTime + 2.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
      source.connect(filter); filter.connect(gain); gain.connect(context.destination);
      source.start(); source.stop(context.currentTime + duration);
      source.onended = () => void context.close();
    } catch { /* audio optional */ }
  };

  const digTarget = () => {
    if (!detectorEquipped) {
      setStatus('Металошукач не екіпірований. Одягни його в рюкзаку, щоб копати знайдені сигнали.');
      return;
    }
    if (digging || !availableTargets.length) {
      if (!availableTargets.length) setStatus(foundCount < DETECTOR_TARGET_COUNT ? 'Глибші шари поки недоступні. Потрібна модернізація металошукача.' : 'Усі позначені сигнали в цій тестовій зоні вже перевірені.');
      return;
    }
    if (detectorDurability <= 0) {
      setStatus('Металошукач зношений. Повернись на базу Сновидовичів та відремонтуй його у майстра Олега.');
      return;
    }
    if (!canDig || !nearest) {
      setStatus('Спочатку знайди сильний сигнал: пересунь позначку, проскануй і копай саме біля максимуму сигналу.');
      return;
    }
    setDigging(true); setScanning(false); setReadyTargetId(null); setResult(null);
    setStatus('Копаєш... Зачекай приблизно 3 секунди.');
    playDigSound();
    digTimer.current = window.setTimeout(() => {
      const target = nearest;
      onDamageTackle({ gear_metal_detector: -1.25 });
      const spotIndex = detectorSpotIndex(target.id);
      const item = rollDetectorLoot(seededRandom((cycleNow * 7919 + spotIndex) ^ 73021), detectorLevel, Boolean(gameState.treasureMapActive), target.siteType !== 'field');
      if (gameState.treasureMapActive) onConsumeTreasureMap();
      if (!item) {
        onRecordMiss(target.id);
        setResult({ item: null, message: 'У ямі нічого цінного. Сигнал міг дати дрібний уламок, залізний ґрунт або перешкода.' });
        setStatus('Промах. Позначку обстежено — шукай наступний сигнал.');
      } else {
        const conditionPct = 55 + Math.floor(Math.random() * 46);
        const value = Math.round(item.sellValue * (0.5 + conditionPct / 200));
        const contents = rollContainerContents(item, seededRandom((cycleNow * 7919 + spotIndex) ^ 98117));
        const entry: FoundLootEntry = { uid: `md_${locationId}_${target.id}`, itemId: item.id, locationId: 'snovydovychi', foundDay: gameState.day, value, depthLayer: 'bottom', conditionPct, mapX: target.x, mapY: target.y, ...(contents.length ? { contents } : {}) };
        onFindLoot(item, entry);
        setResult({ item, value, conditionPct, message: contents.length ? `Знахідка: ${item.name}. Усередині ${contents.length} видів речей — перевір список у рюкзаку.` : `Знахідка: ${item.weightKg < 1 ? Math.round(item.weightKg * 1000) + ' г' : item.weightKg.toFixed(2) + ' кг'}. Предмет додано до рюкзака.` });
        setStatus(`Знайдено: ${item.name} · вага ${item.weightKg < 1 ? Math.round(item.weightKg * 1000) + ' г' : item.weightKg.toFixed(2) + ' кг'}.`);
      }
      setDigging(false); digTimer.current = null;
    }, 3000);
  };

  useEffect(() => () => { if (digTimer.current !== null) window.clearTimeout(digTimer.current); }, []);

  return (
    <div className="detector-game-screen fixed inset-0 z-[80] flex flex-col overflow-hidden bg-[#070b09] text-white select-none">
      {locationId === 'zone-9' && <style>{`
.wishing-stalker{position:relative;width:24px;height:36px;filter:drop-shadow(0 2px 3px #000);transform-origin:50% 50%;}
.wishing-stalker span{position:absolute;display:block;}
.stalker-body{left:7px;top:12px;width:11px;height:16px;border:1px solid #9b8a62;border-radius:5px 5px 3px 3px;background:linear-gradient(90deg,#343d34,#66705a 48%,#252d27);z-index:3;}
.stalker-head{left:8px;top:4px;width:9px;height:9px;border:1px solid #b4a078;border-radius:45%;background:radial-gradient(circle at 35% 30%,#b9a77a,#5b573f 65%,#292b25);z-index:5;}
.stalker-backpack{left:3px;top:13px;width:7px;height:13px;border:1px solid #82724d;border-radius:3px;background:#514a32;z-index:2;}
.stalker-legs{left:7px;top:26px;width:12px;height:8px;border-left:3px solid #252a25;border-right:3px solid #252a25;z-index:1;}
.stalker-detector-rod{left:17px;top:17px;width:17px;height:2px;background:#b5a16c;transform:rotate(-28deg);transform-origin:left center;z-index:4;}
.stalker-detector-coil{left:29px;top:10px;width:9px;height:5px;border:2px solid #d1b56e;border-radius:50%;background:#171a16;z-index:4;transform:rotate(-28deg);}
.wishing-stalker.walking .stalker-legs{animation:stalker-step .22s infinite alternate;}
.wishing-stalker.walking .stalker-body{animation:stalker-bob .22s infinite alternate;}
@keyframes stalker-step{from{transform:translateX(-2px) rotate(-8deg)}to{transform:translateX(2px) rotate(8deg)}}
@keyframes stalker-bob{from{translate:0 -1px}to{translate:0 1px}}
        `}</style>}
      <header className="detector-topbar absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 border-b border-amber-200/15 bg-[#0b120e]/75 px-3 py-2.5 backdrop-blur-md sm:px-5">
        <button type="button" onClick={onBack} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-bold">
          <ArrowLeft className="h-4 w-4" /> До карти Сновидовичів
        </button>
        <div className="flex min-w-0 items-center gap-2">
          <div className="hidden min-w-0 text-right sm:block">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">ЛОКАЦІЯ ДЛЯ ПОШУКУ</div>
            <div className="truncate text-sm font-extrabold sm:text-base">Пошук · {locationName}</div>
            <div className={`text-[10px] font-bold ${detectorDurability <= 20 ? 'text-rose-300' : 'text-emerald-300'}`}>Ресурс приладу: {detectorDurability}%</div>
          </div>
          {(locationId === 'zone-3' || locationId === 'zone-8') && <button type="button" onClick={() => setMagnetEditorOpen(value => !value)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold ${magnetEditorOpen ? 'border-amber-300/60 bg-amber-400/20 text-amber-100' : 'border-amber-300/40 bg-amber-400/10 text-amber-100'}`}>{magnetEditorOpen ? 'ЗАКРИТИ МАГНІТ' : 'МАГНІТНИЙ ПОШУК'}</button>}
          {isSnovydovychiLocation(locationId) && <button type="button" onClick={() => { setObstacleEditor(value => { const next = !value; setObstaclePanelOpen(next); return next; }); setDraftObstacle([]); drawingObstacleRef.current = false; }} className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold ${obstacleEditor ? 'border-rose-300/60 bg-rose-400/20 text-rose-100' : 'border-sky-300/40 bg-sky-400/10 text-sky-100'}`}>{obstacleEditor ? 'ЗАВЕРШИТИ' : 'ПЕРЕШКОДИ'}</button>}
        </div>
      </header>

      <div className="absolute inset-0 overflow-hidden">
        {!imageFailed ? (
          <>
          <div
            ref={mapRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="absolute inset-0 h-full w-full cursor-crosshair overflow-hidden rounded-none border-0 shadow-none"
            style={{ touchAction: 'none' }}
          >
            <div className="absolute inset-0 h-full w-full" style={{ transform: `translate(${mapPan.x}px, ${mapPan.y}px) scale(${mapZoom})`, transformOrigin: 'top left', width: '100%', height: '100%' }}>
            <img
              src={mapImageUrl}
              alt={`Місцевість «${locationName}» для пошуку металошукачем`}
              onError={() => setImageFailed(true)}
              draggable={false}
              className="block h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(4,8,6,.10),transparent_30%,rgba(4,8,6,.22))]" />
            {magnetEditorOpen && (locationId === 'zone-3' || locationId === 'zone-8') && <MagnetSearchEditor locationId={locationId} locationName={locationName} />}
            {isSnovydovychiLocation(locationId) && obstacleEditor && <svg className="pointer-events-none absolute inset-0 z-[8] h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              {/* Збережені зони не зафарбовують карту: під час редагування видно лише тонкий контур. */}
              {obstacles.map(poly => <polygon key={poly.id} points={poly.points.map(p => `${p.x},${p.y}`).join(' ')} fill="transparent" stroke="rgba(250,204,21,.85)" strokeWidth=".22" vectorEffect="non-scaling-stroke" />)}
              {draftObstacle.length > 0 && <g>
                <polyline points={draftObstacle.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#07110d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <polyline points={draftObstacle.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#00e5ff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                {draftObstacle.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r=".62" fill="#fff" stroke="#003b49" strokeWidth=".28" vectorEffect="non-scaling-stroke" />)}
              </g>}
              {obstacleEditor && draftCursorPoint && <g transform={`translate(${draftCursorPoint.x} ${draftCursorPoint.y})`}>
                <circle r="2.15" fill="rgba(0,229,255,.16)" stroke="#07110d" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
                <circle r="1.45" fill="none" stroke="#00e5ff" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
                <circle r=".34" fill="#fff" stroke="#003b49" strokeWidth=".25" vectorEffect="non-scaling-stroke" />
                <path d="M-3.2 0H-1.8 M1.8 0H3.2 M0-3.2V-1.8 M0 1.8V3.2" fill="none" stroke="#07110d" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                <path d="M-3.2 0H-1.8 M1.8 0H3.2 M0-3.2V-1.8 M0 1.8V3.2" fill="none" stroke="#fff" strokeWidth=".65" vectorEffect="non-scaling-stroke" />
              </g>}
            </svg>}
            
            {(
              <div
                className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: `${player.x}%`, top: `${player.y}%` }}
                aria-label={`Гравець у локації Сновидовичі — ${locationName}`}
              >
                <Stalker3D walking={Boolean(moveVector.x || moveVector.y)} searching={scanning} facing={facing} />
                <span className="mt-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold text-white">ТИ</span>
              </div>
            )}

            {magnetTarget && <svg className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1={player.x} y1={player.y} x2={magnetTarget.x} y2={magnetTarget.y} stroke="#e7c58a" strokeWidth="0.22" strokeDasharray="0.8 0.55" vectorEffect="non-scaling-stroke" /><circle cx={magnetTarget.x} cy={magnetTarget.y} r="0.85" fill="#fbbf24" stroke="#fff0c2" strokeWidth="0.22" vectorEffect="non-scaling-stroke" /><circle cx={magnetTarget.x} cy={magnetTarget.y} r="1.45" fill="none" stroke="#fbbf24" strokeOpacity=".55" strokeWidth="0.18" vectorEffect="non-scaling-stroke" /><rect x={(player.x + magnetTarget.x) / 2 - 3.4} y={(player.y + magnetTarget.y) / 2 - 1.25} width="6.8" height="2.5" rx=".55" fill="rgba(0,0,0,.78)" /><text x={(player.x + magnetTarget.x) / 2} y={(player.y + magnetTarget.y) / 2 + .55} fill="#ffe4ad" fontSize="1.45" fontWeight="700" textAnchor="middle">{magnetRopeLengthMeters.toFixed(1)} м</text></svg>}
            {playerInMagnetCastingZone && !magnetTarget && <div className="pointer-events-none absolute inset-x-0 top-3 z-30 text-center"><span className="rounded bg-black/45 px-2 py-1 text-[9px] font-medium lowercase tracking-wide text-white/75">зона закидання магніту</span></div>}
            {magnetTarget && <div className="pointer-events-none absolute inset-x-3 top-3 z-30 rounded-lg border border-amber-300/50 bg-black/85 px-3 py-2 text-center text-[11px] font-bold text-amber-100">МОТУЗКА: {magnetRopeLengthMeters.toFixed(1)} м · УТРИМУЙ ПАЛЕЦЬ, ЩОБ ВИТЯГУВАТИ</div>}

            {scanning && (
              <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
                <div className="rounded-full border border-emerald-300/50 bg-black/75 px-3 py-1 text-[10px] font-bold tracking-wider text-emerald-200">
                  КОТУШКА СКАНУЄ ҐРУНТ
                </div>
              </div>
            )}
            </div>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-amber-200/20 bg-[#111a14] p-6 text-center text-sm">
            <p className="font-bold text-amber-200">Не вдалося завантажити зображення локації</p>
            <p className="mt-2 text-xs text-slate-400">Перевір файл зображення локації у проєкті.</p>
          </div>
        )}


      </div>

      {isSnovydovychiLocation(locationId) && obstacleEditor && <div className={`absolute right-2 top-[76px] z-40 ${obstaclePanelOpen ? 'w-[min(92vw,390px)]' : 'w-11'}`} onPointerDown={e => e.stopPropagation()}>
        {obstaclePanelOpen ? <div className="rounded-xl border border-sky-200/40 bg-[#08120f]/95 p-3 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-2"><div className="text-xs font-black text-sky-100">РЕДАКТОР НЕПРОХІДНИХ ЗОН</div><button type="button" aria-label="Згорнути редактор" title="Згорнути" onClick={() => setObstaclePanelOpen(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-200/30 bg-sky-300/10 text-sky-100"><ChevronUp className="h-5 w-5" /></button></div>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-300">Проведи пальцем по контуру дерева, будинку, паркану чи іншої перешкоди. Відпусти палець — контур додасться. Червоні ділянки блокують рух.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={saveObstacles} className="rounded-lg border border-emerald-300/40 bg-emerald-400/15 px-3 py-2 text-[10px] font-bold text-emerald-100">ЗБЕРЕГТИ</button>
          <button type="button" onClick={exportObstacles} className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-2 text-[10px] font-bold text-amber-100">ЕКСПОРТ JSON</button>
          <button type="button" onClick={() => setObstacles(current => { const next = current.slice(0,-1); obstaclesRef.current = next; return next; })} className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-[10px] font-bold text-white">СКАСУВАТИ ОСТАННЮ</button>
          <button type="button" onClick={() => { setObstacles([]); obstaclesRef.current = []; setDraftObstacle([]); }} className="rounded-lg border border-rose-300/40 bg-rose-400/10 px-3 py-2 text-[10px] font-bold text-rose-100">ОЧИСТИТИ ВСЕ</button>
          <button type="button" onClick={() => obstacleFileRef.current?.click()} className="rounded-lg border border-sky-300/40 bg-sky-400/10 px-3 py-2 text-[10px] font-bold text-sky-100">ІМПОРТ JSON</button>
          <input ref={obstacleFileRef} type="file" accept="application/json,.json" className="hidden" onChange={e => { void importObstacles(e.target.files?.[0]); e.currentTarget.value = ''; }} />
        </div>
        <div className="mt-2 text-[10px] text-slate-400">Контурів: {obstacles.length} · Незбережені зміни зникнуть після перезавантаження.</div>
        </div> : <button type="button" aria-label="Розгорнути редактор" title="Розгорнути редактор" onClick={() => setObstaclePanelOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-200/50 bg-[#08120f]/95 text-sky-100 shadow-xl backdrop-blur-md"><ChevronDown className="h-6 w-6" /></button>}
      </div>}
      {digging && <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/35"><div className="rounded-2xl border border-amber-300/50 bg-black/90 px-7 py-5 text-center shadow-2xl"><div className="mx-auto mb-3 flex h-12 w-12 animate-bounce items-center justify-center p-2"><Pickaxe className="h-full w-full text-amber-200" /></div><div className="text-lg font-black tracking-widest text-amber-200">РОЗКОПУВАННЯ</div><div className="mt-1 text-xs text-slate-300">Перевіряємо, що приховано під землею…</div><div className="mt-3 h-1.5 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full w-full origin-left animate-[digProgress_3s_linear_forwards] rounded-full bg-amber-400" /></div></div></div>}
      {result && <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4"><div className="rpg-window w-full max-w-sm p-5 text-center"><button type="button" onClick={() => setResult(null)} className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/10"><X className="h-4 w-4" /></button><div className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-300">Результат закидання магніту</div>{result.item ? <><div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/10"><Radar className="h-10 w-10 text-emerald-200" /></div><div className="mx-auto mb-3 h-36 w-full max-w-[260px] overflow-hidden rounded-xl border border-emerald-200/25 bg-black/40 shadow-lg">{(() => { const photo = detectorPhotoSearch(result.item); return <CatalogPhoto query={photo.query} fallbackQueries={photo.fallback} src={photo.src} strict alt={result.item.name} className="h-full w-full rounded-md" />; })()}</div><div className="text-xl font-black text-emerald-200">{result.item.name}</div><div className="mt-1 text-sm text-slate-300">{result.message}</div><div className="mt-2 text-xs text-slate-300">{result.item.description}</div><div className="mt-2 grid grid-cols-2 gap-2 text-left text-[11px] text-slate-300"><div className="rounded-lg bg-white/5 p-2">Рідкість: <b className="text-amber-200">{({ common: 'звичайна', uncommon: 'незвичайна', rare: 'рідкісна', epic: 'епічна', legendary: 'легендарна' } as Record<string, string>)[result.item.rarity]}</b></div><div className="rounded-lg bg-white/5 p-2">Стан: <b className="text-emerald-200">{result.conditionPct ?? 100}%</b></div><div className="rounded-lg bg-white/5 p-2">Вага: <b>{result.item.weightKg < 1 ? `${Math.round(result.item.weightKg * 1000)} г` : `${result.item.weightKg.toFixed(2)} кг`}</b></div><div className="rounded-lg bg-white/5 p-2">Група: <b>{result.item.marketGroup === 'scrap' ? 'Брухт' : result.item.marketGroup === 'coins' ? 'Монети' : result.item.marketGroup === 'jewelry' ? 'Прикраси' : result.item.marketGroup === 'relics' ? 'Реліквії' : 'Артефакти'}</b></div></div><div className="mt-1 text-sm font-bold text-amber-200">Орієнтовна скупка: ₴ {result.value ?? result.item.sellValue}</div></> : <><div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-400/20 bg-white/5"><Pickaxe className="h-10 w-10 text-slate-400" /></div><div className="text-xl font-black text-slate-100">Порожньо</div><div className="mt-1 text-sm text-slate-300">{result.message}</div></>}<button type="button" onClick={() => setResult(null)} className="mt-5 min-h-11 w-full rounded-xl border border-amber-200/40 bg-amber-500/20 px-4 text-sm font-extrabold text-amber-100">ПРОДОВЖИТИ ПОШУК</button></div></div>}
      <div className="absolute bottom-[max(12px,env(safe-area-inset-bottom))] right-2 z-20 flex items-end gap-2 sm:bottom-5 sm:right-5">
        <div className="flex flex-col gap-2">
          <button type="button" onClick={scanGround} disabled={digging} className="detector-action-button detector-scan-button flex h-10 min-w-[66px] flex-col items-center justify-center rounded-lg border border-emerald-300/50 bg-[#07140f]/95 px-2 text-[9px] font-black tracking-wide text-emerald-200 shadow-[0_4px_18px_rgba(0,0,0,.65)] active:scale-95 disabled:opacity-40">
            <ScanSearch className="mb-0.5 h-4 w-4" /> СКАН
          </button>
          <button type="button" onClick={digTarget} disabled={digging || availableTargets.length === 0} className="detector-action-button detector-dig-button flex h-10 min-w-[66px] flex-col items-center justify-center rounded-lg border border-amber-300/50 bg-[#1b1207]/95 px-2 text-[9px] font-black tracking-wide text-amber-200 shadow-[0_4px_18px_rgba(0,0,0,.65)] active:scale-95 disabled:opacity-40">
            <Pickaxe className="mb-0.5 h-4 w-4" /> КОПАТИ
          </button>
        </div>
        <div className="detector-instrument w-[174px] rounded-xl border-[3px] border-[#64746b] bg-gradient-to-b from-[#202b25] to-[#080e0b] p-1.5 shadow-[0_8px_28px_rgba(0,0,0,.8),inset_0_0_0_1px_rgba(255,255,255,.12)] sm:w-[210px]">
          <div className="detector-instrument-screen rounded-md border border-[#789080]/40 bg-[#07150f] px-2.5 py-2 font-mono shadow-[inset_0_0_18px_rgba(16,185,129,.12)]">
            <div className="flex items-center justify-between border-b border-emerald-300/15 pb-1 text-[8px] font-bold tracking-[.18em] text-emerald-300/80">
              <span>POLISSIA · MD-01</span><span>БАТ {detectorDurability}%</span>
            </div>
            <div className="mt-1 flex items-end justify-between gap-2">
              <div>
                <div className="text-[7px] tracking-widest text-emerald-100/50">TARGET ID</div>
                <div className="text-[25px] font-black leading-none tracking-wider text-emerald-300" style={{ textShadow: '0 0 12px rgba(223,189,120,.65)' }}>
                  {scanning ? Math.round(18 + displayedSignalStrength * 74).toString().padStart(2, '0') : '--'}
                </div>
              </div>
              <div className="min-w-0 flex-1 pb-0.5">
                <div className="mb-1 flex items-center justify-between text-[7px] text-emerald-100/65"><span>СИГНАЛ</span><span>{scanning ? Math.round(displayedSignalStrength * 100) + '%' : '0%'}</span></div>
                <div className="flex h-5 items-end gap-[2px]">
                  {Array.from({ length: 12 }, (_, i) => <span key={i} className="flex-1 rounded-t-[2px] transition-all" style={{ height: (scanning ? Math.max(3, Math.min(20, displayedSignalStrength * 20 + Math.sin(i * 1.7) * displayedSignalStrength * 7)) : 3) + 'px', background: scanning && i < Math.round(displayedSignalStrength * 12) ? '#e5c27c' : '#51402a', boxShadow: scanning && i < Math.round(displayedSignalStrength * 12) ? '0 0 5px #dfbd78' : 'none' }} />)}
                </div>
              </div>
            </div>
            <div className="mt-1 flex items-center justify-between border-t border-emerald-300/15 pt-1 text-[7px] text-emerald-100/70">
              <span>{scanning && nearest ? 'ГЛИБИНА: ' + nearest.depth.toUpperCase() : 'ГОТОВИЙ ДО ПОШУКУ'}</span>
              <span className={scanning && signalStrength >= detectorStats.precision ? 'font-black text-amber-300' : 'text-emerald-200/70'}>{scanning && signalStrength >= detectorStats.precision ? 'КОПАЙ!' : scanning ? 'ПОШУК' : 'ГОТОВИЙ'}</span>
            </div>
          </div>
          {gameState.treasureMapActive && <div className="pt-1 text-center text-[7px] font-bold tracking-wide text-amber-300">КАРТА СКАРБІВ АКТИВНА · 1 СПРОБА</div>}
        </div>
      </div>
    </div>
  );
};