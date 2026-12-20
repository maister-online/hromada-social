import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Anchor,
  Check,
  CloudFog,
  CloudRain,
  Menu,
  Map,
  Droplets,
  Package,
  Radar,
  Scissors,
  ScrollText,
  Sun,
  Warehouse,
  Wrench,
  X,
} from 'lucide-react';
import { audioEngine } from '../game/audio';
import {
  BAITS,
  FEEDERS,
  FEEDER_MAP,
  FISH_MAP,
  HOOKS,
  SINKERS,
  FLAVORINGS,
  FLAVORING_MAP,
  FLOATS,
  FLOAT_MAP,
  GEAR_MAP,
  GROUNDBAITS,
  KEEPNET_UPGRADES,
  LINES,
  LINE_MAP,
  LOOT_ITEMS,
  REELS,
  REEL_MAP,
  RODS,
  ROD_MAP,
  formatClock,
} from '../game/data';
import { getLocationCatchPool, getWaterSpotInfo, scanSectorFish } from '../game/bathymetry';
import { isBaitCompatibleWithSpecies } from '../game/fishingRules';
import {
  clampCastToWaterBounds,
  getWaterDistBoundsForYaw,
} from '../game/waterBounds';
import { FishingVisualPhase, ShoreFishingScene } from '../game/ShoreFishingScene';
import { MysticLocationsMap } from './MysticLocationsMap';
import {
  BaitDef,
  CaughtFish,
  FaunaKind,
  FishSpeciesDef,
  FoundLootEntry,
  LocationDef,
  LootItemDef,
  SaveState,
  WeatherType,
} from '../game/types';
import { FishIllustration } from './FishIllustration';
import { ItemIllustration } from './ItemIllustration';
import { CatalogPhoto } from './CatalogPhoto';
import { WeatherEffectsOverlay } from './WeatherEffectsOverlay';
import { GarminSonarModel } from './GarminSonarModel';

const BASE_CATCH_BITE_BONUS = 1.15;
const BASE_CATCH_RETENTION_BONUS = 0.96;
const BASE_CATCH_SNAG_RISK = 0.85;

const WEATHER_INFO: Record<
  WeatherType,
  { label: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  clear: { label: 'Ясно', colorClass: 'text-amber-300', Icon: Sun },
  fog: { label: 'Густий туман', colorClass: 'text-teal-200', Icon: CloudFog },
  rain: { label: 'Дощ / Мряка', colorClass: 'text-sky-300', Icon: CloudRain },
};

const FAUNA_KIND_LABEL: Record<FaunaKind, string> = {
  fish: 'Риба',
  crayfish: 'Рак',
  beetle: 'Жук',
  insect: 'Комаха',
  wildlife: 'Живність',
  mutant: 'Мутант',
};

type RigTab =
  | 'rod'
  | 'reel'
  | 'line'
  | 'float'
  | 'rigs'
  | 'hook'
  | 'sinker'
  | 'flavor_acc'
  | 'bait'
  | 'groundbait';

type BaitFilterTab = 'all' | BaitDef['category'];

interface FishingViewProps {
  location: LocationDef;
  gameState: SaveState;
  muted: boolean;
  isModalOpen?: boolean;
  onToggleMute: () => void;
  onSelectBait: (baitId: string) => void;
  onConsumeBait: (baitId: string) => void;
  onLineSnap?: (baitId: string) => void;
  onThrowGroundbait: (groundbaitId: string) => void;
  onCatchFish: (fish: CaughtFish, released: boolean) => void;
  onFindLoot: (item: LootItemDef, entry: FoundLootEntry) => void;
  onUseConsumable: (itemId: string) => void;
  onClockAndRadTick: (deltaHours: number) => void;
  onSelectRod: (rodId: string) => void;
  onSelectReel: (reelId: string) => void;
  onSelectLine: (lineId: string) => void;
  onSelectFloat: (floatId: string) => void;
  onSelectFeeder: (feederId: string) => void;
  onSelectHook: (hookId: string) => void;
  onSelectSinker: (sinkerId: string) => void;
  onSelectFlavoring: (flavId: string) => void;
  onDamageTackle: (deltas: Record<string, number>) => void;
  onOpenQuests: () => void;
  onOpenMap: () => void;
  onGoToBunker: () => void;
  onRecordMiss: (spotId: string) => void;
  onConsumeTreasureMap: () => void;
}

export const FishingView: React.FC<FishingViewProps> = ({
  location,
  gameState,
  muted,
  isModalOpen = false,
  onToggleMute,
  onSelectBait,
  onConsumeBait,
  onLineSnap,
  onThrowGroundbait,
  onCatchFish,
  onFindLoot,
  onUseConsumable,
  onClockAndRadTick,
  onSelectRod,
  onSelectReel,
  onSelectLine,
  onSelectFloat,
  onSelectFeeder,
  onSelectHook,
  onSelectSinker,
  onSelectFlavoring,
  onDamageTackle,
  onOpenQuests,
  onOpenMap,
  onGoToBunker,
  onRecordMiss,
  onConsumeTreasureMap,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ShoreFishingScene | null>(null);

  const rod = useMemo(
    () => ROD_MAP[gameState.equippedRodId] ?? RODS[0],
    [gameState.equippedRodId]
  );
  const reel = useMemo(
    () => REEL_MAP[gameState.equippedReelId] ?? REELS[0],
    [gameState.equippedReelId]
  );
  const line = useMemo(
    () => LINE_MAP[gameState.equippedLineId] ?? LINES[0],
    [gameState.equippedLineId]
  );
  const bait = useMemo(
    () => BAITS.find((b) => b.id === gameState.equippedBaitId) ?? BAITS[0],
    [gameState.equippedBaitId]
  );
  const floatDef = useMemo(
    () => FLOAT_MAP[gameState.equippedFloatId] ?? FLOATS[0],
    [gameState.equippedFloatId]
  );
  const feederDef = useMemo(
    () => FEEDER_MAP[gameState.equippedFeederId] ?? FEEDERS[0],
    [gameState.equippedFeederId]
  );
  const flavoringDef = useMemo(
    () => FLAVORING_MAP[gameState.equippedFlavoringId] ?? FLAVORINGS[0],
    [gameState.equippedFlavoringId]
  );
  const equippedGearItems = useMemo(
    () =>
      gameState.equippedGearIds
        .map((id) => GEAR_MAP[id])
        .filter((g): g is NonNullable<typeof g> => Boolean(g)),
    [gameState.equippedGearIds]
  );

  // Aggregate tackle, accessory, flavoring, and gear modifiers
  const rigStats = useMemo(() => {
    const keepnetBonusKg = equippedGearItems.reduce(
      (sum, g) => sum + (g.keepnetBonusKg ?? 0),
      0
    );
    const gearCastBonusM = equippedGearItems.reduce(
      (sum, g) => sum + (g.castBonusM ?? 0),
      0
    );
    const gearBiteSpeedBonus = equippedGearItems.reduce(
      (sum, g) => sum + (g.biteSpeedBonus ?? 0),
      0
    );
    const gearFightPowerBonus = equippedGearItems.reduce(
      (sum, g) => sum + (g.fightPowerBonus ?? 0),
      0
    );
    const gearLandingBonus = equippedGearItems.reduce(
      (sum, g) => sum + (g.landingBonus ?? 0),
      0
    );
    const gearSnagEscapeBonus = equippedGearItems.reduce(
      (sum, g) => sum + (g.snagEscapeBonus ?? 0),
      0
    );

    const isSpinningMode = rod.type === 'spinning';
    const isFloatMode = rod.type === 'float';
    const isBottomMode = rod.type === 'feeder';
    const flavQty =
      flavoringDef.id !== 'flav_none'
        ? gameState.flavoringInventory[flavoringDef.id] ?? 0
        : 0;
    const flavBiteBoost = flavQty > 0 ? flavoringDef.biteRateBoost : 0;
    const flavWeightBoost = flavQty > 0 ? flavoringDef.weightBoost : 0;

    const totalCastBonusM =
      rod.castBonusM + gearCastBonusM;

    const rodLimit = rod.maxLoadKg * (1 + gearFightPowerBonus * 0.45);
    const reelLimit = reel.dragPowerKg;
    const lineLimit = line.maxTensionKg;
    // Снасть обмежує найслабша ланка; не піднімаємо ліміт штучним мінімумом.
    const maxGearLoadKg = Math.max(0, Math.min(rodLimit, reelLimit, lineLimit));

    const biteSpeedMult = Math.max(
      0.7,
      bait.biteSpeedBonus *
        rod.sensitivity *
        (1 +
          (isBottomMode ? 0 : floatDef.biteSensitivityBonus) +
          BASE_CATCH_BITE_BONUS +
          (isBottomMode ? feederDef.biteRateBoost : 0) +
          gearBiteSpeedBonus +
          flavBiteBoost)
    );

    const weightBoostMult =
      (isBottomMode ? feederDef.weightBoost : 0) + flavWeightBoost;

    const snagRiskMult = Math.max(0.2, BASE_CATCH_SNAG_RISK * (1 - gearSnagEscapeBonus * 0.5));

    const hasAcousticAlarm = isFloatMode && floatDef.electronic;

    const hasLandingNet = gearLandingBonus > 0;

    return {
      keepnetBonusKg,
      totalCastBonusM,
      maxGearLoadKg,
      biteSpeedMult,
      weightBoostMult,
      snagRiskMult,
      gearSnagEscapeBonus,
      gearLandingBonus,
      catchRetentionBonus: BASE_CATCH_RETENTION_BONUS,
      isBottomMode,
      isSpinningMode,
      isFloatMode,
      hasAcousticAlarm,
      hasLandingNet,
      flavQty,
    };
  }, [
    bait.biteSpeedBonus,
    bait.category,
    rod.type,
    gameState.equippedFeederId,
    equippedGearItems,
    feederDef,
    flavoringDef,
    floatDef.biteSensitivityBonus,
    floatDef.electronic,
    gameState.flavoringInventory,
    line.maxTensionKg,
    reel.dragPowerKg,
    rod.castBonusM,
    rod.maxLoadKg,
    rod.sensitivity,
  ]);

  const rodDurability = gameState.itemDurability[rod.id] ?? 100;
  const reelDurability = gameState.itemDurability[reel.id] ?? 100;
  const lineDurability = gameState.itemDurability[line.id] ?? 100;
  const isRodBroken = rodDurability <= 0;
  const isReelBroken = reelDurability <= 0;
  const isLineBroken = lineDurability <= 0;
  const isTackleBroken = isRodBroken || isReelBroken || isLineBroken;

  const rodIdx = RODS.findIndex((r) => r.id === rod.id);
  // Float tackle is a short-range setup; feeder/donka and spinning use their actual gear limits.
  const gearCastLimitM = Math.min(location.maxCastDistanceM + rigStats.totalCastBonusM, reel.lineCapacityM, line.lengthM);
  const maxCastM = rigStats.isFloatMode ? Math.min(6, gearCastLimitM) : gearCastLimitM;
  const keepnetCap =
    (KEEPNET_UPGRADES[gameState.keepnetLevel - 1]?.capacityKg ?? 15) +
    rigStats.keepnetBonusKg;
  const keepnetWeight = useMemo(
    () => gameState.keepnet.reduce((s, f) => s + f.weightKg, 0),
    [gameState.keepnet]
  );
  const activeGb = gameState.activeGroundbaitByLoc[location.id];
  const activeGbDef = activeGb
    ? GROUNDBAITS.find((g) => g.id === activeGb.groundbaitId) || null
    : null;

  const isEnergyActive = gameState.energyBoostUntilMs > Date.now();
  // Speed up lure retrieve and fish play-in while keeping reel differences meaningful.
  const effectiveRetrieveSpeed = reel.retrieveSpeed * 1.8 * (isEnergyActive ? 1.3 : 1.0);

  // Real-time fishing state
  const [phase, setPhase] = useState<FishingVisualPhase>('IDLE');
  const [chargeRatio, setChargeRatio] = useState(0);
  const [aimYaw, setAimYaw] = useState(0);
  const [castDistM, setCastDistM] = useState(() => Math.min(6, maxCastM));
  const [activeCastSpot, setActiveCastSpot] = useState<{ yaw: number; distM: number }>(() => ({
    yaw: 0,
    distM: Math.min(6, maxCastM),
  }));
  // Keep the actual deployed float position separate from the cursor's next-cast aim.
  const activeCastSpotRef = useRef(activeCastSpot);
  activeCastSpotRef.current = activeCastSpot;
  const [fishingDepthM, setFishingDepthM] = useState(1.8);
  const [bottomLock, setBottomLock] = useState(false);
  const [isAimingRecast, setIsAimingRecast] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [aimBlockedByShore, setAimBlockedByShore] = useState(false);
  const [dragLevel, setDragLevel] = useState(5); // 1..10 friction brake
  const [tensionRatio, setTensionRatio] = useState(0);
  const [fishDistM, setFishDistM] = useState(() => Math.min(6, maxCastM));
  const [fishLateral, setFishLateral] = useState(0);
  const [isReeling, setIsReeling] = useState(false);
  const [snagProgress, setSnagProgress] = useState(0);
  const [hookedSpecies, setHookedSpecies] = useState<FishSpeciesDef | null>(null);
  const [statusMsg, setStatusMsg] = useState(
    'Торкніться будь-де на водоймі для закиду або утримуйте [ЗАКИНУТИ]'
  );
  const [caughtResult, setCaughtResult] = useState<CaughtFish | null>(null);
  const [caughtLoot, setCaughtLoot] = useState<{ def: LootItemDef; entry: FoundLootEntry } | null>(
    null
  );
  const [showKeepnet, setShowKeepnet] = useState(false);
  const [showBaitDrawer, setShowBaitDrawer] = useState(false);
  const [baitFilter, setBaitFilter] = useState<BaitFilterTab>('all');
  const [showRigDrawer, setShowRigDrawer] = useState(false);
  const [rigTab, setRigTab] = useState<RigTab>('rod');
  const [showSonar, setShowSonar] = useState(true);
  const [sonarScan, setSonarScan] = useState(0);
  const [reticlePos, setReticlePos] = useState<{
    xPct: number;
    yPct: number;
    visible: boolean;
  }>({ xPct: 50, yPct: 56, visible: false });

  // Keep the visible rig controls aligned with the selected fishing method.
  useEffect(() => {
    if (rigStats.isSpinningMode && ['hook', 'sinker', 'float', 'rigs', 'groundbait'].includes(rigTab)) {
      setRigTab('bait');
    } else if (['hook', 'sinker', 'float'].includes(rigTab) && rod.type !== 'float') {
      setRigTab('rod');
    } else if (rigTab === 'rigs' && rod.type !== 'feeder') {
      setRigTab('rod');
    } else if (rigTab === 'groundbait' && rod.type === 'spinning') {
      setRigTab('bait');
    }
  }, [rigStats.isSpinningMode, rigTab, rod.type]);

  // Refs for real-time 60Hz physics loop
  const phaseRef = useRef<FishingVisualPhase>('IDLE');
  phaseRef.current = phase;
  const aimYawRef = useRef(0);
  aimYawRef.current = aimYaw;
  const castDistRef = useRef(Math.min(6, maxCastM));
  castDistRef.current = castDistM;
  const fishingDepthRef = useRef(1.8);
  const bottomLockRef = useRef(false);
  bottomLockRef.current = bottomLock;
  const waterAimActiveRef = useRef(false);
  const chargeRef = useRef(0);
  const chargeDirRef = useRef(1);
  const reelingRef = useRef(false);
  const dragRef = useRef(dragLevel);
  dragRef.current = dragLevel;
  const tensionRef = useRef(0);
  const overloadTimerRef = useRef(0);
  const looseTimerRef = useRef(0);
  const wearTimerRef = useRef(0);
  const snagProgressRef = useRef(0);
  const fishDistRef = useRef(16);
  const fishLateralRef = useRef(0);
  const rodDurabilityRef = useRef(rodDurability);
  rodDurabilityRef.current = rodDurability;
  const reelDurabilityRef = useRef(reelDurability);
  reelDurabilityRef.current = reelDurability;
  const lineDurabilityRef = useRef(lineDurability);
  lineDurabilityRef.current = lineDurability;
  const hookedTargetRef = useRef<{
    kind: 'fish' | 'loot';
    species?: FishSpeciesDef;
    lootItem?: LootItemDef;
    weightKg: number;
    fightPower: number;
    staminaLeft: number;
    maxStamina: number;
  } | null>(null);
  const waitTimerRef = useRef(0);
  const biteWindowRef = useRef(0);
  const tickAudioTimerRef = useRef(0);
  const bottomPullBellTimerRef = useRef(0);

  const onDamageTackleRef = useRef(onDamageTackle);
  onDamageTackleRef.current = onDamageTackle;
  const onLineSnapRef = useRef(onLineSnap);
  onLineSnapRef.current = onLineSnap;

  const currentWaterSpot = useMemo(
    () => getWaterSpotInfo(location, aimYaw, castDistM, maxCastM),
    [aimYaw, castDistM, location, maxCastM]
  );
  const isLineDeployed =
    phase === 'CASTING' || phase === 'WAITING' || phase === 'NIBBLE' ||
    phase === 'BITE' || phase === 'FIGHTING' || phase === 'SNAGGED';
  // During a cast, sonar follows the real float/fish position, not the cursor preview for the next cast.
  const sonarCastSpot = isLineDeployed ? activeCastSpot : { yaw: aimYaw, distM: castDistM };
  const sonarDistanceM =
    phase === 'FIGHTING' || phase === 'SNAGGED' ? fishDistM : sonarCastSpot.distM;
  const sonarWaterSpot = useMemo(
    () => getWaterSpotInfo(location, sonarCastSpot.yaw, sonarDistanceM, maxCastM),
    [location, maxCastM, sonarCastSpot.yaw, sonarDistanceM]
  );
  const fishingWaterSpot = useMemo(
    () => isLineDeployed
      ? getWaterSpotInfo(location, activeCastSpot.yaw, activeCastSpot.distM, maxCastM)
      : currentWaterSpot,
    [activeCastSpot.distM, activeCastSpot.yaw, currentWaterSpot, isLineDeployed, location, maxCastM]
  );
  // Sonar is a local transducer cone around the deployed float, not a radar/map of the whole location.
  // Сонар є вбудованою функцією риболовлі, а не окремим предметом спорядження.
  const hasProSonar = true;
  // Auto-range follows the actual transducer point in this location, not the deepest value configured for another part of the map.
  // Each location's deterministic bathymetry supplies this spot depth and the profile around the float.
  const sonarMaxDepth = Math.max(0.1, Number(sonarWaterSpot.depthM) || Number(location.depthRangeM[0]) || 0.1);
  const sonarWaterTopY = 8;
  // One shared depth axis spans almost the entire display; the bottom contour,
  // fish and bait all use this same mapping so the bait can meet the bottom.
  const sonarWaterFloorY = 76;
  const sonarWaterHeight = sonarWaterFloorY - sonarWaterTopY;
  const sonarFloorY = 76;
  const sonarDepthToY = (depthM: number) =>
    sonarWaterTopY + (Math.max(0, Math.min(sonarMaxDepth, depthM)) / sonarMaxDepth) * sonarWaterHeight;
  const sonarBottomToY = (depthM: number) => sonarDepthToY(depthM);
  // A narrow 5 m slice follows the actual float instead of plotting the whole shoreline-to-cast transect.
  const sonarProfileSpanM = Math.min(5, Math.max(2, maxCastM - 1));
  const sonarProfileStartM = Math.max(1, sonarDistanceM - sonarProfileSpanM / 2);
  const sonarProfileEndM = Math.min(maxCastM, sonarDistanceM + sonarProfileSpanM / 2);
  const sonarProfileRangeM = Math.max(0.5, sonarProfileEndM - sonarProfileStartM);
  const sonarProbeX = Math.max(2, Math.min(106,
    ((sonarDistanceM - sonarProfileStartM) / sonarProfileRangeM) * 106
  ));
  const sonarProfile = useMemo(() => {
    return Array.from({ length: 21 }, (_, index) => {
      const distM = sonarProfileStartM + (index / 20) * sonarProfileRangeM;
      const spot = getWaterSpotInfo(location, sonarCastSpot.yaw, distM, maxCastM);
      return { x: index * 5.3, y: sonarBottomToY(spot.depthM) };
    });
  }, [location, maxCastM, sonarCastSpot.yaw, sonarMaxDepth, sonarProfileRangeM, sonarProfileStartM]);
  const sonarBottomLineD = useMemo(
    () => sonarProfile.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' '),
    [sonarProfile]
  );
  const sonarBottomAreaD = `${sonarBottomLineD} L106 80 L0 80 Z`;
  const sonarEchoes = useMemo(() => {
    const localTargets = scanSectorFish(
      location,
      sonarCastSpot.yaw,
      maxCastM,
      gameState.timeOfDay,
      gameState.weather,
      Boolean(activeGb && !rigStats.isSpinningMode),
      sonarScan
    ).filter((blip) => blip.distM >= sonarProfileStartM && blip.distM <= sonarProfileEndM);
    return localTargets.map((blip) => ({
      ...blip,
      x: Math.max(2, Math.min(104, ((blip.distM - sonarProfileStartM) / sonarProfileRangeM) * 106)),
      y: Math.max(sonarWaterTopY + 2, Math.min(
        sonarDepthToY(blip.bottomDepthM) - 1.5,
        sonarDepthToY(blip.depthM)
      )),
      strength: blip.sizeClass === 'giant' ? 1 : blip.sizeClass === 'large' ? 0.86 : blip.sizeClass === 'medium' ? 0.68 : 0.48,
    }));
  }, [activeGb, gameState.timeOfDay, gameState.weather, location, maxCastM, rigStats.isSpinningMode, sonarCastSpot.yaw, sonarMaxDepth, sonarProfileEndM, sonarProfileRangeM, sonarProfileStartM, sonarScan]);
  const sonarDepthTicks = Array.from({ length: 5 }, (_, index) => ({
    depth: (sonarMaxDepth * index) / 4,
    y: sonarWaterTopY + (sonarWaterHeight * index) / 4,
  }));
  const effectiveFishingDepthM = useMemo(() => {
    const maxSafe = Math.max(0.05, Number((fishingWaterSpot.depthM - 0.05).toFixed(2)));
    // A spinning lure determines its own running layer. A stale bottom-lock
    // from a previously selected feeder must never force a lure to the bottom.
    if (rigStats.isSpinningMode) {
      const lureDepth = bait.depthLayer === 'surface'
        ? 0.08
        : bait.depthLayer === 'bottom'
          ? maxSafe
          : bait.depthLayer === 'mid'
            ? Math.min(maxSafe, 0.9)
            : Math.min(maxSafe, 0.45);
      return Math.min(maxSafe, lureDepth);
    }
    if (bottomLock || rigStats.isBottomMode) return maxSafe;
    return Number(Math.max(0.05, Math.min(maxSafe, fishingDepthM)).toFixed(2));
  }, [bait.depthLayer, bottomLock, fishingDepthM, fishingWaterSpot.depthM, rigStats.isBottomMode, rigStats.isSpinningMode]);
  fishingDepthRef.current = effectiveFishingDepthM;
  const sonarHookDepthM = Math.min(effectiveFishingDepthM, Math.max(0.05, sonarWaterSpot.depthM - 0.05));
  const sonarProbeY = Math.max(
    sonarWaterTopY + 2,
    Math.min(sonarDepthToY(sonarWaterSpot.depthM) - 0.25, sonarDepthToY(sonarHookDepthM))
  );

  const handleChangeFishingDepth = useCallback(
    (nextDepthM: number, lockBottom = false) => {
      if (rigStats.isSpinningMode) return;
      const castSpot = phaseRef.current === 'IDLE' || phaseRef.current === 'CHARGING'
        ? { yaw: aimYawRef.current, distM: castDistRef.current }
        : activeCastSpotRef.current;
      const spot = getWaterSpotInfo(location, castSpot.yaw, castSpot.distM, maxCastM);
      const maxSafe = Math.max(0.05, Number((spot.depthM - 0.05).toFixed(2)));
      if (lockBottom) {
        setBottomLock(true);
        setFishingDepthM(maxSafe);
        fishingDepthRef.current = maxSafe;
      } else {
        const clamped = Number(Math.max(0.05, Math.min(maxSafe, nextDepthM)).toFixed(2));
        setBottomLock(false);
        setFishingDepthM(clamped);
        fishingDepthRef.current = clamped;
      }
    },
    [location, maxCastM, rigStats.isSpinningMode]
  );

  const sonarDepthControlMax = Math.max(0.05, Math.min(sonarMaxDepth, fishingWaterSpot.depthM - 0.05));
  const sonarDepthControlValue = Math.max(0.05, Math.min(sonarDepthControlMax, sonarHookDepthM));
  const sonarDepthControlPercent = sonarDepthControlMax <= 0.05
    ? 0
    : ((sonarDepthControlValue - 0.05) / (sonarDepthControlMax - 0.05)) * 100;
  const updateSonarDepthFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height)));
    handleChangeFishingDepth(0.05 + ratio * (sonarDepthControlMax - 0.05));
  };

  const pickHookTarget = useCallback(() => {
    const castSpot = activeCastSpotRef.current;
    const spot = getWaterSpotInfo(location, castSpot.yaw, castSpot.distM, maxCastM);
    const isDeepSpot = spot.depthNorm >= 0.62;
    const isShallowSpot = spot.depthNorm <= 0.34;
    const activeHookDepth = rigStats.isSpinningMode
      ? effectiveFishingDepthM
      : fishingDepthRef.current;
    const hookDepth = Math.min(
      Math.max(0.05, spot.depthM - 0.05),
      Math.max(0.05, activeHookDepth)
    );
    const depthRatio = hookDepth / Math.max(0.8, spot.depthM);
    const depthLayer: 'surface' | 'mid' | 'bottom' =
      rigStats.isBottomMode
        ? 'bottom'
        : hookDepth <= 1.3 || depthRatio <= 0.32
          ? 'surface'
          : depthRatio >= 0.68 || spot.depthM - hookDepth <= 0.45
            ? 'bottom'
            : 'mid';

    const baseLootChance =
      depthLayer === 'bottom'
        ? isDeepSpot ? 0.075 : 0.028
        : depthLayer === 'mid' ? 0.009 : 0.002;
    const lootChance = Math.min(
      0.14,
      baseLootChance * (location.waterType === 'anomaly_lake' ? 1.7 : location.anomalyActivity >= 55 ? 1.25 : 1)
    );
    const anomalyLootIds = new Set([
      'loot_sunken_detector', 'loot_isotope_case', 'loot_blue_tear',
      'loot_safe', 'loot_chest', 'loot_radio', 'loot_documents', 'loot_artifact_moon',
    ]);
    const lootPool = LOOT_ITEMS.filter((item) => {
      if (item.id.startsWith('md_')) return false;
      if (item.minAnomalyReq > location.anomalyActivity) return false;
      if (anomalyLootIds.has(item.id) && location.waterType !== 'anomaly_lake' && location.anomalyActivity < 60) return false;
      if (item.id === 'loot_amber' && !['river', 'swamp'].includes(location.waterType)) return false;
      if (item.id === 'loot_amber' && spot.depthNorm > 0.58) return false;
      return true;
    });
    if (lootPool.length > 0 && Math.random() < lootChance) {
      const rarityWeight = { common: 12, uncommon: 4, rare: 1.1, epic: 0.35, legendary: 0.12 } as const;
      const totalLootWeight = lootPool.reduce((sum, item) => sum + rarityWeight[item.rarity], 0);
      let lootRoll = Math.random() * totalLootWeight;
      let chosenLoot = lootPool[lootPool.length - 1];
      for (const item of lootPool) {
        lootRoll -= rarityWeight[item.rarity];
        if (lootRoll <= 0) {
          chosenLoot = item;
          break;
        }
      }
      return {
        kind: 'loot' as const,
        lootItem: chosenLoot,
        weightKg: chosenLoot.weightKg,
        fightPower: 2.2,
        staminaLeft: 4.5,
        maxStamina: 4.5,
      };
    }

    const h = gameState.timeOfDay;
    const isNight = h >= 20.5 || h <= 5.0;
    const isDusk = (h >= 17 && h < 20.5) || (h > 5.0 && h <= 8.0);

    const pool = getLocationCatchPool(location);
    // Keep catch eligibility identical to the rules shown in the home gallery.
    const fishingMethod = rigStats.isSpinningMode ? 'spinning' : rigStats.isBottomMode ? 'bottom' : 'float';
    const candidates = pool.filter((species) =>
      isBaitCompatibleWithSpecies(species, bait, fishingMethod)
    );
    const weighted: FishSpeciesDef[] = [];

    const isGroundbaitTarget = (sp: FishSpeciesDef) => {
      if (!activeGbDef || rigStats.isSpinningMode) return false;
      const faunaKind = sp.faunaKind ?? (sp.isMutant ? 'mutant' : 'fish');
      return Boolean(
        (activeGbDef.targetFishOnly && faunaKind === 'fish') ||
        activeGbDef.targetSpeciesIds?.includes(sp.id) ||
        (activeGbDef.targetMutantsOnly && sp.isMutant) ||
        (activeGbDef.targetLegendary && sp.rarity === 'legendary') ||
        (activeGbDef.targetMinFightPower !== undefined && sp.fightPower >= activeGbDef.targetMinFightPower)
      );
    };

    for (const sp of candidates) {
      let w =
        sp.rarity === 'common' ? 9 : sp.rarity === 'uncommon' ? 5 : sp.rarity === 'rare' ? 3 : 1;
      if (bait.predatorBonus && sp.fightPower >= 5.5) {
        w += Math.round(bait.predatorBonus * 8);
      }
      const speciesAttraction = bait.speciesBonus?.[sp.id] ?? 1;
      if (speciesAttraction > 1) w = Math.max(1, Math.round(w * speciesAttraction));
      if (sp.preferredTime === 'night' && isNight) w += 5;
      if (sp.preferredTime === 'dusk' && isDusk) w += 4;
      if (sp.preferredTime === 'day' && !isNight && !isDusk) w += 3;

      const fishDepthPref = sp.preferredDepth ?? 'any';
      if (fishDepthPref !== 'any') {
        if (fishDepthPref === depthLayer) {
          w += 7;
        } else if (
          (fishDepthPref === 'surface' && depthLayer === 'bottom') ||
          (fishDepthPref === 'bottom' && depthLayer === 'surface')
        ) {
          w = Math.max(1, Math.floor(w * 0.28));
        }
      }

      if (isDeepSpot) {
        if (sp.preferredDepth === 'bottom' || sp.maxWeightKg >= 4.5) w += 4;
        if (sp.preferredDepth === 'surface' && sp.maxWeightKg < 2) w = Math.max(1, Math.round(w * 0.58));
      } else if (isShallowSpot) {
        if (sp.preferredDepth === 'surface' || sp.maxWeightKg <= 2.2) w += 4;
        if (sp.preferredDepth === 'bottom' && sp.maxWeightKg >= 4.5) w = Math.max(1, Math.round(w * 0.55));
      }

      const groundbaitTarget = isGroundbaitTarget(sp);
      if (activeGbDef && !rigStats.isSpinningMode) {
        // Targeted mixes change which species approach the bait, not just the bite timer.
        w = Math.max(1, Math.round(w * (groundbaitTarget ? 2.6 : 0.8)));
      }

      if (sp.isMutant) {
        const gbMutant = groundbaitTarget ? activeGbDef?.mutantBoost ?? 0 : 0;
        const anomalyBaseChance =
          location.waterType === 'anomaly_lake' ? 0.3 :
          location.waterType === 'swamp' ? 0.08 :
          location.anomalyActivity >= 40 ? 0.035 : 0;
        const mutantChance = bait.mutantsOnly
          ? 1
          : Math.min(
              0.72,
              anomalyBaseChance +
                bait.mutantBonus * 0.1 +
                gbMutant * 0.35
            );
        if (Math.random() > mutantChance) continue;
        const mutMult =
          0.7 +
          bait.mutantBonus * 1.2 +
          gbMutant * 1.2 +
          (isDeepSpot ? 0.18 : 0);
        w = Math.max(1, Math.round(w * mutMult));
      }
      for (let i = 0; i < w; i++) weighted.push(sp);
    }

    if (weighted.length === 0) return null;
    const chosen = weighted[Math.floor(Math.random() * weighted.length)];
    const depthWeightBonus = isDeepSpot ? 0.035 : 0;
    // One shared size percentile controls both mass and length: a longer fish is also heavier.
    // A beta-like curve makes small/ordinary specimens common and trophy specimens genuinely rare.
    const gbWeight = isGroundbaitTarget(chosen) ? activeGbDef?.weightBoost ?? 0 : 0;
    const sizeBoost = Math.min(0.12, Math.max(0, gbWeight + depthWeightBonus + rigStats.weightBoostMult));
    const sizeRoll = Math.min(0.999, Math.pow(Math.random(), 2.4) + sizeBoost);
    // Fish mass grows approximately with the cube of body length, not linearly.
    const rawW = chosen.minWeightKg + Math.pow(sizeRoll, 3) * (chosen.maxWeightKg - chosen.minWeightKg);
    // Preserve sub-gram precision for insects and other tiny catches.
    const weightKg = Number(rawW.toFixed(rawW < 0.01 ? 6 : rawW < 1 ? 3 : 2));
    return {
      kind: 'fish' as const,
      species: chosen,
      weightKg,
      fightPower: chosen.fightPower,
      staminaLeft: chosen.stamina * 3.5,
      maxStamina: chosen.stamina * 3.5,
    };
  }, [
    activeGbDef,
    bait.id,
    bait.mutantBonus,
    bait.predatorBonus,
    gameState.timeOfDay,
    gameState.weather,
    location,
    maxCastM,
    effectiveFishingDepthM,
    rigStats.isBottomMode,
    rigStats.isSpinningMode,
    rigStats.weightBoostMult,
  ]);

  const completeCatch = useCallback(
    (fin: NonNullable<typeof hookedTargetRef.current>) => {
      hookedTargetRef.current = null;
      setHookedSpecies(null);
      tensionRef.current = 0;
      reelingRef.current = false;
      setIsReeling(false);
      setTensionRatio(0);

      // Small natural wear on rod/reel/line for landing a catch
      const stressRatio = Math.min(2.2, fin.weightKg / Math.max(2, rod.maxLoadKg));
      const rodWear = -Math.max(0.4, Number((0.45 + stressRatio * 0.9).toFixed(1)));
      const reelWear = -Math.max(0.3, Number((0.35 + stressRatio * 0.7).toFixed(1)));
      const lineWear = -Math.max(0.3, Number((0.4 + stressRatio * 0.85).toFixed(1)));
      const wearDeltas: Record<string, number> = {
        [rod.id]: rodWear,
        [reel.id]: reelWear,
        [line.id]: lineWear,
      };
      onDamageTackleRef.current(wearDeltas);

      if (fin.kind === 'loot' && fin.lootItem) {
        const entry: FoundLootEntry = {
          uid: `${fin.lootItem.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          itemId: fin.lootItem.id,
          locationId: location.id,
          foundDay: gameState.day,
          value: fin.lootItem.sellValue,
          depthLayer: (() => {
            const castSpot = activeCastSpotRef.current;
            const spot = getWaterSpotInfo(location, castSpot.yaw, castSpot.distM, maxCastM);
            const ratio = fishingDepthRef.current / Math.max(0.8, spot.depthM);
            return rigStats.isBottomMode || ratio >= 0.68 ? 'bottom' : ratio <= 0.32 ? 'surface' : 'mid';
          })(),
        };
        audioEngine.playCoin();
        setCaughtLoot({ def: fin.lootItem, entry });
        setPhase('CAUGHT');
        setStatusMsg(`Витягнуто з дна: ${fin.lootItem.name}!`);
      } else if (fin.species) {
        const sp = fin.species;
        // Trophy specimens are the extreme upper tail, not ordinary large fish.
        // 90% of the species' biological weight interval keeps records genuinely rare.
        const isTrophy =
          fin.weightKg >= sp.minWeightKg + (sp.maxWeightKg - sp.minWeightKg) * 0.90;
        const sizeProfile = sp.minLengthCm != null && sp.maxLengthCm != null;
        const weightRatio = Math.max(0, Math.min(1,
          (fin.weightKg - sp.minWeightKg) / Math.max(0.001, sp.maxWeightKg - sp.minWeightKg)
        ));
        const sizeRatio = sizeProfile ? Math.cbrt(weightRatio) : weightRatio;
        const lengthCm = sizeProfile
          ? Number((sp.minLengthCm! + sizeRatio * (sp.maxLengthCm! - sp.minLengthCm!)).toFixed(1))
          : Math.max(6, Math.round(14 + Math.pow(fin.weightKg, 0.42) * 26));
        const value = Math.max(
          8,
          Math.round(fin.weightKg * sp.basePricePerKg * (sp.isMutant ? 0.6 : 0.75) * (isTrophy ? 1.25 : 1.0))
        );

        const fishRecord: CaughtFish = {
          uid: `${sp.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speciesId: sp.id,
          faunaKind: sp.faunaKind ?? (sp.isMutant ? 'mutant' : 'fish'),
          weightKg: fin.weightKg,
          lengthCm,
          value,
          isTrophy,
          isMutant: sp.isMutant,
          locationId: location.id,
          caughtDay: gameState.day,
        };

        audioEngine.playCatch(sp.isMutant);
        setCaughtResult(fishRecord);
        setPhase('CAUGHT');
        setStatusMsg(`Впіймано: ${sp.name} (${fin.weightKg} кг)!`);
      }
    },
    [gameState.day, line.id, location, maxCastM, reel.id, rigStats.isBottomMode, rod.id, rod.maxLoadKg]
  );

  // Mount Three.js ShoreFishingScene once per mounted FishingView
  useEffect(() => {
    if (location.id === 'snovydovychi' || !mountRef.current || sceneRef.current) return;
    const scene = new ShoreFishingScene(mountRef.current, {
      location,
      rodType: rod.type,
      isLureMode: rigStats.isSpinningMode,
      lureDepthM: effectiveFishingDepthM,
      rodLevelIndex: Math.max(0, rodIdx),
      floatDef,
      hookedSpecies,
      timeOfDay: gameState.timeOfDay,
      weather: gameState.weather,
      phase,
      chargeRatio,
      tensionRatio,
      isReeling,
      fishDistanceM: fishDistM,
      castTargetDistanceM: castDistM,
      maxCastDistanceM: maxCastM,
      aimYaw,
      fishLateralOffset: fishLateral,
    });
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync visual state to 3D scene & keep projected screen reticle synced
  useEffect(() => {
    sceneRef.current?.updateSync({
      location,
      rodType: rod.type,
      isLureMode: rigStats.isSpinningMode,
      lureDepthM: effectiveFishingDepthM,
      rodLevelIndex: Math.max(0, rodIdx),
      floatDef,
      hookedSpecies,
      timeOfDay: gameState.timeOfDay,
      weather: gameState.weather,
      phase,
      chargeRatio,
      tensionRatio,
      isReeling,
      fishDistanceM: fishDistM,
      castTargetDistanceM: castDistM,
      maxCastDistanceM: maxCastM,
      aimYaw,
      fishLateralOffset: fishLateral,
      aimOutOfBounds: aimBlockedByShore,
    });
    if (sceneRef.current && (phase === 'IDLE' || phase === 'CHARGING' || isAimingRecast)) {
      setReticlePos(sceneRef.current.projectWaterToScreen(aimYaw, castDistM, maxCastM));
    } else {
      setReticlePos((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    }
  }, [
    aimBlockedByShore,
    effectiveFishingDepthM,
    aimYaw,
    castDistM,
    chargeRatio,
    fishDistM,
    fishLateral,
    floatDef,
    gameState.timeOfDay,
    gameState.weather,
    hookedSpecies,
    isAimingRecast,
    isReeling,
    location,
    maxCastM,
    phase,
    rigStats.isSpinningMode,
    rod.type,
    rodIdx,
    tensionRatio,
  ]);

  // Game clock tick
  useEffect(() => {
    const id = window.setInterval(() => {
      if (
        isModalOpen ||
        caughtResult ||
        caughtLoot ||
        showKeepnet ||
        showRigDrawer
      ) {
        return;
      }
      // Радіація вимкнена в усіх поточних локаціях; увімкнемо її лише в окремій майбутній зоні.
      onClockAndRadTick(0.025);
    }, 500);
    return () => window.clearInterval(id);
  }, [
    caughtLoot,
    caughtResult,
    gameState.timeOfDay,
    isModalOpen,
    location.anomalyActivity,
    onClockAndRadTick,
    showKeepnet,
    showRigDrawer,
    showSonar,
  ]);

  // Real-time fishing physics loop
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const curPhase = phaseRef.current;

      if (curPhase === 'CHARGING') {
        chargeRef.current += chargeDirRef.current * dt * 1.45;
        if (chargeRef.current >= 1) {
          chargeRef.current = 1;
          chargeDirRef.current = -1;
        } else if (chargeRef.current <= 0.12) {
          chargeRef.current = 0.12;
          chargeDirRef.current = 1;
        }
        setChargeRatio(chargeRef.current);
      } else if (curPhase === 'CASTING') {
        waitTimerRef.current -= dt;
        if (waitTimerRef.current <= 0) {
          audioEngine.playWaterEntry();
          sceneRef.current?.triggerWaterSplash(1.0);
          setPhase('WAITING');
          const gbSpeed = activeGbDef && !rigStats.isSpinningMode ? 1 + activeGbDef.biteRateBoost : 1;
          const biteRate = Math.max(0.75, Math.min(1.8, rigStats.biteSpeedMult * gbSpeed));
          // Give fish time to find the bait; even good tackle cannot cause an instant bite.
          waitTimerRef.current = rigStats.isSpinningMode
            ? 0.9 + Math.random() * 1.3
            : (8 + Math.random() * 14) / biteRate;
          setStatusMsg(
            rigStats.isSpinningMode
              ? `Приманка у воді (${activeCastSpotRef.current.distM.toFixed(1)} м). Утримуйте підмотування для проводки.`
              : rigStats.isBottomMode
                ? `Фідерна оснастка на дні (${activeCastSpotRef.current.distM.toFixed(1)} м). Очікування клювання.`
                : `Поплавок на воді (${activeCastSpotRef.current.distM.toFixed(1)} м · спуск ${fishingDepthRef.current.toFixed(1)} м). Торкніться води щоб перекинути`
          );
        }
      } else if (curPhase === 'WAITING') {
        if (rigStats.isSpinningMode) {
          // Спінінгова проводка: атака можлива лише під час руху штучної приманки.
          if (reelingRef.current) {
            fishDistRef.current = Math.max(0.35, fishDistRef.current - effectiveRetrieveSpeed * 0.9 * dt);
            setFishDistM(Number(fishDistRef.current.toFixed(1)));
            waitTimerRef.current -= dt;
            if (waitTimerRef.current <= 0) {
              const strikeChance = Math.min(0.72, 0.30 + (bait.predatorBonus ?? 0) * 0.12 + (bait.biteSpeedBonus - 1) * 0.18);
              if (Math.random() < strikeChance) {
                const target = pickHookTarget();
                if (target) {
                  hookedTargetRef.current = target;
                  audioEngine.playBiteBell();
                  sceneRef.current?.triggerWaterSplash(0.8);
                  setPhase('BITE');
                  biteWindowRef.current = 2.2 + rigStats.catchRetentionBonus;
                  setStatusMsg('АТАКА! Хижак схопив приманку — підсікайте!');
                } else {
                  waitTimerRef.current = 0.7 + Math.random() * 1.2;
                  setStatusMsg('Хижак не зацікавився цією приманкою. Продовжуйте проводку.');
                }
              } else {
                waitTimerRef.current = 0.7 + Math.random() * 1.2;
                setStatusMsg('Проводка приманки… продовжуйте підмотування.');
              }
            }
            if (fishDistRef.current <= 0.36 && phaseRef.current === 'WAITING' && waitTimerRef.current > 0) {
              reelingRef.current = false;
              setIsReeling(false);
              setPhase('IDLE');
              setStatusMsg(rigStats.isSpinningMode ? 'Приманка біля берега. Закиньте в іншу точку.' : 'Донну оснастку вимотано до берега. Можна закидати знову.');
            }
          }
        } else {
          waitTimerRef.current -= dt;
          if (waitTimerRef.current <= 0) {
            setPhase('NIBBLE');
            waitTimerRef.current = 1.4 + Math.random() * 2.8;
            setStatusMsg('Ледь помітні дотики до наживки...');
          }
        }
      } else if (curPhase === 'NIBBLE') {
        waitTimerRef.current -= dt;
        if (waitTimerRef.current <= 0) {
          // Fish often tests the bait and leaves. A bite is not guaranteed on every approach.
          const takeChance = Math.min(0.76, Math.max(0.38, 0.52 + (rigStats.biteSpeedMult - 1) * 0.1));
          if (Math.random() > takeChance) {
            audioEngine.playSplash(0.16);
            setPhase('WAITING');
            const gbSpeed = activeGbDef && !rigStats.isSpinningMode ? 1 + activeGbDef.biteRateBoost : 1;
            const biteRate = Math.max(0.75, Math.min(1.8, rigStats.biteSpeedMult * gbSpeed));
            waitTimerRef.current = (5 + Math.random() * 13) / biteRate;
            setStatusMsg('Риба торкнулася наживки, але не взяла. Чекаємо...');
          } else {
            const target = pickHookTarget();
            if (!target) {
              setPhase('WAITING');
              const gbSpeed = activeGbDef && !rigStats.isSpinningMode ? 1 + activeGbDef.biteRateBoost : 1;
              const biteRate = Math.max(0.75, Math.min(1.8, rigStats.biteSpeedMult * gbSpeed));
              waitTimerRef.current = (5 + Math.random() * 13) / biteRate;
              setStatusMsg('На цю наживку тут не підійшла сумісна риба. Спробуйте іншу наживку або точку.');
            } else {
              hookedTargetRef.current = target;
              audioEngine.playBiteBell();
              if (rigStats.hasAcousticAlarm) {
                window.setTimeout(() => audioEngine.playBiteBell(), 140);
              }
              sceneRef.current?.triggerWaterSplash(0.8);
              setPhase('BITE');
              biteWindowRef.current = 2.6 + rigStats.catchRetentionBonus;
              setStatusMsg(rigStats.isBottomMode ? 'ДЗВІНОК! ФІДЕР КЛЮЄ — торкніться екрана, щоб підсікти!' : 'КЛЮЄ! Тисніть [ПІДСІКТИ] або [Пробіл]!');
            }
          }
        }
      } else if (curPhase === 'BITE') {
        biteWindowRef.current -= dt;
        if (biteWindowRef.current <= 0) {
          hookedTargetRef.current = null;
          setHookedSpecies(null);
          setPhase('IDLE');
          setStatusMsg('Риба зійшла з гачка... Закидайте знову.');
        }
      } else if (curPhase === 'SNAGGED') {
        // Slowly decay tension & check overload while snagged
        tensionRef.current = Math.max(0.25, tensionRef.current - dt * 0.28);
        setTensionRatio(Math.min(1, tensionRef.current));
        if (tensionRef.current >= 0.98) {
          overloadTimerRef.current += dt;
          if (overloadTimerRef.current >= 1.1) {
            audioEngine.playSnap();
            hookedTargetRef.current = null;
            setHookedSpecies(null);
            tensionRef.current = 0;
            overloadTimerRef.current = 0;
            setTensionRatio(0);
            setPhase('IDLE');
            onDamageTackleRef.current({ [rod.id]: -8, [line.id]: -10 });
            onLineSnapRef.current?.(bait.id);
            setStatusMsg('Обрив на зачепі! Снасть зазнала зносу.');
          }
        } else {
          overloadTimerRef.current = Math.max(0, overloadTimerRef.current - dt);
        }
      } else if (curPhase === 'FIGHTING' && hookedTargetRef.current) {
        const active = hookedTargetRef.current;
        const maxGearKg = rigStats.maxGearLoadKg;
        const dragKg = (dragRef.current / 10) * reel.dragPowerKg;

        const surgeWave =
          active.kind === 'loot'
            ? 0.45
            : 0.65 + 0.55 * Math.sin(now * 0.0038 + active.fightPower);
        const staminaFrac = Math.max(0.25, active.staminaLeft / active.maxStamina);
        const fishPullKg =
          active.weightKg * (0.55 + active.fightPower * 0.14) * surgeWave * staminaFrac;

        const activePull = reelingRef.current ? dragKg * 1.22 : dragKg * 0.38;
        const rawTensionKg = Math.max(
          0.2,
          fishPullKg * (reelingRef.current ? 1.18 : 0.72) + activePull * 0.45
        );
        const targetTension = Math.min(1.12, rawTensionKg / maxGearKg);
        tensionRef.current =
          tensionRef.current + (targetTension - tensionRef.current) * Math.min(1, dt * 6);
        setTensionRatio(Math.min(1, tensionRef.current));

        const waterMax = getWaterDistBoundsForYaw(
          location,
          activeCastSpotRef.current.yaw,
          maxCastM
        ).maxDistM;
        const fightMaxDist = Math.max(0.35, Math.min(waterMax, maxCastM));

        // Occasional bottom/weed snag roll while reeling deep in water
        if (reelingRef.current && fishDistRef.current > 2.5 && fishDistRef.current < 4.7) {
          const castSpot = activeCastSpotRef.current;
          const spot = getWaterSpotInfo(location, castSpot.yaw, castSpot.distM, maxCastM);
          const nearBottom = fishingDepthRef.current >= spot.depthM * 0.72 || rigStats.isBottomMode;
          if (nearBottom) {
            const snagChancePerSec = 0.022 * rigStats.snagRiskMult;
            if (Math.random() < snagChancePerSec * dt) {
              reelingRef.current = false;
              setIsReeling(false);
              snagProgressRef.current = 15;
              setSnagProgress(15);
              tensionRef.current = Math.max(tensionRef.current, 0.55);
              setTensionRatio(tensionRef.current);
              setPhase('SNAGGED');
              setStatusMsg('ЗАЧЕП ЗА КОРЧ! Смикайте [ВІДЧЕПИТИ] або обріжте жилку.');
              rafId = requestAnimationFrame(step);
              return;
            }
          }
        }

        if (reelingRef.current) {
          const pullAdvantage =
            Math.max(-1.8, (dragKg - fishPullKg * 0.65) * 0.52) * effectiveRetrieveSpeed;
          fishDistRef.current = Math.max(
            0.35,
            Math.min(fightMaxDist, fishDistRef.current - pullAdvantage * dt)
          );
          active.staminaLeft = Math.max(
            0,
            active.staminaLeft - dt * (1.2 + dragRef.current * 0.15)
          );

          tickAudioTimerRef.current -= dt;
          if (tickAudioTimerRef.current <= 0) {
            audioEngine.playReelTick(Math.min(1, tensionRef.current));
            tickAudioTimerRef.current = 0.11;
          }
        } else {
          if (fishPullKg > dragKg) {
            fishDistRef.current = Math.min(fightMaxDist, fishDistRef.current + dt * 2.0);
            if (rigStats.isBottomMode) {
              bottomPullBellTimerRef.current -= dt;
              if (bottomPullBellTimerRef.current <= 0) {
                audioEngine.playBiteBell();
                bottomPullBellTimerRef.current = 1.8;
              }
            }
          } else {
            bottomPullBellTimerRef.current = 0;
          }
          active.staminaLeft = Math.max(0, active.staminaLeft - dt * 0.35);
        }

        fishLateralRef.current =
          active.kind === 'loot'
            ? 0
            : Math.sin(now * 0.0021) * Math.min(1, active.fightPower / 7);
        setFishDistM(Number(fishDistRef.current.toFixed(1)));
        setFishLateral(fishLateralRef.current);

        // Wear rod/reel/line when overloaded >= 88%
        if (tensionRef.current >= 0.88) {
          wearTimerRef.current += dt;
          if (wearTimerRef.current >= 0.7) {
            wearTimerRef.current = 0;
            onDamageTackleRef.current({ [rod.id]: -1.5, [reel.id]: -1.0, [line.id]: -1.8 });
            const brokenPart = rodDurabilityRef.current <= 1.5
              ? 'Вудлище'
              : reelDurabilityRef.current <= 1
                ? 'Котушка'
                : lineDurabilityRef.current <= 1.8
                  ? 'Волосінь'
                  : null;
            if (brokenPart) {
              audioEngine.playSnap();
              hookedTargetRef.current = null;
              setHookedSpecies(null);
              tensionRef.current = 0;
              reelingRef.current = false;
              setIsReeling(false);
              setTensionRatio(0);
              setPhase('IDLE');
              if (brokenPart === 'Волосінь') onLineSnapRef.current?.(bait.id);
              setStatusMsg(`${brokenPart.toUpperCase()} ЗЛАМАНА! Виважування припинено. Полагодьте снасть у Бункері.`);
              rafId = requestAnimationFrame(step);
              return;
            }
          }
        } else {
          wearTimerRef.current = 0;
        }

        if (tensionRef.current >= 0.98) {
          overloadTimerRef.current += dt;
          setStatusMsg('ПЕРЕНАВАНТАЖЕННЯ! Ослабте фрикціон [-] або відпустіть тягу!');
          if (overloadTimerRef.current >= 1.35) {
            audioEngine.playSnap();
            hookedTargetRef.current = null;
            setHookedSpecies(null);
            tensionRef.current = 0;
            overloadTimerRef.current = 0;
            setTensionRatio(0);
            setIsReeling(false);
            reelingRef.current = false;
            setPhase('IDLE');
            onDamageTackleRef.current({ [rod.id]: -4, [line.id]: -8 });
            onLineSnapRef.current?.(bait.id);
            setStatusMsg('Обрив волосіні! Надто сильний ривок для поточної снасті.');
          }
        } else {
          overloadTimerRef.current = Math.max(0, overloadTimerRef.current - dt * 1.5);
          if (tensionRef.current < 0.14 && !reelingRef.current && active.kind === 'fish') {
            looseTimerRef.current += dt;
            if (looseTimerRef.current > 3.6 + rigStats.catchRetentionBonus * 2.5) {
              hookedTargetRef.current = null;
              setHookedSpecies(null);
              setPhase('IDLE');
              setStatusMsg('Слабка натяжка — риба зійшла з гачка.');
            }
          } else {
            looseTimerRef.current = 0;
            setStatusMsg(
              reelingRef.current
                ? `Виважування... Дистанція: ${fishDistRef.current.toFixed(1)} м`
                : `Утримуйте [ТЯГНУТИ], контролюйте натяг!`
            );
          }
        }

        // Auto-landed at shore!
        const autoLandDist = rigStats.hasLandingNet ? 0.8 : 0.55;
        if (fishDistRef.current <= autoLandDist && hookedTargetRef.current) {
          completeCatch(hookedTargetRef.current);
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeGbDef,
    bait.id,
    completeCatch,
    pickHookTarget,
    effectiveRetrieveSpeed,
    line.id,
    location,
    maxCastM,
    reel.dragPowerKg,
    reel.id,
    rigStats.biteSpeedMult,
    rigStats.hasAcousticAlarm,
    rigStats.isBottomMode,
    rigStats.isSpinningMode,
    rigStats.hasLandingNet,
    rigStats.catchRetentionBonus,
    rigStats.maxGearLoadKg,
    rigStats.snagRiskMult,
    rod.id,
  ]);

  const castToWaterSpot = useCallback(
    (targetYaw: number, targetDistM: number, isRecast = false) => {
      audioEngine.init();
      if (isRodBroken) {
        setStatusMsg(
          'Вудлище зламане (0%)! Полагодьте у майстра Олега або виберіть інше в «Екіпіровці».'
        );
        return;
      }
      if (rod.type === 'spinning' && bait.category !== 'lure') {
        setStatusMsg('Для спінінга потрібна штучна приманка. Оберіть її у вкладці «Приманка».');
        return;
      }
      const qty = gameState.baitInventory[bait.id] ?? 0;
      if (!isRecast && qty <= 0) {
        setStatusMsg('Закінчилась вибрана наживка! Оберіть іншу в меню або купіть у Бункері.');
        return;
      }
      const bounded = clampCastToWaterBounds(location, targetYaw, targetDistM, maxCastM);
      const clampedYaw = bounded.yaw;
      const dist = bounded.distM;
      const spot = getWaterSpotInfo(location, clampedYaw, dist, maxCastM);

      setAimBlockedByShore(false);
      aimYawRef.current = clampedYaw;
      castDistRef.current = dist;
      setAimYaw(clampedYaw);
      setCastDistM(dist);
      const nextCastSpot = { yaw: clampedYaw, distM: dist };
      activeCastSpotRef.current = nextCastSpot;
      setActiveCastSpot(nextCastSpot);
      setSonarScan((value) => value + 1);
      fishDistRef.current = dist;
      setFishDistM(dist);

      const maxSafeDepth = Math.max(0.4, Number((spot.depthM - 0.1).toFixed(1)));
      if (rigStats.isBottomMode || (bottomLockRef.current && !rigStats.isSpinningMode)) {
        setFishingDepthM(maxSafeDepth);
        fishingDepthRef.current = maxSafeDepth;
      } else if (!rigStats.isSpinningMode && fishingDepthRef.current > maxSafeDepth) {
        setFishingDepthM(maxSafeDepth);
        fishingDepthRef.current = maxSafeDepth;
      }

      if (!isRecast) {
        onConsumeBait(bait.id);
      }
      audioEngine.playCast();
      waitTimerRef.current = isRecast ? 0.36 : 0.48;
      setPhase('CASTING');
      setStatusMsg(
        isRecast
          ? `Перекидаємо снасть → ${dist} м (глиб. ${spot.depthM} м · спуск ${fishingDepthRef.current.toFixed(1)} м)...`
          : `Закидання на ${dist} м (глиб. ${spot.depthM} м · ${spot.zoneLabel})...`
      );
    },
    [bait.id, bait.category, gameState.baitInventory, isRodBroken, location, maxCastM, onConsumeBait, rigStats.isBottomMode, rod.type]
  );

  const startCharge = useCallback(() => {
    audioEngine.init();
    if (isTackleBroken) {
      const brokenName = isRodBroken ? 'Вудлище' : isReelBroken ? 'Котушка' : 'Волосінь';
      setStatusMsg(`${brokenName} зламана (0%)! Відремонтуйте її у майстра Олега в Бункері.`);
      return;
    }
    const qty = gameState.baitInventory[bait.id] ?? 0;
    if (rod.type === 'spinning' && bait.category !== 'lure') {
      setStatusMsg('Для спінінга потрібна штучна приманка. Відкрийте «Екіпіровка → Приманка».');
      return;
    }
    if (qty <= 0) {
      setStatusMsg('Закінчилась вибрана наживка! Оберіть іншу в меню або купіть у Бункері.');
      return;
    }
    chargeRef.current = 0.24;
    chargeDirRef.current = 1;
    setChargeRatio(0.24);
    setPhase('CHARGING');
    setStatusMsg('Набір сили закидання... Відпустіть для кидка!');
  }, [bait.id, bait.category, gameState.baitInventory, isLineBroken, isReelBroken, isRodBroken, isTackleBroken, rod.type]);

  const releaseCast = useCallback(() => {
    if (phaseRef.current !== 'CHARGING') return;
    const bounds = getWaterDistBoundsForYaw(location, aimYawRef.current, maxCastM);
    const minD = bounds.hasWater ? bounds.minDistM : 6;
    const maxD = bounds.hasWater ? bounds.maxDistM : maxCastM;
    const dist = Number((minD + chargeRef.current * Math.max(0, maxD - minD)).toFixed(1));
    castToWaterSpot(aimYawRef.current, dist, false);
  }, [castToWaterSpot, location, maxCastM]);

  const performStrike = useCallback(() => {
    const cur = phaseRef.current;
    if (cur === 'NIBBLE') {
      setPhase('IDLE');
      setStatusMsg('Занадто рано підсікли! Почекайте чіткого занурення поплавка.');
      return;
    }
    if (cur !== 'BITE') return;

    const target = hookedTargetRef.current;
    if (!target) {
      setPhase('WAITING');
      setStatusMsg('Риба зійшла до підсікання. Зачекайте наступного клювання.');
      return;
    }
    setHookedSpecies(target.kind === 'fish' && target.species ? target.species : null);
    const strikeDistance = rigStats.isSpinningMode ? fishDistRef.current : activeCastSpotRef.current.distM;
    const startFightDist = Number(Math.max(0.35, Math.min(strikeDistance, maxCastM)).toFixed(1));
    fishDistRef.current = startFightDist;
    setFishDistM(startFightDist);
    tensionRef.current = target.kind === 'loot' ? 0.25 : 0.35;
    overloadTimerRef.current = 0;
    looseTimerRef.current = 0;
    setTensionRatio(tensionRef.current);
    audioEngine.playHookSet();
    sceneRef.current?.triggerWaterSplash(1.3);
    setPhase('FIGHTING');
    setStatusMsg(
      target.kind === 'loot'
        ? `На гачку донна знахідка (${startFightDist} м) — тягніть обережно!`
        : `Є! ${target.species?.name ?? 'Риба'} на гачку (${startFightDist} м) — тягніть обережно!`
    );
  }, [maxCastM, pickHookTarget, rigStats.isSpinningMode]);

  const handleSnagJerk = useCallback(() => {
    if (phaseRef.current !== 'SNAGGED') return;
    audioEngine.playReelTick(0.8);
    tensionRef.current = Math.min(1.06, tensionRef.current + 0.16);
    setTensionRatio(Math.min(1, tensionRef.current));
    const gain = 24 + rigStats.gearSnagEscapeBonus * 45 + Math.random() * 14;
    const nextProg = Math.min(100, snagProgressRef.current + gain);
    snagProgressRef.current = nextProg;
    setSnagProgress(Math.round(nextProg));

    if (nextProg >= 100) {
      snagProgressRef.current = 0;
      setSnagProgress(0);
      tensionRef.current = 0.42;
      setTensionRatio(0.42);
      if (hookedTargetRef.current) {
        setPhase('FIGHTING');
        setStatusMsg('Зачеп знято! Продовжуйте виважування!');
      } else {
        setPhase('IDLE');
        setStatusMsg('Снасть успішно звільнено від корча!');
      }
    }
  }, [rigStats.gearSnagEscapeBonus]);

  const handleCutSnagLine = useCallback(() => {
    if (phaseRef.current !== 'SNAGGED') return;
    audioEngine.playSnap();
    hookedTargetRef.current = null;
    setHookedSpecies(null);
    snagProgressRef.current = 0;
    setSnagProgress(0);
    tensionRef.current = 0;
    setTensionRatio(0);
    setIsReeling(false);
    reelingRef.current = false;
    setPhase('IDLE');
    onDamageTackleRef.current({ [line.id]: -5 });
    onLineSnapRef.current?.(bait.id);
    setStatusMsg('Жилку обрізано на зачепі. Вудлище ціле — можна закидати знову.');
  }, [bait.id, line.id]);

  const handleLandingNetGrab = useCallback(() => {
    if (phaseRef.current !== 'FIGHTING' || !hookedTargetRef.current) return;
    const reach = rigStats.hasLandingNet ? 2.6 : 2.1;
    if (fishDistRef.current > reach) return;
    completeCatch(hookedTargetRef.current);
  }, [completeCatch, rigStats.hasLandingNet]);

  const handlePrimaryDown = useCallback(() => {
    const cur = phaseRef.current;
    if (cur === 'IDLE') startCharge();
    else if (cur === 'NIBBLE' || cur === 'BITE') performStrike();
    else if (cur === 'WAITING' && rigStats.isSpinningMode) {
      reelingRef.current = true;
      setIsReeling(true);
      setStatusMsg('Проводка приманки — підмотування…');
    }
    else if (cur === 'FIGHTING') {
      reelingRef.current = true;
      setIsReeling(true);
    } else if (cur === 'SNAGGED') {
      handleSnagJerk();
    }
  }, [handleSnagJerk, performStrike, rigStats.isSpinningMode, startCharge]);

  const handlePrimaryUp = useCallback(() => {
    const cur = phaseRef.current;
    if (waterAimActiveRef.current) {
      waterAimActiveRef.current = false;
      setIsAimingRecast(false);
      if (cur === 'IDLE' || cur === 'WAITING') {
        castToWaterSpot(aimYawRef.current, castDistRef.current, cur === 'WAITING');
      }
    }
    if (cur === 'CHARGING') releaseCast();
    if (reelingRef.current) {
      reelingRef.current = false;
      setIsReeling(false);
    }
  }, [castToWaterSpot, releaseCast]);

  const handleSelectWaterSpot = useCallback(
    (yaw: number, distM: number, immediateCast = false) => {
      const bounded = clampCastToWaterBounds(location, yaw, distM, maxCastM);
      setAimBlockedByShore(false);
      aimYawRef.current = bounded.yaw;
      castDistRef.current = bounded.distM;
      setAimYaw(bounded.yaw);
      setCastDistM(bounded.distM);
      if (immediateCast && (phaseRef.current === 'IDLE' || phaseRef.current === 'WAITING')) {
        castToWaterSpot(bounded.yaw, bounded.distM, phaseRef.current === 'WAITING');
      }
    },
    [castToWaterSpot, location, maxCastM]
  );

  // Global pointerup/cancel/blur safety + modal-aware keyboard bindings
  useEffect(() => {
    const onGlobalRelease = () => {
      handlePrimaryUp();
    };
    const onGlobalCancel = () => {
      waterAimActiveRef.current = false;
      handlePrimaryUp();
    };
    const isBlocked =
      isModalOpen ||
      Boolean(caughtResult) ||
      Boolean(caughtLoot) ||
      showKeepnet ||
      showBaitDrawer ||
      showRigDrawer;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlocked) {
        if (e.code === 'Escape') {
          setShowKeepnet(false);
          setShowBaitDrawer(false);
          setShowRigDrawer(false);
          setShowSonar(false);
        }
        return;
      }
      if (e.repeat) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handlePrimaryDown();
      } else if (e.code === 'KeyE') {
        handleLandingNetGrab();
      } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        setDragLevel((d) => Math.min(10, d + 1));
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        setDragLevel((d) => Math.max(1, d - 1));
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        const nextYaw = Math.max(-0.82, aimYawRef.current - 0.12);
        const bounded = clampCastToWaterBounds(location, nextYaw, castDistRef.current, maxCastM);
        setAimYaw(bounded.yaw);
        setCastDistM(bounded.distM);
        setAimBlockedByShore(false);
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        const nextYaw = Math.min(0.82, aimYawRef.current + 0.12);
        const bounded = clampCastToWaterBounds(location, nextYaw, castDistRef.current, maxCastM);
        setAimYaw(bounded.yaw);
        setCastDistM(bounded.distM);
        setAimBlockedByShore(false);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') handlePrimaryUp();
    };
    window.addEventListener('pointerup', onGlobalRelease);
    window.addEventListener('pointercancel', onGlobalCancel);
    window.addEventListener('blur', onGlobalCancel);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('pointercancel', onGlobalCancel);
      window.removeEventListener('blur', onGlobalCancel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    caughtLoot,
    caughtResult,
    handleLandingNetGrab,
    handlePrimaryDown,
    handlePrimaryUp,
    isModalOpen,
    location,
    maxCastM,
    showBaitDrawer,
    showKeepnet,
    showRigDrawer,
    showSonar,
    rigStats.isSpinningMode,
    rigStats.isBottomMode,
  ]);

  const { clock } = formatClock(gameState.timeOfDay);
  const caughtSpecies = caughtResult ? FISH_MAP[caughtResult.speciesId] : null;
  const canFitInKeepnet = caughtResult
    ? keepnetWeight + caughtResult.weightKg <= keepnetCap
    : true;

  const energyQty = gameState.consumableInventory['energy_stalker'] ?? 0;

  const filteredBaits = useMemo(() => {
    return BAITS.filter((b) => {
      const compatible = rigStats.isSpinningMode ? b.category === 'lure' : b.category !== 'lure';
      return compatible && (baitFilter === 'all' || b.category === baitFilter);
    }).sort(
      (a, b) => {
        const qa = gameState.baitInventory[a.id] ?? 0;
        const qb = gameState.baitInventory[b.id] ?? 0;
        if (qa > 0 && qb <= 0) return -1;
        if (qb > 0 && qa <= 0) return 1;
        return 0;
      }
    );
  }, [baitFilter, gameState.baitInventory, rigStats.isSpinningMode]);

  const h = gameState.timeOfDay;
  const photoBrightness =
    h >= 21 || h < 5 ? 0.52 : h >= 18 || h < 7 ? 0.85 : 1.04;

  const weatherMeta = WEATHER_INFO[gameState.weather];

  const landingReachM = rigStats.hasLandingNet ? 2.6 : 2.1;
  const canShowLandingPrompt = phase === 'FIGHTING' && fishDistM <= landingReachM;

  if (location.id === 'snovydovychi') {
    return <MysticLocationsMap onBack={onOpenMap} gameState={gameState} muted={muted} onFindLoot={onFindLoot} onRecordMiss={onRecordMiss} onDamageTackle={onDamageTackle} onConsumeTreasureMap={onConsumeTreasureMap} />;
  }

  return (
    <div className="game-viewport dp-fishing-screen relative w-screen h-screen overflow-hidden bg-[#060b09] select-none">
      {/* Real Location Photo Backdrop when configured */}
      {location.backdropPhotoUrl && !backdropFailed && (
        <img
          src={location.backdropPhotoUrl}
          alt={location.name}
          referrerPolicy="no-referrer"
          onError={() => {
            setBackdropFailed(true);
            sceneRef.current?.useProceduralBackdrop();
          }}
          style={{ filter: `brightness(${photoBrightness})` }}
          className="fixed inset-0 w-full h-full object-cover object-center z-0 pointer-events-none select-none"
          draggable={false}
        />
      )}

      {/* 3D WebGL Shoreline / Transparent Overlay Canvas */}
      <div
        ref={mountRef}
        onPointerMove={(e) => {
          if (
            isModalOpen ||
            caughtResult ||
            caughtLoot ||
            showKeepnet ||
            showBaitDrawer ||
            showRigDrawer
          ) {
            return;
          }
          if (
            (phaseRef.current === 'IDLE' ||
              (phaseRef.current === 'WAITING' && waterAimActiveRef.current)) &&
            sceneRef.current
          ) {
            const proj = sceneRef.current.projectScreenToWater(e.clientX, e.clientY, maxCastM);
            aimYawRef.current = proj.yaw;
            castDistRef.current = proj.distM;
            setAimYaw(proj.yaw);
            setCastDistM(proj.distM);
            setAimBlockedByShore(!proj.isWater);
            if (phaseRef.current === 'WAITING') {
              const spot = getWaterSpotInfo(location, proj.yaw, proj.distM, maxCastM);
              setStatusMsg(
                proj.isWater
                  ? `Перекинути поплавок → ${proj.distM} м · Глиб. ${spot.depthM} м (${spot.zoneLabel})`
                  : `Межа берега! Перекид утримано на краю води (${proj.distM} м)`
              );
            }
          }
        }}
        onPointerDown={(e) => {
          if (
            e.button !== 0 ||
            isModalOpen ||
            caughtResult ||
            caughtLoot ||
            showKeepnet ||
            showBaitDrawer ||
            showRigDrawer
          ) {
            return;
          }
          // In spinning mode, touching and holding anywhere on the water is the retrieve.
          // Do not start a recast while the lure is already in the water.
          if (phaseRef.current === 'WAITING' && rigStats.isSpinningMode) {
            e.preventDefault();
            handlePrimaryDown();
            return;
          }
          if ((phaseRef.current === 'IDLE' || phaseRef.current === 'WAITING') && sceneRef.current) {
            audioEngine.init();
            const isRecast = phaseRef.current === 'WAITING';
            if (isRodBroken) {
              setStatusMsg(
                'Вудлище зламане (0%)! Полагодьте у майстра Олега або виберіть інше в «Монтажі».'
              );
              return;
            }
            const qty = gameState.baitInventory[bait.id] ?? 0;
            const baitMatchesRod = rod.type === 'spinning' ? bait.category === 'lure' : bait.category !== 'lure';
            if (!baitMatchesRod) {
              setStatusMsg(rod.type === 'spinning' ? 'Для спінінга встановіть блешню, воблер або іншу штучну приманку.' : 'Для цієї вудки встановіть натуральну або рослинну наживку.');
              return;
            }
            if (!isRecast && qty <= 0) {
              setStatusMsg('Закінчилась вибрана наживка! Оберіть іншу в меню або купіть у Бункері.');
              return;
            }
            const proj = sceneRef.current.projectScreenToWater(e.clientX, e.clientY, maxCastM);
            aimYawRef.current = proj.yaw;
            castDistRef.current = proj.distM;
            setAimYaw(proj.yaw);
            setCastDistM(proj.distM);

            if (!proj.isWater) {
              setAimBlockedByShore(true);
              setStatusMsg('Це берег або перешкода — торкніться поверхні води для закиду!');
              return;
            }

            setAimBlockedByShore(false);
            waterAimActiveRef.current = true;
            if (isRecast) setIsAimingRecast(true);
            const spot = getWaterSpotInfo(location, proj.yaw, proj.distM, maxCastM);
            setStatusMsg(
              isRecast
                ? `Перекинути снасть → ${proj.distM} м · Глиб. ${spot.depthM} м (${spot.zoneLabel}) — відпустіть`
                : `Точка: ${proj.distM} м · Глиб. ${spot.depthM} м (${spot.zoneLabel}) — відпустіть для закиду`
            );
            return;
          }
          handlePrimaryDown();
        }}
        onPointerUp={handlePrimaryUp}
        className="fixed inset-0 z-[1] cursor-crosshair touch-none"
      />

      {/* Projected Water Target Info Badge over the 3D water reticle */}
      {(phase === 'IDLE' || phase === 'CHARGING' || isAimingRecast) && reticlePos.visible && (
        <div
          style={{
            left: `${Math.max(12, Math.min(88, reticlePos.xPct))}%`,
            top: `${Math.max(18, Math.min(72, reticlePos.yPct))}%`,
          }}
          className={`fixed z-10 pointer-events-none -translate-x-1/2 -translate-y-8 px-2 py-0.5 rounded bg-[#07110d]/90 text-[10px] font-mono-num whitespace-nowrap shadow-md border ${
            aimBlockedByShore
              ? 'border-rose-400/70 text-rose-200'
              : 'border-amber-400/45 text-amber-200'
          }`}
        >
          {aimBlockedByShore
            ? `Берег · межа води (${castDistM.toFixed(1)} м)`
            : `${isAimingRecast ? 'Перекид: ' : ''}${castDistM.toFixed(1)} м · Глиб. ${currentWaterSpot.depthM} м · ${currentWaterSpot.zoneLabel}`}
        </div>
      )}

      {/* Visual Weather Effects Layer */}
      <WeatherEffectsOverlay
        weather={gameState.weather}
        timeOfDay={gameState.timeOfDay}
        anomalyActivity={location.anomalyActivity}
        isPhotoMode={Boolean(location.backdropPhotoUrl)}
      />

      {!showSonar && !isModalOpen && (
        <button type="button" onClick={() => setShowSonar(true)} aria-label="Розгорнути ехолот" title="Розгорнути ехолот"
          className="fixed bottom-3 left-3 z-[181] rounded-xl border border-cyan-200/35 bg-[#071b22]/90 px-3 py-2 text-xs font-bold text-cyan-100 shadow-xl backdrop-blur">
          Ехолот
        </button>
      )}

      {/* ЄДИНИЙ ехолот: 3D-корпус Garmin із вмонтованим робочим екраном. */}
      {showSonar && !isModalOpen ? (
        <GarminSonarModel
          onToggle={() => setShowSonar(false)}
          screen={(
            <svg viewBox="0 0 120 80" preserveAspectRatio="none" className="block h-full w-full" role="img" aria-label={`Ехолот: глибина ${sonarWaterSpot.depthM.toFixed(1)} метра, рельєф дна, наживка на ${sonarHookDepthM.toFixed(1)} метра`}>
              <defs>
                <clipPath id="sonarWaterColumnClip"><rect x="0" y="4" width="108" height="72"/></clipPath>
                <linearGradient id="sonarWaterField" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0c7187"/><stop offset="34%" stopColor="#07516d"/><stop offset="100%" stopColor="#061b35"/>
                </linearGradient>
                <linearGradient id="sonarBottomCopper" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffe58a"/><stop offset="18%" stopColor="#f6a84b"/><stop offset="55%" stopColor="#a94d2e"/><stop offset="100%" stopColor="#512b31"/>
                </linearGradient>
                <linearGradient id="sonarFishSilver" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f4ffff"/><stop offset="100%" stopColor="#63e6d1"/>
                </linearGradient>
                <filter id="sonarSoftGlow"><feGaussianBlur stdDeviation="1.1"/></filter>
                <pattern id="sonarScanTexture" width="1" height="2" patternUnits="userSpaceOnUse">
                  <path d="M0 1H1" stroke="#d8ffff" strokeOpacity=".08"/>
                </pattern>
              </defs>
              <rect width="120" height="80" fill="url(#sonarWaterField)"/>
              <rect width="120" height="80" fill="url(#sonarScanTexture)"/>
              <rect width="120" height="4.5" fill="#04131f" opacity=".72"/>
              <text x="117" y="3.3" textAnchor="end" fontSize="2.8" fontWeight="bold" fill="#8fffea">ЛІСКА {sonarDistanceM.toFixed(1)}м</text>
              {Array.from({length:6},(_,i)=><line key={`sonar-grid-${i}`} x1={i*20} y1="5" x2={i*20} y2="76" stroke="#b9fff4" strokeOpacity=".10" strokeDasharray="1 3"/>)}
              <rect x="108" y="5" width="12" height="72" fill="#041522" opacity=".92"/>
              <g clipPath="url(#sonarWaterColumnClip)">
                {sonarEchoes.map((echo,index)=><g key={`sonar-fish-${index}`} opacity={Math.max(.72,echo.strength)}>
                  <path d={`M${echo.x-5} ${echo.y+1} Q${echo.x-1} ${echo.y-4.5} ${echo.x+4.5} ${echo.y} Q${echo.x+1} ${echo.y+4} ${echo.x-5} ${echo.y+1}Z`} fill="url(#sonarFishSilver)" stroke="#effffb" strokeWidth=".65"/>
                  <path d={`M${echo.x+3.5} ${echo.y} l3 -2.5 v5Z`} fill="#f6bd68"/>
                  <circle cx={echo.x-2.5} cy={echo.y-.4} r=".55" fill="#092a3b"/>
                  <path d={`M${echo.x-6} ${echo.y+1} Q${echo.x} ${echo.y-6} ${echo.x+6} ${echo.y+1}`} fill="none" stroke={echo.sizeClass==="giant"||echo.sizeClass==="large"?"#ffd27b":"#7cf5df"} strokeWidth="1.1" filter="url(#sonarSoftGlow)"/>
                  <text x={Math.min(103,echo.x+6)} y={echo.y-3} fontSize="3.2" fontWeight="bold" fill="#f3fffc">{echo.depthM.toFixed(1)}м</text>
                </g>)}
                <line x1={sonarProbeX} y1="9" x2={sonarProbeX} y2={Math.max(9, sonarProbeY-2)} stroke="#e8fff9" strokeWidth=".9" strokeDasharray="1.2 1.4"/>
                <ellipse cx={sonarProbeX} cy="7.2" rx="1.8" ry="2.5" fill="#f7f7e9" stroke="#183746" strokeWidth=".55"/>
                <path d={`M${sonarProbeX-1.8} 6.8 Q${sonarProbeX} 4.2 ${sonarProbeX+1.8} 6.8 L${sonarProbeX+1.4} 8.2 L${sonarProbeX-1.4} 8.2Z`} fill="#ff6658" stroke="#fff0d0" strokeWidth=".35"/>
                <circle cx={sonarProbeX} cy="4.8" r=".65" fill="#fff5d5"/>
                <path d={`M${sonarProbeX} ${sonarProbeY-2} q-2 1 -1 3 q1 1 2 0 q1 -1 0 -2`} fill="none" stroke="#fff0c2" strokeWidth="1.1"/>
                <ellipse cx={sonarProbeX} cy={sonarProbeY} rx="2.1" ry="1.4" fill="#f6a64b" stroke="#fff0bd" strokeWidth=".65"/>
                <circle cx={sonarProbeX} cy={sonarProbeY} r=".55" fill="#fff5d5"/>
                <rect x={Math.min(82,Math.max(2,sonarProbeX-12))} y={Math.max(12,sonarProbeY-7)} width="22" height="4.5" rx=".9" fill="#071925" opacity=".94" stroke="#f5c47c" strokeOpacity=".75" strokeWidth=".35"/>
                <text x={Math.min(93,Math.max(13,sonarProbeX-1))} y={Math.max(15.2,sonarProbeY-3.8)} textAnchor="middle" fontSize="2.9" fontWeight="bold" fill="#ffe2a3">НАЖИВКА {sonarHookDepthM.toFixed(2)}м</text>
              </g>
              <path d={sonarBottomAreaD} fill="url(#sonarBottomCopper)" opacity=".94"/>
              <path d={sonarBottomLineD} fill="none" stroke="#f7a34b" strokeWidth="5" opacity=".72" filter="url(#sonarSoftGlow)"/>
              <path d={sonarBottomLineD} fill="none" stroke="#ffe6a1" strokeWidth="1.7"/>
              <line x1="106" y1={sonarWaterTopY} x2="106" y2={sonarWaterFloorY} stroke="#c6fff5" strokeOpacity=".72" strokeWidth=".55"/>
              {sonarDepthTicks.map((tick,index)=><line key={`sonar-depth-tick-${index}`} x1="103" y1={tick.y} x2="106" y2={tick.y} stroke="#d9fff8" strokeWidth=".7"/>)}
              <rect x="0" y="77.5" width="120" height="2.5" fill="#071522" opacity=".98"/>
              <text x="3" y="79.5" fontSize="2.5" fontWeight="bold" fill="#ffe3a0">ДНО · {sonarWaterSpot.bottomLabel.slice(0,15).toUpperCase()}</text>
            </svg>
          )}
        />
      ) : (
        <button type="button" onClick={() => setShowSonar(true)} aria-label="Увімкнути ехолот" className="pointer-events-auto fixed left-2 top-2 z-[60] flex h-7 w-7 items-center justify-center rounded-lg border border-slate-400/40 bg-[#101820]/85 text-slate-300 shadow backdrop-blur-sm"><Radar className="h-4 w-4"/></button>
      )}
      {/* CENTER STATUS, FIGHTING, SNAGGED & LANDING NET GAUGES */}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 sm:bottom-24 z-20 flex flex-col items-center gap-2.5 px-4">
        {phase === 'CHARGING' && (
          <div className="w-64 panel-field rounded-xl p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Сила закиду</span>
              <span className="font-mono-num text-amber-300">
                {Math.round(chargeRatio * 100)}% · ~{(getWaterDistBoundsForYaw(location, aimYaw, maxCastM).minDistM + chargeRatio * (getWaterDistBoundsForYaw(location, aimYaw, maxCastM).maxDistM - getWaterDistBoundsForYaw(location, aimYaw, maxCastM).minDistM)).toFixed(1)} м
              </span>
            </div>
            <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
                style={{ width: `${chargeRatio * 100}%` }}
              />
            </div>
          </div>
        )}

        {phase === 'SNAGGED' && (
          <div className="w-88 max-w-[94vw] panel-field border-rose-400/50 rounded-xl p-3.5 space-y-2.5 pointer-events-auto">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                ЗАЧЕП ЗА КОРЧ / КАМІНЬ!
              </span>
              <span className="font-mono-num text-amber-300">{snagProgress}%</span>
            </div>
            <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-amber-400 transition-all"
                style={{ width: `${snagProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Натяг: {Math.round(tensionRatio * 100)}%</span>
              <span>Не перевантажте вище 98%!</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSnagJerk}
                className="btn-tactile btn-primary-amber flex-1 min-h-[42px] rounded-lg text-xs font-bold cursor-pointer"
              >
                Смикнути / Відчепити [Space]
              </button>
              <button
                type="button"
                onClick={handleCutSnagLine}
                className="btn-tactile min-h-[42px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-950/70 border border-rose-400/45 text-rose-200 text-xs font-semibold cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                Обрізати жилку
              </button>
            </div>
          </div>
        )}

        {statusMsg !== 'Торкніться будь-де на водоймі для закиду або утримуйте [ЗАКИНУТИ]' && (
          <div aria-live="polite" className="pointer-events-auto mx-auto max-w-[min(92vw,390px)] rounded-lg border border-emerald-200/30 bg-[#04100c]/85 px-3 py-1.5 text-center text-[10px] font-semibold leading-snug text-slate-100 shadow-lg backdrop-blur-sm">
            {statusMsg}
          </div>
        )}
      </div>

      {/* COMPACT RIGHT-SIDE FISHING TENSION METER */}
      {((phase === 'WAITING' && (rigStats.isSpinningMode || rigStats.isBottomMode)) || (phase === 'NIBBLE' || phase === 'BITE') && rigStats.isBottomMode || phase === 'FIGHTING') && (
        <div
          className="pointer-events-none fixed right-2 sm:right-3 top-1/2 -translate-y-1/2 z-30 rounded-xl border border-cyan-300/20 bg-[#06131b]/90 px-1.5 py-2 shadow-lg backdrop-blur-sm flex items-stretch gap-2"
          aria-label={`Відстань до приманки або риби ${fishDistM.toFixed(1)} метрів. Натяг волосіні ${Math.round(tensionRatio * 100)} відсотків`}
        >
          <div className="flex flex-col items-center gap-1">
            <span className="text-[7px] font-bold uppercase tracking-wider text-cyan-200 [writing-mode:vertical-rl] rotate-180">{phase === 'WAITING' ? (rigStats.isBottomMode ? 'Закид' : 'Приманка') : phase === 'FIGHTING' ? 'До берега' : 'Закид'}</span>
            <span className="font-mono-num text-[11px] font-black text-white">{fishDistM.toFixed(1)} м</span>
            <div className="relative h-32 w-3 rounded-full border border-cyan-200/25 bg-slate-950/90 overflow-hidden">
              <div className="absolute inset-x-0 bottom-0 h-px bg-emerald-300/70" />
              <div className="absolute left-0 right-0 h-1 rounded-full bg-amber-300 shadow-[0_0_8px_#fbbf24] transition-[bottom] duration-100" style={{ bottom: `${Math.max(0, Math.min(100, (fishDistM / Math.max(1, maxCastM)) * 100))}%` }} />
              <div className="absolute inset-x-0 top-1/4 border-t border-white/15" />
              <div className="absolute inset-x-0 top-1/2 border-t border-white/15" />
              <div className="absolute inset-x-0 top-3/4 border-t border-white/15" />
            </div>
            <span className="text-[7px] text-slate-400">БЕРЕГ</span>
          </div>
          <div className="w-px bg-white/10" />
          <div className="flex flex-col items-center gap-1">
            <span className="text-[7px] font-bold uppercase tracking-wider text-slate-300 [writing-mode:vertical-rl] rotate-180">Натяг</span>
            <div className="relative h-32 w-2.5 rounded-full bg-slate-950/90 border border-white/20 overflow-hidden flex items-end">
              <div
                className={`w-full transition-all duration-75 ${
                  tensionRatio > 0.85
                    ? 'bg-rose-500'
                    : tensionRatio > 0.55
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
                style={{ height: `${Math.min(100, tensionRatio * 100)}%` }}
              />
              <div className="absolute inset-x-0 top-[15%] border-t border-white/45" />
              <div className="absolute inset-x-0 top-[45%] border-t border-white/35" />
              <div className="absolute inset-x-0 top-[70%] border-t border-white/35" />
            </div>
            <span className={`font-mono-num text-[10px] font-bold ${
              tensionRatio > 0.85
                ? 'text-rose-400'
                : tensionRatio > 0.55
                  ? 'text-amber-300'
                  : 'text-emerald-300'
            }`}>{Math.round(tensionRatio * 100)}%</span>
          </div>
        </div>
      )}

      {/* SIMPLE DIRECT FISHING CONTROLS — no separate control window */}
      <div className="fixed bottom-3 inset-x-0 z-30 flex items-end justify-center gap-2 px-3 pointer-events-none">

        {phase === 'FIGHTING' && (
          <div className="pointer-events-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDragLevel((d) => Math.max(1, d - 1))}
              className="btn-tactile btn-field min-w-[38px] min-h-[44px] rounded-lg text-base font-bold"
              aria-label="Послабити фрикціон"
            >−</button>
            <div className="min-w-[54px] text-center">
              <span className="block text-[9px] text-slate-400">ФРИКЦІОН</span>
              <span className="block font-mono-num text-sm font-bold text-amber-300">{dragLevel}/10</span>
            </div>
            <button
              type="button"
              onClick={() => setDragLevel((d) => Math.min(10, d + 1))}
              className="btn-tactile btn-field min-w-[38px] min-h-[44px] rounded-lg text-base font-bold"
              aria-label="Затягнути фрикціон"
            >+</button>
          </div>
        )}

        {phase === 'IDLE' && (
          <div className="pointer-events-none rounded-lg border border-white/20 bg-[#07110d]/75 px-3 py-2 text-[10px] font-semibold text-slate-100 shadow-lg backdrop-blur-sm">
            Торкніться води й утримуйте палець для закиду
          </div>
        )}
        {phase === 'WAITING' && rigStats.isSpinningMode && (
          <div className="pointer-events-none rounded-lg border border-cyan-200/25 bg-[#06131b]/75 px-3 py-2 text-[10px] font-semibold text-cyan-100 shadow-lg backdrop-blur-sm">
            Утримуйте палець на екрані — проводка приманки
          </div>
        )}
        {phase === 'WAITING' && rigStats.isBottomMode && (
          <div className="pointer-events-none rounded-lg border border-amber-200/25 bg-[#171208]/75 px-3 py-2 text-[10px] font-semibold text-amber-100 shadow-lg backdrop-blur-sm">
            Фідер на дні · закид {activeCastSpot.distM.toFixed(1)} м · очікуйте клювання
          </div>
        )}
        {phase === 'BITE' && (
          <div className="pointer-events-none rounded-lg border border-rose-300/40 bg-rose-950/80 px-4 py-2 text-xs font-bold text-rose-100 shadow-lg">
            ДЗВІНОК! КЛЮЄ — торкніться, щоб підсікти
          </div>
        )}
        {phase === 'FIGHTING' && (
          <div className="pointer-events-none rounded-lg border border-emerald-300/30 bg-emerald-950/75 px-3 py-2 text-[10px] font-semibold text-emerald-100 shadow-lg">
            Утримуйте палець на екрані, щоб тягнути рибу
          </div>
        )}
      </div>

      {/* TOUCH BAIT DRAWER MODAL */}
      {showBaitDrawer && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-3 sm:p-5 bg-[#040706]/82"
          onClick={() => setShowBaitDrawer(false)}
        >
          <div
            className="w-full max-w-2xl panel-window rounded-2xl p-4 sm:p-5 space-y-3.5 max-h-[84vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-100">
                  Вибір наживки або штучної приманки
                </h3>
                <p className="dp-explanatory-copy text-xs text-slate-400">
                  Доступно {BAITS.length} видів наживок і воблерів · Торкніться картки для встановлення
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBaitDrawer(false)}
                className="btn-tactile btn-field min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg cursor-pointer"
                aria-label="Закрити вибір наживки"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-nowrap gap-1.5 overflow-x-auto custom-scroll pb-1">
              {(
                [
                  { id: 'all', label: 'Усі' },
                  { id: 'natural', label: 'Живі' },
                  { id: 'plant', label: 'Рослинні' },
                  { id: 'lure', label: 'Штучні приманки' },
                  { id: 'anomaly', label: 'Аномальні' },
                ] as { id: BaitFilterTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBaitFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                    baitFilter === tab.id
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-[#08100c] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredBaits.map((b) => {
                const qty = gameState.baitInventory[b.id] ?? 0;
                const available = qty > 0;
                const active = bait.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={!available}
                    onClick={() => {
                      onSelectBait(b.id);
                      setShowBaitDrawer(false);
                    }}
                    className={`btn-tactile min-h-[64px] text-left p-3.5 rounded-xl border flex flex-col justify-between gap-1.5 ${
                      active
                        ? 'bg-amber-950/55 border-amber-400/70 text-slate-100 cursor-pointer'
                        : available
                          ? 'bg-[#09120e] border-white/12 hover:border-emerald-400/40 text-slate-200 cursor-pointer'
                          : 'bg-[#050806] border-white/5 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <CatalogPhoto query={`fishing bait ${b.name}`} fallbackQueries={['fishing bait', 'fishing lure']} alt={b.name} className="w-full h-20 rounded-lg" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-semibold truncate">{b.name}</span>
                      <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0">
                        {b.category === 'lure' ? (qty > 0 ? `${qty} (багатор.)` : '0') : `${qty} шт.`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Кльов ×{b.biteSpeedBonus}</span>
                      <span className="text-emerald-300">
                        +{Math.round(b.mutantBonus * 100)}% мутанти
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* QUICK RIGGING DRAWER (МОНТАЖ СНАСТІ) */}
      {showRigDrawer && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-3 sm:p-5 bg-[#040706]/85"
          onClick={() => setShowRigDrawer(false)}
        >
          <div
            className="w-full max-w-3xl panel-window rounded-2xl p-4 sm:p-5 space-y-3.5 max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-100">
                  Екіпіровка рибалки та монтаж снасті
                </h3>
                <p className="dp-explanatory-copy text-xs text-slate-400">
                  Макс. закид {maxCastM.toFixed(0)} м · Ліміт навантаження{' '}
                  {rigStats.maxGearLoadKg.toFixed(1)} кг · Множник кльову ×
                  {rigStats.biteSpeedMult.toFixed(2)}
                  {phase !== 'IDLE' ? ' · Перевстановлення доступне після вимотування' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRigDrawer(false)}
                className="btn-tactile btn-field min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg cursor-pointer"
                aria-label="Закрити монтаж"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-nowrap gap-1.5 overflow-x-auto custom-scroll pb-1">
              {(
                [
                  { id: 'rod', label: 'Вудка', icon: rod.type === 'spinning' ? '11_spinning_rod.webp' : rod.type === 'feeder' ? '13_feeder_rod.webp' : '12_float_rod.webp' },
                  { id: 'reel', label: 'Котушка', icon: '18_tackle.webp' },
                  { id: 'line', label: 'Волосінь', icon: '15_fishing_line.webp' },
                  ...(rod.type === 'float' && !rigStats.isSpinningMode ? [{ id: 'float' as RigTab, label: 'Поплавок', icon: '12_float_rod.webp' }] : []),
                  ...(rod.type === 'feeder' && !rigStats.isSpinningMode ? [{ id: 'rigs' as RigTab, label: 'Годівниця', icon: '13_feeder_rod.webp' }] : []),
                  ...(rod.type === 'float' && !rigStats.isSpinningMode ? [{ id: 'hook' as RigTab, label: 'Гачок', icon: '18_tackle.webp' }, { id: 'sinker' as RigTab, label: 'Грузило', icon: '18_tackle.webp' }] : []),
                  { id: 'flavor_acc', label: 'Ароматизатор', icon: '16_bait.webp' },
                  { id: 'bait', label: 'Наживка / приманка', icon: '16_bait.webp' },
                  ...(rod.type !== 'spinning' && !rigStats.isSpinningMode ? [{ id: 'groundbait' as RigTab, label: 'Прикормка', icon: '17_groundbait.webp' }] : []),
                ] as { id: RigTab; label: string; icon: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => { setRigTab(tab.id); if (tab.id === 'bait') setBaitFilter('all'); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                    rigTab === tab.id
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-[#08100c] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5"><img src={`${import.meta.env.BASE_URL}icons/game/${tab.icon}`} alt="" aria-hidden="true" className="h-5 w-5 rounded object-cover" loading="lazy" />{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll space-y-2.5 pr-1">
              {rigTab === 'bait' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Усі' },
                        { id: 'natural', label: 'Живі' },
                        { id: 'plant', label: 'Рослинні' },
                        { id: 'lure', label: 'Штучні' },
                        { id: 'anomaly', label: 'Аномальні' },
                      ] as { id: BaitFilterTab; label: string }[]
                    ).map((tab) => (
                      <button key={tab.id} type="button" onClick={() => setBaitFilter(tab.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${baitFilter === tab.id ? 'border-amber-400/60 bg-amber-500/20 text-amber-200' : 'border-white/10 bg-[#08100c] text-slate-400'}`}>
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <p className="dp-explanatory-copy text-xs text-slate-400">Обрана наживка встановлюється на гачок. Витрата відбувається під час закиду; штучні приманки багаторазові.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredBaits.map((item) => {
                      const qty = gameState.baitInventory[item.id] ?? 0;
                      const active = bait.id === item.id;
                      return (
                        <button key={item.id} type="button" disabled={phase !== 'IDLE' || qty <= 0}
                          onClick={() => onSelectBait(item.id)}
                          className={`rounded-xl border p-3 text-left disabled:opacity-40 ${active ? 'border-amber-400/70 bg-amber-950/50' : 'border-white/10 bg-[#09120e]'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-100">{item.name}</span>
                            <span className="text-xs font-mono-num text-amber-300">{item.category === 'lure' ? (qty > 0 ? `${qty} · багаторазова` : '0') : `${qty} шт.`}</span>
                          </div>
                          <div className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{item.description}</div>
                          <div className="mt-1 text-[11px] text-emerald-300">Кльов ×{item.biteSpeedBonus} · бонус мутантів +{Math.round(item.mutantBonus * 100)}%</div>
                          {active && <div className="mt-2 text-[10px] font-bold uppercase tracking-wide text-amber-300">Встановлено на снасть</div>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {rigTab === 'groundbait' && rod.type !== 'spinning' && !rigStats.isSpinningMode && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/20 p-3">
                    <div className="text-xs font-bold text-emerald-300">Закормлена точка</div>
                    {activeGbDef && activeGb
                      ? <div className="mt-1 text-sm text-slate-100">{activeGbDef.name} · залишилось {activeGb.castsLeft} закидів</div>
                      : <div className="mt-1 text-xs text-slate-400">На цій локації точка ще не закормлена.</div>}
                    <p className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">Прикормка діє на поточній водоймі протягом п’яти закидів. Повторний закорм замінює попередній.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {GROUNDBAITS.map((item) => {
                      const qty = gameState.groundbaitInventory[item.id] ?? 0;
                      const active = activeGb?.groundbaitId === item.id;
                      return (
                        <button key={item.id} type="button" disabled={phase !== 'IDLE' || qty <= 0}
                          onClick={() => { onThrowGroundbait(item.id); setShowRigDrawer(false); }}
                          className={`rounded-xl border p-3 text-left disabled:opacity-40 ${active ? 'border-emerald-400/60 bg-emerald-950/40' : 'border-white/10 bg-[#09120e]'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-100">{item.name}</span>
                            <span className="text-xs font-mono-num text-amber-300">{qty} пач.</span>
                          </div>
                          <div className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{item.description}</div>
                          <div className="dp-explanatory-copy mt-1 text-[11px] text-emerald-300">{item.targetNote} · ефект ×{item.biteRateBoost.toFixed(2)}</div>
                          {active && <div className="mt-2 text-[10px] font-bold uppercase tracking-wide text-emerald-300">Активна на цій точці</div>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {rigTab === 'rod' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {RODS.filter((r) => gameState.ownedRodIds.includes(r.id)).map((item) => {
                    const active = item.id === rod.id;
                    const dur = Math.round(gameState.itemDurability[item.id] ?? 100);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={phase !== 'IDLE'}
                        onClick={() => onSelectRod(item.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/70'
                            : 'bg-[#09120e] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-100">
                          <span>{item.name}</span>
                          <span className={dur <= 20 ? 'text-rose-400' : 'text-emerald-300'}>
                            {dur}%
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {item.typeLabel} · довжина {item.lengthM} м · тест {item.testRangeLabel} · до {item.maxLoadKg} кг · закид +{item.castBonusM} м
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'reel' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {REELS.filter((r) => gameState.ownedReelIds.includes(r.id)).map((item) => {
                    const active = item.id === reel.id;
                    const dur = Math.round(gameState.itemDurability[item.id] ?? 100);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={phase !== 'IDLE'}
                        onClick={() => onSelectReel(item.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/70'
                            : 'bg-[#09120e] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-100">
                          <span>{item.name}</span>
                          <span className="text-emerald-300">{dur}%</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Фрикціон {item.dragPowerKg} кг · Тяга ×{item.retrieveSpeed} · {item.gearRatio}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'line' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LINES.filter((l) => gameState.ownedLineIds.includes(l.id)).map((item) => {
                    const active = item.id === line.id;
                    const dur = Math.round(gameState.itemDurability[item.id] ?? 100);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={phase !== 'IDLE'}
                        onClick={() => onSelectLine(item.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/70'
                            : 'bg-[#09120e] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-100">
                          <span>{item.name}</span>
                          <span className="text-emerald-300">{dur}%</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {item.thicknessMm} мм · до {item.maxTensionKg} кг · {item.lengthM} м
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'hook' && rod.type === 'float' && !rigStats.isSpinningMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {HOOKS.filter((item) => gameState.ownedHookIds.includes(item.id)).map((item) => {
                    const active = gameState.equippedHookId === item.id;
                    return <button key={item.id} type="button" disabled={phase !== 'IDLE'} onClick={() => onSelectHook(item.id)} className={active ? 'rounded-xl border border-emerald-400/60 bg-emerald-950/40 p-3 text-left text-xs text-emerald-200 disabled:opacity-50' : 'rounded-xl border border-white/10 bg-[#09120e] p-3 text-left text-xs text-slate-200 disabled:opacity-50'}>
                      <span className="block font-bold">{item.name}</span><span className="mt-1 block text-[10px]">{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                    </button>;
                  })}
                </div>
              )}

              {rigTab === 'sinker' && rod.type === 'float' && !rigStats.isSpinningMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SINKERS.filter((item) => gameState.ownedSinkerIds.includes(item.id)).map((item) => {
                    const active = gameState.equippedSinkerId === item.id;
                    return <button key={item.id} type="button" disabled={phase !== 'IDLE'} onClick={() => onSelectSinker(item.id)} className={active ? 'rounded-xl border border-emerald-400/60 bg-emerald-950/40 p-3 text-left text-xs text-emerald-200 disabled:opacity-50' : 'rounded-xl border border-white/10 bg-[#09120e] p-3 text-left text-xs text-slate-200 disabled:opacity-50'}>
                      <span className="block font-bold">{item.name}</span><span className="mt-1 block text-[10px]">{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                    </button>;
                  })}
                </div>
              )}

              {rigTab === 'float' && rod.type === 'float' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FLOATS.filter((f) => gameState.ownedFloatIds.includes(f.id)).map((item) => {
                    const active = item.id === floatDef.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={phase !== 'IDLE'}
                        onClick={() => onSelectFloat(item.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/70'
                            : 'bg-[#09120e] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-100">
                          <span className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full inline-block border border-white/40"
                              style={{ backgroundColor: item.tipHex }}
                            />
                            {item.name}
                          </span>
                          <span className="text-[10px] font-bold text-amber-300">{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Чутливість +{Math.round(item.biteSensitivityBonus * 100)}%
                          {item.nightGlow ? ' · Світлячок' : ''}
                          {item.electronic ? ' · Електронний LED' : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'rigs' && rod.type === 'feeder' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300">Годівниця</h4>
                  {FEEDERS.filter((f) => ['feeder_spring', 'feeder_mesh'].includes(f.id) && gameState.ownedFeederIds.includes(f.id)).map((item) => {
                    const active = item.id === feederDef.id;
                    return (
                      <button key={item.id} type="button" disabled={phase !== 'IDLE'} onClick={() => onSelectFeeder(item.id)}
                        className={`w-full text-left p-3 rounded-xl border cursor-pointer disabled:opacity-60 ${active ? 'bg-amber-950/50 border-amber-400/70' : 'bg-[#09120e] border-white/10 hover:border-white/25'}`}>
                        <div className="text-xs font-bold text-slate-100">{item.name}</div>
                        <div className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{item.description}</div>
                        <div className="mt-2 text-[10px] font-semibold text-emerald-300">Готова оснастка: гачок і грузило вже входять у комплект.</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'flavor_acc' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-300 mb-2">
                      Ароматизатор для наживки
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {FLAVORINGS.map((fl) => {
                        const qty =
                          fl.id === 'flav_none'
                            ? 999
                            : gameState.flavoringInventory[fl.id] ?? 0;
                        const active = fl.id === flavoringDef.id;
                        return (
                          <button
                            key={fl.id}
                            type="button"
                            disabled={phase !== 'IDLE' || (fl.id !== 'flav_none' && qty <= 0)}
                            onClick={() => onSelectFlavoring(fl.id)}
                            className={`text-left p-2.5 rounded-xl border cursor-pointer disabled:opacity-45 ${
                              active
                                ? 'bg-amber-950/50 border-amber-400/70'
                                : 'bg-[#09120e] border-white/10 hover:border-white/25'
                            }`}
                          >
                            <CatalogPhoto query={`fishing bait flavor ${fl.name}`} fallbackQueries={['fishing bait flavor', 'fishing additive']} alt={fl.name} className="w-full h-14 rounded-lg mb-2" />
                            <div className="flex justify-between text-xs font-bold text-slate-100">
                              <span>{fl.name}</span>
                              {fl.id !== 'flav_none' && (
                                <span className="text-amber-300">{qty} доз</span>
                              )}
                            </div>
                            <div className="dp-explanatory-copy text-[11px] text-slate-400">{fl.targetNote}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}


            </div>
          </div>
        </div>
      )}

      {/* KEEPNET POPOVER */}
      {showKeepnet && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#040706]/85"
          onClick={() => setShowKeepnet(false)}
        >
          <div
            className="w-full max-w-lg panel-window rounded-2xl p-5 space-y-4 max-h-[82vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-100">
                  Садок ({keepnetWeight.toFixed(1)} / {keepnetCap} кг)
                </h3>
                <p className="dp-explanatory-copy text-xs text-slate-400">
                  Продайте улов Тарасу Гнатовичу в Бункері «Щит-04»
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKeepnet(false)}
                className="btn-tactile btn-field min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Закрити
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scroll space-y-2">
              {gameState.keepnet.length === 0 ? (
                <p className="dp-explanatory-copy text-xs text-slate-400 py-8 text-center">Садок порожній.</p>
              ) : (
                gameState.keepnet.map((f) => {
                  const sp = FISH_MAP[f.speciesId];
                  return (
                    <div
                      key={f.uid}
                      className="flex items-center justify-between gap-3 bg-[#070d0a] border border-white/10 rounded-xl p-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {sp && (
                          <div className="w-14 h-9 rounded border border-white/10 overflow-hidden shrink-0">
                            <FishIllustration species={sp} className="w-full h-full" />
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-slate-100">
                            {sp?.name ?? f.speciesId}{' '}
                            {f.isTrophy ? '· Трофей' : f.isMutant ? '· Мутант' : ''}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-num">
                            {f.weightKg} кг · {f.lengthCm} см
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num font-semibold text-amber-300">
                        ~₴ {f.value}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* CATCH FISH TROPHY MODAL */}
      {phase === 'CAUGHT' && caughtResult && caughtSpecies && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040706]/86">
          <div className="w-full max-w-md panel-window rounded-2xl p-6 space-y-4 text-center max-h-[92vh] overflow-y-auto custom-scroll">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-emerald-300">
                {caughtResult.isMutant
                  ? 'Аномальний мутант Полісся'
                  : caughtResult.isTrophy
                    ? 'Рекордний трофей!'
                    : 'Вдалий вилов'}
              </span>
              <span className="px-2 py-0.5 rounded bg-white/10 text-slate-300 text-[10px]">
                {FAUNA_KIND_LABEL[caughtSpecies.faunaKind ?? (caughtSpecies.isMutant ? 'mutant' : 'fish')]}
              </span>
            </div>

            <div className="w-64 h-40 mx-auto bg-[#060a08] border border-white/15 rounded-xl overflow-hidden shadow-lg">
              <FishIllustration species={caughtSpecies} className="w-full h-full" />
            </div>

            <div>
              <h3 className="font-display text-2xl font-bold text-slate-100">
                {caughtSpecies.name}
              </h3>
              <p className="dp-explanatory-copy text-xs text-slate-400 italic">{caughtSpecies.latinName}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs bg-[#070c09] border border-white/10 rounded p-3">
              <div>
                <span className="text-slate-400 block">Вага</span>
                <span className="font-mono-num font-semibold text-slate-100">
                  {caughtResult.weightKg} кг
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Довжина</span>
                <span className="font-mono-num font-semibold text-slate-100">
                  {caughtResult.lengthCm} см
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Ціна</span>
                <span className="font-mono-num font-semibold text-amber-300">
                  ₴ {caughtResult.value}
                </span>
              </div>
            </div>

            <p className="dp-explanatory-copy text-xs text-slate-300 leading-relaxed">{caughtSpecies.description}</p>
            {caughtSpecies.uniqueTrait && (
              <p className="dp-explanatory-copy text-[11px] text-amber-300/90">
                Особливість: {caughtSpecies.uniqueTrait}
              </p>
            )}
            {caughtSpecies.anomalyNote && (
              <p className="dp-explanatory-copy text-xs text-cyan-300 leading-relaxed">{caughtSpecies.anomalyNote}</p>
            )}

            {!canFitInKeepnet && (
              <p className="dp-explanatory-copy text-xs text-rose-300 font-medium">
                Садок заповнений ({keepnetWeight.toFixed(1)}/{keepnetCap} кг)! Можна лише відпустити за досвід або продати улов у Бункері.
              </p>
            )}

            <div className="flex gap-3 pt-2">
              {canFitInKeepnet && (
                <button
                  type="button"
                  onClick={() => {
                    onCatchFish(caughtResult, false);
                    setCaughtResult(null);
                    setPhase('IDLE');
                    setStatusMsg('Улов покладено в садок. Готові до нового закидання!');
                  }}
                  className="btn-tactile btn-primary-amber flex-1 min-h-[48px] inline-flex items-center justify-center gap-1.5 py-2.5 font-bold text-sm rounded-xl cursor-pointer"
                >
                  <Package className="w-4 h-4" />
                  У садок
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onCatchFish(caughtResult, true);
                  setCaughtResult(null);
                  setPhase('IDLE');
                  setStatusMsg('Улов відпущено назад у воду (+досвід).');
                }}
                className="btn-tactile btn-field flex-1 min-h-[48px] inline-flex items-center justify-center gap-1.5 py-2.5 font-semibold text-sm rounded-xl cursor-pointer"
              >
                <Droplets className="w-4 h-4 text-teal-300" />
                Відпустити (+XP)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOUND ITEM / ARTIFACT MODAL */}
      {phase === 'CAUGHT' && caughtLoot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040706]/86">
          <div className="w-full max-w-md panel-window rounded-2xl p-6 space-y-4 text-center">
            <div className="text-xs font-semibold text-amber-300">
              {caughtLoot.def.category === 'artifact'
                ? 'Рідкісний аномальний артефакт!'
                : caughtLoot.def.category === 'consumable'
                  ? 'Корисна польова знахідка!'
                  : 'Донна знахідка з водойми'}
            </div>

            <div className="w-44 h-28 mx-auto bg-[#060a08] border border-white/10 rounded-xl p-3 flex items-center justify-center">
              <ItemIllustration item={caughtLoot.def} className="w-28 h-20" />
            </div>

            <div>
              <h3 className="font-display text-2xl font-bold text-slate-100">
                {caughtLoot.def.name}
              </h3>
              {caughtLoot.def.effectLabel && (
                <p className="dp-explanatory-copy text-xs text-emerald-300 mt-1">{caughtLoot.def.effectLabel}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-[#070c09] border border-white/10 rounded-xl p-3">
              <div>
                <span className="text-slate-400 block">Вага</span>
                <span className="font-mono-num font-semibold text-slate-100">
                  {caughtLoot.def.weightKg} кг
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Цінність</span>
                <span className="font-mono-num font-semibold text-amber-300">
                  ₴ {caughtLoot.def.sellValue}
                </span>
              </div>
            </div>

            <p className="dp-explanatory-copy text-xs text-slate-300 leading-relaxed">{caughtLoot.def.description}</p>

            <button
              type="button"
              onClick={() => {
                onFindLoot(caughtLoot.def, caughtLoot.entry);
                setCaughtLoot(null);
                setPhase('IDLE');
                setStatusMsg('Предмет додано до вашого рюкзака!');
              }}
              className="btn-tactile btn-primary-amber w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-2.5 font-bold text-sm rounded-xl cursor-pointer"
            >
              <Package className="w-4 h-4" />
              Забрати у рюкзак
            </button>
          </div>
        </div>
      )}

      {/* Slim touch-first depth control: no card, no editor panel, pointer capture works on mobile. */}
      {showSonar && !rigStats.isSpinningMode && createPortal(
        <div
          role="slider"
          aria-label="Глибина поплавка та наживки"
          aria-valuemin={0.05}
          aria-valuemax={sonarDepthControlMax}
          aria-valuenow={sonarDepthControlValue}
          aria-valuetext={`${sonarDepthControlValue.toFixed(2)} метра`}
          aria-disabled={rigStats.isBottomMode}
          tabIndex={rigStats.isBottomMode ? -1 : 0}
          onPointerDown={(event) => {
            if (rigStats.isBottomMode) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            updateSonarDepthFromPointer(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) updateSonarDepthFromPointer(event);
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onKeyDown={(event) => {
            if (rigStats.isBottomMode) return;
            if (event.key === "ArrowDown" || event.key === "ArrowRight") {
              event.preventDefault();
              handleChangeFishingDepth(sonarDepthControlValue + 0.05);
            } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
              event.preventDefault();
              handleChangeFishingDepth(sonarDepthControlValue - 0.05);
            } else if (event.key === "Home") {
              event.preventDefault();
              handleChangeFishingDepth(0.05);
            } else if (event.key === "End") {
              event.preventDefault();
              handleChangeFishingDepth(sonarDepthControlMax);
            }
          }}
          className={`pointer-events-auto fixed right-0 top-1/2 z-[180] flex h-28 w-16 -translate-y-1/2 items-center justify-start ${rigStats.isBottomMode ? "opacity-35" : "cursor-ns-resize"}`}
          style={{ touchAction: "none", userSelect: "none" }}
        >
          <span className="absolute left-[14px] h-full w-[3px] rounded-full bg-white/45 shadow-[0_0_4px_rgba(0,0,0,.8)]" />
          <span className="dp-readable-portal-label pointer-events-none absolute left-[27px] z-10 whitespace-nowrap rounded bg-[#071925]/95 px-1 py-0.5 text-[10px] font-bold leading-none text-white shadow-[0_1px_4px_rgba(0,0,0,.9)]">
            {sonarDepthControlValue.toFixed(2)} м
          </span>
          <span
            className="absolute left-[14px] h-3 w-3 rounded-full border border-white bg-amber-400 shadow-[0_0_5px_rgba(0,0,0,.9)]"
            style={{ top: `${sonarDepthControlPercent}%`, transform: "translate(-50%, -50%)" }}
          />
        </div>,
        document.body
      )}
        </div>
  );
}} from 'lucide-react';
import { audioEngine } from '../game/audio';
import {
  BAITS,
  FEEDERS,
  FEEDER_MAP,
  FISH_MAP,
  HOOKS,
  SINKERS,
  FLAVORINGS,
  FLAVORING_MAP,
  FLOATS,
  FLOAT_MAP,
  GEAR_MAP,
  GROUNDBAITS,
  KEEPNET_UPGRADES,
  LINES,
  LINE_MAP,
  LOOT_ITEMS,
  REELS,
  REEL_MAP,
  RODS,
  ROD_MAP,
  formatClock,
} from '../game/data';
import { getLocationCatchPool, getWaterSpotInfo, scanSectorFish } from '../game/bathymetry';
import { isBaitCompatibleWithSpecies } from '../game/fishingRules';
import {
  clampCastToWaterBounds,
  getWaterDistBoundsForYaw,
} from '../game/waterBounds';
import { FishingVisualPhase, ShoreFishingScene } from '../game/ShoreFishingScene';
import { MysticLocationsMap } from './MysticLocationsMap';
import {
  BaitDef,
  CaughtFish,
  FaunaKind,
  FishSpeciesDef,
  FoundLootEntry,
  LocationDef,
  LootItemDef,
  SaveState,
  WeatherType,
} from '../game/types';
import { FishIllustration } from './FishIllustration';
import { ItemIllustration } from './ItemIllustration';
import { CatalogPhoto } from './CatalogPhoto';
import { WeatherEffectsOverlay } from './WeatherEffectsOverlay';
import { GarminSonarModel } from './GarminSonarModel';

const BASE_CATCH_BITE_BONUS = 1.15;
const BASE_CATCH_RETENTION_BONUS = 0.96;
const BASE_CATCH_SNAG_RISK = 0.85;

const WEATHER_INFO: Record<
  WeatherType,
  { label: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  clear: { label: 'Ясно', colorClass: 'text-amber-300', Icon: Sun },
  fog: { label: 'Густий туман', colorClass: 'text-teal-200', Icon: CloudFog },
  rain: { label: 'Дощ / Мряка', colorClass: 'text-sky-300', Icon: CloudRain },
};

const FAUNA_KIND_LABEL: Record<FaunaKind, string> = {
  fish: 'Риба',
  crayfish: 'Рак',
  beetle: 'Жук',
  insect: 'Комаха',
  wildlife: 'Живність',
  mutant: 'Мутант',
};

type RigTab =
  | 'rod'
  | 'reel'
  | 'line'
  | 'float'
  | 'rigs'
  | 'hook'
  | 'sinker'
  | 'flavor_acc'
  | 'bait'
  | 'groundbait';

type BaitFilterTab = 'all' | BaitDef['category'];

interface FishingViewProps {
  location: LocationDef;
  gameState: SaveState;
  muted: boolean;
  isModalOpen?: boolean;
  onToggleMute: () => void;
  onSelectBait: (baitId: string) => void;
  onConsumeBait: (baitId: string) => void;
  onLineSnap?: (baitId: string) => void;
  onThrowGroundbait: (groundbaitId: string) => void;
  onCatchFish: (fish: CaughtFish, released: boolean) => void;
  onFindLoot: (item: LootItemDef, entry: FoundLootEntry) => void;
  onUseConsumable: (itemId: string) => void;
  onClockAndRadTick: (deltaHours: number) => void;
  onSelectRod: (rodId: string) => void;
  onSelectReel: (reelId: string) => void;
  onSelectLine: (lineId: string) => void;
  onSelectFloat: (floatId: string) => void;
  onSelectFeeder: (feederId: string) => void;
  onSelectHook: (hookId: string) => void;
  onSelectSinker: (sinkerId: string) => void;
  onSelectFlavoring: (flavId: string) => void;
  onDamageTackle: (deltas: Record<string, number>) => void;
  onOpenQuests: () => void;
  onOpenMap: () => void;
  onGoToBunker: () => void;
  onRecordMiss: (spotId: string) => void;
  onConsumeTreasureMap: () => void;
}

export const FishingView: React.FC<FishingViewProps> = ({
  location,
  gameState,
  muted,
  isModalOpen = false,
  onToggleMute,
  onSelectBait,
  onConsumeBait,
  onLineSnap,
  onThrowGroundbait,
  onCatchFish,
  onFindLoot,
  onUseConsumable,
  onClockAndRadTick,
  onSelectRod,
  onSelectReel,
  onSelectLine,
  onSelectFloat,
  onSelectFeeder,
  onSelectHook,
  onSelectSinker,
  onSelectFlavoring,
  onDamageTackle,
  onOpenQuests,
  onOpenMap,
  onGoToBunker,
  onRecordMiss,
  onConsumeTreasureMap,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ShoreFishingScene | null>(null);

  const rod = useMemo(
    () => ROD_MAP[gameState.equippedRodId] ?? RODS[0],
    [gameState.equippedRodId]
  );
  const reel = useMemo(
    () => REEL_MAP[gameState.equippedReelId] ?? REELS[0],
    [gameState.equippedReelId]
  );
  const line = useMemo(
    () => LINE_MAP[gameState.equippedLineId] ?? LINES[0],
    [gameState.equippedLineId]
  );
  const bait = useMemo(
    () => BAITS.find((b) => b.id === gameState.equippedBaitId) ?? BAITS[0],
    [gameState.equippedBaitId]
  );
  const floatDef = useMemo(
    () => FLOAT_MAP[gameState.equippedFloatId] ?? FLOATS[0],
    [gameState.equippedFloatId]
  );
  const feederDef = useMemo(
    () => FEEDER_MAP[gameState.equippedFeederId] ?? FEEDERS[0],
    [gameState.equippedFeederId]
  );
  const flavoringDef = useMemo(
    () => FLAVORING_MAP[gameState.equippedFlavoringId] ?? FLAVORINGS[0],
    [gameState.equippedFlavoringId]
  );
  const equippedGearItems = useMemo(
    () =>
      gameState.equippedGearIds
        .map((id) => GEAR_MAP[id])
        .filter((g): g is NonNullable<typeof g> => Boolean(g)),
    [gameState.equippedGearIds]
  );

  // Aggregate tackle, accessory, flavoring, and gear modifiers
  const rigStats = useMemo(() => {
    const keepnetBonusKg = equippedGearItems.reduce(
      (sum, g) => sum + (g.keepnetBonusKg ?? 0),
      0
    );
    const gearCastBonusM = equippedGearItems.reduce(
      (sum, g) => sum + (g.castBonusM ?? 0),
      0
    );
    const gearBiteSpeedBonus = equippedGearItems.reduce(
      (sum, g) => sum + (g.biteSpeedBonus ?? 0),
      0
    );
    const gearFightPowerBonus = equippedGearItems.reduce(
      (sum, g) => sum + (g.fightPowerBonus ?? 0),
      0
    );
    const gearLandingBonus = equippedGearItems.reduce(
      (sum, g) => sum + (g.landingBonus ?? 0),
      0
    );
    const gearSnagEscapeBonus = equippedGearItems.reduce(
      (sum, g) => sum + (g.snagEscapeBonus ?? 0),
      0
    );

    const isSpinningMode = rod.type === 'spinning';
    const isFloatMode = rod.type === 'float';
    const isBottomMode = rod.type === 'feeder';
    const flavQty =
      flavoringDef.id !== 'flav_none'
        ? gameState.flavoringInventory[flavoringDef.id] ?? 0
        : 0;
    const flavBiteBoost = flavQty > 0 ? flavoringDef.biteRateBoost : 0;
    const flavWeightBoost = flavQty > 0 ? flavoringDef.weightBoost : 0;

    const totalCastBonusM =
      rod.castBonusM + gearCastBonusM;

    const rodLimit = rod.maxLoadKg * (1 + gearFightPowerBonus * 0.45);
    const reelLimit = reel.dragPowerKg;
    const lineLimit = line.maxTensionKg;
    // Снасть обмежує найслабша ланка; не піднімаємо ліміт штучним мінімумом.
    const maxGearLoadKg = Math.max(0, Math.min(rodLimit, reelLimit, lineLimit));

    const biteSpeedMult = Math.max(
      0.7,
      bait.biteSpeedBonus *
        rod.sensitivity *
        (1 +
          (isBottomMode ? 0 : floatDef.biteSensitivityBonus) +
          BASE_CATCH_BITE_BONUS +
          (isBottomMode ? feederDef.biteRateBoost : 0) +
          gearBiteSpeedBonus +
          flavBiteBoost)
    );

    const weightBoostMult =
      (isBottomMode ? feederDef.weightBoost : 0) + flavWeightBoost;

    const snagRiskMult = Math.max(0.2, BASE_CATCH_SNAG_RISK * (1 - gearSnagEscapeBonus * 0.5));

    const hasAcousticAlarm = isFloatMode && floatDef.electronic;

    const hasLandingNet = gearLandingBonus > 0;

    return {
      keepnetBonusKg,
      totalCastBonusM,
      maxGearLoadKg,
      biteSpeedMult,
      weightBoostMult,
      snagRiskMult,
      gearSnagEscapeBonus,
      gearLandingBonus,
      catchRetentionBonus: BASE_CATCH_RETENTION_BONUS,
      isBottomMode,
      isSpinningMode,
      isFloatMode,
      hasAcousticAlarm,
      hasLandingNet,
      flavQty,
    };
  }, [
    bait.biteSpeedBonus,
    bait.category,
    rod.type,
    gameState.equippedFeederId,
    equippedGearItems,
    feederDef,
    flavoringDef,
    floatDef.biteSensitivityBonus,
    floatDef.electronic,
    gameState.flavoringInventory,
    line.maxTensionKg,
    reel.dragPowerKg,
    rod.castBonusM,
    rod.maxLoadKg,
    rod.sensitivity,
  ]);

  const rodDurability = gameState.itemDurability[rod.id] ?? 100;
  const reelDurability = gameState.itemDurability[reel.id] ?? 100;
  const lineDurability = gameState.itemDurability[line.id] ?? 100;
  const isRodBroken = rodDurability <= 0;
  const isReelBroken = reelDurability <= 0;
  const isLineBroken = lineDurability <= 0;
  const isTackleBroken = isRodBroken || isReelBroken || isLineBroken;

  const rodIdx = RODS.findIndex((r) => r.id === rod.id);
  // Float tackle is a short-range setup; feeder/donka and spinning use their actual gear limits.
  const gearCastLimitM = Math.min(location.maxCastDistanceM + rigStats.totalCastBonusM, reel.lineCapacityM, line.lengthM);
  const maxCastM = rigStats.isFloatMode ? Math.min(6, gearCastLimitM) : gearCastLimitM;
  const keepnetCap =
    (KEEPNET_UPGRADES[gameState.keepnetLevel - 1]?.capacityKg ?? 15) +
    rigStats.keepnetBonusKg;
  const keepnetWeight = useMemo(
    () => gameState.keepnet.reduce((s, f) => s + f.weightKg, 0),
    [gameState.keepnet]
  );
  const activeGb = gameState.activeGroundbaitByLoc[location.id];
  const activeGbDef = activeGb
    ? GROUNDBAITS.find((g) => g.id === activeGb.groundbaitId) || null
    : null;

  const isEnergyActive = gameState.energyBoostUntilMs > Date.now();
  // Speed up lure retrieve and fish play-in while keeping reel differences meaningful.
  const effectiveRetrieveSpeed = reel.retrieveSpeed * 1.8 * (isEnergyActive ? 1.3 : 1.0);

  // Real-time fishing state
  const [phase, setPhase] = useState<FishingVisualPhase>('IDLE');
  const [chargeRatio, setChargeRatio] = useState(0);
  const [aimYaw, setAimYaw] = useState(0);
  const [castDistM, setCastDistM] = useState(() => Math.min(6, maxCastM));
  const [activeCastSpot, setActiveCastSpot] = useState<{ yaw: number; distM: number }>(() => ({
    yaw: 0,
    distM: Math.min(6, maxCastM),
  }));
  // Keep the actual deployed float position separate from the cursor's next-cast aim.
  const activeCastSpotRef = useRef(activeCastSpot);
  activeCastSpotRef.current = activeCastSpot;
  const [fishingDepthM, setFishingDepthM] = useState(1.8);
  const [bottomLock, setBottomLock] = useState(false);
  const [isAimingRecast, setIsAimingRecast] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [aimBlockedByShore, setAimBlockedByShore] = useState(false);
  const [dragLevel, setDragLevel] = useState(5); // 1..10 friction brake
  const [tensionRatio, setTensionRatio] = useState(0);
  const [fishDistM, setFishDistM] = useState(() => Math.min(6, maxCastM));
  const [fishLateral, setFishLateral] = useState(0);
  const [isReeling, setIsReeling] = useState(false);
  const [snagProgress, setSnagProgress] = useState(0);
  const [hookedSpecies, setHookedSpecies] = useState<FishSpeciesDef | null>(null);
  const [statusMsg, setStatusMsg] = useState(
    'Торкніться будь-де на водоймі для закиду або утримуйте [ЗАКИНУТИ]'
  );
  const [caughtResult, setCaughtResult] = useState<CaughtFish | null>(null);
  const [caughtLoot, setCaughtLoot] = useState<{ def: LootItemDef; entry: FoundLootEntry } | null>(
    null
  );
  const [showKeepnet, setShowKeepnet] = useState(false);
  const [showBaitDrawer, setShowBaitDrawer] = useState(false);
  const [baitFilter, setBaitFilter] = useState<BaitFilterTab>('all');
  const [showRigDrawer, setShowRigDrawer] = useState(false);
  const [rigTab, setRigTab] = useState<RigTab>('rod');
  const [showSonar, setShowSonar] = useState(true);
  const [sonarScan, setSonarScan] = useState(0);
  const [reticlePos, setReticlePos] = useState<{
    xPct: number;
    yPct: number;
    visible: boolean;
  }>({ xPct: 50, yPct: 56, visible: false });

  // Keep the visible rig controls aligned with the selected fishing method.
  useEffect(() => {
    if (rigStats.isSpinningMode && ['hook', 'sinker', 'float', 'rigs', 'groundbait'].includes(rigTab)) {
      setRigTab('bait');
    } else if (['hook', 'sinker', 'float'].includes(rigTab) && rod.type !== 'float') {
      setRigTab('rod');
    } else if (rigTab === 'rigs' && rod.type !== 'feeder') {
      setRigTab('rod');
    } else if (rigTab === 'groundbait' && rod.type === 'spinning') {
      setRigTab('bait');
    }
  }, [rigStats.isSpinningMode, rigTab, rod.type]);

  // Refs for real-time 60Hz physics loop
  const phaseRef = useRef<FishingVisualPhase>('IDLE');
  phaseRef.current = phase;
  const aimYawRef = useRef(0);
  aimYawRef.current = aimYaw;
  const castDistRef = useRef(Math.min(6, maxCastM));
  castDistRef.current = castDistM;
  const fishingDepthRef = useRef(1.8);
  const bottomLockRef = useRef(false);
  bottomLockRef.current = bottomLock;
  const waterAimActiveRef = useRef(false);
  const chargeRef = useRef(0);
  const chargeDirRef = useRef(1);
  const reelingRef = useRef(false);
  const dragRef = useRef(dragLevel);
  dragRef.current = dragLevel;
  const tensionRef = useRef(0);
  const overloadTimerRef = useRef(0);
  const looseTimerRef = useRef(0);
  const wearTimerRef = useRef(0);
  const snagProgressRef = useRef(0);
  const fishDistRef = useRef(16);
  const fishLateralRef = useRef(0);
  const rodDurabilityRef = useRef(rodDurability);
  rodDurabilityRef.current = rodDurability;
  const reelDurabilityRef = useRef(reelDurability);
  reelDurabilityRef.current = reelDurability;
  const lineDurabilityRef = useRef(lineDurability);
  lineDurabilityRef.current = lineDurability;
  const hookedTargetRef = useRef<{
    kind: 'fish' | 'loot';
    species?: FishSpeciesDef;
    lootItem?: LootItemDef;
    weightKg: number;
    fightPower: number;
    staminaLeft: number;
    maxStamina: number;
  } | null>(null);
  const waitTimerRef = useRef(0);
  const biteWindowRef = useRef(0);
  const tickAudioTimerRef = useRef(0);
  const bottomPullBellTimerRef = useRef(0);

  const onDamageTackleRef = useRef(onDamageTackle);
  onDamageTackleRef.current = onDamageTackle;
  const onLineSnapRef = useRef(onLineSnap);
  onLineSnapRef.current = onLineSnap;

  const currentWaterSpot = useMemo(
    () => getWaterSpotInfo(location, aimYaw, castDistM, maxCastM),
    [aimYaw, castDistM, location, maxCastM]
  );
  const isLineDeployed =
    phase === 'CASTING' || phase === 'WAITING' || phase === 'NIBBLE' ||
    phase === 'BITE' || phase === 'FIGHTING' || phase === 'SNAGGED';
  // During a cast, sonar follows the real float/fish position, not the cursor preview for the next cast.
  const sonarCastSpot = isLineDeployed ? activeCastSpot : { yaw: aimYaw, distM: castDistM };
  const sonarDistanceM =
    phase === 'FIGHTING' || phase === 'SNAGGED' ? fishDistM : sonarCastSpot.distM;
  const sonarWaterSpot = useMemo(
    () => getWaterSpotInfo(location, sonarCastSpot.yaw, sonarDistanceM, maxCastM),
    [location, maxCastM, sonarCastSpot.yaw, sonarDistanceM]
  );
  const fishingWaterSpot = useMemo(
    () => isLineDeployed
      ? getWaterSpotInfo(location, activeCastSpot.yaw, activeCastSpot.distM, maxCastM)
      : currentWaterSpot,
    [activeCastSpot.distM, activeCastSpot.yaw, currentWaterSpot, isLineDeployed, location, maxCastM]
  );
  // Sonar is a local transducer cone around the deployed float, not a radar/map of the whole location.
  // Сонар є вбудованою функцією риболовлі, а не окремим предметом спорядження.
  const hasProSonar = true;
  // Auto-range follows the actual transducer point in this location, not the deepest value configured for another part of the map.
  // Each location's deterministic bathymetry supplies this spot depth and the profile around the float.
  const sonarMaxDepth = Math.max(0.1, Number(sonarWaterSpot.depthM) || Number(location.depthRangeM[0]) || 0.1);
  const sonarWaterTopY = 8;
  // One shared depth axis spans almost the entire display; the bottom contour,
  // fish and bait all use this same mapping so the bait can meet the bottom.
  const sonarWaterFloorY = 76;
  const sonarWaterHeight = sonarWaterFloorY - sonarWaterTopY;
  const sonarFloorY = 76;
  const sonarDepthToY = (depthM: number) =>
    sonarWaterTopY + (Math.max(0, Math.min(sonarMaxDepth, depthM)) / sonarMaxDepth) * sonarWaterHeight;
  const sonarBottomToY = (depthM: number) => sonarDepthToY(depthM);
  // A narrow 5 m slice follows the actual float instead of plotting the whole shoreline-to-cast transect.
  const sonarProfileSpanM = Math.min(5, Math.max(2, maxCastM - 1));
  const sonarProfileStartM = Math.max(1, sonarDistanceM - sonarProfileSpanM / 2);
  const sonarProfileEndM = Math.min(maxCastM, sonarDistanceM + sonarProfileSpanM / 2);
  const sonarProfileRangeM = Math.max(0.5, sonarProfileEndM - sonarProfileStartM);
  const sonarProbeX = Math.max(2, Math.min(106,
    ((sonarDistanceM - sonarProfileStartM) / sonarProfileRangeM) * 106
  ));
  const sonarProfile = useMemo(() => {
    return Array.from({ length: 21 }, (_, index) => {
      const distM = sonarProfileStartM + (index / 20) * sonarProfileRangeM;
      const spot = getWaterSpotInfo(location, sonarCastSpot.yaw, distM, maxCastM);
      return { x: index * 5.3, y: sonarBottomToY(spot.depthM) };
    });
  }, [location, maxCastM, sonarCastSpot.yaw, sonarMaxDepth, sonarProfileRangeM, sonarProfileStartM]);
  const sonarBottomLineD = useMemo(
    () => sonarProfile.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' '),
    [sonarProfile]
  );
  const sonarBottomAreaD = `${sonarBottomLineD} L106 80 L0 80 Z`;
  const sonarEchoes = useMemo(() => {
    const localTargets = scanSectorFish(
      location,
      sonarCastSpot.yaw,
      maxCastM,
      gameState.timeOfDay,
      gameState.weather,
      Boolean(activeGb && !rigStats.isSpinningMode),
      sonarScan
    ).filter((blip) => blip.distM >= sonarProfileStartM && blip.distM <= sonarProfileEndM);
    return localTargets.map((blip) => ({
      ...blip,
      x: Math.max(2, Math.min(104, ((blip.distM - sonarProfileStartM) / sonarProfileRangeM) * 106)),
      y: Math.max(sonarWaterTopY + 2, Math.min(
        sonarDepthToY(blip.bottomDepthM) - 1.5,
        sonarDepthToY(blip.depthM)
      )),
      strength: blip.sizeClass === 'giant' ? 1 : blip.sizeClass === 'large' ? 0.86 : blip.sizeClass === 'medium' ? 0.68 : 0.48,
    }));
  }, [activeGb, gameState.timeOfDay, gameState.weather, location, maxCastM, rigStats.isSpinningMode, sonarCastSpot.yaw, sonarMaxDepth, sonarProfileEndM, sonarProfileRangeM, sonarProfileStartM, sonarScan]);
  const sonarDepthTicks = Array.from({ length: 5 }, (_, index) => ({
    depth: (sonarMaxDepth * index) / 4,
    y: sonarWaterTopY + (sonarWaterHeight * index) / 4,
  }));
  const effectiveFishingDepthM = useMemo(() => {
    const maxSafe = Math.max(0.05, Number((fishingWaterSpot.depthM - 0.05).toFixed(2)));
    // A spinning lure determines its own running layer. A stale bottom-lock
    // from a previously selected feeder must never force a lure to the bottom.
    if (rigStats.isSpinningMode) {
      const lureDepth = bait.depthLayer === 'surface'
        ? 0.08
        : bait.depthLayer === 'bottom'
          ? maxSafe
          : bait.depthLayer === 'mid'
            ? Math.min(maxSafe, 0.9)
            : Math.min(maxSafe, 0.45);
      return Math.min(maxSafe, lureDepth);
    }
    if (bottomLock || rigStats.isBottomMode) return maxSafe;
    return Number(Math.max(0.05, Math.min(maxSafe, fishingDepthM)).toFixed(2));
  }, [bait.depthLayer, bottomLock, fishingDepthM, fishingWaterSpot.depthM, rigStats.isBottomMode, rigStats.isSpinningMode]);
  fishingDepthRef.current = effectiveFishingDepthM;
  const sonarHookDepthM = Math.min(effectiveFishingDepthM, Math.max(0.05, sonarWaterSpot.depthM - 0.05));
  const sonarProbeY = Math.max(
    sonarWaterTopY + 2,
    Math.min(sonarDepthToY(sonarWaterSpot.depthM) - 0.25, sonarDepthToY(sonarHookDepthM))
  );

  const handleChangeFishingDepth = useCallback(
    (nextDepthM: number, lockBottom = false) => {
      if (rigStats.isSpinningMode) return;
      const castSpot = phaseRef.current === 'IDLE' || phaseRef.current === 'CHARGING'
        ? { yaw: aimYawRef.current, distM: castDistRef.current }
        : activeCastSpotRef.current;
      const spot = getWaterSpotInfo(location, castSpot.yaw, castSpot.distM, maxCastM);
      const maxSafe = Math.max(0.05, Number((spot.depthM - 0.05).toFixed(2)));
      if (lockBottom) {
        setBottomLock(true);
        setFishingDepthM(maxSafe);
        fishingDepthRef.current = maxSafe;
      } else {
        const clamped = Number(Math.max(0.05, Math.min(maxSafe, nextDepthM)).toFixed(2));
        setBottomLock(false);
        setFishingDepthM(clamped);
        fishingDepthRef.current = clamped;
      }
    },
    [location, maxCastM, rigStats.isSpinningMode]
  );

  const sonarDepthControlMax = Math.max(0.05, Math.min(sonarMaxDepth, fishingWaterSpot.depthM - 0.05));
  const sonarDepthControlValue = Math.max(0.05, Math.min(sonarDepthControlMax, sonarHookDepthM));
  const sonarDepthControlPercent = sonarDepthControlMax <= 0.05
    ? 0
    : ((sonarDepthControlValue - 0.05) / (sonarDepthControlMax - 0.05)) * 100;
  const updateSonarDepthFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height)));
    handleChangeFishingDepth(0.05 + ratio * (sonarDepthControlMax - 0.05));
  };

  const pickHookTarget = useCallback(() => {
    const castSpot = activeCastSpotRef.current;
    const spot = getWaterSpotInfo(location, castSpot.yaw, castSpot.distM, maxCastM);
    const isDeepSpot = spot.depthNorm >= 0.62;
    const isShallowSpot = spot.depthNorm <= 0.34;
    const activeHookDepth = rigStats.isSpinningMode
      ? effectiveFishingDepthM
      : fishingDepthRef.current;
    const hookDepth = Math.min(
      Math.max(0.05, spot.depthM - 0.05),
      Math.max(0.05, activeHookDepth)
    );
    const depthRatio = hookDepth / Math.max(0.8, spot.depthM);
    const depthLayer: 'surface' | 'mid' | 'bottom' =
      rigStats.isBottomMode
        ? 'bottom'
        : hookDepth <= 1.3 || depthRatio <= 0.32
          ? 'surface'
          : depthRatio >= 0.68 || spot.depthM - hookDepth <= 0.45
            ? 'bottom'
            : 'mid';

    const baseLootChance =
      depthLayer === 'bottom'
        ? isDeepSpot ? 0.075 : 0.028
        : depthLayer === 'mid' ? 0.009 : 0.002;
    const lootChance = Math.min(
      0.14,
      baseLootChance * (location.waterType === 'anomaly_lake' ? 1.7 : location.anomalyActivity >= 55 ? 1.25 : 1)
    );
    const anomalyLootIds = new Set([
      'loot_sunken_detector', 'loot_isotope_case', 'loot_blue_tear',
      'loot_safe', 'loot_chest', 'loot_radio', 'loot_documents', 'loot_artifact_moon',
    ]);
    const lootPool = LOOT_ITEMS.filter((item) => {
      if (item.id.startsWith('md_')) return false;
      if (item.minAnomalyReq > location.anomalyActivity) return false;
      if (anomalyLootIds.has(item.id) && location.waterType !== 'anomaly_lake' && location.anomalyActivity < 60) return false;
      if (item.id === 'loot_amber' && !['river', 'swamp'].includes(location.waterType)) return false;
      if (item.id === 'loot_amber' && spot.depthNorm > 0.58) return false;
      return true;
    });
    if (lootPool.length > 0 && Math.random() < lootChance) {
      const rarityWeight = { common: 12, uncommon: 4, rare: 1.1, epic: 0.35, legendary: 0.12 } as const;
      const totalLootWeight = lootPool.reduce((sum, item) => sum + rarityWeight[item.rarity], 0);
      let lootRoll = Math.random() * totalLootWeight;
      let chosenLoot = lootPool[lootPool.length - 1];
      for (const item of lootPool) {
        lootRoll -= rarityWeight[item.rarity];
        if (lootRoll <= 0) {
          chosenLoot = item;
          break;
        }
      }
      return {
        kind: 'loot' as const,
        lootItem: chosenLoot,
        weightKg: chosenLoot.weightKg,
        fightPower: 2.2,
        staminaLeft: 4.5,
        maxStamina: 4.5,
      };
    }

    const h = gameState.timeOfDay;
    const isNight = h >= 20.5 || h <= 5.0;
    const isDusk = (h >= 17 && h < 20.5) || (h > 5.0 && h <= 8.0);

    const pool = getLocationCatchPool(location);
    // Keep catch eligibility identical to the rules shown in the home gallery.
    const fishingMethod = rigStats.isSpinningMode ? 'spinning' : rigStats.isBottomMode ? 'bottom' : 'float';
    const candidates = pool.filter((species) =>
      isBaitCompatibleWithSpecies(species, bait, fishingMethod)
    );
    const weighted: FishSpeciesDef[] = [];

    const isGroundbaitTarget = (sp: FishSpeciesDef) => {
      if (!activeGbDef || rigStats.isSpinningMode) return false;
      const faunaKind = sp.faunaKind ?? (sp.isMutant ? 'mutant' : 'fish');
      return Boolean(
        (activeGbDef.targetFishOnly && faunaKind === 'fish') ||
        activeGbDef.targetSpeciesIds?.includes(sp.id) ||
        (activeGbDef.targetMutantsOnly && sp.isMutant) ||
        (activeGbDef.targetLegendary && sp.rarity === 'legendary') ||
        (activeGbDef.targetMinFightPower !== undefined && sp.fightPower >= activeGbDef.targetMinFightPower)
      );
    };

    for (const sp of candidates) {
      let w =
        sp.rarity === 'common' ? 9 : sp.rarity === 'uncommon' ? 5 : sp.rarity === 'rare' ? 3 : 1;
      if (bait.predatorBonus && sp.fightPower >= 5.5) {
        w += Math.round(bait.predatorBonus * 8);
      }
      const speciesAttraction = bait.speciesBonus?.[sp.id] ?? 1;
      if (speciesAttraction > 1) w = Math.max(1, Math.round(w * speciesAttraction));
      if (sp.preferredTime === 'night' && isNight) w += 5;
      if (sp.preferredTime === 'dusk' && isDusk) w += 4;
      if (sp.preferredTime === 'day' && !isNight && !isDusk) w += 3;

      const fishDepthPref = sp.preferredDepth ?? 'any';
      if (fishDepthPref !== 'any') {
        if (fishDepthPref === depthLayer) {
          w += 7;
        } else if (
          (fishDepthPref === 'surface' && depthLayer === 'bottom') ||
          (fishDepthPref === 'bottom' && depthLayer === 'surface')
        ) {
          w = Math.max(1, Math.floor(w * 0.28));
        }
      }

      if (isDeepSpot) {
        if (sp.preferredDepth === 'bottom' || sp.maxWeightKg >= 4.5) w += 4;
        if (sp.preferredDepth === 'surface' && sp.maxWeightKg < 2) w = Math.max(1, Math.round(w * 0.58));
      } else if (isShallowSpot) {
        if (sp.preferredDepth === 'surface' || sp.maxWeightKg <= 2.2) w += 4;
        if (sp.preferredDepth === 'bottom' && sp.maxWeightKg >= 4.5) w = Math.max(1, Math.round(w * 0.55));
      }

      const groundbaitTarget = isGroundbaitTarget(sp);
      if (activeGbDef && !rigStats.isSpinningMode) {
        // Targeted mixes change which species approach the bait, not just the bite timer.
        w = Math.max(1, Math.round(w * (groundbaitTarget ? 2.6 : 0.8)));
      }

      if (sp.isMutant) {
        const gbMutant = groundbaitTarget ? activeGbDef?.mutantBoost ?? 0 : 0;
        const anomalyBaseChance =
          location.waterType === 'anomaly_lake' ? 0.3 :
          location.waterType === 'swamp' ? 0.08 :
          location.anomalyActivity >= 40 ? 0.035 : 0;
        const mutantChance = bait.mutantsOnly
          ? 1
          : Math.min(
              0.72,
              anomalyBaseChance +
                bait.mutantBonus * 0.1 +
                gbMutant * 0.35
            );
        if (Math.random() > mutantChance) continue;
        const mutMult =
          0.7 +
          bait.mutantBonus * 1.2 +
          gbMutant * 1.2 +
          (isDeepSpot ? 0.18 : 0);
        w = Math.max(1, Math.round(w * mutMult));
      }
      for (let i = 0; i < w; i++) weighted.push(sp);
    }

    if (weighted.length === 0) return null;
    const chosen = weighted[Math.floor(Math.random() * weighted.length)];
    const depthWeightBonus = isDeepSpot ? 0.035 : 0;
    // One shared size percentile controls both mass and length: a longer fish is also heavier.
    // A beta-like curve makes small/ordinary specimens common and trophy specimens genuinely rare.
    const gbWeight = isGroundbaitTarget(chosen) ? activeGbDef?.weightBoost ?? 0 : 0;
    const sizeBoost = Math.min(0.12, Math.max(0, gbWeight + depthWeightBonus + rigStats.weightBoostMult));
    const sizeRoll = Math.min(0.999, Math.pow(Math.random(), 2.4) + sizeBoost);
    // Fish mass grows approximately with the cube of body length, not linearly.
    const rawW = chosen.minWeightKg + Math.pow(sizeRoll, 3) * (chosen.maxWeightKg - chosen.minWeightKg);
    // Preserve sub-gram precision for insects and other tiny catches.
    const weightKg = Number(rawW.toFixed(rawW < 0.01 ? 6 : rawW < 1 ? 3 : 2));
    return {
      kind: 'fish' as const,
      species: chosen,
      weightKg,
      fightPower: chosen.fightPower,
      staminaLeft: chosen.stamina * 3.5,
      maxStamina: chosen.stamina * 3.5,
    };
  }, [
    activeGbDef,
    bait.id,
    bait.mutantBonus,
    bait.predatorBonus,
    gameState.timeOfDay,
    gameState.weather,
    location,
    maxCastM,
    effectiveFishingDepthM,
    rigStats.isBottomMode,
    rigStats.isSpinningMode,
    rigStats.weightBoostMult,
  ]);

  const completeCatch = useCallback(
    (fin: NonNullable<typeof hookedTargetRef.current>) => {
      hookedTargetRef.current = null;
      setHookedSpecies(null);
      tensionRef.current = 0;
      reelingRef.current = false;
      setIsReeling(false);
      setTensionRatio(0);

      // Small natural wear on rod/reel/line for landing a catch
      const stressRatio = Math.min(2.2, fin.weightKg / Math.max(2, rod.maxLoadKg));
      const rodWear = -Math.max(0.4, Number((0.45 + stressRatio * 0.9).toFixed(1)));
      const reelWear = -Math.max(0.3, Number((0.35 + stressRatio * 0.7).toFixed(1)));
      const lineWear = -Math.max(0.3, Number((0.4 + stressRatio * 0.85).toFixed(1)));
      const wearDeltas: Record<string, number> = {
        [rod.id]: rodWear,
        [reel.id]: reelWear,
        [line.id]: lineWear,
      };
      onDamageTackleRef.current(wearDeltas);

      if (fin.kind === 'loot' && fin.lootItem) {
        const entry: FoundLootEntry = {
          uid: `${fin.lootItem.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          itemId: fin.lootItem.id,
          locationId: location.id,
          foundDay: gameState.day,
          value: fin.lootItem.sellValue,
          depthLayer: (() => {
            const castSpot = activeCastSpotRef.current;
            const spot = getWaterSpotInfo(location, castSpot.yaw, castSpot.distM, maxCastM);
            const ratio = fishingDepthRef.current / Math.max(0.8, spot.depthM);
            return rigStats.isBottomMode || ratio >= 0.68 ? 'bottom' : ratio <= 0.32 ? 'surface' : 'mid';
          })(),
        };
        audioEngine.playCoin();
        setCaughtLoot({ def: fin.lootItem, entry });
        setPhase('CAUGHT');
        setStatusMsg(`Витягнуто з дна: ${fin.lootItem.name}!`);
      } else if (fin.species) {
        const sp = fin.species;
        // Trophy specimens are the extreme upper tail, not ordinary large fish.
        // 90% of the species' biological weight interval keeps records genuinely rare.
        const isTrophy =
          fin.weightKg >= sp.minWeightKg + (sp.maxWeightKg - sp.minWeightKg) * 0.90;
        const sizeProfile = sp.minLengthCm != null && sp.maxLengthCm != null;
        const weightRatio = Math.max(0, Math.min(1,
          (fin.weightKg - sp.minWeightKg) / Math.max(0.001, sp.maxWeightKg - sp.minWeightKg)
        ));
        const sizeRatio = sizeProfile ? Math.cbrt(weightRatio) : weightRatio;
        const lengthCm = sizeProfile
          ? Number((sp.minLengthCm! + sizeRatio * (sp.maxLengthCm! - sp.minLengthCm!)).toFixed(1))
          : Math.max(6, Math.round(14 + Math.pow(fin.weightKg, 0.42) * 26));
        const value = Math.max(
          8,
          Math.round(fin.weightKg * sp.basePricePerKg * (sp.isMutant ? 0.6 : 0.75) * (isTrophy ? 1.25 : 1.0))
        );

        const fishRecord: CaughtFish = {
          uid: `${sp.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speciesId: sp.id,
          faunaKind: sp.faunaKind ?? (sp.isMutant ? 'mutant' : 'fish'),
          weightKg: fin.weightKg,
          lengthCm,
          value,
          isTrophy,
          isMutant: sp.isMutant,
          locationId: location.id,
          caughtDay: gameState.day,
        };

        audioEngine.playCatch(sp.isMutant);
        setCaughtResult(fishRecord);
        setPhase('CAUGHT');
        setStatusMsg(`Впіймано: ${sp.name} (${fin.weightKg} кг)!`);
      }
    },
    [gameState.day, line.id, location, maxCastM, reel.id, rigStats.isBottomMode, rod.id, rod.maxLoadKg]
  );

  // Mount Three.js ShoreFishingScene once per mounted FishingView
  useEffect(() => {
    if (location.id === 'snovydovychi' || !mountRef.current || sceneRef.current) return;
    const scene = new ShoreFishingScene(mountRef.current, {
      location,
      rodType: rod.type,
      isLureMode: rigStats.isSpinningMode,
      lureDepthM: effectiveFishingDepthM,
      rodLevelIndex: Math.max(0, rodIdx),
      floatDef,
      hookedSpecies,
      timeOfDay: gameState.timeOfDay,
      weather: gameState.weather,
      phase,
      chargeRatio,
      tensionRatio,
      isReeling,
      fishDistanceM: fishDistM,
      castTargetDistanceM: castDistM,
      maxCastDistanceM: maxCastM,
      aimYaw,
      fishLateralOffset: fishLateral,
    });
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync visual state to 3D scene & keep projected screen reticle synced
  useEffect(() => {
    sceneRef.current?.updateSync({
      location,
      rodType: rod.type,
      isLureMode: rigStats.isSpinningMode,
      lureDepthM: effectiveFishingDepthM,
      rodLevelIndex: Math.max(0, rodIdx),
      floatDef,
      hookedSpecies,
      timeOfDay: gameState.timeOfDay,
      weather: gameState.weather,
      phase,
      chargeRatio,
      tensionRatio,
      isReeling,
      fishDistanceM: fishDistM,
      castTargetDistanceM: castDistM,
      maxCastDistanceM: maxCastM,
      aimYaw,
      fishLateralOffset: fishLateral,
      aimOutOfBounds: aimBlockedByShore,
    });
    if (sceneRef.current && (phase === 'IDLE' || phase === 'CHARGING' || isAimingRecast)) {
      setReticlePos(sceneRef.current.projectWaterToScreen(aimYaw, castDistM, maxCastM));
    } else {
      setReticlePos((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    }
  }, [
    aimBlockedByShore,
    effectiveFishingDepthM,
    aimYaw,
    castDistM,
    chargeRatio,
    fishDistM,
    fishLateral,
    floatDef,
    gameState.timeOfDay,
    gameState.weather,
    hookedSpecies,
    isAimingRecast,
    isReeling,
    location,
    maxCastM,
    phase,
    rigStats.isSpinningMode,
    rod.type,
    rodIdx,
    tensionRatio,
  ]);

  // Game clock tick
  useEffect(() => {
    const id = window.setInterval(() => {
      if (
        isModalOpen ||
        caughtResult ||
        caughtLoot ||
        showKeepnet ||
        showRigDrawer
      ) {
        return;
      }
      // Радіація вимкнена в усіх поточних локаціях; увімкнемо її лише в окремій майбутній зоні.
      onClockAndRadTick(0.025);
    }, 500);
    return () => window.clearInterval(id);
  }, [
    caughtLoot,
    caughtResult,
    gameState.timeOfDay,
    isModalOpen,
    location.anomalyActivity,
    onClockAndRadTick,
    showKeepnet,
    showRigDrawer,
    showSonar,
  ]);

  // Real-time fishing physics loop
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const curPhase = phaseRef.current;

      if (curPhase === 'CHARGING') {
        chargeRef.current += chargeDirRef.current * dt * 1.45;
        if (chargeRef.current >= 1) {
          chargeRef.current = 1;
          chargeDirRef.current = -1;
        } else if (chargeRef.current <= 0.12) {
          chargeRef.current = 0.12;
          chargeDirRef.current = 1;
        }
        setChargeRatio(chargeRef.current);
      } else if (curPhase === 'CASTING') {
        waitTimerRef.current -= dt;
        if (waitTimerRef.current <= 0) {
          audioEngine.playWaterEntry();
          sceneRef.current?.triggerWaterSplash(1.0);
          setPhase('WAITING');
          const gbSpeed = activeGbDef && !rigStats.isSpinningMode ? 1 + activeGbDef.biteRateBoost : 1;
          const biteRate = Math.max(0.75, Math.min(1.8, rigStats.biteSpeedMult * gbSpeed));
          // Give fish time to find the bait; even good tackle cannot cause an instant bite.
          waitTimerRef.current = rigStats.isSpinningMode
            ? 0.9 + Math.random() * 1.3
            : (8 + Math.random() * 14) / biteRate;
          setStatusMsg(
            rigStats.isSpinningMode
              ? `Приманка у воді (${activeCastSpotRef.current.distM.toFixed(1)} м). Утримуйте підмотування для проводки.`
              : rigStats.isBottomMode
                ? `Фідерна оснастка на дні (${activeCastSpotRef.current.distM.toFixed(1)} м). Очікування клювання.`
                : `Поплавок на воді (${activeCastSpotRef.current.distM.toFixed(1)} м · спуск ${fishingDepthRef.current.toFixed(1)} м). Торкніться води щоб перекинути`
          );
        }
      } else if (curPhase === 'WAITING') {
        if (rigStats.isSpinningMode) {
          // Спінінгова проводка: атака можлива лише під час руху штучної приманки.
          if (reelingRef.current) {
            fishDistRef.current = Math.max(0.35, fishDistRef.current - effectiveRetrieveSpeed * 0.9 * dt);
            setFishDistM(Number(fishDistRef.current.toFixed(1)));
            waitTimerRef.current -= dt;
            if (waitTimerRef.current <= 0) {
              const strikeChance = Math.min(0.72, 0.30 + (bait.predatorBonus ?? 0) * 0.12 + (bait.biteSpeedBonus - 1) * 0.18);
              if (Math.random() < strikeChance) {
                const target = pickHookTarget();
                if (target) {
                  hookedTargetRef.current = target;
                  audioEngine.playBiteBell();
                  sceneRef.current?.triggerWaterSplash(0.8);
                  setPhase('BITE');
                  biteWindowRef.current = 2.2 + rigStats.catchRetentionBonus;
                  setStatusMsg('АТАКА! Хижак схопив приманку — підсікайте!');
                } else {
                  waitTimerRef.current = 0.7 + Math.random() * 1.2;
                  setStatusMsg('Хижак не зацікавився цією приманкою. Продовжуйте проводку.');
                }
              } else {
                waitTimerRef.current = 0.7 + Math.random() * 1.2;
                setStatusMsg('Проводка приманки… продовжуйте підмотування.');
              }
            }
            if (fishDistRef.current <= 0.36 && phaseRef.current === 'WAITING' && waitTimerRef.current > 0) {
              reelingRef.current = false;
              setIsReeling(false);
              setPhase('IDLE');
              setStatusMsg(rigStats.isSpinningMode ? 'Приманка біля берега. Закиньте в іншу точку.' : 'Донну оснастку вимотано до берега. Можна закидати знову.');
            }
          }
        } else {
          waitTimerRef.current -= dt;
          if (waitTimerRef.current <= 0) {
            setPhase('NIBBLE');
            waitTimerRef.current = 1.4 + Math.random() * 2.8;
            setStatusMsg('Ледь помітні дотики до наживки...');
          }
        }
      } else if (curPhase === 'NIBBLE') {
        waitTimerRef.current -= dt;
        if (waitTimerRef.current <= 0) {
          // Fish often tests the bait and leaves. A bite is not guaranteed on every approach.
          const takeChance = Math.min(0.76, Math.max(0.38, 0.52 + (rigStats.biteSpeedMult - 1) * 0.1));
          if (Math.random() > takeChance) {
            audioEngine.playSplash(0.16);
            setPhase('WAITING');
            const gbSpeed = activeGbDef && !rigStats.isSpinningMode ? 1 + activeGbDef.biteRateBoost : 1;
            const biteRate = Math.max(0.75, Math.min(1.8, rigStats.biteSpeedMult * gbSpeed));
            waitTimerRef.current = (5 + Math.random() * 13) / biteRate;
            setStatusMsg('Риба торкнулася наживки, але не взяла. Чекаємо...');
          } else {
            const target = pickHookTarget();
            if (!target) {
              setPhase('WAITING');
              const gbSpeed = activeGbDef && !rigStats.isSpinningMode ? 1 + activeGbDef.biteRateBoost : 1;
              const biteRate = Math.max(0.75, Math.min(1.8, rigStats.biteSpeedMult * gbSpeed));
              waitTimerRef.current = (5 + Math.random() * 13) / biteRate;
              setStatusMsg('На цю наживку тут не підійшла сумісна риба. Спробуйте іншу наживку або точку.');
            } else {
              hookedTargetRef.current = target;
              audioEngine.playBiteBell();
              if (rigStats.hasAcousticAlarm) {
                window.setTimeout(() => audioEngine.playBiteBell(), 140);
              }
              sceneRef.current?.triggerWaterSplash(0.8);
              setPhase('BITE');
              biteWindowRef.current = 2.6 + rigStats.catchRetentionBonus;
              setStatusMsg(rigStats.isBottomMode ? 'ДЗВІНОК! ФІДЕР КЛЮЄ — торкніться екрана, щоб підсікти!' : 'КЛЮЄ! Тисніть [ПІДСІКТИ] або [Пробіл]!');
            }
          }
        }
      } else if (curPhase === 'BITE') {
        biteWindowRef.current -= dt;
        if (biteWindowRef.current <= 0) {
          hookedTargetRef.current = null;
          setHookedSpecies(null);
          setPhase('IDLE');
          setStatusMsg('Риба зійшла з гачка... Закидайте знову.');
        }
      } else if (curPhase === 'SNAGGED') {
        // Slowly decay tension & check overload while snagged
        tensionRef.current = Math.max(0.25, tensionRef.current - dt * 0.28);
        setTensionRatio(Math.min(1, tensionRef.current));
        if (tensionRef.current >= 0.98) {
          overloadTimerRef.current += dt;
          if (overloadTimerRef.current >= 1.1) {
            audioEngine.playSnap();
            hookedTargetRef.current = null;
            setHookedSpecies(null);
            tensionRef.current = 0;
            overloadTimerRef.current = 0;
            setTensionRatio(0);
            setPhase('IDLE');
            onDamageTackleRef.current({ [rod.id]: -8, [line.id]: -10 });
            onLineSnapRef.current?.(bait.id);
            setStatusMsg('Обрив на зачепі! Снасть зазнала зносу.');
          }
        } else {
          overloadTimerRef.current = Math.max(0, overloadTimerRef.current - dt);
        }
      } else if (curPhase === 'FIGHTING' && hookedTargetRef.current) {
        const active = hookedTargetRef.current;
        const maxGearKg = rigStats.maxGearLoadKg;
        const dragKg = (dragRef.current / 10) * reel.dragPowerKg;

        const surgeWave =
          active.kind === 'loot'
            ? 0.45
            : 0.65 + 0.55 * Math.sin(now * 0.0038 + active.fightPower);
        const staminaFrac = Math.max(0.25, active.staminaLeft / active.maxStamina);
        const fishPullKg =
          active.weightKg * (0.55 + active.fightPower * 0.14) * surgeWave * staminaFrac;

        const activePull = reelingRef.current ? dragKg * 1.22 : dragKg * 0.38;
        const rawTensionKg = Math.max(
          0.2,
          fishPullKg * (reelingRef.current ? 1.18 : 0.72) + activePull * 0.45
        );
        const targetTension = Math.min(1.12, rawTensionKg / maxGearKg);
        tensionRef.current =
          tensionRef.current + (targetTension - tensionRef.current) * Math.min(1, dt * 6);
        setTensionRatio(Math.min(1, tensionRef.current));

        const waterMax = getWaterDistBoundsForYaw(
          location,
          activeCastSpotRef.current.yaw,
          maxCastM
        ).maxDistM;
        const fightMaxDist = Math.max(0.35, Math.min(waterMax, maxCastM));

        // Occasional bottom/weed snag roll while reeling deep in water
        if (reelingRef.current && fishDistRef.current > 2.5 && fishDistRef.current < 4.7) {
          const castSpot = activeCastSpotRef.current;
          const spot = getWaterSpotInfo(location, castSpot.yaw, castSpot.distM, maxCastM);
          const nearBottom = fishingDepthRef.current >= spot.depthM * 0.72 || rigStats.isBottomMode;
          if (nearBottom) {
            const snagChancePerSec = 0.022 * rigStats.snagRiskMult;
            if (Math.random() < snagChancePerSec * dt) {
              reelingRef.current = false;
              setIsReeling(false);
              snagProgressRef.current = 15;
              setSnagProgress(15);
              tensionRef.current = Math.max(tensionRef.current, 0.55);
              setTensionRatio(tensionRef.current);
              setPhase('SNAGGED');
              setStatusMsg('ЗАЧЕП ЗА КОРЧ! Смикайте [ВІДЧЕПИТИ] або обріжте жилку.');
              rafId = requestAnimationFrame(step);
              return;
            }
          }
        }

        if (reelingRef.current) {
          const pullAdvantage =
            Math.max(-1.8, (dragKg - fishPullKg * 0.65) * 0.52) * effectiveRetrieveSpeed;
          fishDistRef.current = Math.max(
            0.35,
            Math.min(fightMaxDist, fishDistRef.current - pullAdvantage * dt)
          );
          active.staminaLeft = Math.max(
            0,
            active.staminaLeft - dt * (1.2 + dragRef.current * 0.15)
          );

          tickAudioTimerRef.current -= dt;
          if (tickAudioTimerRef.current <= 0) {
            audioEngine.playReelTick(Math.min(1, tensionRef.current));
            tickAudioTimerRef.current = 0.11;
          }
        } else {
          if (fishPullKg > dragKg) {
            fishDistRef.current = Math.min(fightMaxDist, fishDistRef.current + dt * 2.0);
            if (rigStats.isBottomMode) {
              bottomPullBellTimerRef.current -= dt;
              if (bottomPullBellTimerRef.current <= 0) {
                audioEngine.playBiteBell();
                bottomPullBellTimerRef.current = 1.8;
              }
            }
          } else {
            bottomPullBellTimerRef.current = 0;
          }
          active.staminaLeft = Math.max(0, active.staminaLeft - dt * 0.35);
        }

        fishLateralRef.current =
          active.kind === 'loot'
            ? 0
            : Math.sin(now * 0.0021) * Math.min(1, active.fightPower / 7);
        setFishDistM(Number(fishDistRef.current.toFixed(1)));
        setFishLateral(fishLateralRef.current);

        // Wear rod/reel/line when overloaded >= 88%
        if (tensionRef.current >= 0.88) {
          wearTimerRef.current += dt;
          if (wearTimerRef.current >= 0.7) {
            wearTimerRef.current = 0;
            onDamageTackleRef.current({ [rod.id]: -1.5, [reel.id]: -1.0, [line.id]: -1.8 });
            const brokenPart = rodDurabilityRef.current <= 1.5
              ? 'Вудлище'
              : reelDurabilityRef.current <= 1
                ? 'Котушка'
                : lineDurabilityRef.current <= 1.8
                  ? 'Волосінь'
                  : null;
            if (brokenPart) {
              audioEngine.playSnap();
              hookedTargetRef.current = null;
              setHookedSpecies(null);
              tensionRef.current = 0;
              reelingRef.current = false;
              setIsReeling(false);
              setTensionRatio(0);
              setPhase('IDLE');
              if (brokenPart === 'Волосінь') onLineSnapRef.current?.(bait.id);
              setStatusMsg(`${brokenPart.toUpperCase()} ЗЛАМАНА! Виважування припинено. Полагодьте снасть у Бункері.`);
              rafId = requestAnimationFrame(step);
              return;
            }
          }
        } else {
          wearTimerRef.current = 0;
        }

        if (tensionRef.current >= 0.98) {
          overloadTimerRef.current += dt;
          setStatusMsg('ПЕРЕНАВАНТАЖЕННЯ! Ослабте фрикціон [-] або відпустіть тягу!');
          if (overloadTimerRef.current >= 1.35) {
            audioEngine.playSnap();
            hookedTargetRef.current = null;
            setHookedSpecies(null);
            tensionRef.current = 0;
            overloadTimerRef.current = 0;
            setTensionRatio(0);
            setIsReeling(false);
            reelingRef.current = false;
            setPhase('IDLE');
            onDamageTackleRef.current({ [rod.id]: -4, [line.id]: -8 });
            onLineSnapRef.current?.(bait.id);
            setStatusMsg('Обрив волосіні! Надто сильний ривок для поточної снасті.');
          }
        } else {
          overloadTimerRef.current = Math.max(0, overloadTimerRef.current - dt * 1.5);
          if (tensionRef.current < 0.14 && !reelingRef.current && active.kind === 'fish') {
            looseTimerRef.current += dt;
            if (looseTimerRef.current > 3.6 + rigStats.catchRetentionBonus * 2.5) {
              hookedTargetRef.current = null;
              setHookedSpecies(null);
              setPhase('IDLE');
              setStatusMsg('Слабка натяжка — риба зійшла з гачка.');
            }
          } else {
            looseTimerRef.current = 0;
            setStatusMsg(
              reelingRef.current
                ? `Виважування... Дистанція: ${fishDistRef.current.toFixed(1)} м`
                : `Утримуйте [ТЯГНУТИ], контролюйте натяг!`
            );
          }
        }

        // Auto-landed at shore!
        const autoLandDist = rigStats.hasLandingNet ? 0.8 : 0.55;
        if (fishDistRef.current <= autoLandDist && hookedTargetRef.current) {
          completeCatch(hookedTargetRef.current);
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeGbDef,
    bait.id,
    completeCatch,
    pickHookTarget,
    effectiveRetrieveSpeed,
    line.id,
    location,
    maxCastM,
    reel.dragPowerKg,
    reel.id,
    rigStats.biteSpeedMult,
    rigStats.hasAcousticAlarm,
    rigStats.isBottomMode,
    rigStats.isSpinningMode,
    rigStats.hasLandingNet,
    rigStats.catchRetentionBonus,
    rigStats.maxGearLoadKg,
    rigStats.snagRiskMult,
    rod.id,
  ]);

  const castToWaterSpot = useCallback(
    (targetYaw: number, targetDistM: number, isRecast = false) => {
      audioEngine.init();
      if (isRodBroken) {
        setStatusMsg(
          'Вудлище зламане (0%)! Полагодьте у майстра Олега або виберіть інше в «Екіпіровці».'
        );
        return;
      }
      if (rod.type === 'spinning' && bait.category !== 'lure') {
        setStatusMsg('Для спінінга потрібна штучна приманка. Оберіть її у вкладці «Приманка».');
        return;
      }
      const qty = gameState.baitInventory[bait.id] ?? 0;
      if (!isRecast && qty <= 0) {
        setStatusMsg('Закінчилась вибрана наживка! Оберіть іншу в меню або купіть у Бункері.');
        return;
      }
      const bounded = clampCastToWaterBounds(location, targetYaw, targetDistM, maxCastM);
      const clampedYaw = bounded.yaw;
      const dist = bounded.distM;
      const spot = getWaterSpotInfo(location, clampedYaw, dist, maxCastM);

      setAimBlockedByShore(false);
      aimYawRef.current = clampedYaw;
      castDistRef.current = dist;
      setAimYaw(clampedYaw);
      setCastDistM(dist);
      const nextCastSpot = { yaw: clampedYaw, distM: dist };
      activeCastSpotRef.current = nextCastSpot;
      setActiveCastSpot(nextCastSpot);
      setSonarScan((value) => value + 1);
      fishDistRef.current = dist;
      setFishDistM(dist);

      const maxSafeDepth = Math.max(0.4, Number((spot.depthM - 0.1).toFixed(1)));
      if (rigStats.isBottomMode || (bottomLockRef.current && !rigStats.isSpinningMode)) {
        setFishingDepthM(maxSafeDepth);
        fishingDepthRef.current = maxSafeDepth;
      } else if (!rigStats.isSpinningMode && fishingDepthRef.current > maxSafeDepth) {
        setFishingDepthM(maxSafeDepth);
        fishingDepthRef.current = maxSafeDepth;
      }

      if (!isRecast) {
        onConsumeBait(bait.id);
      }
      audioEngine.playCast();
      waitTimerRef.current = isRecast ? 0.36 : 0.48;
      setPhase('CASTING');
      setStatusMsg(
        isRecast
          ? `Перекидаємо снасть → ${dist} м (глиб. ${spot.depthM} м · спуск ${fishingDepthRef.current.toFixed(1)} м)...`
          : `Закидання на ${dist} м (глиб. ${spot.depthM} м · ${spot.zoneLabel})...`
      );
    },
    [bait.id, bait.category, gameState.baitInventory, isRodBroken, location, maxCastM, onConsumeBait, rigStats.isBottomMode, rod.type]
  );

  const startCharge = useCallback(() => {
    audioEngine.init();
    if (isTackleBroken) {
      const brokenName = isRodBroken ? 'Вудлище' : isReelBroken ? 'Котушка' : 'Волосінь';
      setStatusMsg(`${brokenName} зламана (0%)! Відремонтуйте її у майстра Олега в Бункері.`);
      return;
    }
    const qty = gameState.baitInventory[bait.id] ?? 0;
    if (rod.type === 'spinning' && bait.category !== 'lure') {
      setStatusMsg('Для спінінга потрібна штучна приманка. Відкрийте «Екіпіровка → Приманка».');
      return;
    }
    if (qty <= 0) {
      setStatusMsg('Закінчилась вибрана наживка! Оберіть іншу в меню або купіть у Бункері.');
      return;
    }
    chargeRef.current = 0.24;
    chargeDirRef.current = 1;
    setChargeRatio(0.24);
    setPhase('CHARGING');
    setStatusMsg('Набір сили закидання... Відпустіть для кидка!');
  }, [bait.id, bait.category, gameState.baitInventory, isLineBroken, isReelBroken, isRodBroken, isTackleBroken, rod.type]);

  const releaseCast = useCallback(() => {
    if (phaseRef.current !== 'CHARGING') return;
    const bounds = getWaterDistBoundsForYaw(location, aimYawRef.current, maxCastM);
    const minD = bounds.hasWater ? bounds.minDistM : 6;
    const maxD = bounds.hasWater ? bounds.maxDistM : maxCastM;
    const dist = Number((minD + chargeRef.current * Math.max(0, maxD - minD)).toFixed(1));
    castToWaterSpot(aimYawRef.current, dist, false);
  }, [castToWaterSpot, location, maxCastM]);

  const performStrike = useCallback(() => {
    const cur = phaseRef.current;
    if (cur === 'NIBBLE') {
      setPhase('IDLE');
      setStatusMsg('Занадто рано підсікли! Почекайте чіткого занурення поплавка.');
      return;
    }
    if (cur !== 'BITE') return;

    const target = hookedTargetRef.current;
    if (!target) {
      setPhase('WAITING');
      setStatusMsg('Риба зійшла до підсікання. Зачекайте наступного клювання.');
      return;
    }
    setHookedSpecies(target.kind === 'fish' && target.species ? target.species : null);
    const strikeDistance = rigStats.isSpinningMode ? fishDistRef.current : activeCastSpotRef.current.distM;
    const startFightDist = Number(Math.max(0.35, Math.min(strikeDistance, maxCastM)).toFixed(1));
    fishDistRef.current = startFightDist;
    setFishDistM(startFightDist);
    tensionRef.current = target.kind === 'loot' ? 0.25 : 0.35;
    overloadTimerRef.current = 0;
    looseTimerRef.current = 0;
    setTensionRatio(tensionRef.current);
    audioEngine.playHookSet();
    sceneRef.current?.triggerWaterSplash(1.3);
    setPhase('FIGHTING');
    setStatusMsg(
      target.kind === 'loot'
        ? `На гачку донна знахідка (${startFightDist} м) — тягніть обережно!`
        : `Є! ${target.species?.name ?? 'Риба'} на гачку (${startFightDist} м) — тягніть обережно!`
    );
  }, [maxCastM, pickHookTarget, rigStats.isSpinningMode]);

  const handleSnagJerk = useCallback(() => {
    if (phaseRef.current !== 'SNAGGED') return;
    audioEngine.playReelTick(0.8);
    tensionRef.current = Math.min(1.06, tensionRef.current + 0.16);
    setTensionRatio(Math.min(1, tensionRef.current));
    const gain = 24 + rigStats.gearSnagEscapeBonus * 45 + Math.random() * 14;
    const nextProg = Math.min(100, snagProgressRef.current + gain);
    snagProgressRef.current = nextProg;
    setSnagProgress(Math.round(nextProg));

    if (nextProg >= 100) {
      snagProgressRef.current = 0;
      setSnagProgress(0);
      tensionRef.current = 0.42;
      setTensionRatio(0.42);
      if (hookedTargetRef.current) {
        setPhase('FIGHTING');
        setStatusMsg('Зачеп знято! Продовжуйте виважування!');
      } else {
        setPhase('IDLE');
        setStatusMsg('Снасть успішно звільнено від корча!');
      }
    }
  }, [rigStats.gearSnagEscapeBonus]);

  const handleCutSnagLine = useCallback(() => {
    if (phaseRef.current !== 'SNAGGED') return;
    audioEngine.playSnap();
    hookedTargetRef.current = null;
    setHookedSpecies(null);
    snagProgressRef.current = 0;
    setSnagProgress(0);
    tensionRef.current = 0;
    setTensionRatio(0);
    setIsReeling(false);
    reelingRef.current = false;
    setPhase('IDLE');
    onDamageTackleRef.current({ [line.id]: -5 });
    onLineSnapRef.current?.(bait.id);
    setStatusMsg('Жилку обрізано на зачепі. Вудлище ціле — можна закидати знову.');
  }, [bait.id, line.id]);

  const handleLandingNetGrab = useCallback(() => {
    if (phaseRef.current !== 'FIGHTING' || !hookedTargetRef.current) return;
    const reach = rigStats.hasLandingNet ? 2.6 : 2.1;
    if (fishDistRef.current > reach) return;
    completeCatch(hookedTargetRef.current);
  }, [completeCatch, rigStats.hasLandingNet]);

  const handlePrimaryDown = useCallback(() => {
    const cur = phaseRef.current;
    if (cur === 'IDLE') startCharge();
    else if (cur === 'NIBBLE' || cur === 'BITE') performStrike();
    else if (cur === 'WAITING' && rigStats.isSpinningMode) {
      reelingRef.current = true;
      setIsReeling(true);
      setStatusMsg('Проводка приманки — підмотування…');
    }
    else if (cur === 'FIGHTING') {
      reelingRef.current = true;
      setIsReeling(true);
    } else if (cur === 'SNAGGED') {
      handleSnagJerk();
    }
  }, [handleSnagJerk, performStrike, rigStats.isSpinningMode, startCharge]);

  const handlePrimaryUp = useCallback(() => {
    const cur = phaseRef.current;
    if (waterAimActiveRef.current) {
      waterAimActiveRef.current = false;
      setIsAimingRecast(false);
      if (cur === 'IDLE' || cur === 'WAITING') {
        castToWaterSpot(aimYawRef.current, castDistRef.current, cur === 'WAITING');
      }
    }
    if (cur === 'CHARGING') releaseCast();
    if (reelingRef.current) {
      reelingRef.current = false;
      setIsReeling(false);
    }
  }, [castToWaterSpot, releaseCast]);

  const handleSelectWaterSpot = useCallback(
    (yaw: number, distM: number, immediateCast = false) => {
      const bounded = clampCastToWaterBounds(location, yaw, distM, maxCastM);
      setAimBlockedByShore(false);
      aimYawRef.current = bounded.yaw;
      castDistRef.current = bounded.distM;
      setAimYaw(bounded.yaw);
      setCastDistM(bounded.distM);
      if (immediateCast && (phaseRef.current === 'IDLE' || phaseRef.current === 'WAITING')) {
        castToWaterSpot(bounded.yaw, bounded.distM, phaseRef.current === 'WAITING');
      }
    },
    [castToWaterSpot, location, maxCastM]
  );

  // Global pointerup/cancel/blur safety + modal-aware keyboard bindings
  useEffect(() => {
    const onGlobalRelease = () => {
      handlePrimaryUp();
    };
    const onGlobalCancel = () => {
      waterAimActiveRef.current = false;
      handlePrimaryUp();
    };
    const isBlocked =
      isModalOpen ||
      Boolean(caughtResult) ||
      Boolean(caughtLoot) ||
      showKeepnet ||
      showBaitDrawer ||
      showRigDrawer;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlocked) {
        if (e.code === 'Escape') {
          setShowKeepnet(false);
          setShowBaitDrawer(false);
          setShowRigDrawer(false);
          setShowSonar(false);
        }
        return;
      }
      if (e.repeat) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handlePrimaryDown();
      } else if (e.code === 'KeyE') {
        handleLandingNetGrab();
      } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        setDragLevel((d) => Math.min(10, d + 1));
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        setDragLevel((d) => Math.max(1, d - 1));
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        const nextYaw = Math.max(-0.82, aimYawRef.current - 0.12);
        const bounded = clampCastToWaterBounds(location, nextYaw, castDistRef.current, maxCastM);
        setAimYaw(bounded.yaw);
        setCastDistM(bounded.distM);
        setAimBlockedByShore(false);
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        const nextYaw = Math.min(0.82, aimYawRef.current + 0.12);
        const bounded = clampCastToWaterBounds(location, nextYaw, castDistRef.current, maxCastM);
        setAimYaw(bounded.yaw);
        setCastDistM(bounded.distM);
        setAimBlockedByShore(false);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') handlePrimaryUp();
    };
    window.addEventListener('pointerup', onGlobalRelease);
    window.addEventListener('pointercancel', onGlobalCancel);
    window.addEventListener('blur', onGlobalCancel);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('pointercancel', onGlobalCancel);
      window.removeEventListener('blur', onGlobalCancel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    caughtLoot,
    caughtResult,
    handleLandingNetGrab,
    handlePrimaryDown,
    handlePrimaryUp,
    isModalOpen,
    location,
    maxCastM,
    showBaitDrawer,
    showKeepnet,
    showRigDrawer,
    showSonar,
    rigStats.isSpinningMode,
    rigStats.isBottomMode,
  ]);

  const { clock } = formatClock(gameState.timeOfDay);
  const caughtSpecies = caughtResult ? FISH_MAP[caughtResult.speciesId] : null;
  const canFitInKeepnet = caughtResult
    ? keepnetWeight + caughtResult.weightKg <= keepnetCap
    : true;

  const energyQty = gameState.consumableInventory['energy_stalker'] ?? 0;

  const filteredBaits = useMemo(() => {
    return BAITS.filter((b) => {
      const compatible = rigStats.isSpinningMode ? b.category === 'lure' : b.category !== 'lure';
      return compatible && (baitFilter === 'all' || b.category === baitFilter);
    }).sort(
      (a, b) => {
        const qa = gameState.baitInventory[a.id] ?? 0;
        const qb = gameState.baitInventory[b.id] ?? 0;
        if (qa > 0 && qb <= 0) return -1;
        if (qb > 0 && qa <= 0) return 1;
        return 0;
      }
    );
  }, [baitFilter, gameState.baitInventory, rigStats.isSpinningMode]);

  const h = gameState.timeOfDay;
  const photoBrightness =
    h >= 21 || h < 5 ? 0.52 : h >= 18 || h < 7 ? 0.85 : 1.04;

  const weatherMeta = WEATHER_INFO[gameState.weather];

  const landingReachM = rigStats.hasLandingNet ? 2.6 : 2.1;
  const canShowLandingPrompt = phase === 'FIGHTING' && fishDistM <= landingReachM;

  if (location.id === 'snovydovychi') {
    return <MysticLocationsMap onBack={onOpenMap} gameState={gameState} muted={muted} onFindLoot={onFindLoot} onRecordMiss={onRecordMiss} onDamageTackle={onDamageTackle} onConsumeTreasureMap={onConsumeTreasureMap} />;
  }

  return (
    <div className="game-viewport dp-fishing-screen relative w-screen h-screen overflow-hidden bg-[#060b09] select-none">
      {/* Real Location Photo Backdrop when configured */}
      {location.backdropPhotoUrl && !backdropFailed && (
        <img
          src={location.backdropPhotoUrl}
          alt={location.name}
          referrerPolicy="no-referrer"
          onError={() => {
            setBackdropFailed(true);
            sceneRef.current?.useProceduralBackdrop();
          }}
          style={{ filter: `brightness(${photoBrightness})` }}
          className="fixed inset-0 w-full h-full object-cover object-center z-0 pointer-events-none select-none"
          draggable={false}
        />
      )}

      {/* 3D WebGL Shoreline / Transparent Overlay Canvas */}
      <div
        ref={mountRef}
        onPointerMove={(e) => {
          if (
            isModalOpen ||
            caughtResult ||
            caughtLoot ||
            showKeepnet ||
            showBaitDrawer ||
            showRigDrawer
          ) {
            return;
          }
          if (
            (phaseRef.current === 'IDLE' ||
              (phaseRef.current === 'WAITING' && waterAimActiveRef.current)) &&
            sceneRef.current
          ) {
            const proj = sceneRef.current.projectScreenToWater(e.clientX, e.clientY, maxCastM);
            aimYawRef.current = proj.yaw;
            castDistRef.current = proj.distM;
            setAimYaw(proj.yaw);
            setCastDistM(proj.distM);
            setAimBlockedByShore(!proj.isWater);
            if (phaseRef.current === 'WAITING') {
              const spot = getWaterSpotInfo(location, proj.yaw, proj.distM, maxCastM);
              setStatusMsg(
                proj.isWater
                  ? `Перекинути поплавок → ${proj.distM} м · Глиб. ${spot.depthM} м (${spot.zoneLabel})`
                  : `Межа берега! Перекид утримано на краю води (${proj.distM} м)`
              );
            }
          }
        }}
        onPointerDown={(e) => {
          if (
            e.button !== 0 ||
            isModalOpen ||
            caughtResult ||
            caughtLoot ||
            showKeepnet ||
            showBaitDrawer ||
            showRigDrawer
          ) {
            return;
          }
          // In spinning mode, touching and holding anywhere on the water is the retrieve.
          // Do not start a recast while the lure is already in the water.
          if (phaseRef.current === 'WAITING' && rigStats.isSpinningMode) {
            e.preventDefault();
            handlePrimaryDown();
            return;
          }
          if ((phaseRef.current === 'IDLE' || phaseRef.current === 'WAITING') && sceneRef.current) {
            audioEngine.init();
            const isRecast = phaseRef.current === 'WAITING';
            if (isRodBroken) {
              setStatusMsg(
                'Вудлище зламане (0%)! Полагодьте у майстра Олега або виберіть інше в «Монтажі».'
              );
              return;
            }
            const qty = gameState.baitInventory[bait.id] ?? 0;
            const baitMatchesRod = rod.type === 'spinning' ? bait.category === 'lure' : bait.category !== 'lure';
            if (!baitMatchesRod) {
              setStatusMsg(rod.type === 'spinning' ? 'Для спінінга встановіть блешню, воблер або іншу штучну приманку.' : 'Для цієї вудки встановіть натуральну або рослинну наживку.');
              return;
            }
            if (!isRecast && qty <= 0) {
              setStatusMsg('Закінчилась вибрана наживка! Оберіть іншу в меню або купіть у Бункері.');
              return;
            }
            const proj = sceneRef.current.projectScreenToWater(e.clientX, e.clientY, maxCastM);
            aimYawRef.current = proj.yaw;
            castDistRef.current = proj.distM;
            setAimYaw(proj.yaw);
            setCastDistM(proj.distM);

            if (!proj.isWater) {
              setAimBlockedByShore(true);
              setStatusMsg('Це берег або перешкода — торкніться поверхні води для закиду!');
              return;
            }

            setAimBlockedByShore(false);
            waterAimActiveRef.current = true;
            if (isRecast) setIsAimingRecast(true);
            const spot = getWaterSpotInfo(location, proj.yaw, proj.distM, maxCastM);
            setStatusMsg(
              isRecast
                ? `Перекинути снасть → ${proj.distM} м · Глиб. ${spot.depthM} м (${spot.zoneLabel}) — відпустіть`
                : `Точка: ${proj.distM} м · Глиб. ${spot.depthM} м (${spot.zoneLabel}) — відпустіть для закиду`
            );
            return;
          }
          handlePrimaryDown();
        }}
        onPointerUp={handlePrimaryUp}
        className="fixed inset-0 z-[1] cursor-crosshair touch-none"
      />

      {/* Projected Water Target Info Badge over the 3D water reticle */}
      {(phase === 'IDLE' || phase === 'CHARGING' || isAimingRecast) && reticlePos.visible && (
        <div
          style={{
            left: `${Math.max(12, Math.min(88, reticlePos.xPct))}%`,
            top: `${Math.max(18, Math.min(72, reticlePos.yPct))}%`,
          }}
          className={`fixed z-10 pointer-events-none -translate-x-1/2 -translate-y-8 px-2 py-0.5 rounded bg-[#07110d]/90 text-[10px] font-mono-num whitespace-nowrap shadow-md border ${
            aimBlockedByShore
              ? 'border-rose-400/70 text-rose-200'
              : 'border-amber-400/45 text-amber-200'
          }`}
        >
          {aimBlockedByShore
            ? `Берег · межа води (${castDistM.toFixed(1)} м)`
            : `${isAimingRecast ? 'Перекид: ' : ''}${castDistM.toFixed(1)} м · Глиб. ${currentWaterSpot.depthM} м · ${currentWaterSpot.zoneLabel}`}
        </div>
      )}

      {/* Visual Weather Effects Layer */}
      <WeatherEffectsOverlay
        weather={gameState.weather}
        timeOfDay={gameState.timeOfDay}
        anomalyActivity={location.anomalyActivity}
        isPhotoMode={Boolean(location.backdropPhotoUrl)}
      />

      {!showSonar && !isModalOpen && (
        <button type="button" onClick={() => setShowSonar(true)} aria-label="Розгорнути ехолот" title="Розгорнути ехолот"
          className="fixed bottom-3 left-3 z-[181] rounded-xl border border-cyan-200/35 bg-[#071b22]/90 px-3 py-2 text-xs font-bold text-cyan-100 shadow-xl backdrop-blur">
          Ехолот
        </button>
      )}

      {/* ЄДИНИЙ ехолот: 3D-корпус Garmin із вмонтованим робочим екраном. */}
      {showSonar && !isModalOpen ? (
        <GarminSonarModel
          onToggle={() => setShowSonar(false)}
          screen={(
            <svg viewBox="0 0 120 80" preserveAspectRatio="none" className="block h-full w-full" role="img" aria-label={`Ехолот: глибина ${sonarWaterSpot.depthM.toFixed(1)} метра, рельєф дна, наживка на ${sonarHookDepthM.toFixed(1)} метра`}>
              <defs>
                <clipPath id="sonarWaterColumnClip"><rect x="0" y="4" width="108" height="72"/></clipPath>
                <linearGradient id="sonarWaterField" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0c7187"/><stop offset="34%" stopColor="#07516d"/><stop offset="100%" stopColor="#061b35"/>
                </linearGradient>
                <linearGradient id="sonarBottomCopper" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffe58a"/><stop offset="18%" stopColor="#f6a84b"/><stop offset="55%" stopColor="#a94d2e"/><stop offset="100%" stopColor="#512b31"/>
                </linearGradient>
                <linearGradient id="sonarFishSilver" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f4ffff"/><stop offset="100%" stopColor="#63e6d1"/>
                </linearGradient>
                <filter id="sonarSoftGlow"><feGaussianBlur stdDeviation="1.1"/></filter>
                <pattern id="sonarScanTexture" width="1" height="2" patternUnits="userSpaceOnUse">
                  <path d="M0 1H1" stroke="#d8ffff" strokeOpacity=".08"/>
                </pattern>
              </defs>
              <rect width="120" height="80" fill="url(#sonarWaterField)"/>
              <rect width="120" height="80" fill="url(#sonarScanTexture)"/>
              <rect width="120" height="4.5" fill="#04131f" opacity=".72"/>
              <text x="117" y="3.3" textAnchor="end" fontSize="2.8" fontWeight="bold" fill="#8fffea">ЛІСКА {sonarDistanceM.toFixed(1)}м</text>
              {Array.from({length:6},(_,i)=><line key={`sonar-grid-${i}`} x1={i*20} y1="5" x2={i*20} y2="76" stroke="#b9fff4" strokeOpacity=".10" strokeDasharray="1 3"/>)}
              <rect x="108" y="5" width="12" height="72" fill="#041522" opacity=".92"/>
              <g clipPath="url(#sonarWaterColumnClip)">
                {sonarEchoes.map((echo,index)=><g key={`sonar-fish-${index}`} opacity={Math.max(.72,echo.strength)}>
                  <path d={`M${echo.x-5} ${echo.y+1} Q${echo.x-1} ${echo.y-4.5} ${echo.x+4.5} ${echo.y} Q${echo.x+1} ${echo.y+4} ${echo.x-5} ${echo.y+1}Z`} fill="url(#sonarFishSilver)" stroke="#effffb" strokeWidth=".65"/>
                  <path d={`M${echo.x+3.5} ${echo.y} l3 -2.5 v5Z`} fill="#f6bd68"/>
                  <circle cx={echo.x-2.5} cy={echo.y-.4} r=".55" fill="#092a3b"/>
                  <path d={`M${echo.x-6} ${echo.y+1} Q${echo.x} ${echo.y-6} ${echo.x+6} ${echo.y+1}`} fill="none" stroke={echo.sizeClass==="giant"||echo.sizeClass==="large"?"#ffd27b":"#7cf5df"} strokeWidth="1.1" filter="url(#sonarSoftGlow)"/>
                  <text x={Math.min(103,echo.x+6)} y={echo.y-3} fontSize="3.2" fontWeight="bold" fill="#f3fffc">{echo.depthM.toFixed(1)}м</text>
                </g>)}
                <line x1={sonarProbeX} y1="9" x2={sonarProbeX} y2={Math.max(9, sonarProbeY-2)} stroke="#e8fff9" strokeWidth=".9" strokeDasharray="1.2 1.4"/>
                <ellipse cx={sonarProbeX} cy="7.2" rx="1.8" ry="2.5" fill="#f7f7e9" stroke="#183746" strokeWidth=".55"/>
                <path d={`M${sonarProbeX-1.8} 6.8 Q${sonarProbeX} 4.2 ${sonarProbeX+1.8} 6.8 L${sonarProbeX+1.4} 8.2 L${sonarProbeX-1.4} 8.2Z`} fill="#ff6658" stroke="#fff0d0" strokeWidth=".35"/>
                <circle cx={sonarProbeX} cy="4.8" r=".65" fill="#fff5d5"/>
                <path d={`M${sonarProbeX} ${sonarProbeY-2} q-2 1 -1 3 q1 1 2 0 q1 -1 0 -2`} fill="none" stroke="#fff0c2" strokeWidth="1.1"/>
                <ellipse cx={sonarProbeX} cy={sonarProbeY} rx="2.1" ry="1.4" fill="#f6a64b" stroke="#fff0bd" strokeWidth=".65"/>
                <circle cx={sonarProbeX} cy={sonarProbeY} r=".55" fill="#fff5d5"/>
                <rect x={Math.min(82,Math.max(2,sonarProbeX-12))} y={Math.max(12,sonarProbeY-7)} width="22" height="4.5" rx=".9" fill="#071925" opacity=".94" stroke="#f5c47c" strokeOpacity=".75" strokeWidth=".35"/>
                <text x={Math.min(93,Math.max(13,sonarProbeX-1))} y={Math.max(15.2,sonarProbeY-3.8)} textAnchor="middle" fontSize="2.9" fontWeight="bold" fill="#ffe2a3">НАЖИВКА {sonarHookDepthM.toFixed(2)}м</text>
              </g>
              <path d={sonarBottomAreaD} fill="url(#sonarBottomCopper)" opacity=".94"/>
              <path d={sonarBottomLineD} fill="none" stroke="#f7a34b" strokeWidth="5" opacity=".72" filter="url(#sonarSoftGlow)"/>
              <path d={sonarBottomLineD} fill="none" stroke="#ffe6a1" strokeWidth="1.7"/>
              <line x1="106" y1={sonarWaterTopY} x2="106" y2={sonarWaterFloorY} stroke="#c6fff5" strokeOpacity=".72" strokeWidth=".55"/>
              {sonarDepthTicks.map((tick,index)=><line key={`sonar-depth-tick-${index}`} x1="103" y1={tick.y} x2="106" y2={tick.y} stroke="#d9fff8" strokeWidth=".7"/>)}
              <rect x="0" y="77.5" width="120" height="2.5" fill="#071522" opacity=".98"/>
              <text x="3" y="79.5" fontSize="2.5" fontWeight="bold" fill="#ffe3a0">ДНО · {sonarWaterSpot.bottomLabel.slice(0,15).toUpperCase()}</text>
            </svg>
          )}
        />
      ) : (
        <button type="button" onClick={() => setShowSonar(true)} aria-label="Увімкнути ехолот" className="pointer-events-auto fixed left-2 top-2 z-[60] flex h-7 w-7 items-center justify-center rounded-lg border border-slate-400/40 bg-[#101820]/85 text-slate-300 shadow backdrop-blur-sm"><Radar className="h-4 w-4"/></button>
      )}
      {/* CENTER STATUS, FIGHTING, SNAGGED & LANDING NET GAUGES */}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 sm:bottom-24 z-20 flex flex-col items-center gap-2.5 px-4">
        {phase === 'CHARGING' && (
          <div className="w-64 panel-field rounded-xl p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Сила закиду</span>
              <span className="font-mono-num text-amber-300">
                {Math.round(chargeRatio * 100)}% · ~{(getWaterDistBoundsForYaw(location, aimYaw, maxCastM).minDistM + chargeRatio * (getWaterDistBoundsForYaw(location, aimYaw, maxCastM).maxDistM - getWaterDistBoundsForYaw(location, aimYaw, maxCastM).minDistM)).toFixed(1)} м
              </span>
            </div>
            <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
                style={{ width: `${chargeRatio * 100}%` }}
              />
            </div>
          </div>
        )}

        {phase === 'SNAGGED' && (
          <div className="w-88 max-w-[94vw] panel-field border-rose-400/50 rounded-xl p-3.5 space-y-2.5 pointer-events-auto">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                ЗАЧЕП ЗА КОРЧ / КАМІНЬ!
              </span>
              <span className="font-mono-num text-amber-300">{snagProgress}%</span>
            </div>
            <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-amber-400 transition-all"
                style={{ width: `${snagProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Натяг: {Math.round(tensionRatio * 100)}%</span>
              <span>Не перевантажте вище 98%!</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSnagJerk}
                className="btn-tactile btn-primary-amber flex-1 min-h-[42px] rounded-lg text-xs font-bold cursor-pointer"
              >
                Смикнути / Відчепити [Space]
              </button>
              <button
                type="button"
                onClick={handleCutSnagLine}
                className="btn-tactile min-h-[42px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-950/70 border border-rose-400/45 text-rose-200 text-xs font-semibold cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                Обрізати жилку
              </button>
            </div>
          </div>
        )}

        {statusMsg !== 'Торкніться будь-де на водоймі для закиду або утримуйте [ЗАКИНУТИ]' && (
          <div aria-live="polite" className="pointer-events-auto mx-auto max-w-[min(92vw,390px)] rounded-lg border border-emerald-200/30 bg-[#04100c]/85 px-3 py-1.5 text-center text-[10px] font-semibold leading-snug text-slate-100 shadow-lg backdrop-blur-sm">
            {statusMsg}
          </div>
        )}
      </div>

      {/* COMPACT RIGHT-SIDE FISHING TENSION METER */}
      {((phase === 'WAITING' && (rigStats.isSpinningMode || rigStats.isBottomMode)) || (phase === 'NIBBLE' || phase === 'BITE') && rigStats.isBottomMode || phase === 'FIGHTING') && (
        <div
          className="pointer-events-none fixed right-2 sm:right-3 top-1/2 -translate-y-1/2 z-30 rounded-xl border border-cyan-300/20 bg-[#06131b]/90 px-1.5 py-2 shadow-lg backdrop-blur-sm flex items-stretch gap-2"
          aria-label={`Відстань до приманки або риби ${fishDistM.toFixed(1)} метрів. Натяг волосіні ${Math.round(tensionRatio * 100)} відсотків`}
        >
          <div className="flex flex-col items-center gap-1">
            <span className="text-[7px] font-bold uppercase tracking-wider text-cyan-200 [writing-mode:vertical-rl] rotate-180">{phase === 'WAITING' ? (rigStats.isBottomMode ? 'Закид' : 'Приманка') : phase === 'FIGHTING' ? 'До берега' : 'Закид'}</span>
            <span className="font-mono-num text-[11px] font-black text-white">{fishDistM.toFixed(1)} м</span>
            <div className="relative h-32 w-3 rounded-full border border-cyan-200/25 bg-slate-950/90 overflow-hidden">
              <div className="absolute inset-x-0 bottom-0 h-px bg-emerald-300/70" />
              <div className="absolute left-0 right-0 h-1 rounded-full bg-amber-300 shadow-[0_0_8px_#fbbf24] transition-[bottom] duration-100" style={{ bottom: `${Math.max(0, Math.min(100, (fishDistM / Math.max(1, maxCastM)) * 100))}%` }} />
              <div className="absolute inset-x-0 top-1/4 border-t border-white/15" />
              <div className="absolute inset-x-0 top-1/2 border-t border-white/15" />
              <div className="absolute inset-x-0 top-3/4 border-t border-white/15" />
            </div>
            <span className="text-[7px] text-slate-400">БЕРЕГ</span>
          </div>
          <div className="w-px bg-white/10" />
          <div className="flex flex-col items-center gap-1">
            <span className="text-[7px] font-bold uppercase tracking-wider text-slate-300 [writing-mode:vertical-rl] rotate-180">Натяг</span>
            <div className="relative h-32 w-2.5 rounded-full bg-slate-950/90 border border-white/20 overflow-hidden flex items-end">
              <div
                className={`w-full transition-all duration-75 ${
                  tensionRatio > 0.85
                    ? 'bg-rose-500'
                    : tensionRatio > 0.55
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
                style={{ height: `${Math.min(100, tensionRatio * 100)}%` }}
              />
              <div className="absolute inset-x-0 top-[15%] border-t border-white/45" />
              <div className="absolute inset-x-0 top-[45%] border-t border-white/35" />
              <div className="absolute inset-x-0 top-[70%] border-t border-white/35" />
            </div>
            <span className={`font-mono-num text-[10px] font-bold ${
              tensionRatio > 0.85
                ? 'text-rose-400'
                : tensionRatio > 0.55
                  ? 'text-amber-300'
                  : 'text-emerald-300'
            }`}>{Math.round(tensionRatio * 100)}%</span>
          </div>
        </div>
      )}

      {/* SIMPLE DIRECT FISHING CONTROLS — no separate control window */}
      <div className="fixed bottom-3 inset-x-0 z-30 flex items-end justify-center gap-2 px-3 pointer-events-none">

        {phase === 'FIGHTING' && (
          <div className="pointer-events-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDragLevel((d) => Math.max(1, d - 1))}
              className="btn-tactile btn-field min-w-[38px] min-h-[44px] rounded-lg text-base font-bold"
              aria-label="Послабити фрикціон"
            >−</button>
            <div className="min-w-[54px] text-center">
              <span className="block text-[9px] text-slate-400">ФРИКЦІОН</span>
              <span className="block font-mono-num text-sm font-bold text-amber-300">{dragLevel}/10</span>
            </div>
            <button
              type="button"
              onClick={() => setDragLevel((d) => Math.min(10, d + 1))}
              className="btn-tactile btn-field min-w-[38px] min-h-[44px] rounded-lg text-base font-bold"
              aria-label="Затягнути фрикціон"
            >+</button>
          </div>
        )}

        {phase === 'IDLE' && (
          <div className="pointer-events-none rounded-lg border border-white/20 bg-[#07110d]/75 px-3 py-2 text-[10px] font-semibold text-slate-100 shadow-lg backdrop-blur-sm">
            Торкніться води й утримуйте палець для закиду
          </div>
        )}
        {phase === 'WAITING' && rigStats.isSpinningMode && (
          <div className="pointer-events-none rounded-lg border border-cyan-200/25 bg-[#06131b]/75 px-3 py-2 text-[10px] font-semibold text-cyan-100 shadow-lg backdrop-blur-sm">
            Утримуйте палець на екрані — проводка приманки
          </div>
        )}
        {phase === 'WAITING' && rigStats.isBottomMode && (
          <div className="pointer-events-none rounded-lg border border-amber-200/25 bg-[#171208]/75 px-3 py-2 text-[10px] font-semibold text-amber-100 shadow-lg backdrop-blur-sm">
            Фідер на дні · закид {activeCastSpot.distM.toFixed(1)} м · очікуйте клювання
          </div>
        )}
        {phase === 'BITE' && (
          <div className="pointer-events-none rounded-lg border border-rose-300/40 bg-rose-950/80 px-4 py-2 text-xs font-bold text-rose-100 shadow-lg">
            ДЗВІНОК! КЛЮЄ — торкніться, щоб підсікти
          </div>
        )}
        {phase === 'FIGHTING' && (
          <div className="pointer-events-none rounded-lg border border-emerald-300/30 bg-emerald-950/75 px-3 py-2 text-[10px] font-semibold text-emerald-100 shadow-lg">
            Утримуйте палець на екрані, щоб тягнути рибу
          </div>
        )}
      </div>

      {/* TOUCH BAIT DRAWER MODAL */}
      {showBaitDrawer && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-3 sm:p-5 bg-[#040706]/82"
          onClick={() => setShowBaitDrawer(false)}
        >
          <div
            className="w-full max-w-2xl panel-window rounded-2xl p-4 sm:p-5 space-y-3.5 max-h-[84vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-100">
                  Вибір наживки або штучної приманки
                </h3>
                <p className="dp-explanatory-copy text-xs text-slate-400">
                  Доступно {BAITS.length} видів наживок і воблерів · Торкніться картки для встановлення
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBaitDrawer(false)}
                className="btn-tactile btn-field min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg cursor-pointer"
                aria-label="Закрити вибір наживки"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-nowrap gap-1.5 overflow-x-auto custom-scroll pb-1">
              {(
                [
                  { id: 'all', label: 'Усі' },
                  { id: 'natural', label: 'Живі' },
                  { id: 'plant', label: 'Рослинні' },
                  { id: 'lure', label: 'Штучні приманки' },
                  { id: 'anomaly', label: 'Аномальні' },
                ] as { id: BaitFilterTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBaitFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                    baitFilter === tab.id
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-[#08100c] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredBaits.map((b) => {
                const qty = gameState.baitInventory[b.id] ?? 0;
                const available = qty > 0;
                const active = bait.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={!available}
                    onClick={() => {
                      onSelectBait(b.id);
                      setShowBaitDrawer(false);
                    }}
                    className={`btn-tactile min-h-[64px] text-left p-3.5 rounded-xl border flex flex-col justify-between gap-1.5 ${
                      active
                        ? 'bg-amber-950/55 border-amber-400/70 text-slate-100 cursor-pointer'
                        : available
                          ? 'bg-[#09120e] border-white/12 hover:border-emerald-400/40 text-slate-200 cursor-pointer'
                          : 'bg-[#050806] border-white/5 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <CatalogPhoto query={`fishing bait ${b.name}`} fallbackQueries={['fishing bait', 'fishing lure']} alt={b.name} className="w-full h-20 rounded-lg" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-semibold truncate">{b.name}</span>
                      <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0">
                        {b.category === 'lure' ? (qty > 0 ? `${qty} (багатор.)` : '0') : `${qty} шт.`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Кльов ×{b.biteSpeedBonus}</span>
                      <span className="text-emerald-300">
                        +{Math.round(b.mutantBonus * 100)}% мутанти
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* QUICK RIGGING DRAWER (МОНТАЖ СНАСТІ) */}
      {showRigDrawer && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-3 sm:p-5 bg-[#040706]/85"
          onClick={() => setShowRigDrawer(false)}
        >
          <div
            className="w-full max-w-3xl panel-window rounded-2xl p-4 sm:p-5 space-y-3.5 max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-100">
                  Екіпіровка рибалки та монтаж снасті
                </h3>
                <p className="dp-explanatory-copy text-xs text-slate-400">
                  Макс. закид {maxCastM.toFixed(0)} м · Ліміт навантаження{' '}
                  {rigStats.maxGearLoadKg.toFixed(1)} кг · Множник кльову ×
                  {rigStats.biteSpeedMult.toFixed(2)}
                  {phase !== 'IDLE' ? ' · Перевстановлення доступне після вимотування' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRigDrawer(false)}
                className="btn-tactile btn-field min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg cursor-pointer"
                aria-label="Закрити монтаж"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-nowrap gap-1.5 overflow-x-auto custom-scroll pb-1">
              {(
                [
                  { id: 'rod', label: 'Вудка', icon: rod.type === 'spinning' ? '11_spinning_rod.webp' : rod.type === 'feeder' ? '13_feeder_rod.webp' : '12_float_rod.webp' },
                  { id: 'reel', label: 'Котушка', icon: '18_tackle.webp' },
                  { id: 'line', label: 'Волосінь', icon: '15_fishing_line.webp' },
                  ...(rod.type === 'float' && !rigStats.isSpinningMode ? [{ id: 'float' as RigTab, label: 'Поплавок', icon: '12_float_rod.webp' }] : []),
                  ...(rod.type === 'feeder' && !rigStats.isSpinningMode ? [{ id: 'rigs' as RigTab, label: 'Годівниця', icon: '13_feeder_rod.webp' }] : []),
                  ...(rod.type === 'float' && !rigStats.isSpinningMode ? [{ id: 'hook' as RigTab, label: 'Гачок', icon: '18_tackle.webp' }, { id: 'sinker' as RigTab, label: 'Грузило', icon: '18_tackle.webp' }] : []),
                  { id: 'flavor_acc', label: 'Ароматизатор', icon: '16_bait.webp' },
                  { id: 'bait', label: 'Наживка / приманка', icon: '16_bait.webp' },
                  ...(rod.type !== 'spinning' && !rigStats.isSpinningMode ? [{ id: 'groundbait' as RigTab, label: 'Прикормка', icon: '17_groundbait.webp' }] : []),
                ] as { id: RigTab; label: string; icon: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => { setRigTab(tab.id); if (tab.id === 'bait') setBaitFilter('all'); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                    rigTab === tab.id
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-[#08100c] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5"><img src={`${import.meta.env.BASE_URL}icons/game/${tab.icon}`} alt="" aria-hidden="true" className="h-5 w-5 rounded object-cover" loading="lazy" />{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll space-y-2.5 pr-1">
              {rigTab === 'bait' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Усі' },
                        { id: 'natural', label: 'Живі' },
                        { id: 'plant', label: 'Рослинні' },
                        { id: 'lure', label: 'Штучні' },
                        { id: 'anomaly', label: 'Аномальні' },
                      ] as { id: BaitFilterTab; label: string }[]
                    ).map((tab) => (
                      <button key={tab.id} type="button" onClick={() => setBaitFilter(tab.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${baitFilter === tab.id ? 'border-amber-400/60 bg-amber-500/20 text-amber-200' : 'border-white/10 bg-[#08100c] text-slate-400'}`}>
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <p className="dp-explanatory-copy text-xs text-slate-400">Обрана наживка встановлюється на гачок. Витрата відбувається під час закиду; штучні приманки багаторазові.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredBaits.map((item) => {
                      const qty = gameState.baitInventory[item.id] ?? 0;
                      const active = bait.id === item.id;
                      return (
                        <button key={item.id} type="button" disabled={phase !== 'IDLE' || qty <= 0}
                          onClick={() => onSelectBait(item.id)}
                          className={`rounded-xl border p-3 text-left disabled:opacity-40 ${active ? 'border-amber-400/70 bg-amber-950/50' : 'border-white/10 bg-[#09120e]'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-100">{item.name}</span>
                            <span className="text-xs font-mono-num text-amber-300">{item.category === 'lure' ? (qty > 0 ? `${qty} · багаторазова` : '0') : `${qty} шт.`}</span>
                          </div>
                          <div className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{item.description}</div>
                          <div className="mt-1 text-[11px] text-emerald-300">Кльов ×{item.biteSpeedBonus} · бонус мутантів +{Math.round(item.mutantBonus * 100)}%</div>
                          {active && <div className="mt-2 text-[10px] font-bold uppercase tracking-wide text-amber-300">Встановлено на снасть</div>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {rigTab === 'groundbait' && rod.type !== 'spinning' && !rigStats.isSpinningMode && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/20 p-3">
                    <div className="text-xs font-bold text-emerald-300">Закормлена точка</div>
                    {activeGbDef && activeGb
                      ? <div className="mt-1 text-sm text-slate-100">{activeGbDef.name} · залишилось {activeGb.castsLeft} закидів</div>
                      : <div className="mt-1 text-xs text-slate-400">На цій локації точка ще не закормлена.</div>}
                    <p className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">Прикормка діє на поточній водоймі протягом п’яти закидів. Повторний закорм замінює попередній.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {GROUNDBAITS.map((item) => {
                      const qty = gameState.groundbaitInventory[item.id] ?? 0;
                      const active = activeGb?.groundbaitId === item.id;
                      return (
                        <button key={item.id} type="button" disabled={phase !== 'IDLE' || qty <= 0}
                          onClick={() => { onThrowGroundbait(item.id); setShowRigDrawer(false); }}
                          className={`rounded-xl border p-3 text-left disabled:opacity-40 ${active ? 'border-emerald-400/60 bg-emerald-950/40' : 'border-white/10 bg-[#09120e]'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-100">{item.name}</span>
                            <span className="text-xs font-mono-num text-amber-300">{qty} пач.</span>
                          </div>
                          <div className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{item.description}</div>
                          <div className="dp-explanatory-copy mt-1 text-[11px] text-emerald-300">{item.targetNote} · ефект ×{item.biteRateBoost.toFixed(2)}</div>
                          {active && <div className="mt-2 text-[10px] font-bold uppercase tracking-wide text-emerald-300">Активна на цій точці</div>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {rigTab === 'rod' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {RODS.filter((r) => gameState.ownedRodIds.includes(r.id)).map((item) => {
                    const active = item.id === rod.id;
                    const dur = Math.round(gameState.itemDurability[item.id] ?? 100);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={phase !== 'IDLE'}
                        onClick={() => onSelectRod(item.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/70'
                            : 'bg-[#09120e] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-100">
                          <span>{item.name}</span>
                          <span className={dur <= 20 ? 'text-rose-400' : 'text-emerald-300'}>
                            {dur}%
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {item.typeLabel} · довжина {item.lengthM} м · тест {item.testRangeLabel} · до {item.maxLoadKg} кг · закид +{item.castBonusM} м
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'reel' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {REELS.filter((r) => gameState.ownedReelIds.includes(r.id)).map((item) => {
                    const active = item.id === reel.id;
                    const dur = Math.round(gameState.itemDurability[item.id] ?? 100);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={phase !== 'IDLE'}
                        onClick={() => onSelectReel(item.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/70'
                            : 'bg-[#09120e] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-100">
                          <span>{item.name}</span>
                          <span className="text-emerald-300">{dur}%</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Фрикціон {item.dragPowerKg} кг · Тяга ×{item.retrieveSpeed} · {item.gearRatio}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'line' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LINES.filter((l) => gameState.ownedLineIds.includes(l.id)).map((item) => {
                    const active = item.id === line.id;
                    const dur = Math.round(gameState.itemDurability[item.id] ?? 100);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={phase !== 'IDLE'}
                        onClick={() => onSelectLine(item.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/70'
                            : 'bg-[#09120e] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-100">
                          <span>{item.name}</span>
                          <span className="text-emerald-300">{dur}%</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {item.thicknessMm} мм · до {item.maxTensionKg} кг · {item.lengthM} м
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'hook' && rod.type === 'float' && !rigStats.isSpinningMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {HOOKS.filter((item) => gameState.ownedHookIds.includes(item.id)).map((item) => {
                    const active = gameState.equippedHookId === item.id;
                    return <button key={item.id} type="button" disabled={phase !== 'IDLE'} onClick={() => onSelectHook(item.id)} className={active ? 'rounded-xl border border-emerald-400/60 bg-emerald-950/40 p-3 text-left text-xs text-emerald-200 disabled:opacity-50' : 'rounded-xl border border-white/10 bg-[#09120e] p-3 text-left text-xs text-slate-200 disabled:opacity-50'}>
                      <span className="block font-bold">{item.name}</span><span className="mt-1 block text-[10px]">{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                    </button>;
                  })}
                </div>
              )}

              {rigTab === 'sinker' && rod.type === 'float' && !rigStats.isSpinningMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SINKERS.filter((item) => gameState.ownedSinkerIds.includes(item.id)).map((item) => {
                    const active = gameState.equippedSinkerId === item.id;
                    return <button key={item.id} type="button" disabled={phase !== 'IDLE'} onClick={() => onSelectSinker(item.id)} className={active ? 'rounded-xl border border-emerald-400/60 bg-emerald-950/40 p-3 text-left text-xs text-emerald-200 disabled:opacity-50' : 'rounded-xl border border-white/10 bg-[#09120e] p-3 text-left text-xs text-slate-200 disabled:opacity-50'}>
                      <span className="block font-bold">{item.name}</span><span className="mt-1 block text-[10px]">{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                    </button>;
                  })}
                </div>
              )}

              {rigTab === 'float' && rod.type === 'float' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FLOATS.filter((f) => gameState.ownedFloatIds.includes(f.id)).map((item) => {
                    const active = item.id === floatDef.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={phase !== 'IDLE'}
                        onClick={() => onSelectFloat(item.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-amber-950/50 border-amber-400/70'
                            : 'bg-[#09120e] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-100">
                          <span className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full inline-block border border-white/40"
                              style={{ backgroundColor: item.tipHex }}
                            />
                            {item.name}
                          </span>
                          <span className="text-[10px] font-bold text-amber-300">{active ? 'ВСТАНОВЛЕНО' : 'ВСТАНОВИТИ'}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Чутливість +{Math.round(item.biteSensitivityBonus * 100)}%
                          {item.nightGlow ? ' · Світлячок' : ''}
                          {item.electronic ? ' · Електронний LED' : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'rigs' && rod.type === 'feeder' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300">Годівниця</h4>
                  {FEEDERS.filter((f) => ['feeder_spring', 'feeder_mesh'].includes(f.id) && gameState.ownedFeederIds.includes(f.id)).map((item) => {
                    const active = item.id === feederDef.id;
                    return (
                      <button key={item.id} type="button" disabled={phase !== 'IDLE'} onClick={() => onSelectFeeder(item.id)}
                        className={`w-full text-left p-3 rounded-xl border cursor-pointer disabled:opacity-60 ${active ? 'bg-amber-950/50 border-amber-400/70' : 'bg-[#09120e] border-white/10 hover:border-white/25'}`}>
                        <div className="text-xs font-bold text-slate-100">{item.name}</div>
                        <div className="dp-explanatory-copy mt-1 text-[11px] text-slate-400">{item.description}</div>
                        <div className="mt-2 text-[10px] font-semibold text-emerald-300">Готова оснастка: гачок і грузило вже входять у комплект.</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {rigTab === 'flavor_acc' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-300 mb-2">
                      Ароматизатор для наживки
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {FLAVORINGS.map((fl) => {
                        const qty =
                          fl.id === 'flav_none'
                            ? 999
                            : gameState.flavoringInventory[fl.id] ?? 0;
                        const active = fl.id === flavoringDef.id;
                        return (
                          <button
                            key={fl.id}
                            type="button"
                            disabled={phase !== 'IDLE' || (fl.id !== 'flav_none' && qty <= 0)}
                            onClick={() => onSelectFlavoring(fl.id)}
                            className={`text-left p-2.5 rounded-xl border cursor-pointer disabled:opacity-45 ${
                              active
                                ? 'bg-amber-950/50 border-amber-400/70'
                                : 'bg-[#09120e] border-white/10 hover:border-white/25'
                            }`}
                          >
                            <CatalogPhoto query={`fishing bait flavor ${fl.name}`} fallbackQueries={['fishing bait flavor', 'fishing additive']} alt={fl.name} className="w-full h-14 rounded-lg mb-2" />
                            <div className="flex justify-between text-xs font-bold text-slate-100">
                              <span>{fl.name}</span>
                              {fl.id !== 'flav_none' && (
                                <span className="text-amber-300">{qty} доз</span>
                              )}
                            </div>
                            <div className="dp-explanatory-copy text-[11px] text-slate-400">{fl.targetNote}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}


            </div>
          </div>
        </div>
      )}

      {/* KEEPNET POPOVER */}
      {showKeepnet && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#040706]/85"
          onClick={() => setShowKeepnet(false)}
        >
          <div
            className="w-full max-w-lg panel-window rounded-2xl p-5 space-y-4 max-h-[82vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-100">
                  Садок ({keepnetWeight.toFixed(1)} / {keepnetCap} кг)
                </h3>
                <p className="dp-explanatory-copy text-xs text-slate-400">
                  Продайте улов Тарасу Гнатовичу в Бункері «Щит-04»
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKeepnet(false)}
                className="btn-tactile btn-field min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Закрити
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scroll space-y-2">
              {gameState.keepnet.length === 0 ? (
                <p className="dp-explanatory-copy text-xs text-slate-400 py-8 text-center">Садок порожній.</p>
              ) : (
                gameState.keepnet.map((f) => {
                  const sp = FISH_MAP[f.speciesId];
                  return (
                    <div
                      key={f.uid}
                      className="flex items-center justify-between gap-3 bg-[#070d0a] border border-white/10 rounded-xl p-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {sp && (
                          <div className="w-14 h-9 rounded border border-white/10 overflow-hidden shrink-0">
                            <FishIllustration species={sp} className="w-full h-full" />
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-slate-100">
                            {sp?.name ?? f.speciesId}{' '}
                            {f.isTrophy ? '· Трофей' : f.isMutant ? '· Мутант' : ''}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-num">
                            {f.weightKg} кг · {f.lengthCm} см
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num font-semibold text-amber-300">
                        ~₴ {f.value}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* CATCH FISH TROPHY MODAL */}
      {phase === 'CAUGHT' && caughtResult && caughtSpecies && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040706]/86">
          <div className="w-full max-w-md panel-window rounded-2xl p-6 space-y-4 text-center max-h-[92vh] overflow-y-auto custom-scroll">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-emerald-300">
                {caughtResult.isMutant
                  ? 'Аномальний мутант Полісся'
                  : caughtResult.isTrophy
                    ? 'Рекордний трофей!'
                    : 'Вдалий вилов'}
              </span>
              <span className="px-2 py-0.5 rounded bg-white/10 text-slate-300 text-[10px]">
                {FAUNA_KIND_LABEL[caughtSpecies.faunaKind ?? (caughtSpecies.isMutant ? 'mutant' : 'fish')]}
              </span>
            </div>

            <div className="w-64 h-40 mx-auto bg-[#060a08] border border-white/15 rounded-xl overflow-hidden shadow-lg">
              <FishIllustration species={caughtSpecies} className="w-full h-full" />
            </div>

            <div>
              <h3 className="font-display text-2xl font-bold text-slate-100">
                {caughtSpecies.name}
              </h3>
              <p className="dp-explanatory-copy text-xs text-slate-400 italic">{caughtSpecies.latinName}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs bg-[#070c09] border border-white/10 rounded p-3">
              <div>
                <span className="text-slate-400 block">Вага</span>
                <span className="font-mono-num font-semibold text-slate-100">
                  {caughtResult.weightKg} кг
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Довжина</span>
                <span className="font-mono-num font-semibold text-slate-100">
                  {caughtResult.lengthCm} см
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Ціна</span>
                <span className="font-mono-num font-semibold text-amber-300">
                  ₴ {caughtResult.value}
                </span>
              </div>
            </div>

            <p className="dp-explanatory-copy text-xs text-slate-300 leading-relaxed">{caughtSpecies.description}</p>
            {caughtSpecies.uniqueTrait && (
              <p className="dp-explanatory-copy text-[11px] text-amber-300/90">
                Особливість: {caughtSpecies.uniqueTrait}
              </p>
            )}
            {caughtSpecies.anomalyNote && (
              <p className="dp-explanatory-copy text-xs text-cyan-300 leading-relaxed">{caughtSpecies.anomalyNote}</p>
            )}

            {!canFitInKeepnet && (
              <p className="dp-explanatory-copy text-xs text-rose-300 font-medium">
                Садок заповнений ({keepnetWeight.toFixed(1)}/{keepnetCap} кг)! Можна лише відпустити за досвід або продати улов у Бункері.
              </p>
            )}

            <div className="flex gap-3 pt-2">
              {canFitInKeepnet && (
                <button
                  type="button"
                  onClick={() => {
                    onCatchFish(caughtResult, false);
                    setCaughtResult(null);
                    setPhase('IDLE');
                    setStatusMsg('Улов покладено в садок. Готові до нового закидання!');
                  }}
                  className="btn-tactile btn-primary-amber flex-1 min-h-[48px] inline-flex items-center justify-center gap-1.5 py-2.5 font-bold text-sm rounded-xl cursor-pointer"
                >
                  <Package className="w-4 h-4" />
                  У садок
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onCatchFish(caughtResult, true);
                  setCaughtResult(null);
                  setPhase('IDLE');
                  setStatusMsg('Улов відпущено назад у воду (+досвід).');
                }}
                className="btn-tactile btn-field flex-1 min-h-[48px] inline-flex items-center justify-center gap-1.5 py-2.5 font-semibold text-sm rounded-xl cursor-pointer"
              >
                <Droplets className="w-4 h-4 text-teal-300" />
                Відпустити (+XP)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOUND ITEM / ARTIFACT MODAL */}
      {phase === 'CAUGHT' && caughtLoot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040706]/86">
          <div className="w-full max-w-md panel-window rounded-2xl p-6 space-y-4 text-center">
            <div className="text-xs font-semibold text-amber-300">
              {caughtLoot.def.category === 'artifact'
                ? 'Рідкісний аномальний артефакт!'
                : caughtLoot.def.category === 'consumable'
                  ? 'Корисна польова знахідка!'
                  : 'Донна знахідка з водойми'}
            </div>

            <div className="w-44 h-28 mx-auto bg-[#060a08] border border-white/10 rounded-xl p-3 flex items-center justify-center">
              <ItemIllustration item={caughtLoot.def} className="w-28 h-20" />
            </div>

            <div>
              <h3 className="font-display text-2xl font-bold text-slate-100">
                {caughtLoot.def.name}
              </h3>
              {caughtLoot.def.effectLabel && (
                <p className="dp-explanatory-copy text-xs text-emerald-300 mt-1">{caughtLoot.def.effectLabel}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-[#070c09] border border-white/10 rounded-xl p-3">
              <div>
                <span className="text-slate-400 block">Вага</span>
                <span className="font-mono-num font-semibold text-slate-100">
                  {caughtLoot.def.weightKg} кг
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Цінність</span>
                <span className="font-mono-num font-semibold text-amber-300">
                  ₴ {caughtLoot.def.sellValue}
                </span>
              </div>
            </div>

            <p className="dp-explanatory-copy text-xs text-slate-300 leading-relaxed">{caughtLoot.def.description}</p>

            <button
              type="button"
              onClick={() => {
                onFindLoot(caughtLoot.def, caughtLoot.entry);
                setCaughtLoot(null);
                setPhase('IDLE');
                setStatusMsg('Предмет додано до вашого рюкзака!');
              }}
              className="btn-tactile btn-primary-amber w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-2.5 font-bold text-sm rounded-xl cursor-pointer"
            >
              <Package className="w-4 h-4" />
              Забрати у рюкзак
            </button>
          </div>
        </div>
      )}

      {/* Slim touch-first depth control: no card, no editor panel, pointer capture works on mobile. */}
      {showSonar && !rigStats.isSpinningMode && createPortal(
        <div
          role="slider"
          aria-label="Глибина поплавка та наживки"
          aria-valuemin={0.05}
          aria-valuemax={sonarDepthControlMax}
          aria-valuenow={sonarDepthControlValue}
          aria-valuetext={`${sonarDepthControlValue.toFixed(2)} метра`}
          aria-disabled={rigStats.isBottomMode}
          tabIndex={rigStats.isBottomMode ? -1 : 0}
          onPointerDown={(event) => {
            if (rigStats.isBottomMode) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            updateSonarDepthFromPointer(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) updateSonarDepthFromPointer(event);
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onKeyDown={(event) => {
            if (rigStats.isBottomMode) return;
            if (event.key === "ArrowDown" || event.key === "ArrowRight") {
              event.preventDefault();
              handleChangeFishingDepth(sonarDepthControlValue + 0.05);
            } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
              event.preventDefault();
              handleChangeFishingDepth(sonarDepthControlValue - 0.05);
            } else if (event.key === "Home") {
              event.preventDefault();
              handleChangeFishingDepth(0.05);
            } else if (event.key === "End") {
              event.preventDefault();
              handleChangeFishingDepth(sonarDepthControlMax);
            }
          }}
          className={`pointer-events-auto fixed right-0 top-1/2 z-[180] flex h-28 w-16 -translate-y-1/2 items-center justify-start ${rigStats.isBottomMode ? "opacity-35" : "cursor-ns-resize"}`}
          style={{ touchAction: "none", userSelect: "none" }}
        >
          <span className="absolute left-[14px] h-full w-[3px] rounded-full bg-white/45 shadow-[0_0_4px_rgba(0,0,0,.8)]" />
          <span className="dp-readable-portal-label pointer-events-none absolute left-[27px] z-10 whitespace-nowrap rounded bg-[#071925]/95 px-1 py-0.5 text-[10px] font-bold leading-none text-white shadow-[0_1px_4px_rgba(0,0,0,.9)]">
            {sonarDepthControlValue.toFixed(2)} м
          </span>
          <span
            className="absolute left-[14px] h-3 w-3 rounded-full border border-white bg-amber-400 shadow-[0_0_5px_rgba(0,0,0,.9)]"
            style={{ top: `${sonarDepthControlPercent}%`, transform: "translate(-50%, -50%)" }}
          />
        </div>,
        document.body
      )}
        </div>
  );
}
