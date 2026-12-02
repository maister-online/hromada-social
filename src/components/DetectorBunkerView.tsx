import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Footprints, Package, Pickaxe, Radar, ScanSearch, Settings2, Signal, X } from 'lucide-react';
import { LOOT_ITEMS } from '../game/data';
import { DETECTOR_UPGRADES } from '../game/catalogDetector';
import { FoundLootEntry, LootItemDef, SaveState } from '../game/types';
import { CatalogPhoto } from './CatalogPhoto';
import { Stalker3D } from './Stalker3D';
import { detectorPhotoSearch as getDetectorPhoto } from '../game/detectorPhotoSearch';
import { ZONE_9_OBSTACLES } from '../game/zone9Obstacles';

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

const DETECTOR_RARITY_CHANCE = [1.5, 2, 3, 4.5, 6]; // рідкісні + епічні + легендарні, від усіх розкопок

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

interface DetectorBunkerViewProps {
  mapImageUrl: string;
  locationId: string;
  locationName: string;
  gameState: SaveState;
  muted: boolean;
  onFindLoot: (item: LootItemDef, entry: FoundLootEntry) => void;
  onRecordMiss: (spotId: string) => void;
  onDamageTackle: (deltas: Record<string, number>) => void;
  onOpenInventory: () => void;
  onBack: () => void;
  onUpgradeDetector: () => void;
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
  onOpenInventory,
  onBack,
  onUpgradeDetector,
  onConsumeTreasureMap,
}) => {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const mapPointers = useRef(new Map<number, { x: number; y: number }>());
  const mapDragStart = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinchStart = useRef<{ distance: number; zoom: number; panX: number; panY: number; midX: number; midY: number } | null>(null);
  const [player, setPlayer] = useState({ x: 13, y: 83 });
  const [obstacleEditor, setObstacleEditor] = useState(false);
  const [obstaclePanelOpen, setObstaclePanelOpen] = useState(true);
  const [obstacles, setObstacles] = useState<ObstaclePolygon[]>([]);
  const [draftObstacle, setDraftObstacle] = useState<ObstaclePoint[]>([]);
  const obstaclesRef = useRef<ObstaclePolygon[]>([]);
  const drawingObstacleRef = useRef(false);
  const obstacleFileRef = useRef<HTMLInputElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [readyTargetId, setReadyTargetId] = useState<string | null>(null);
  const [status, setStatus] = useState('Веди позначку пальцем. Скануй, знайди сильний сигнал і копай точно на ньому.');
  const [imageFailed, setImageFailed] = useState(false);
  const [cycleNow, setCycleNow] = useState(() => Math.floor(Date.now() / DETECTOR_CYCLE_MS));
  const [showUpgradeShop, setShowUpgradeShop] = useState(false);
  const [digging, setDigging] = useState(false);
  const [moveVector, setMoveVector] = useState({ x: 0, y: 0 });
  const moveVectorRef = useRef({ x: 0, y: 0 });
  const [joystickPosition, setJoystickPosition] = useState({ x: 0, y: 0 });
  const [facing, setFacing] = useState(180);
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const joystickActive = useRef(false);
  const [result, setResult] = useState<{ item: LootItemDef | null; message: string; value?: number; conditionPct?: number } | null>(null);
  const digTimer = useRef<number | null>(null);
  const pointerActive = useRef(false);
  const detectorLevel = Math.max(1, Math.min(5, Math.floor(gameState.detectorLevel ?? 1)));
  const detectorStats = DETECTOR_UPGRADES[detectorLevel - 1];
  const nextUpgrade = DETECTOR_UPGRADES[detectorLevel] ?? null;
  const depthLabels = ['мілко', 'середньо', 'глибоко', 'дуже глибоко'];
  const detectorTargets = useMemo(() => createDetectorTargets(cycleNow, locationId), [cycleNow, locationId]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(obstacleStorageKey(locationId));
      // На новому пристрої або після очищення браузера беремо базові перешкоди з гри.
      // Локально збережені контури мають пріоритет, щоб не втратити подальше редагування.
      const parsed = raw ? JSON.parse(raw) : (locationId === 'zone-9' ? ZONE_9_OBSTACLES : []);
      const valid = Array.isArray(parsed)
        ? parsed.filter((item: any) => Array.isArray(item.points) && item.points.length >= 3 && item.points.every((p: any) => Number.isFinite(p.x) && Number.isFinite(p.y)))
        : [];
      setObstacles(valid);
      obstaclesRef.current = valid;
    } catch {
      const fallback: ObstaclePolygon[] = locationId === 'zone-9'
        ? ZONE_9_OBSTACLES.map((item) => ({
            id: item.id,
            points: item.points.map((point) => ({ x: point.x, y: point.y })),
          }))
        : [];
      setObstacles(fallback);
      obstaclesRef.current = fallback;
    }
    setDraftObstacle([]);
    setObstacleEditor(false);
  }, [locationId]);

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
  const canDig = Boolean(detectorDurability > 0 && nearest && signalStrength >= detectorStats.precision && readyTargetId === nearest.id);

  // Рух з інерцією: плавний розгін/гальмування, однакова швидкість по діагоналі
  // та незалежність від FPS. Керування не телепортує персонажа по карті.
  useEffect(() => {
    if (locationId !== 'zone-9') return;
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
            const activeObstacles = obstaclesRef.current;

            // Окремо перевіряємо осі: якщо стіна перекриває рух по діагоналі,
            // персонаж зможе ковзати вздовж неї, а не застрягатиме.
            const nextX = isPlayerBlocked(desiredX, current.y, activeObstacles)
              ? current.x
              : desiredX;
            const nextY = isPlayerBlocked(nextX, desiredY, activeObstacles)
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

  const updateJoystick = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = joystickRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const radius = rect.width * 0.36;
    const length = Math.hypot(dx, dy);
    const scale = length > radius ? radius / Math.max(length, 1) : 1;
    const x = (dx * scale) / radius;
    const y = (dy * scale) / radius;
    const vector = { x, y };
    moveVectorRef.current = vector;
    setMoveVector(vector);
    setJoystickPosition({ x: x * 27, y: y * 27 });
    if (Math.hypot(x, y) > 0.08) setFacing(Math.atan2(y, x) * 180 / Math.PI + 90);
  };

  const movePlayerToPointer = (clientX: number, clientY: number) => {
    if (locationId === 'zone-9' || !mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((clientX - rect.left - mapPan.x) / mapZoom / rect.width) * 100));
    const y = Math.max(4, Math.min(96, ((clientY - rect.top - mapPan.y) / mapZoom / rect.height) * 100));
    setPlayer({ x, y });
    setScanning(false);
    setReadyTargetId(null);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (digging || result) return;
    event.preventDefault();
    mapPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (mapPointers.current.size === 1 && mapZoom > 1 && !obstacleEditor) {
      mapDragStart.current = { x: event.clientX, y: event.clientY, panX: mapPan.x, panY: mapPan.y };
      pointerActive.current = false;
    }
    if (mapPointers.current.size === 2) {
      mapDragStart.current = null;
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
    if (obstacleEditor) {
      const point = mapPointFromEvent(event);
      if (point) { drawingObstacleRef.current = true; setDraftObstacle([point]); }
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    pointerActive.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    movePlayerToPointer(event.clientX, event.clientY);
    setStatus('Веди позначку пальцем по місцевості. Зупинись на ділянці та натисни «СКАН».');
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mapPointers.current.has(event.pointerId)) mapPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (mapPointers.current.size === 1 && mapDragStart.current && !obstacleEditor) {
      setMapPan({ x: mapDragStart.current.panX + event.clientX - mapDragStart.current.x, y: mapDragStart.current.panY + event.clientY - mapDragStart.current.y });
      return;
    }
    if (pinchStart.current && mapPointers.current.size >= 2) {
      const pts = [...mapPointers.current.values()];
      const midX = (pts[0].x + pts[1].x) / 2, midY = (pts[0].y + pts[1].y) / 2;
      const distance = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = mapRef.current?.getBoundingClientRect();
      if (rect) {
        const nextZoom = Math.max(1, Math.min(4, pinchStart.current.zoom * distance / Math.max(1, pinchStart.current.distance)));
        const ratio = nextZoom / pinchStart.current.zoom;
        setMapZoom(nextZoom);
        setMapPan({
          x: midX - rect.left - (pinchStart.current.midX - rect.left - pinchStart.current.panX) * ratio,
          y: midY - rect.top - (pinchStart.current.midY - rect.top - pinchStart.current.panY) * ratio,
        });
      }
      return;
    }
    if (obstacleEditor && drawingObstacleRef.current) {
      event.preventDefault();
      const point = mapPointFromEvent(event);
      if (point) setDraftObstacle(current => {
        const last = current[current.length - 1];
        if (last && Math.hypot(point.x - last.x, point.y - last.y) < 1.15) return current;
        return [...current, point];
      });
      return;
    }
    if (!pointerActive.current) return;
    event.preventDefault();
    movePlayerToPointer(event.clientX, event.clientY);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    mapPointers.current.delete(event.pointerId);
    if (mapPointers.current.size < 2) pinchStart.current = null;
    if (mapPointers.current.size === 0) mapDragStart.current = null;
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
    }
    pointerActive.current = false;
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
          {locationId === 'zone-9' && <button type="button" onClick={() => { setObstacleEditor(value => { const next = !value; setObstaclePanelOpen(next); return next; }); setDraftObstacle([]); drawingObstacleRef.current = false; }} className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold ${obstacleEditor ? 'border-rose-300/60 bg-rose-400/20 text-rose-100' : 'border-sky-300/40 bg-sky-400/10 text-sky-100'}`}>{obstacleEditor ? 'ЗАВЕРШИТИ' : 'ПЕРЕШКОДИ'}</button>}
          <button type="button" onClick={() => setShowUpgradeShop(true)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-emerald-300/35 bg-emerald-400/10 px-3 text-xs font-bold text-emerald-100">
            <Settings2 className="h-4 w-4" /> L{detectorLevel}
          </button>
          <button type="button" onClick={onOpenInventory} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-400/10 px-3 text-xs font-bold text-amber-100">
            <Package className="h-4 w-4" /> Рюкзак · {gameState.foundLoot.length}
          </button>
        </div>
      </header>

      {showUpgradeShop && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm" onClick={() => setShowUpgradeShop(false)}>
          <div className="rpg-window w-full max-w-md max-h-[88dvh] overflow-y-auto p-4" onClick={(event) => event.stopPropagation()}>
            <div className="rpg-window-header flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-300">Майстерня приладів</div>
                <h2 className="mt-1 text-lg font-black text-white">Модернізація металошукача</h2>
                <p className="mt-1 text-xs text-slate-400">Поточний рівень {detectorLevel}/5 · {detectorStats.name}</p>
              </div>
              <button type="button" onClick={() => setShowUpgradeShop(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10" aria-label="Закрити модернізацію"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-xl bg-white/5 p-3"><div className="text-slate-400">Дальність</div><b className="mt-1 block text-base text-emerald-200">{detectorStats.range} м</b></div>
              <div className="rounded-xl bg-white/5 p-3"><div className="text-slate-400">Глибина</div><b className="mt-1 block text-base text-emerald-200">{depthLabels[detectorStats.maxDepth - 1]}</b></div>
              <div className="rounded-xl bg-white/5 p-3"><div className="text-slate-400">Поріг сигналу</div><b className="mt-1 block text-base text-emerald-200">{Math.round(detectorStats.precision * 100)}%</b></div>
            </div>
            <div className="mt-4 space-y-2">
              {DETECTOR_UPGRADES.map((upgrade) => (
                <div key={upgrade.level} className={`rounded-xl border p-3 ${upgrade.level === detectorLevel ? 'border-emerald-300/50 bg-emerald-400/10' : upgrade.level < detectorLevel ? 'border-white/10 bg-white/[.03]' : 'border-white/10 bg-black/20'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-white">Рівень {upgrade.level} · {upgrade.name}</div>
                    <span className="text-[11px] font-bold text-amber-200">{upgrade.level === 1 ? 'Стартовий' : `₴ ${upgrade.price.toLocaleString('uk-UA')}`}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{upgrade.description}</p>
                  <div className="mt-1 text-[10px] text-slate-500">{upgrade.range} м · до: {depthLabels[upgrade.maxDepth - 1]} · поріг сигналу {Math.round(upgrade.precision * 100)}%</div>
                  <div className="mt-1 text-[10px] font-semibold text-amber-200/90">Шанс рідкісної або кращої знахідки: {DETECTOR_RARITY_CHANCE[upgrade.level - 1]}%</div>
                  {upgrade.level === detectorLevel && <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">Встановлено</div>}
                  {upgrade.level < detectorLevel && <div className="mt-2 text-[10px] font-bold text-slate-500">Вже відкрито</div>}
                </div>
              ))}
            </div>
            {nextUpgrade ? (
              <button type="button" onClick={() => { onUpgradeDetector(); setShowUpgradeShop(false); }} disabled={gameState.credits < nextUpgrade.price} className="mt-4 min-h-12 w-full rounded-xl border border-amber-200/35 bg-amber-400/15 px-4 text-sm font-black text-amber-100 disabled:cursor-not-allowed disabled:opacity-40">
                {gameState.credits >= nextUpgrade.price ? `ВСТАНОВИТИ ${nextUpgrade.name.toUpperCase()} · ₴ ${nextUpgrade.price.toLocaleString('uk-UA')}` : `ПОТРІБНО ЩЕ ₴ ${(nextUpgrade.price - gameState.credits).toLocaleString('uk-UA')}`}
              </button>
            ) : <div className="mt-4 rounded-xl bg-emerald-400/10 p-3 text-center text-sm font-bold text-emerald-200">Максимальний рівень досягнуто!</div>}
            <p className="mt-2 text-center text-[10px] text-slate-500">Модернізація не ремонтує прилад. Зношення усувається окремо у майстра на базі Сновидовичів.</p>
          </div>
        </div>
      )}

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
            {locationId === 'zone-9' && obstacleEditor && <svg className="pointer-events-none absolute inset-0 z-[8] h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              {/* Збережені зони не зафарбовують карту: під час редагування видно лише тонкий контур. */}
              {obstacles.map(poly => <polygon key={poly.id} points={poly.points.map(p => `${p.x},${p.y}`).join(' ')} fill="transparent" stroke="rgba(250,204,21,.85)" strokeWidth=".22" vectorEffect="non-scaling-stroke" />)}
              {draftObstacle.length > 0 && <><polyline points={draftObstacle.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#facc15" strokeWidth=".45" strokeDasharray="1 0.5" vectorEffect="non-scaling-stroke" />{draftObstacle.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r=".5" fill="#fde68a" />)}</>}
            </svg>}
            
            {scanning && nearest && signalStrength > 0.08 && (
              <div
                className="detector-scan-pulse pointer-events-none absolute rounded-full border border-emerald-300/70 bg-emerald-300/10 transition-all duration-300"
                style={{
                  left: `${player.x}%`,
                  top: `${player.y}%`,
                  width: `${Math.max(4, signalStrength * 13)}%`,
                  aspectRatio: '1',
                  transform: 'translate(-50%, -50%)',
                  opacity: 0.85,
                  boxShadow: '0 0 24px rgba(52,211,153,.7)',
                }}
              />
            )}
            <div className="pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${player.x}%`, top: `${player.y}%` }}>
              {locationId === 'zone-9' ? <Stalker3D walking={Boolean(moveVector.x || moveVector.y)} facing={facing} /> : <div className="detector-player-marker flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-black shadow-[0_0_18px_rgba(52,211,153,.8)]"><Footprints className="h-4 w-4" /></div>}
              <span className="mt-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold text-white">ТИ</span>
            </div>
            {scanning && (
              <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
                <div className="rounded-full border border-emerald-300/50 bg-black/75 px-3 py-1 text-[10px] font-bold tracking-wider text-emerald-200">
                  КОТУШКА СКАНУЄ ҐРУНТ
                </div>
              </div>
            )}
            </div>
            </div>
            {locationId === 'zone-9' && <div className="absolute right-3 bottom-5 z-30 flex flex-col gap-1 rounded-xl border border-white/20 bg-black/75 p-1.5 text-white shadow-lg" onPointerDown={e => e.stopPropagation()}>
              <button type="button" aria-label="Збільшити карту" onClick={() => setMapZoom(z => Math.min(4, z + 0.25))} className="h-9 w-9 rounded-lg bg-white/10 text-xl font-bold">+</button>
              <div className="px-1 text-center text-[9px] font-bold">{Math.round(mapZoom * 100)}%</div>
              <button type="button" aria-label="Зменшити карту" onClick={() => setMapZoom(z => Math.max(1, z - 0.25))} className="h-9 w-9 rounded-lg bg-white/10 text-xl font-bold">−</button>
              <button type="button" aria-label="Скинути масштаб" onClick={() => { setMapZoom(1); setMapPan({ x: 0, y: 0 }); }} className="h-8 rounded-lg bg-white/10 text-[9px] font-bold">СБРОС</button>
            </div>}
          </>
        ) : (
          <div className="rounded-xl border border-amber-200/20 bg-[#111a14] p-6 text-center text-sm">
            <p className="font-bold text-amber-200">Не вдалося завантажити зображення локації</p>
            <p className="mt-2 text-xs text-slate-400">Перевір файл зображення локації у проєкті.</p>
          </div>
        )}


      </div>

      {locationId === 'zone-9' && obstacleEditor && <div className={`absolute right-2 top-[76px] z-40 ${obstaclePanelOpen ? 'w-[min(92vw,390px)]' : 'w-11'}`} onPointerDown={e => e.stopPropagation()}>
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
      {locationId === 'zone-9' && !obstacleEditor && !result && <div
        className="absolute bottom-[max(14px,env(safe-area-inset-bottom))] left-3 z-30 select-none touch-none"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          e.preventDefault(); e.stopPropagation();
          joystickActive.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateJoystick(e);
        }}
        onPointerMove={(e) => {
          e.preventDefault(); e.stopPropagation();
          if (joystickActive.current) updateJoystick(e);
        }}
        onPointerUp={(e) => {
          e.preventDefault(); e.stopPropagation();
          joystickActive.current = false;
          moveVectorRef.current = { x: 0, y: 0 };
          setMoveVector({ x: 0, y: 0 });
          setJoystickPosition({ x: 0, y: 0 });
        }}
        onPointerCancel={() => {
          joystickActive.current = false;
          moveVectorRef.current = { x: 0, y: 0 };
          setMoveVector({ x: 0, y: 0 });
          setJoystickPosition({ x: 0, y: 0 });
        }}
      >
        <div ref={joystickRef} className="relative h-[112px] w-[112px] rounded-full border border-amber-200/45 bg-[#080b0c]/65 shadow-xl backdrop-blur-sm">
          <div className="absolute inset-[25%] rounded-full border border-amber-100/20 bg-white/[.04]" />
          <div
            className="absolute left-1/2 top-1/2 h-9 w-9 rounded-full border border-amber-100/60 bg-gradient-to-br from-[#b58b4b] to-[#34291a] shadow-lg"
            style={{ transform: `translate(calc(-50% + ${joystickPosition.x}px), calc(-50% + ${joystickPosition.y}px))` }}
          />
          <span className="absolute left-1/2 top-1 -translate-x-1/2 text-[9px] text-amber-100/70">▲</span><span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] text-amber-100/70">▼</span><span className="absolute left-1 top-1/2 -translate-y-1/2 text-[9px] text-amber-100/70">◀</span><span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] text-amber-100/70">▶</span>
        </div><div className="mt-1 text-center text-[9px] font-bold tracking-widest text-amber-100/75">РУХ</div>
      </div>}
      {digging && <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/35"><div className="rounded-2xl border border-amber-300/50 bg-black/90 px-7 py-5 text-center shadow-2xl"><div className="mx-auto mb-3 h-12 w-12 animate-bounce rounded-full border-2 border-amber-300/70 bg-amber-400/15 p-2"><Pickaxe className="h-full w-full text-amber-200" /></div><div className="text-lg font-black tracking-widest text-amber-200">РОЗКОПУВАННЯ</div><div className="mt-1 text-xs text-slate-300">Перевіряємо, що приховано під землею…</div><div className="mt-3 h-1.5 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full w-full origin-left animate-[digProgress_3s_linear_forwards] rounded-full bg-amber-400" /></div></div></div>}
      {result && <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4"><div className="rpg-window w-full max-w-sm p-5 text-center"><button type="button" onClick={() => setResult(null)} className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/10"><X className="h-4 w-4" /></button><div className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-300">Результат розкопки</div>{result.item ? <><div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/10"><Radar className="h-10 w-10 text-emerald-200" /></div><div className="mx-auto mb-3 h-36 w-full max-w-[260px] overflow-hidden rounded-xl border border-emerald-200/25 bg-black/40 shadow-lg">{(() => { const photo = detectorPhotoSearch(result.item); return <CatalogPhoto query={photo.query} fallbackQueries={photo.fallback} src={photo.src} strict alt={result.item.name} className="h-full w-full rounded-md" />; })()}</div><div className="text-xl font-black text-emerald-200">{result.item.name}</div><div className="mt-1 text-sm text-slate-300">{result.message}</div><div className="mt-2 text-xs text-slate-300">{result.item.description}</div><div className="mt-2 grid grid-cols-2 gap-2 text-left text-[11px] text-slate-300"><div className="rounded-lg bg-white/5 p-2">Рідкість: <b className="text-amber-200">{({ common: 'звичайна', uncommon: 'незвичайна', rare: 'рідкісна', epic: 'епічна', legendary: 'легендарна' } as Record<string, string>)[result.item.rarity]}</b></div><div className="rounded-lg bg-white/5 p-2">Стан: <b className="text-emerald-200">{result.conditionPct ?? 100}%</b></div><div className="rounded-lg bg-white/5 p-2">Вага: <b>{result.item.weightKg < 1 ? `${Math.round(result.item.weightKg * 1000)} г` : `${result.item.weightKg.toFixed(2)} кг`}</b></div><div className="rounded-lg bg-white/5 p-2">Група: <b>{result.item.marketGroup === 'scrap' ? 'Брухт' : result.item.marketGroup === 'coins' ? 'Монети' : result.item.marketGroup === 'jewelry' ? 'Прикраси' : result.item.marketGroup === 'relics' ? 'Реліквії' : 'Артефакти'}</b></div></div><div className="mt-1 text-sm font-bold text-amber-200">Орієнтовна скупка: ₴ {result.value ?? result.item.sellValue}</div></> : <><div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-400/20 bg-white/5"><Pickaxe className="h-10 w-10 text-slate-400" /></div><div className="text-xl font-black text-slate-100">Порожньо</div><div className="mt-1 text-sm text-slate-300">{result.message}</div></>}<button type="button" onClick={() => setResult(null)} className="mt-5 min-h-11 w-full rounded-xl border border-amber-200/40 bg-amber-500/20 px-4 text-sm font-extrabold text-amber-100">ПРОДОВЖИТИ ПОШУК</button></div></div>}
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
              <span>{scanning && nearest ? 'ГЛИБИНА: ' + nearest.depth.toUpperCase() : 'РІВЕНЬ L' + detectorLevel}</span>
              <span className={scanning && signalStrength >= detectorStats.precision ? 'font-black text-amber-300' : 'text-emerald-200/70'}>{scanning && signalStrength >= detectorStats.precision ? 'КОПАЙ!' : scanning ? 'ПОШУК' : 'ГОТОВИЙ'}</span>
            </div>
          </div>
          {gameState.treasureMapActive && <div className="pt-1 text-center text-[7px] font-bold tracking-wide text-amber-300">КАРТА СКАРБІВ АКТИВНА · 1 СПРОБА</div>}
        </div>
      </div>
    </div>
  );
};
