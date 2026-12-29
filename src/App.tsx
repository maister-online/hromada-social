import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Coins, Gem, MessageCircle, UserRound, Volume2, VolumeX } from 'lucide-react';
const BunkerView = lazy(() => import('./components/BunkerView').then((m) => ({ default: m.BunkerView })));
const DetectorBunkerView = lazy(() => import('./components/DetectorBunkerView').then((m) => ({ default: m.DetectorBunkerView })));
const FishingView = lazy(() => import('./components/FishingView').then((m) => ({ default: m.FishingView })));
const ForgottenChapel2DView = lazy(() => import('./components/ForgottenChapel2DView').then((m) => ({ default: m.ForgottenChapel2DView })));
const InventoryModal = lazy(() => import('./components/InventoryModal').then((m) => ({ default: m.InventoryModal })));
const JournalModal = lazy(() => import('./components/JournalModal').then((m) => ({ default: m.JournalModal })));
const PolissiaMapView = lazy(() => import('./components/PolissiaMapView').then((m) => ({ default: m.PolissiaMapView })));
const QuestsModal = lazy(() => import('./components/QuestsModal').then((m) => ({ default: m.QuestsModal })));
const TitleScreen = lazy(() => import('./components/TitleScreen').then((m) => ({ default: m.TitleScreen })));
const HomeView = lazy(() => import('./components/HomeView').then((m) => ({ default: m.HomeView })));
const CityView = lazy(() => import('./components/CityView').then((m) => ({ default: m.CityView })));
const AmberBanykyView = lazy(() => import('./components/AmberBanykyView').then((m) => ({ default: m.AmberBanykyView })));
const BlazhoveWaterEditor = lazy(() => import('./components/BlazhoveWaterEditor'));
import { ChapelDiscoveryModal } from './components/ChapelDiscoveryModal';
const PlayerProfileModal = lazy(() => import('./online/PlayerProfileModal').then((m) => ({ default: m.PlayerProfileModal })));
const CityChat = lazy(() => import('./online/CityChat').then((m) => ({ default: m.CityChat })));
import { WindowSystem } from './online/WindowSystem';
import { FLOODED_SQUARE_WATER_POLY_UV } from './game/waterBounds';
import { audioEngine } from './game/audio';
import { getPawnshopOfferPrice } from './game/pawnshopPricing';
import { useOnlineGame } from './online/OnlineGame';
import {
  ACCESSORIES,
  BAITS,
  BAIT_MAP,
  BOTTOM_RIGS,
  FEEDERS,
  FISH_MAP,
  FISH_SPECIES,
  FLAVORINGS,
  FLAVORING_MAP,
  FLOATS,
  GEAR_ITEMS,
  GEAR_MAP,
  GROUNDBAITS,
  HOOKS,
  KEEPNET_UPGRADES,
  LINES,
  LOCATIONS,
  LOOT_MAP,
  LOOT_ITEMS,
  MAP_IMAGE_URL,
  MARKET_BUNDLES,
  QUESTS,
  REELS,
  RODS,
  ROD_MAP,
  SINKERS,
  formatClock,
} from './game/data';
import { DETECTOR_UPGRADES } from './game/catalogDetector';
import {
  AmberPiece,
  CaughtFish,
  FishingJournalEntry,
  FoundLootEntry,
  LocationId,
  LootItemDef,
  SaveState,
  SavedTackleSet,
  ScreenMode,
  WeatherType,
} from './game/types';
import { getRestaurantDayKey, getRestaurantTasks, getRestaurantTaskMatches } from './game/restaurantTasks';
import { canProcessWildlifeCatch, getWildlifeBaitRecipe, getWildlifeBaitYield } from './game/wildlifeBaitProcessing';
import { AMBER_CURRENCY_UAH, AMBER_WORKSHOP_CAPACITY_G, consumeAmberBatch, getAmberBatchRawValueUah, getAmberCraftSpec, getAmberCraftDurationMs, getAmberFinishedBatchValueUah, getAmberRawValueUah } from './game/amberEconomy';

const SAVE_KEY = 'polissia_fishing_save_v1';
const getSaveKeys = (uid: string) => {
  const key = `${SAVE_KEY}_${uid}`;
  return { primary: key, backup: `${key}_backup`, meta: `${key}_meta`, backupMeta: `${key}_backup_meta`, conflict: `polissia_fishing_save_conflict_v1_${uid}` };
};

function rollChapelContainerContents(item: LootItemDef): { itemId: string; count: number }[] {
  const available = [...(item.containerContents ?? [])];
  if (!available.length) return [];
  const wanted = Math.min(available.length, 2 + Math.floor(Math.random() * 4));
  const contents: { itemId: string; count: number }[] = [];
  while (contents.length < wanted && available.length) {
    const index = Math.floor(Math.random() * available.length);
    const [itemId] = available.splice(index, 1);
    contents.push({ itemId, count: 1 + Math.floor(Math.random() * 3) });
  }
  return contents;
}

function persistLocalSave(snapshot: SaveState, cloudRevision: number, uid: string): void {
  const keys = getSaveKeys(uid);
  try {
    const current = localStorage.getItem(keys.primary);
    if (current) {
      try {
        const parsed = JSON.parse(current) as Partial<SaveState>;
        if (parsed && typeof parsed.equippedRodId === 'string') {
          localStorage.setItem(keys.backup, current);
          const currentMeta = localStorage.getItem(keys.meta);
          if (currentMeta) localStorage.setItem(keys.backupMeta, currentMeta);
          else localStorage.removeItem(keys.backupMeta);
        }
      } catch {
        // Never replace a known-good backup with a corrupted primary save.
      }
    }
    localStorage.setItem(keys.primary, JSON.stringify(snapshot));
    localStorage.setItem(keys.meta, JSON.stringify({ cloudRevision, savedAt: Date.now() }));
  } catch {
    // Keep the last valid save if browser storage is full or unavailable.
  }
}
type ConflictSaveRecord = { state: SaveState; detectedAt: number; cloudRevision: number; uid?: string };

function mergeFishByUid<T extends { uid: string }>(local: T[] = [], cloud: T[] = []): T[] {
  const merged = new Map<string, T>();
  for (const fish of cloud) merged.set(fish.uid, fish);
  for (const fish of local) merged.set(fish.uid, fish);
  return [...merged.values()];
}

function mergeRecoveredSave(local: SaveState, cloud: SaveState): SaveState {
  return {
    ...cloud,
    ...local,
    // An administrator-issued credit grant is authoritative in the cloud save.
    // Keep it when recovering an older local snapshot after the revision changes.
    credits: cloud.credits ?? local.credits,
    keepnet: mergeFishByUid(local.keepnet ?? [], cloud.keepnet ?? []),
    homeStoredFish: mergeFishByUid(local.homeStoredFish ?? [], cloud.homeStoredFish ?? []),
    homeTrophyFish: mergeFishByUid(local.homeTrophyFish ?? [], cloud.homeTrophyFish ?? []),
    pawnshopSoldLootUids: [...new Set([...(cloud.pawnshopSoldLootUids ?? []), ...(local.pawnshopSoldLootUids ?? [])])],
    foundLoot: mergeFishByUid(local.foundLoot ?? [], cloud.foundLoot ?? []).filter(entry => !new Set([...(cloud.pawnshopSoldLootUids ?? []), ...(local.pawnshopSoldLootUids ?? [])]).has(entry.uid)),
    homeStoredLoot: mergeFishByUid(local.homeStoredLoot ?? [], cloud.homeStoredLoot ?? []),
    homeTrophyLoot: mergeFishByUid(local.homeTrophyLoot ?? [], cloud.homeTrophyLoot ?? []),
    fishingJournal: mergeFishByUid(local.fishingJournal ?? [], cloud.fishingJournal ?? [])
      .sort((a, b) => (b.realTimestamp ?? 0) - (a.realTimestamp ?? 0)).slice(0, 200),
    completedQuestIds: [...new Set([...(cloud.completedQuestIds ?? []), ...(local.completedQuestIds ?? [])])],
    // Preserve owned rods and the active rod from both save snapshots during recovery.
    ownedRodIds: [...new Set([...(cloud.ownedRodIds ?? []), ...(local.ownedRodIds ?? []), cloud.equippedRodId, local.equippedRodId].filter((id) => RODS.some((rod) => rod.id === id)))],
    // Preserve feeder ownership from both save snapshots during recovery.
    ownedFeederIds: [...new Set([...(cloud.ownedFeederIds ?? []), ...(local.ownedFeederIds ?? [])])],
    // Amber inventory uses tombstones so a consumed stone, claimed job, or sold product
    // cannot be resurrected by merging an older device snapshot.
    amberConsumedRawUids: [...new Set([...(cloud.amberConsumedRawUids ?? []), ...(local.amberConsumedRawUids ?? [])])],
    amberCompletedJobUids: [...new Set([...(cloud.amberCompletedJobUids ?? []), ...(local.amberCompletedJobUids ?? [])])],
    amberSoldProductUids: [...new Set([...(cloud.amberSoldProductUids ?? []), ...(local.amberSoldProductUids ?? [])])],
    amberRawFinds: mergeFishByUid(local.amberRawFinds ?? [], cloud.amberRawFinds ?? []).filter(piece => !new Set([...(cloud.amberConsumedRawUids ?? []), ...(local.amberConsumedRawUids ?? [])]).has(piece.uid)),
    amberWashedFinds: mergeFishByUid(local.amberWashedFinds ?? [], cloud.amberWashedFinds ?? []),
    amberRawPieces: mergeFishByUid(local.amberRawFinds ?? [], cloud.amberRawFinds ?? []).filter(piece => !new Set([...(cloud.amberConsumedRawUids ?? []), ...(local.amberConsumedRawUids ?? [])]).has(piece.uid)).length,
    amberWorkshopJobs: mergeFishByUid(local.amberWorkshopJobs ?? [], cloud.amberWorkshopJobs ?? []).filter(job => !new Set([...(cloud.amberCompletedJobUids ?? []), ...(local.amberCompletedJobUids ?? [])]).has(job.uid)).map(job => ({ ...job, productValueUah: getAmberFinishedBatchValueUah(job.fraction, job.weightG) })),
    amberProducts: mergeFishByUid(local.amberProducts ?? [], cloud.amberProducts ?? []).filter(product => !new Set([...(cloud.amberSoldProductUids ?? []), ...(local.amberSoldProductUids ?? [])]).has(product.uid)).map(product => ({ ...product, marketValueUah: getAmberFinishedBatchValueUah(product.fraction, product.weightG) })),
    amberFindsByLocation: Object.fromEntries(
      [...new Set([...Object.keys(cloud.amberFindsByLocation ?? {}), ...Object.keys(local.amberFindsByLocation ?? {})])]
        .map((locationId) => [locationId, [...new Set([
          ...(cloud.amberFindsByLocation?.[locationId] ?? []),
          ...(local.amberFindsByLocation?.[locationId] ?? []),
        ])]] as const)
    ),
    amberSpotCooldownsByLocation: Object.fromEntries(
      [...new Set([...Object.keys(cloud.amberSpotCooldownsByLocation ?? {}), ...Object.keys(local.amberSpotCooldownsByLocation ?? {})])]
        .map((locationId) => [locationId, Object.fromEntries(
          [...new Set([
            ...Object.keys(cloud.amberSpotCooldownsByLocation?.[locationId] ?? {}),
            ...Object.keys(local.amberSpotCooldownsByLocation?.[locationId] ?? {}),
          ])].map((spotId) => [spotId, Math.max(
            cloud.amberSpotCooldownsByLocation?.[locationId]?.[spotId] ?? 0,
            local.amberSpotCooldownsByLocation?.[locationId]?.[spotId] ?? 0,
          )])
        )] as const)
    ),
    amberShards: Math.max(local.amberShards ?? 0, cloud.amberShards ?? 0),
    xp: Math.max(local.xp ?? 0, cloud.xp ?? 0),
    totalCaughtCount: Math.max(local.totalCaughtCount ?? 0, cloud.totalCaughtCount ?? 0),
    discovered: { ...(cloud.discovered ?? {}), ...(local.discovered ?? {}) },
    personalRecords: { ...(cloud.personalRecords ?? {}), ...(local.personalRecords ?? {}) },
  };
}

function readConflictSave(currentUid: string): ConflictSaveRecord | null {
  try {
    const raw = localStorage.getItem(getSaveKeys(currentUid).conflict);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConflictSaveRecord>;
    const state = parsed.state as Partial<SaveState> | undefined;
    if (!state || typeof state.equippedRodId !== 'string' || !Array.isArray(state.keepnet)) return null;
    if (parsed.uid !== currentUid) return null;
    return {
      state: state as SaveState,
      detectedAt: typeof parsed.detectedAt === 'number' ? parsed.detectedAt : 0,
      cloudRevision: typeof parsed.cloudRevision === 'number' ? parsed.cloudRevision : 0,
      uid: parsed.uid,
    };
  } catch {
    return null;
  }
}

function getLocalSaveCloudRevision(uid: string): number {
  const keys = getSaveKeys(uid);
  try {
    // If the primary save is corrupt, use metadata belonging to its backup,
    // never metadata from the newer (corrupt) primary snapshot.
    let primaryIsValid = false;
    const primary = localStorage.getItem(keys.primary);
    if (primary) {
      try {
        const parsed = JSON.parse(primary) as Partial<SaveState>;
        primaryIsValid = Boolean(parsed && typeof parsed.equippedRodId === 'string');
      } catch { /* fall back to backup metadata */ }
    }
    const raw = localStorage.getItem(primaryIsValid ? keys.meta : keys.backupMeta);
    if (!raw) return 0; // Legacy local saves predate cloud revision tracking.
    const parsed = JSON.parse(raw) as { cloudRevision?: unknown };
    return Number.isSafeInteger(parsed.cloudRevision) && typeof parsed.cloudRevision === 'number' && parsed.cloudRevision >= 0
      ? parsed.cloudRevision : 0;
  } catch { return 0; }
}

const MAP_BGM_TRACK_URL = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Музика на карту_2026_11_26_10_12_26.mp3')}`;
const SNOVIDOVYCHI_BGM_TRACK_URL = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Князь Сновидовичи фон_2026_12_05_22_00_23.mp3')}`;

const WEATHER_CYCLE: WeatherType[] = ['clear', 'fog', 'rain'];

function calcLevel(xp: number): number {
  return Math.floor(xp / 250) + 1;
}

// У кожній категорії спорядження може бути лише один активний предмет.
function normalizeEquippedGearIds(ids: string[] | undefined): string[] {
  const valid = [...new Set((ids ?? []).filter((id) => GEAR_ITEMS.some((item) => item.id === id)))];
  const usedGroups = new Set<string>();
  return valid.filter((id) => {
    const item = GEAR_ITEMS.find((entry) => entry.id === id);
    if (!item || usedGroups.has(item.gearGroup)) return false;
    usedGroups.add(item.gearGroup);
    return true;
  });
}

function createFreshSave(): SaveState {
  return {
    day: 1,
    timeOfDay: 6.5,
    weather: 'clear',
    credits: 180,
    goldCoins: 0,
    amberShards: 0,
    amberRawPieces: 0,
    amberFindsByLocation: {},
    xp: 0,
    level: 1,
    stamina: 100,
    energyBoostUntilMs: 0,
    currentLocationId: 'rokitne_bunker',
    equippedRodId: 'rod_bamboo',
    equippedReelId: 'reel_simple',
    equippedLineId: 'line_mono_4',
    equippedBaitId: 'worm',
    equippedFloatId: 'float_wood',
    equippedHookId: 'hook_small',
    equippedSinkerId: 'sinker_small',
    equippedFeederId: 'feeder_none',
    equippedBottomRigId: 'brig_none',
    equippedFlavoringId: 'flav_none',
    equippedAccessoryIds: [],
    equippedGearIds: ['gear_metal_detector'],
    keepnetLevel: 1,
    ownedRodIds: ['rod_bamboo'],
    ownedReelIds: ['reel_simple'],
    ownedLineIds: ['line_mono_4'],
    ownedFloatIds: ['float_wood'],
    ownedHookIds: ['hook_small'],
    ownedSinkerIds: ['sinker_small'],
    ownedFeederIds: ['feeder_none'],
    ownedAccessoryIds: [],
    ownedBottomRigIds: ['brig_none'],
    ownedGearIds: ['gear_metal_detector', 'gear_magnet_fishing'],
    baitInventory: {
      worm: 20,
      bloodworm: 8,
    },
    flavoringInventory: {},
    groundbaitInventory: {
      gb_universal: 2,
    },
    consumableInventory: {
      energy_stalker: 1,
      herbal_tea: 1,
    },
    itemDurability: {
      rod_bamboo: 100,
      reel_simple: 100,
      line_mono_4: 100,
      gear_metal_detector: 100,
      gear_magnet_fishing: 100,
    },
    foundLoot: [],
    detectorMissedSpotIds: [],
    detectorLevel: 1,
    treasureMapActive: false,
    activeGroundbaitByLoc: {},
    keepnet: [],
    homeStoredFish: [],
    homeStoredLoot: [],
    homeTrophyFish: [],
    homeTrophyLoot: [],
    discovered: {},
    personalRecords: {},
    fishingJournal: [],
    questProgress: {},
    completedQuestIds: [],
    visitedLocationIds: ['rokitne_bunker'],
    totalCaughtCount: 0,
    totalEarnedCredits: 0,
    haggleDay: 0,
    haggleBonusPct: 0,
    savedTackleSets: [],
  };
}

function loadSavedGame(uid: string, backupAttempt = false): SaveState | null {
  const keys = getSaveKeys(uid);
  try {
    const raw = localStorage.getItem(backupAttempt ? keys.backup : keys.primary);
    if (!raw) return backupAttempt ? null : loadSavedGame(uid, true);
    const parsed = JSON.parse(raw) as Partial<SaveState> & { sanity?: number; hunger?: number; radiation?: number; radSuitLevel?: number };
    if (!parsed || !parsed.equippedRodId) return null;
    const { sanity: _legacySanity, hunger: _legacyHunger, radiation: _legacyRadiation, radSuitLevel: _legacyRadSuitLevel, ...saved } = parsed;
    const base = createFreshSave();
    const savedRodIds = (parsed.ownedRodIds ?? []).filter((id) => RODS.some((rod) => rod.id === id));
    const equippedRodIsOwned = RODS.some((rod) => rod.id === parsed.equippedRodId);
    const savedFeederIds = (parsed.ownedFeederIds ?? []).filter((id) =>
      id === 'feeder_none' || FEEDERS.some((feeder) => feeder.id === id)
    );
    const equippedFeederIsOwned = FEEDERS.some((feeder) => feeder.id === parsed.equippedFeederId);

    // Drop progress for quests that no longer exist in the current game version.
    const questById = new Map(QUESTS.map((quest) => [quest.id, quest]));
    const questProgress = Object.fromEntries(
      Object.entries(parsed.questProgress ?? {}).flatMap(([questId, progress]) => {
        const quest = questById.get(questId);
        if (!quest || typeof progress !== 'number' || !Number.isFinite(progress) || progress <= 0) {
          return [];
        }
        return [[questId, Math.min(progress, quest.targetCount)]];
      })
    );
    const completedQuestIds = [...new Set(
      (parsed.completedQuestIds ?? []).filter((questId) => questById.has(questId))
    )];

    // Old saved tackle presets must not bring deleted catalog items back into the game.
    const savedTackleSets = (parsed.savedTackleSets ?? [])
      .filter((set) =>
        RODS.some((item) => item.id === set.equippedRodId) &&
        REELS.some((item) => item.id === set.equippedReelId) &&
        LINES.some((item) => item.id === set.equippedLineId) &&
        BAIT_MAP[set.equippedBaitId] &&
        FLOATS.some((item) => item.id === set.equippedFloatId) &&
        HOOKS.some((item) => item.id === set.equippedHookId) &&
        SINKERS.some((item) => item.id === set.equippedSinkerId) &&
        FEEDERS.some((item) => item.id === set.equippedFeederId) &&
        BOTTOM_RIGS.some((item) => item.id === set.equippedBottomRigId) &&
        FLAVORING_MAP[set.equippedFlavoringId]
      )
      .map((set) => ({
        ...set,
        equippedAccessoryIds: (set.equippedAccessoryIds ?? []).filter((id) =>
          ACCESSORIES.some((item) => item.id === id)
        ),
        equippedGearIds: (set.equippedGearIds ?? []).filter((id) =>
          GEAR_ITEMS.some((item) => item.id === id)
        ),
      }));

    return {
      ...base,
      ...saved,
      amberWorkshopJobs: (saved.amberWorkshopJobs ?? []).map(job => ({ ...job, productValueUah: getAmberFinishedBatchValueUah(job.fraction, job.weightG) })),
      amberProducts: (saved.amberProducts ?? []).map(product => ({ ...product, marketValueUah: getAmberFinishedBatchValueUah(product.fraction, product.weightG) })),
      weather: parsed.weather === 'fog' || parsed.weather === 'rain' ? parsed.weather : 'clear',
      ownedRodIds: [...new Set([...(savedRodIds.length ? savedRodIds : base.ownedRodIds), ...(equippedRodIsOwned ? [parsed.equippedRodId as string] : [])])],
      ownedReelIds: parsed.ownedReelIds?.length ? parsed.ownedReelIds : base.ownedReelIds,
      ownedLineIds: parsed.ownedLineIds?.length ? parsed.ownedLineIds : base.ownedLineIds,
      ownedFloatIds: parsed.ownedFloatIds?.length ? parsed.ownedFloatIds : base.ownedFloatIds,
      ownedHookIds: parsed.ownedHookIds?.length ? parsed.ownedHookIds : base.ownedHookIds,
      ownedSinkerIds: parsed.ownedSinkerIds?.length ? parsed.ownedSinkerIds : base.ownedSinkerIds,
      ownedFeederIds: [...new Set([
        ...(savedFeederIds.length ? savedFeederIds : base.ownedFeederIds),
        ...(equippedFeederIsOwned ? [parsed.equippedFeederId as string] : []),
      ])],
      ownedAccessoryIds: (parsed.ownedAccessoryIds ?? []).filter((id) =>
        ACCESSORIES.some((item) => item.id === id)
      ),
      ownedBottomRigIds: (() => {
        const validIds = (parsed.ownedBottomRigIds ?? []).filter((id) =>
          BOTTOM_RIGS.some((item) => item.id === id)
        );
        return validIds.length ? validIds : base.ownedBottomRigIds;
      })(),
      ownedGearIds: [...new Set([
        ...(parsed.ownedGearIds ?? []).filter((id) => GEAR_ITEMS.some((item) => item.id === id)),
        'gear_metal_detector',
        'gear_magnet_fishing',
      ])],
      equippedAccessoryIds: (parsed.equippedAccessoryIds ?? []).filter((id) =>
        ACCESSORIES.some((item) => item.id === id)
      ),
      equippedGearIds: normalizeEquippedGearIds(parsed.equippedGearIds),
      baitInventory: { ...base.baitInventory, ...(parsed.baitInventory ?? {}) },
      flavoringInventory: {
        ...base.flavoringInventory,
        ...(parsed.flavoringInventory ?? {}),
      },
      groundbaitInventory: {
        ...base.groundbaitInventory,
        ...(parsed.groundbaitInventory ?? {}),
      },
      consumableInventory: {
        ...base.consumableInventory,
        ...Object.fromEntries(Object.entries(parsed.consumableInventory ?? {}).filter(([id]) => !['antirad_ai2', 'herbal_tea', 'canned_stew', 'dark_chocolate'].includes(id))),
      },
      itemDurability: {
        ...base.itemDurability,
        ...(parsed.itemDurability ?? {}),
        gear_magnet_fishing: parsed.itemDurability?.gear_magnet_fishing ?? 100,
      },
      foundLoot: parsed.foundLoot ?? [],
      detectorMissedSpotIds: parsed.detectorMissedSpotIds ?? [],
      detectorLevel: Math.max(1, Math.min(5, Math.floor(parsed.detectorLevel ?? base.detectorLevel))),
      treasureMapActive: parsed.treasureMapActive ?? false,
      energyBoostUntilMs: parsed.energyBoostUntilMs ?? 0,
      activeGroundbaitByLoc: parsed.activeGroundbaitByLoc ?? {},
      keepnet: parsed.keepnet ?? [],
      homeStoredFish: parsed.homeStoredFish ?? [],
      homeStoredLoot: parsed.homeStoredLoot ?? [],
      homeTrophyFish: parsed.homeTrophyFish ?? [],
      homeTrophyLoot: parsed.homeTrophyLoot ?? [],
      discovered: parsed.discovered ?? {},
      personalRecords: parsed.personalRecords ?? {},
      fishingJournal: parsed.fishingJournal ?? [],
      questProgress,
      completedQuestIds,
      visitedLocationIds: (parsed.visitedLocationIds ?? ['rokitne_bunker']).filter((id) =>
        Boolean(LOCATIONS[id as LocationId])
      ),
      haggleDay: parsed.haggleDay ?? 0,
      haggleBonusPct: parsed.haggleBonusPct ?? 0,
      savedTackleSets,
    };
  } catch {
    return backupAttempt ? null : loadSavedGame(uid, true);
  }
}

export default function App() {
  const { user, displayName, saveGame, loadGame, getCloudRevision, saveStatus, signOutGame } = useOnlineGame();
  const hospitalTimerKey = `wild-polissya-hospital-treatment-v1-${user.uid}`;
  const hospitalLegacyResetKey = `${hospitalTimerKey}-legacy-reset-v1`;
  const [hospitalTreatmentEndsAt, setHospitalTreatmentEndsAt] = useState<number>(() => {
    try {
      if (localStorage.getItem(hospitalLegacyResetKey) !== '1') return 0;
      return Number(localStorage.getItem(hospitalTimerKey)) || 0;
    } catch { return 0; }
  });
  const [hospitalNow, setHospitalNow] = useState(() => Date.now());
  const [cloudSaveReady, setCloudSaveReady] = useState(false);
  const [hasCloudSave, setHasCloudSave] = useState(false);
  const [cloudSaveFailed, setCloudSaveFailed] = useState(false);
  const [, setCloudSaveMessage] = useState('Підключення до сервера…');
  const [existingSave] = useState<SaveState | null>(() => loadSavedGame(user.uid));
  const [gameState, setGameState] = useState<SaveState>(() => existingSave ?? createFreshSave());
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const processedChapelRelicsRef = useRef<Set<string>>(new Set());
  const chapelGameFrameRef = useRef<HTMLIFrameElement | null>(null);
  const [showGamePresentation, setShowGamePresentation] = useState(false);
  const [showRiverIntro, setShowRiverIntro] = useState(false);
  const [showBunkerIntro, setShowBunkerIntro] = useState(false);
  const [gameClubOpen, setGameClubOpen] = useState(false);
  const presentationVideoRef = useRef<HTMLVideoElement | null>(null);
  const presentationAudioRef = useRef<HTMLAudioElement | null>(null);
  const mapMusicRef = useRef<HTMLAudioElement | null>(null);
  const snovydovychiMusicRef = useRef<HTMLAudioElement | null>(null);
  const wasSnovydovychiAreaRef = useRef(false);
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem('polissia_audio_muted_v1') === 'true'; } catch { return false; } });
  // Кожна нова локація починається зі згорнутої верхньої панелі.
  // Гравець відкриває її вручну кнопкою; старе збережене значення не повинно
  // автоматично розкривати меню під час наступного входу в зону.
  const [topPanelExpanded, setTopPanelExpanded] = useState(false);
  const toggleTopPanel = () => setTopPanelExpanded((expanded) => !expanded);

  useEffect(() => {
    setTopPanelExpanded(false);
    try { localStorage.setItem('polissia_top_panel_expanded_v1', 'false'); } catch { /* optional preference */ }
  }, [screen, gameState.currentLocationId]);
  // Фонова музика за замовчуванням увімкнена, але звучить тільки в бункері.
  const [showInventory, setShowInventory] = useState(false);
  const [isPrimaryDockCollapsed, setIsPrimaryDockCollapsed] = useState(false);
  const [inventoryInitialTab, setInventoryInitialTab] = useState<'equipment' | 'finds'>('equipment');
  const [showQuests, setShowQuests] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [chapelDiscovery, setChapelDiscovery] = useState<{ itemId: string; vdi: number; metal: string; depthCm: number } | null>(null);
  const [showBunkerMap, setShowBunkerMap] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const stateRef = useRef(gameState);
  const cloudSaveDirtyRef = useRef(false);
  const cloudSaveInFlightRef = useRef(false);
  const conflictRecoveryPendingRef = useRef(false);
  stateRef.current = gameState;
  const toastTimerRef = useRef<number>(0);

  // Лікування запускається лише окремою подією госпіталізації, а не входом до лікарні.
  // Старий таймер, помилково створений попередньою логікою, очищається один раз.
  useEffect(() => {
    try {
      if (localStorage.getItem(hospitalLegacyResetKey) !== '1') {
        localStorage.removeItem(hospitalTimerKey);
        localStorage.setItem(hospitalLegacyResetKey, '1');
        setHospitalTreatmentEndsAt(0);
      }
    } catch { /* storage may be unavailable */ }

    const onHospitalizationRequested = () => {
      let existingEndsAt = 0;
      try { existingEndsAt = Number(localStorage.getItem(hospitalTimerKey)) || 0; } catch { /* storage may be unavailable */ }
      if (existingEndsAt > Date.now()) return;
      const endsAt = Date.now() + 2 * 60 * 60 * 1000;
      try { localStorage.setItem(hospitalTimerKey, String(endsAt)); } catch { /* storage may be unavailable */ }
      setHospitalTreatmentEndsAt(endsAt);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== hospitalTimerKey) return;
      try { setHospitalTreatmentEndsAt(Number(localStorage.getItem(hospitalTimerKey)) || 0); } catch { setHospitalTreatmentEndsAt(0); }
    };
    window.addEventListener('polissia:hospitalization-requested', onHospitalizationRequested);
    window.addEventListener('storage', onStorage);
    const timer = window.setInterval(() => setHospitalNow(Date.now()), 1000);
    return () => {
      window.removeEventListener('polissia:hospitalization-requested', onHospitalizationRequested);
      window.removeEventListener('storage', onStorage);
      window.clearInterval(timer);
    };
  }, [hospitalTimerKey, hospitalLegacyResetKey]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    const onShowcaseResult = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      if (detail?.message) showToast(detail.message);
    };
    window.addEventListener('polissia:showcase-result', onShowcaseResult);
    return () => window.removeEventListener('polissia:showcase-result', onShowcaseResult);
  }, [showToast]);

  const sendChapelGameSync = useCallback(() => {
    const current = stateRef.current;
    const savedChapelLoot = [
      ...current.foundLoot,
      ...current.homeStoredLoot,
      ...current.homeTrophyLoot,
    ];
    const relicIds = [...new Set(savedChapelLoot
      .filter((entry) => entry.locationId === 'forgotten_chapel' && entry.uid.startsWith('forgotten-chapel:'))
      .map((entry) => entry.uid.slice('forgotten-chapel:'.length)))];
    const lootItems = LOOT_ITEMS
      .filter((item) =>
        (item.id.startsWith('md_') || item.id.startsWith('mdx_')) &&
        item.category !== 'consumable'
      )
      .map(({ id, name, category, rarity, sellValue, description, accentColor, iconKey, marketGroup }) => ({
        id, name, category, rarity, sellValue, description, accentColor, iconKey, marketGroup,
      }));
    chapelGameFrameRef.current?.contentWindow?.postMessage(
      { type: 'polissia:chapel-sync-found', relicIds, lootItems, detectorLevel: current.detectorLevel },
      window.location.origin
    );
  }, []);

  useEffect(() => {
    if (screen !== 'CHAPEL_3D') return;
    const handleChapelReady = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== chapelGameFrameRef.current?.contentWindow) return;
      const message = event.data as { type?: string } | null;
      if (message?.type === 'polissia:chapel-ready') sendChapelGameSync();
    };
    window.addEventListener('message', handleChapelReady);
    return () => window.removeEventListener('message', handleChapelReady);
  }, [screen, sendChapelGameSync]);

  useEffect(() => {
    let active = true;
    (async () => {
      const cloudSaveRaw = await loadGame();
      const cloudSave = cloudSaveRaw ? {
        ...cloudSaveRaw,
        ownedRodIds: [...new Set([...(cloudSaveRaw.ownedRodIds ?? []), ...(RODS.some((rod) => rod.id === cloudSaveRaw.equippedRodId) ? [cloudSaveRaw.equippedRodId] : [])])],
        ownedFeederIds: [...new Set([
          ...(cloudSaveRaw.ownedFeederIds ?? []),
          ...(FEEDERS.some((feeder) => feeder.id === cloudSaveRaw.equippedFeederId) ? [cloudSaveRaw.equippedFeederId] : []),
        ])],
      } : null;
      if (!active) return;

      // Restore rejected local progress automatically. Never ask the player to
      // choose between copies, and merge unique fish/loot from both snapshots.
      const conflictSave = readConflictSave(user.uid);
      if (conflictSave) {
        const cloudBase = cloudSave ?? existingSave ?? conflictSave.state;
        const recovered = mergeRecoveredSave(conflictSave.state, cloudBase);
        conflictRecoveryPendingRef.current = true;
        setGameState(recovered);
        persistLocalSave(recovered, getCloudRevision(), user.uid);
        cloudSaveDirtyRef.current = true;
        const restored = await saveGame(recovered);
        if (!active) return;
        if (restored) {
          try { localStorage.removeItem(getSaveKeys(user.uid).conflict); } catch { /* best effort */ }
          conflictRecoveryPendingRef.current = false;
          persistLocalSave(recovered, getCloudRevision(), user.uid);
          cloudSaveDirtyRef.current = false;
          setHasCloudSave(true);
          setCloudSaveMessage('Прогрес відновлено');
        } else {
          setCloudSaveFailed(true);
          setHasCloudSave(Boolean(cloudSave));
          setCloudSaveMessage('Локальний прогрес збережено для повторної синхронізації');
        }
        setCloudSaveReady(true);
        return;
      }
      if (cloudSave) {
        const localRevision = getLocalSaveCloudRevision(user.uid);
        const remoteRevision = getCloudRevision();
        if (existingSave && localRevision >= remoteRevision && localRevision > 0) {
          // The local snapshot was made against this cloud revision (or a newer one),
          // so it may contain offline progress. Try to publish it with the revision guard.
          setGameState(existingSave);
          const migrated = await saveGame(existingSave);
          if (!active) return;
          setHasCloudSave(migrated);
          setCloudSaveMessage(migrated ? 'Локальний прогрес синхронізовано' : 'Конфлікт версій: локальний прогрес залишився на пристрої');
        } else {
          setGameState(cloudSave);
          setHasCloudSave(true);
          setCloudSaveMessage('Онлайн-збереження завантажено');
        }
      } else if (existingSave) {
        // Migrate the old device save into the first signed-in player account.
        const migrated = await saveGame(existingSave);
        if (!active) return;
        setGameState(existingSave);
        setHasCloudSave(migrated);
        if (!migrated) setCloudSaveFailed(true);
        setCloudSaveMessage(migrated ? 'Старе збереження перенесено в акаунт' : 'Локальне збереження; хмара недоступна');
      } else {
        setCloudSaveMessage('Новий профіль гравця');
      }
      setCloudSaveReady(true);
    })().catch((error) => {
      console.error('Initial cloud load:', error);
      if (active) {
        setCloudSaveMessage('Не вдалося перевірити хмарне збереження; локальний прогрес збережено');
        setCloudSaveFailed(true);
        setCloudSaveReady(true);
      }
    });
    return () => { active = false; };
  }, [user.uid, loadGame, saveGame, existingSave]);


  useEffect(() => {
    audioEngine.setMusicEnabled(false);
    audioEngine.setMuted(muted);
    try { localStorage.setItem('polissia_audio_muted_v1', String(muted)); } catch { /* Audio preference is optional. */ }
    return audioEngine.installUnlockListener();
  }, [muted]);

  useEffect(() => {
    if (!gameClubOpen && screen === 'BUNKER' && !showBunkerMap) {
      audioEngine.init();
      audioEngine.setMusicEnabled(true);
      audioEngine.startBackgroundMusic();
      return;
    }
    // Музика бункера не переходить у клуб, місто чи на іншу локацію.
    audioEngine.setMusicEnabled(false);
  }, [screen, showBunkerMap, gameClubOpen]);

  useEffect(() => {
    const onClubOpen = () => setGameClubOpen(true);
    const onClubClose = () => setGameClubOpen(false);
    window.addEventListener('hromada:gameclub-open', onClubOpen);
    window.addEventListener('hromada:gameclub-close', onClubClose);
    return () => {
      window.removeEventListener('hromada:gameclub-open', onClubOpen);
      window.removeEventListener('hromada:gameclub-close', onClubClose);
    };
  }, []);

  useEffect(() => {
    // Одна й та сама музика безперервно звучить на карті, у проморолику міста та в самому місті.
    // Перехід між цими екранами не повинен перезапускати або зупиняти аудіо.
    const shouldPlayMapTrack =
      !muted &&
      !gameClubOpen &&
      gameState.currentLocationId !== 'snovydovychi' &&
      (screen === 'MAP' || screen === 'CITY' || (screen === 'BUNKER' && showBunkerMap));

    if (!mapMusicRef.current) {
      const audio = new Audio(MAP_BGM_TRACK_URL);
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = 0.42;
      mapMusicRef.current = audio;
    }

    const audio = mapMusicRef.current;
    if (shouldPlayMapTrack) {
      audio.muted = false;
      audio.volume = 0.42;
      audio.loop = true;
      if (audio.paused) {
        void audio.play().catch(() => {
          // Браузер може вимагати повторного запуску після взаємодії користувача.
        });
      }
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [screen, showBunkerMap, muted, gameClubOpen, gameState.currentLocationId]);

  useEffect(() => {
    // Єдиний трек Сновидовичів продовжує звучати під час переходів
    // між основною локацією та її зонами (екран карти/зон не перезапускає аудіо).
    const isSnovydovychiArea =
      !gameClubOpen &&
      gameState.currentLocationId === 'snovydovychi' &&
      screen !== 'TITLE' && screen !== 'HOME' && screen !== 'CITY' && screen !== 'BUNKER';

    if (!snovydovychiMusicRef.current) {
      const audio = new Audio(SNOVIDOVYCHI_BGM_TRACK_URL);
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = 0.38;
      snovydovychiMusicRef.current = audio;
    }

    const audio = snovydovychiMusicRef.current;
    audio.muted = muted || !isSnovydovychiArea;
    audio.volume = 0.38;
    audio.loop = true;

    const tryStart = () => {
      if (!isSnovydovychiArea || muted) return;
      audio.muted = false;
      if (audio.paused) {
        void audio.play().catch(() => {
          // Повторна спроба буде після наступної дії гравця.
        });
      }
    };

    if (isSnovydovychiArea) {
      // Перезапускаємо трек лише при новому вході в Сновидовичі.
      // Переходи між зонами всередині локації залишають музику безперервною.
      if (!wasSnovydovychiAreaRef.current) {
        audio.pause();
        audio.currentTime = 0;
      }
      wasSnovydovychiAreaRef.current = true;
      tryStart();
      // На мобільних браузерах запуск HTMLAudio з useEffect може бути
      // заблокований політикою autoplay. Повторюємо запуск у реальному жесті.
      window.addEventListener('pointerdown', tryStart);
      window.addEventListener('touchstart', tryStart);
      window.addEventListener('keydown', tryStart);
    } else {
      wasSnovydovychiAreaRef.current = false;
      audio.pause();
    }

    return () => {
      window.removeEventListener('pointerdown', tryStart);
      window.removeEventListener('touchstart', tryStart);
      window.removeEventListener('keydown', tryStart);
    };
  }, [screen, gameState.currentLocationId, muted, gameClubOpen]);

  useEffect(() => {
    const onReserveBack = (event: MessageEvent) => {
      if (event.data?.type === 'reserve-hunt-back' && gameState.currentLocationId === 'rivnensky_reserve') {
        setScreen('MAP');
      }
      if (event.data?.type === 'reserve-hunt-hospitalize' && gameState.currentLocationId === 'rivnensky_reserve') {
        window.dispatchEvent(new Event('polissia:hospitalization-requested'));
        setGameState((current) => ({ ...current, currentLocationId: 'rokitne_city' }));
        setScreen('MAP');
      }
    };
    window.addEventListener('message', onReserveBack);
    return () => window.removeEventListener('message', onReserveBack);
  }, [gameState.currentLocationId]);

  useEffect(() => () => {
    mapMusicRef.current?.pause();
    mapMusicRef.current = null;
    snovydovychiMusicRef.current?.pause();
    snovydovychiMusicRef.current = null;
  }, []);

  useEffect(() => {
    if (screen === 'TITLE' || !cloudSaveReady) return;
    try {
      // Локальний запис на пристрій залишається миттєвим і не звертається до Firebase.
      persistLocalSave(gameState, cloudSaveFailed ? getLocalSaveCloudRevision(user.uid) : getCloudRevision(), user.uid);
      cloudSaveDirtyRef.current = true;
    } catch {
      // Ignore quota errors
    }
  }, [gameState, screen, user.uid]);

  // Firebase sync: локальний запис миттєвий, хмара — при виході/згортанні
  // та резервно раз на 10 хвилин. Не надсилаємо запит після кожної зміни стану.
  useEffect(() => {
    if (!cloudSaveReady) return;

    const syncCloudIfDirty = async () => {
      if (!navigator.onLine || !cloudSaveDirtyRef.current || cloudSaveInFlightRef.current) return;
      cloudSaveInFlightRef.current = true;
      let snapshot = stateRef.current;
      let cloudWriteSucceeded = false;
      try {
        // If the first cloud read failed, refresh the remote revision before
        // retrying. Never write with the default revision while a cloud copy
        // may already exist on another device.
        if (cloudSaveFailed) {
          const remoteSave = await loadGame();
          if (remoteSave) {
            snapshot = mergeRecoveredSave(stateRef.current, remoteSave);
            stateRef.current = snapshot;
            setGameState(snapshot);
            persistLocalSave(snapshot, getCloudRevision(), user.uid);
          }
          conflictRecoveryPendingRef.current =
            conflictRecoveryPendingRef.current || Boolean(readConflictSave(user.uid));
          setCloudSaveFailed(false);
        }
        const saved = await saveGame(snapshot);
        if (saved) {
          cloudWriteSucceeded = true;
          if (conflictRecoveryPendingRef.current) {
            try { localStorage.removeItem(getSaveKeys(user.uid).conflict); } catch { /* best effort */ }
            conflictRecoveryPendingRef.current = false;
          }
          if (stateRef.current === snapshot) {
            persistLocalSave(snapshot, getCloudRevision(), user.uid);
            cloudSaveDirtyRef.current = false;
          }
          setHasCloudSave(true);
          setCloudSaveMessage('Збережено в хмарі');
        } else {
          // A false result may mean a revision conflict. Refresh the remote
          // snapshot before the next retry instead of repeating a stale write.
          setCloudSaveFailed(true);
          setCloudSaveMessage('Не вдалося зберегти в хмарі; локальний прогрес збережено');
        }
      } catch {
        setCloudSaveFailed(true);
        setCloudSaveMessage('Помилка онлайн-збереження; локальний прогрес збережено');
      } finally {
        cloudSaveInFlightRef.current = false;
        // Якщо стан змінився під час запиту, не чекаємо наступного 10-хвилинного циклу.
        if (cloudWriteSucceeded && stateRef.current !== snapshot && navigator.onLine) {
          window.setTimeout(() => { void syncCloudIfDirty(); }, 300);
        }
      }
    };

    const interval = window.setInterval(() => { void syncCloudIfDirty(); }, 600000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') void syncCloudIfDirty();
    };
    const onPageHide = () => { void syncCloudIfDirty(); };
    const onOnline = () => { void syncCloudIfDirty(); };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('online', onOnline);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('online', onOnline);
    };
  }, [cloudSaveReady, cloudSaveFailed, saveGame, loadGame, getCloudRevision, user.uid]);

  const handleToggleMute = useCallback(() => {
    audioEngine.init();
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  // Основні шари (гра та карта) живуть незалежно від другорядних вікон.
  // Одночасно відкривається лише одне другорядне вікно, але карта не закривається.
  const closeGamePanels = useCallback(() => {
    setShowInventory(false); setShowJournal(false); setShowQuests(false); setShowProfile(false);
  }, []);
  const openProfile = useCallback(() => {
    setShowInventory(false); setShowJournal(false); setShowQuests(false);
    setShowProfile(true);
  }, []);
  const openInventory = useCallback(() => {
    setInventoryInitialTab('equipment');
    setShowJournal(false); setShowQuests(false); setShowProfile(false); setShowInventory(true);
  }, []);
  const openFindsInventory = useCallback(() => {
    setInventoryInitialTab('finds');
    setShowJournal(false); setShowQuests(false); setShowProfile(false); setShowInventory(true);
  }, []);
  const handleDetectorMiss = useCallback((spotId: string) => {
    setGameState((prev) => ({
      ...prev,
      detectorMissedSpotIds: [...new Set([...(prev.detectorMissedSpotIds ?? []), spotId])],
    }));
    showToast('Порожньо. Сигнал виявив уламок або перешкоду — таке трапляється.');
  }, [showToast]);
  const openJournal = useCallback(() => {
    setShowInventory(false); setShowQuests(false); setShowProfile(false); setShowJournal(true);
  }, []);
  const openQuests = useCallback(() => {
    setShowInventory(false); setShowJournal(false); setShowProfile(false); setShowQuests(true);
  }, []);
  const finishGamePresentation = useCallback(() => {
    const audio = presentationAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    const video = presentationVideoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
    setShowGamePresentation(false);
    setScreen('BUNKER');
    showToast('Ви у бункері. Відкрийте карту, щоб обрати локацію.');
  }, [showToast]);

  const handleNewGame = useCallback(() => {
    closeGamePanels();
    const fresh = createFreshSave();
    setGameState(fresh);
    setShowGamePresentation(true);
    const video = presentationVideoRef.current;
    const audio = presentationAudioRef.current;
    if (video) {
      video.currentTime = 0;
      video.muted = true;
      void video.play().catch(() => finishGamePresentation());
    }
    if (audio && !muted) {
      audio.currentTime = 0;
      audio.volume = 1;
      audio.muted = false;
      void audio.play().catch(() => {});
    }
  }, [finishGamePresentation, closeGamePanels, muted]);

  const handleContinue = useCallback(() => {
    closeGamePanels();
    const loc = stateRef.current.currentLocationId;
    setScreen(loc === 'rokitne_bunker' ? 'BUNKER' : loc === 'rokitne_city' ? 'CITY' : loc === 'forgotten_chapel' ? 'CHAPEL_2D' : loc === 'rivnensky_reserve' ? 'RESERVE_HUNT' : 'FISHING');
  }, [closeGamePanels]);

  const openDestinationNow = useCallback(
    (locId: LocationId) => {
      audioEngine.init();
      setShowBunkerMap(false);
      const target = LOCATIONS[locId];
      if (!target) return;
      closeGamePanels();

      const isNew = !stateRef.current.visitedLocationIds.includes(locId);
      setGameState((prev) => ({
        ...prev,
        currentLocationId: locId,
        visitedLocationIds: prev.visitedLocationIds.includes(locId)
          ? prev.visitedLocationIds
          : [...prev.visitedLocationIds, locId],
      }));

      if (target.is3D) {
        setShowRiverIntro(false);
        setScreen(locId === 'rivnensky_reserve' ? 'RESERVE_HUNT' : 'CHAPEL_2D');
        if (isNew) showToast(`Відкрито локацію: ${target.name}!`);
      } else if (target.isCity) {
        setShowRiverIntro(false);
        setScreen('CITY');
        showToast('Ви прибули до Рокитного.');
      } else if (target.isBunker) {
        setShowRiverIntro(false);
        // Проморолик запускається лише при вході в бункер саме з карти.
        setShowBunkerIntro(screen === 'MAP' || showBunkerMap);
        setScreen('BUNKER');
        showToast('Ласкаво просимо до Бункер Рокитне.');
      } else {
        setShowRiverIntro(locId === 'rokitne');
        setScreen('FISHING');
        if (isNew) {
          showToast(`Відкрито локацію: ${target.name}!`);
        }
      }
    },
    [showToast, screen, showBunkerMap, closeGamePanels]
  );

  const handleSelectDestination = useCallback((locId: LocationId) => {
    closeGamePanels();
    openDestinationNow(locId);
  }, [openDestinationNow, closeGamePanels]);

  const handleSelectBait = useCallback((baitId: string) => {
    setGameState((prev) => ({ ...prev, equippedBaitId: baitId }));
  }, []);

  const handleSelectFlavoring = useCallback(
    (flavId: string) => {
      const flav = FLAVORING_MAP[flavId];
      setGameState((prev) => ({ ...prev, equippedFlavoringId: flavId }));
      if (flav) {
        showToast(
          flavId === 'flav_none'
            ? 'Ароматизатор знято.'
            : `Встановлено ароматизатор: ${flav.name}`
        );
      }
    },
    [showToast]
  );

  const handleConsumeBait = useCallback((baitId: string) => {
    const baitDef = BAITS.find((b) => b.id === baitId);
    setGameState((prev) => {
      const curQty = prev.baitInventory[baitId] ?? 0;
      const nextBaits =
        baitDef?.category === 'lure'
          ? prev.baitInventory
          : { ...prev.baitInventory, [baitId]: Math.max(0, curQty - 1) };

      const flavId = prev.equippedFlavoringId;
      let nextFlavInv = prev.flavoringInventory;
      let nextEquippedFlav = flavId;
      if (flavId && flavId !== 'flav_none') {
        const fQty = prev.flavoringInventory[flavId] ?? 0;
        if (fQty > 0) {
          const leftFlav = fQty - 1;
          nextFlavInv = { ...prev.flavoringInventory, [flavId]: leftFlav };
          if (leftFlav <= 0) {
            nextEquippedFlav = 'flav_none';
          }
        } else {
          nextEquippedFlav = 'flav_none';
        }
      }

      const locId = prev.currentLocationId;
      const activeGb = prev.activeGroundbaitByLoc[locId];
      let nextActiveGb = prev.activeGroundbaitByLoc;
      if (activeGb && baitDef && baitDef.category !== 'lure') {
        const left = activeGb.castsLeft - 1;
        nextActiveGb = { ...prev.activeGroundbaitByLoc };
        if (left > 0) {
          nextActiveGb[locId] = { ...activeGb, castsLeft: left };
        } else {
          delete nextActiveGb[locId];
        }
      }

      return {
        ...prev,
        baitInventory: nextBaits,
        flavoringInventory: nextFlavInv,
        equippedFlavoringId: nextEquippedFlav,
        activeGroundbaitByLoc: nextActiveGb,
      };
    });
  }, []);

  const handleLineSnap = useCallback(
    (baitId: string) => {
      const baitDef = BAITS.find((b) => b.id === baitId);
      if (baitDef?.category !== 'lure') return;
      setGameState((prev) => {
        const curQty = prev.baitInventory[baitId] ?? 0;
        if (curQty <= 0) return prev;
        return {
          ...prev,
          baitInventory: { ...prev.baitInventory, [baitId]: curQty - 1 },
        };
      });
      showToast('Обрив снасті: втрачено 1 штучну приманку.');
    },
    [showToast]
  );

  const handleResolveAmberSpot = useCallback((spotId: string, pieces: AmberPiece[] | null) => {
    const prev = stateRef.current;
    const locationId = 'amber-banyky-1';
    const current = prev.amberFindsByLocation?.[locationId] ?? [];
    const isFreeShovelDig = spotId.includes('-dig-');
    const currentCooldowns = prev.amberSpotCooldownsByLocation?.[locationId] ?? {};
    const now = Date.now();
    if (!isFreeShovelDig && (currentCooldowns[spotId] ?? 0) > now) return;

    // Commit the find synchronously to the device before React's next render.
    // This prevents a just-found stone from being lost if the player closes the
    // browser/app immediately after the find animation.
    const rawFinds = prev.amberRawFinds ?? [];
    const washedFinds = prev.amberWashedFinds ?? [];
    const knownUids = new Set([...rawFinds, ...washedFinds].map((piece) => piece.uid));
    const newPieces = (pieces ?? []).filter((piece) => !knownUids.has(piece.uid));
    if (newPieces.length === 0 && isFreeShovelDig) return;

    const next: SaveState = {
      ...prev,
      amberFindsByLocation: isFreeShovelDig
        ? (prev.amberFindsByLocation ?? {})
        : { ...(prev.amberFindsByLocation ?? {}), [locationId]: [...new Set([...current, spotId])] },
      amberSpotCooldownsByLocation: isFreeShovelDig
        ? (prev.amberSpotCooldownsByLocation ?? {})
        : {
            ...(prev.amberSpotCooldownsByLocation ?? {}),
            [locationId]: { ...currentCooldowns, [spotId]: now + 5 * 60 * 1000 },
          },
      amberRawPieces: rawFinds.length + newPieces.length,
      amberRawFinds: [...rawFinds, ...newPieces],
    };
    stateRef.current = next;
    persistLocalSave(next, cloudSaveFailed ? getLocalSaveCloudRevision(user.uid) : getCloudRevision(), user.uid);
    cloudSaveDirtyRef.current = true;
    setGameState(next);
  }, [cloudSaveFailed, getCloudRevision, user.uid]);

  const handleExchangeAmberRaw = useCallback((fraction: import('./game/types').AmberFractionId, weightG: number): boolean => {
    const current = stateRef.current;
    const rawFinds = current.amberRawFinds ?? [];
    const batch = consumeAmberBatch(rawFinds, fraction, weightG);
    if (!batch.consumedPieces.length) return false;
    const batchValueUah = getAmberBatchRawValueUah(fraction, batch.consumedWeightG);
    // Не витрачаємо каміння, доки вся вибрана партія не коштує щонайменше 1 Бурштин.
    if (batchValueUah < AMBER_CURRENCY_UAH) return false;
    const earned = Math.round((batchValueUah / AMBER_CURRENCY_UAH) * 1_000_000) / 1_000_000;
    const nextState: SaveState = {
      ...current,
      amberRawFinds: batch.remainingPieces,
      amberRawPieces: batch.remainingPieces.length,
      amberShards: Math.round(((current.amberShards ?? 0) + earned) * 1_000_000) / 1_000_000,
      amberConsumedRawUids: [...new Set([...(current.amberConsumedRawUids ?? []), ...batch.consumedUids])],
    };
    stateRef.current = nextState;
    setGameState(nextState);
    showToast(`Обміняно ${batch.consumedWeightG.toFixed(2)} г сирцю: +${earned.toLocaleString('uk-UA', { maximumFractionDigits: 6 })} Бурштину`);
    return true;
  }, [showToast]);

  const handleSellAmberRaw = useCallback((fraction: import('./game/types').AmberFractionId, weightG: number, finalPrice?: number): boolean => {
    const current = stateRef.current;
    const batch = consumeAmberBatch(current.amberRawFinds ?? [], fraction, weightG);
    if (!batch.consumedPieces.length) return false;
    const payout = Math.round(Number.isFinite(finalPrice) && (finalPrice ?? 0) > 0 ? finalPrice! : getAmberBatchRawValueUah(fraction, batch.consumedWeightG));
    if (!Number.isFinite(payout) || payout <= 0) return false;
    const nextState: SaveState = {
      ...current,
      amberRawFinds: batch.remainingPieces,
      amberRawPieces: batch.remainingPieces.length,
      credits: current.credits + payout,
      totalEarnedCredits: current.totalEarnedCredits + payout,
      amberConsumedRawUids: [...new Set([...(current.amberConsumedRawUids ?? []), ...batch.consumedUids])],
    };
    stateRef.current = nextState;
    setGameState(nextState);
    audioEngine.playCoin();
    showToast(`Сирець продано: ${batch.consumedWeightG.toFixed(2)} г · +₴ ${payout.toLocaleString('uk-UA')}`);
    return true;
  }, [showToast]);

  const handleStartAmberProduction = useCallback((fraction: import('./game/types').AmberFractionId, weightG: number): boolean => {
    const current = stateRef.current;
    const jobs = current.amberWorkshopJobs ?? [];
    const queuedWeight = jobs.reduce((sum, job) => sum + job.weightG, 0);
    if (weightG <= 0 || queuedWeight + weightG > AMBER_WORKSHOP_CAPACITY_G) return false;
    const rawFinds = current.amberRawFinds ?? [];
    const batch = consumeAmberBatch(rawFinds, fraction, weightG);
    if (!batch.consumedPieces.length) return false;
    const spec = getAmberCraftSpec({ fraction });
    const now = Date.now();
    const sortedJobs = jobs.slice().sort((a, b) => a.completesAt - b.completesAt);
    const lastJob = sortedJobs[sortedJobs.length - 1];
    const startedAt = lastJob ? Math.max(now, lastJob.completesAt) : now;
    const jobUid = `amber-job-${now}-${Math.random().toString(36).slice(2, 8)}`;
    const rawValueUah = batch.consumedPieces.reduce((sum, piece) => sum + getAmberRawValueUah(piece), 0);
    const job = {
      uid: jobUid,
      sourcePieceUid: `batch-${jobUid}`,
      recipeId: spec.recipeId,
      productName: spec.name,
      category: spec.category,
      fraction,
      weightG: batch.consumedWeightG,
      rawValueUah,
      productValueUah: getAmberFinishedBatchValueUah(fraction, batch.consumedWeightG),
      startedAt,
      completesAt: startedAt + getAmberCraftDurationMs(batch.consumedWeightG),
    };
    const nextState: SaveState = {
      ...current,
      amberRawFinds: batch.remainingPieces,
      amberRawPieces: batch.remainingPieces.length,
      amberConsumedRawUids: [...new Set([...(current.amberConsumedRawUids ?? []), ...batch.consumedUids])],
      amberWorkshopJobs: [...jobs, job],
    };
    stateRef.current = nextState;
    setGameState(nextState);
    showToast(`Майстер узяв ${batch.consumedWeightG.toFixed(2)} г у роботу: ${spec.name}`);
    return true;
  }, [showToast]);

  const handleCollectAmberProduct = useCallback((jobUid: string): boolean => {
    const current = stateRef.current;
    const job = (current.amberWorkshopJobs ?? []).find(entry => entry.uid === jobUid);
    if (!job || Date.now() < job.completesAt || (current.amberCompletedJobUids ?? []).includes(jobUid)) return false;
    const productUid = `amber-product-${jobUid}`;
    const product = {
      uid: productUid,
      recipeId: job.recipeId,
      name: job.productName,
      category: job.category,
      fraction: job.fraction,
      weightG: job.weightG,
      rawValueUah: job.rawValueUah,
      marketValueUah: job.productValueUah,
      createdAt: Date.now(),
    };
    const nextState: SaveState = {
      ...current,
      amberWorkshopJobs: (current.amberWorkshopJobs ?? []).filter(entry => entry.uid !== jobUid),
      amberCompletedJobUids: [...new Set([...(current.amberCompletedJobUids ?? []), jobUid])],
      amberProducts: [...(current.amberProducts ?? []).filter(entry => entry.uid !== productUid), product],
    };
    stateRef.current = nextState;
    setGameState(nextState);
    showToast(`Готовий виріб у рюкзаку: ${product.name}`);
    return true;
  }, [showToast]);

  const handleSellAmberProduct = useCallback((productUid: string, finalPrice: number): boolean => {
    const current = stateRef.current;
    const product = (current.amberProducts ?? []).find(entry => entry.uid === productUid);
    if (!product || !Number.isFinite(finalPrice) || finalPrice <= 0 || (current.amberSoldProductUids ?? []).includes(productUid)) return false;
    const payout = Math.max(1, Math.round(finalPrice));
    const nextState: SaveState = {
      ...current,
      amberProducts: (current.amberProducts ?? []).filter(entry => entry.uid !== productUid),
      amberSoldProductUids: [...new Set([...(current.amberSoldProductUids ?? []), productUid])],
      credits: current.credits + payout,
      totalEarnedCredits: current.totalEarnedCredits + payout,
    };
    stateRef.current = nextState;
    setGameState(nextState);
    audioEngine.playCoin();
    showToast(`Бурштиновий виріб продано за ₴ ${payout.toLocaleString('uk-UA')}`);
    return true;
  }, [showToast]);

  const handleDamageTackle = useCallback((deltas: Record<string, number>) => {
    setGameState((prev) => {
      const nextDur = { ...prev.itemDurability };
      for (const [itemId, delta] of Object.entries(deltas)) {
        if (!itemId) continue;
        const curVal = nextDur[itemId] ?? 100;
        nextDur[itemId] = Math.max(0, Math.min(100, Number((curVal + delta).toFixed(1))));
      }
      return {
        ...prev,
        itemDurability: nextDur,
      };
    });
  }, []);

  const handleRepairTackle = useCallback(
    (itemId: string, cost: number) => {
      const cur = stateRef.current;
      if (cur.credits < cost) return;
      audioEngine.playCoin();
      showToast(`Снасть відремонтовано до 100% (-₴ ${cost}).`);
      setGameState((prev) => {
        if (prev.credits < cost) return prev;
        return {
          ...prev,
          credits: prev.credits - cost,
          itemDurability: {
            ...prev.itemDurability,
            [itemId]: 100,
          },
        };
      });
    },
    [showToast]
  );

  const handleThrowGroundbait = useCallback(
    (groundbaitId: string) => {
      const cur = stateRef.current;
      const qty = cur.groundbaitInventory[groundbaitId] ?? 0;
      if (qty <= 0) return;

      const gbDef = GROUNDBAITS.find((g) => g.id === groundbaitId);
      audioEngine.playSplash(0.75);
      showToast(`Закормлено точку: ${gbDef?.name ?? 'Прикормка'} (на 5 закидів).`);

      setGameState((prev) => {
        const count = prev.groundbaitInventory[groundbaitId] ?? 0;
        if (count <= 0) return prev;
        return {
          ...prev,
          groundbaitInventory: {
            ...prev.groundbaitInventory,
            [groundbaitId]: count - 1,
          },
          activeGroundbaitByLoc: {
            ...prev.activeGroundbaitByLoc,
            [prev.currentLocationId]: { groundbaitId, castsLeft: 5 },
          },
        };
      });
    },
    [showToast]
  );

  const handleCatchFish = useCallback(
    (fish: CaughtFish, released: boolean) => {
      const sp = FISH_MAP[fish.speciesId];
      const goldCoinDrop = fish.isMutant && Math.random() < (sp?.rarity === 'legendary' ? 0.28 : 0.12) ? 1 : 0;

      const cur = stateRef.current;
      if ((cur.fishingJournal ?? []).some((entry) => entry.uid === fish.uid)) return;
      const nextProgressMap: Record<string, number> = { ...cur.questProgress };
      const newlyReadyTitles: string[] = [];

      for (const q of QUESTS) {
        if (cur.completedQuestIds.includes(q.id)) continue;
        const prevProg = nextProgressMap[q.id] ?? 0;
        if (prevProg >= q.targetCount) continue;

        let inc = 0;
        const faunaKind = fish.faunaKind ?? sp?.faunaKind ?? (fish.isMutant ? 'mutant' : 'fish');
        const isFishCatch = faunaKind === 'fish';
        if (q.type === 'catch_at_location' && isFishCatch && fish.locationId === q.targetLocationId) {
          inc = 1;
        } else if (q.type === 'catch_species') {
          if (q.id === 'q_taras_catfish') {
            if (fish.speciesId === 'catfish' || fish.speciesId === 'catfish_glow') inc = 1;
          } else if (fish.speciesId === q.targetSpeciesId) {
            inc = 1;
          }
        } else if (q.type === 'catch_mutants' && fish.isMutant) {
          inc = 1;
        } else if (q.type === 'catch_weight' && isFishCatch) {
          inc = fish.weightKg;
        }

        if (inc > 0) {
          const updated = Number((prevProg + inc).toFixed(2));
          nextProgressMap[q.id] = updated;
          if (prevProg < q.targetCount && updated >= q.targetCount) {
            newlyReadyTitles.push(q.title);
          }
        }
      }

      const prevRecord = cur.personalRecords[fish.speciesId];
      const isRecord = !prevRecord || fish.weightKg > prevRecord.maxWeightKg;

      if (goldCoinDrop) {
        showToast('Рідкісна здобич мутанта: +1 золота монета!');
      } else if (newlyReadyTitles.length > 0) {
        showToast(`Завдання «${newlyReadyTitles[0]}» готове до здачі в Бункері!`);
      } else if (!cur.discovered[fish.speciesId] && sp) {
        showToast(`Новий вид у бестіарії: ${sp.name}!`);
      } else if (isRecord && sp) {
        showToast(`Новий особистий рекорд: ${sp.name} (${fish.weightKg} кг)!`);
      }

      setGameState((prev) => {
        // Ignore a repeated catch callback so one fish UID cannot award XP,
        // increase totals, or create duplicate journal entries twice.
        if ((prev.fishingJournal ?? []).some((entry) => entry.uid === fish.uid)) return prev;
        const prevRec = prev.discovered[fish.speciesId];
        const prevPersonal = prev.personalRecords[fish.speciesId];
        const newRecord = !prevPersonal || fish.weightKg > prevPersonal.maxWeightKg;
        const { clock } = formatClock(prev.timeOfDay);
        const locName = LOCATIONS[fish.locationId]?.name ?? fish.locationId;
        const baitName = BAIT_MAP[prev.equippedBaitId]?.name ?? prev.equippedBaitId;
        const rodName = ROD_MAP[prev.equippedRodId]?.name ?? prev.equippedRodId;
        const faunaKind = fish.faunaKind ?? sp?.faunaKind ?? (fish.isMutant ? 'mutant' : 'fish');

        const journalEntry: FishingJournalEntry = {
          uid: fish.uid,
          speciesId: fish.speciesId,
          name: sp?.name ?? fish.speciesId,
          faunaKind,
          weightKg: fish.weightKg,
          lengthCm: fish.lengthCm,
          caughtDay: fish.caughtDay,
          clockTime: clock,
          realTimestamp: Date.now(),
          locationId: fish.locationId,
          locationName: locName,
          baitId: prev.equippedBaitId,
          baitName,
          rodId: prev.equippedRodId,
          rodName,
          isRecord: newRecord,
          isMutant: fish.isMutant,
          isTrophy: fish.isTrophy,
        };

        return {
          ...prev,
          totalCaughtCount: prev.totalCaughtCount + 1,
          goldCoins: (prev.goldCoins ?? 0) + goldCoinDrop,
          keepnet: released ? prev.keepnet : [...prev.keepnet, fish],
          discovered: {
            ...prev.discovered,
            [fish.speciesId]: {
              caughtCount: (prevRec?.caughtCount ?? 0) + 1,
              maxWeightKg: Math.max(prevRec?.maxWeightKg ?? 0, fish.weightKg),
              firstLocationId: prevRec?.firstLocationId ?? fish.locationId,
            },
          },
          personalRecords: {
            ...prev.personalRecords,
            [fish.speciesId]: {
              maxWeightKg: Math.max(prevPersonal?.maxWeightKg ?? 0, fish.weightKg),
              maxLengthCm: Math.max(prevPersonal?.maxLengthCm ?? 0, fish.lengthCm),
              caughtDay: newRecord ? fish.caughtDay : prevPersonal.caughtDay,
              locationId: newRecord ? fish.locationId : prevPersonal.locationId,
            },
          },
          fishingJournal: [journalEntry, ...prev.fishingJournal].slice(0, 200),
          questProgress: nextProgressMap,
        };
      });
    },
    [showToast]
  );

  const handleFindLoot = useCallback(
    (item: LootItemDef, entry: FoundLootEntry) => {
      const cur = stateRef.current;
      const nextProgressMap: Record<string, number> = { ...cur.questProgress };
      const newlyReadyTitles: string[] = [];

      if (item.category !== 'consumable' && entry.depthLayer === 'bottom') {
        for (const q of QUESTS) {
          if (q.type !== 'find_loot' || cur.completedQuestIds.includes(q.id)) continue;
          const prevProg = nextProgressMap[q.id] ?? 0;
          if (prevProg >= q.targetCount) continue;
          const updated = prevProg + 1;
          nextProgressMap[q.id] = updated;
          if (updated >= q.targetCount) newlyReadyTitles.push(q.title);
        }
      }

      // A real gold coin is a guaranteed premium-currency find, not a random bonus.
      // Match the catalog's coin group + gold name so every gold coin variant is covered.
      const isGoldCoin = item.marketGroup === 'coins' && /золот/i.test(item.name);
      const goldCoinDrop = isGoldCoin
        ? 1
        : (item.id === 'loot_coin' || item.id === 'loot_gold_chain') && Math.random() < 0.18
          ? 1
          : item.rarity === 'legendary' && Math.random() < 0.12
            ? 1
            : 0;

      if (goldCoinDrop) {
        showToast('Рідкісна знахідка: +1 золота монета!');
      } else if (newlyReadyTitles.length > 0) {
        showToast(`Завдання «${newlyReadyTitles[0]}» готове до здачі Баризі!`);
      } else {
        showToast(`Знахідка «${item.name}» покладена до рюкзака (+35 XP)!`);
      }

      setGameState((prev) => {
        const nextXp = prev.xp + 35;
        if (item.category === 'consumable') {
          return {
            ...prev,
            xp: nextXp,
            level: calcLevel(nextXp),
            consumableInventory: {
              ...prev.consumableInventory,
              [item.id]: (prev.consumableInventory[item.id] ?? 0) + 1,
            },
          };
        }
        return {
          ...prev,
          xp: nextXp,
          level: calcLevel(nextXp),
          goldCoins: (prev.goldCoins ?? 0) + goldCoinDrop,
          foundLoot: [...prev.foundLoot, entry],
          questProgress: nextProgressMap,
        };
      });
    },
    [showToast]
  );

  useEffect(() => {
    const handleChapelRelicMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const message = event.data as { type?: string; relic?: { id?: unknown; itemId?: unknown; vdi?: unknown; metal?: unknown; depthCm?: unknown } } | null;
      if (message?.type !== 'polissia:chapel-relic-found' || !message.relic) return;
      const spotId = typeof message.relic.id === 'string' ? message.relic.id : '';
      const itemId = typeof message.relic.itemId === 'string' ? message.relic.itemId : '';
      const vdi = typeof message.relic.vdi === 'number' ? Math.round(message.relic.vdi) : 0;
      const metal = typeof message.relic.metal === 'string' ? message.relic.metal : 'Невідомий метал';
      const depthCm = typeof message.relic.depthCm === 'number' ? Math.round(message.relic.depthCm) : 0;
      if (!spotId || !/^(md_|mdx_)/.test(itemId)) return;

      const uid = `forgotten-chapel:${spotId}`;
      if (processedChapelRelicsRef.current.has(uid) || stateRef.current.foundLoot.some((entry) => entry.uid === uid)) return;
      const item = LOOT_MAP[itemId];
      if (!item || item.category === 'consumable') return;

      processedChapelRelicsRef.current.add(uid);
      setChapelDiscovery({ itemId, vdi, metal, depthCm });
      const contents = rollChapelContainerContents(item);
      handleFindLoot(item, {
        uid,
        itemId,
        locationId: 'forgotten_chapel',
        foundDay: stateRef.current.day,
        value: item.sellValue,
        depthLayer: 'bottom',
        conditionPct: 100,
        ...(contents.length ? { contents } : {}),
      });
    };

    window.addEventListener('message', handleChapelRelicMessage);
    return () => window.removeEventListener('message', handleChapelRelicMessage);
  }, [handleFindLoot]);

  const handleUseConsumable = useCallback(
    (itemId: string) => {
      const cur = stateRef.current;
      const qty = cur.consumableInventory[itemId] ?? 0;
      if (qty <= 0) return;
      const def = LOOT_MAP[itemId];

      if (itemId === 'mdx_treasure_map') {
        audioEngine.playCatch(false);
        showToast('Карту скарбів розгорнуто. Наступне розкопування матиме на 50% вищий шанс знайти корисну річ. Після спроби карта зникне.');
        setGameState((prev) => {
          const c = prev.consumableInventory[itemId] ?? 0;
          if (c <= 0) return prev;
          return { ...prev, treasureMapActive: true, consumableInventory: { ...prev.consumableInventory, [itemId]: c - 1 } };
        });
      } else if (itemId === 'energy_stalker') {
        audioEngine.playCatch(false);
        showToast(`${def?.name ?? 'Енергетик'}: +30% швидкості котушки на 60 сек!`);
        const boostUntil = Date.now() + 60_000;
        setGameState((prev) => {
          const c = prev.consumableInventory[itemId] ?? 0;
          if (c <= 0) return prev;
          return {
            ...prev,
            stamina: 100,
            energyBoostUntilMs: boostUntil,
            consumableInventory: { ...prev.consumableInventory, [itemId]: c - 1 },
          };
        });
      }
    },
    [showToast]
  );

  const handleClockAndRadTick = useCallback(
    (deltaHours: number) => {
      // Радіаційна система наразі вимкнена в усіх наявних локаціях.
      // Її буде підключено окремо для майбутньої зараженої локації.
      const cur = stateRef.current;

      let nextTodCalc = cur.timeOfDay + deltaHours;
      let nextDayCalc = cur.day;
      const prevQuarter = Math.floor(cur.timeOfDay / 6);
      if (nextTodCalc >= 24) {
        nextTodCalc -= 24;
        nextDayCalc += 1;
      }
      const nextQuarter = Math.floor(nextTodCalc / 6);
      const weatherSlot = nextDayCalc * 4 + nextQuarter;
      const weatherChanged =
        nextDayCalc !== cur.day || prevQuarter !== nextQuarter;
      const shiftedWeather = weatherChanged
        ? WEATHER_CYCLE[weatherSlot % WEATHER_CYCLE.length]
        : cur.weather;

      if (weatherChanged && shiftedWeather !== cur.weather) {
        const wNames: Record<WeatherType, string> = {
          clear: 'Ясна погода',
          fog: 'Над водою спускається густий туман',
          rain: 'Починається поліський дощ',
        };
        showToast(wNames[shiftedWeather]);
      }

      setGameState((prev) => {
        let nextTod = prev.timeOfDay + deltaHours;
        let nextDay = prev.day;
        const pQ = Math.floor(prev.timeOfDay / 6);
        if (nextTod >= 24) {
          nextTod -= 24;
          nextDay += 1;
        }
        const nQ = Math.floor(nextTod / 6);
        const nextWeather =
          nextDay !== prev.day || pQ !== nQ
            ? WEATHER_CYCLE[(nextDay * 4 + nQ) % WEATHER_CYCLE.length]
            : prev.weather;
        return {
          ...prev,
          day: nextDay,
          timeOfDay: nextTod,
          weather: nextWeather,
        };
      });
    },
    [showToast]
  );

  // Bunker & Inventory Handlers
  const handleProcessWildlife = useCallback((uid: string): boolean => {
    const current = stateRef.current;
    const target = current.keepnet.find((entry) => entry.uid === uid);
    if (!target) return false;
    const species = FISH_MAP[target.speciesId];
    if (!canProcessWildlifeCatch(target, species)) return false;
    const recipe = getWildlifeBaitRecipe(target.speciesId);
    if (!recipe || !BAIT_MAP[recipe.baitId]) return false;
    const quantity = getWildlifeBaitYield(target.speciesId, target);
    if (quantity <= 0) return false;

    const nextState: SaveState = {
      ...current,
      baitInventory: {
        ...current.baitInventory,
        [recipe.baitId]: (current.baitInventory[recipe.baitId] ?? 0) + quantity,
      },
      keepnet: current.keepnet.filter((entry) => entry.uid !== uid),
    };
    stateRef.current = nextState;
    persistLocalSave(nextState, cloudSaveFailed ? getLocalSaveCloudRevision(user.uid) : getCloudRevision(), user.uid);
    cloudSaveDirtyRef.current = true;
    setGameState(nextState);
    showToast(`${species?.name ?? 'Живність'} перероблено: +${quantity} · ${BAIT_MAP[recipe.baitId].name}`);
    return true;
  }, [showToast, cloudSaveFailed, getCloudRevision, user.uid]);

  const handleSellWildlife = useCallback((uid: string, finalPrice: number): boolean => {
    const current = stateRef.current;
    const target = current.keepnet.find((entry) => entry.uid === uid);
    const species = target ? FISH_MAP[target.speciesId] : undefined;
    const faunaKind = target?.faunaKind ?? species?.faunaKind ?? 'fish';
    if (!target || target.isMutant || species?.isMutant ||
      !['crayfish', 'beetle', 'insect', 'wildlife'].includes(faunaKind) ||
      !Number.isFinite(finalPrice) || finalPrice <= 0) return false;
    const payout = Math.max(1, Math.round(finalPrice));
    const nextState: SaveState = {
      ...current,
      credits: current.credits + payout,
      totalEarnedCredits: current.totalEarnedCredits + payout,
      keepnet: current.keepnet.filter((entry) => entry.uid !== uid),
    };
    stateRef.current = nextState;
    setGameState(nextState);
    audioEngine.playCoin();
    showToast(`Водну живність продано за ₴ ${payout}`);
    return true;
  }, [showToast]);

  const handleSellFish = useCallback(
    (uid: string, finalPrice?: number): boolean => {
      const current = stateRef.current;
      const target = current.keepnet.find((fish) => fish.uid === uid);
      const species = target ? FISH_MAP[target.speciesId] : undefined;
      if (!target || target.isMutant || species?.isMutant ||
        (target.faunaKind ?? species?.faunaKind ?? 'fish') !== 'fish') return false;
      const payout = Math.max(1, Math.round(finalPrice ?? target.value));
      const nextState: SaveState = {
        ...current,
        credits: current.credits + payout,
        totalEarnedCredits: current.totalEarnedCredits + payout,
        keepnet: current.keepnet.filter((fish) => fish.uid !== uid),
      };
      stateRef.current = nextState;
      setGameState(nextState);
      audioEngine.playCoin();
      showToast(`Продано за ₴ ${payout.toLocaleString('uk-UA')}`);
      return true;
    },
    [showToast]
  );

  const handleUpdateThiefDailyStock = useCallback((date: string, stock: { itemId: string; price: number }[]) => {
    const nextStock = stock.slice(0, 2);
    setGameState((prev) => {
      const currentStock = prev.thiefDailyStock ?? [];
      const sameStock = prev.thiefDailyStockDate === date &&
        currentStock.length === nextStock.length &&
        nextStock.every((entry, index) =>
          currentStock[index]?.itemId === entry.itemId &&
          currentStock[index]?.price === entry.price
        );
      if (sameStock) return prev;
      return {
        ...prev,
        thiefDailyStockDate: date,
        thiefDailyStock: nextStock,
        thiefDailyPurchasedIds: [],
      };
    });
  }, []);

  const handleBuyVehicle = useCallback((vehicleId: string): boolean => {
    const vehicles = {
      scooter: { name: 'Скутер', currency: 'credits' as const, priceUah: 50_000, priceGold: 0 },
      motorcycle: { name: 'Мотоцикл', currency: 'credits' as const, priceUah: 70_000, priceGold: 0 },
      quad_bike: { name: 'Квадроцикл', currency: 'amber' as const, priceUah: 350_000, priceGold: 0 },
      uaz: { name: 'УАЗ', currency: 'amber' as const, priceUah: 450_000, priceGold: 0 },
      land_rover_defender: { name: 'Land Rover Defender', currency: 'gold' as const, priceUah: 0, priceGold: 20 },
    };
    const vehicle = vehicles[vehicleId as keyof typeof vehicles];
    const current = stateRef.current;
    const owned = current.ownedVehicleIds ?? [];
    if (!vehicle || owned.includes(vehicleId)) {
      showToast('Цей транспорт уже придбано або він недоступний.');
      return false;
    }
    const amberCost = vehicle.currency === 'amber'
      ? Math.round((vehicle.priceUah / AMBER_CURRENCY_UAH) * 1_000_000)
      : 0;
    if (vehicle.currency === 'credits' && current.credits < vehicle.priceUah) {
      showToast('Недостатньо гривень для купівлі ' + vehicle.name + '.');
      return false;
    }
    if (vehicle.currency === 'amber' && (current.amberShards ?? 0) < amberCost) {
      showToast('Недостатньо бурштинової валюти для купівлі ' + vehicle.name + '.');
      return false;
    }
    if (vehicle.currency === 'gold' && (current.goldCoins ?? 0) < vehicle.priceGold) {
      showToast('Недостатньо золотих монет для купівлі експедиційного автомобіля.');
      return false;
    }
    const nextState: SaveState = {
      ...current,
      credits: vehicle.currency === 'credits' ? current.credits - vehicle.priceUah : current.credits,
      amberShards: vehicle.currency === 'amber' ? (current.amberShards ?? 0) - amberCost : current.amberShards,
      goldCoins: vehicle.currency === 'gold' ? (current.goldCoins ?? 0) - vehicle.priceGold : current.goldCoins,
      ownedVehicleIds: [...owned, vehicleId],
    };
    stateRef.current = nextState;
    setGameState(nextState);
    audioEngine.playCoin();
    showToast('Придбано: ' + vehicle.name + '. Транспорт додано до вашої власності.');
    return true;
  }, [showToast]);

  const handleBuyMarketLoot = useCallback((itemId: string, offeredPrice: number): boolean => {
    const def = LOOT_MAP[itemId];
    if (!def || !['rare', 'epic', 'legendary'].includes(def.rarity) ||
      def.category === 'consumable' ||
      ['loot_amber', 'loot_coin', 'mdx_treasure_map', 'treasure_map'].includes(itemId) ||
      /(^|[_-])map($|[_-])/i.test(itemId) ||
      !Number.isFinite(offeredPrice) || offeredPrice <= 0) {
      showToast('Ця річ недоступна для купівлі.');
      return false;
    }
    const now = new Date();
    const today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    const current = stateRef.current;
    const offer = current.thiefDailyStockDate === today
      ? current.thiefDailyStock?.find(entry => entry.itemId === itemId)
      : undefined;
    const alreadyBought = (current.thiefDailyPurchasedIds ?? []).includes(itemId);
    if (!offer || offer.price !== offeredPrice || alreadyBought || current.credits < offeredPrice) {
      showToast('Цю пропозицію вже придбано, вона оновиться завтра, або не вистачає гривень.');
      return false;
    }
    const nextState: SaveState = {
      ...current,
      credits: current.credits - offeredPrice,
      thiefDailyPurchasedIds: [...(current.thiefDailyPurchasedIds ?? []), itemId],
      foundLoot: [...current.foundLoot, {
        uid: 'thief-' + itemId + '-' + Date.now(),
        itemId,
        locationId: current.currentLocationId,
        foundDay: current.day,
        value: def.sellValue,
      }],
    };
    stateRef.current = nextState;
    setGameState(nextState);
    audioEngine.playCoin();
    showToast('Придбано: ' + def.name + '. Річ додано до знахідок у рюкзаку.');
    return true;
  }, [showToast]);

  // Центральний ринок не приймає жодних предметів із рюкзака чи рибальських запасів.
  const handleSellMarketInventory = useCallback((_kind: string, _itemId: string, _finalPrice: number, _quantity = 1): boolean => {
    return false;
  }, []);

  const handleSellAllMarketGoods = useCallback((category?: 'fish' | 'wildlife' | 'amber' | 'loot'): boolean => {
    const current = stateRef.current;
    const isSellableLoot = (entry: SaveState['foundLoot'][number]) => {
      const definition = LOOT_MAP[entry.itemId];
      return !!definition &&
        definition.category !== 'consumable' &&
        !['loot_amber', 'loot_coin', 'mdx_treasure_map', 'treasure_map'].includes(entry.itemId) &&
        !/(^|[_-])map($|[_-])/i.test(entry.itemId);
    };
    const isSellableFauna = (entry: SaveState['keepnet'][number]) => {
      const species = FISH_MAP[entry.speciesId];
      const faunaKind = entry.faunaKind ?? species?.faunaKind ?? 'fish';
      return !entry.isMutant && !species?.isMutant &&
        ['fish', 'crayfish', 'beetle', 'insect', 'wildlife'].includes(faunaKind);
    };
    const sellableFauna = current.keepnet.filter(entry => isSellableFauna(entry) &&
      (!category || (category === 'fish' ? (entry.faunaKind ?? FISH_MAP[entry.speciesId]?.faunaKind ?? 'fish') === 'fish' : category === 'wildlife' ? (entry.faunaKind ?? FISH_MAP[entry.speciesId]?.faunaKind ?? 'fish') !== 'fish' : false)));
    const sellableLoot = category === 'loot' || !category ? current.foundLoot.filter(isSellableLoot) : [];
    const rawAmber = category === 'amber' || !category ? (current.amberRawFinds ?? []) : [];
    const amberWeightByFraction = rawAmber.reduce((totals, piece) => { totals.set(piece.fraction, (totals.get(piece.fraction) ?? 0) + piece.weightG); return totals; }, new Map<import('./game/types').AmberFractionId, number>());
    const amberPayout = [...amberWeightByFraction.entries()].reduce((sum, [fraction, weightG]) => sum + Math.round(getAmberBatchRawValueUah(fraction, weightG)), 0);
    const payout = sellableFauna.reduce((sum, item) => sum + Math.max(1, Math.round(item.value)), 0) +
      sellableLoot.reduce((sum, item) => sum + Math.max(1, Math.round(item.value)), 0) + amberPayout;
    const totalItems = sellableFauna.length + sellableLoot.length + rawAmber.length;
    if (!totalItems || payout <= 0) return false;

    const soldFaunaIds = new Set(sellableFauna.map(item => item.uid));
    const soldLootIds = new Set(sellableLoot.map(item => item.uid));
    const soldAmberIds = new Set(rawAmber.map(piece => piece.uid));
    const nextState: SaveState = {
      ...current,
      keepnet: current.keepnet.filter(item => !soldFaunaIds.has(item.uid)),
      foundLoot: current.foundLoot.filter(item => !soldLootIds.has(item.uid)),
      amberRawFinds: (current.amberRawFinds ?? []).filter(piece => !soldAmberIds.has(piece.uid)),
      amberRawPieces: Math.max(0, (current.amberRawPieces ?? 0) - rawAmber.length),
      amberConsumedRawUids: [...new Set([...(current.amberConsumedRawUids ?? []), ...rawAmber.map(piece => piece.uid)])],
      // Оптовий продаж працює лише з обраною категорією; спорядження й готові вироби не зачіпає.
      credits: current.credits + payout,
      totalEarnedCredits: current.totalEarnedCredits + payout,
    };
    stateRef.current = nextState;
    setGameState(nextState);
    audioEngine.playCoin();
    showToast(`Категорію продано: ${totalItems} од. · ₴ ${payout.toLocaleString('uk-UA')}!`);
    return true;
  }, [showToast]);

  const handleSellAll = useCallback(() => {
    const cur = stateRef.current;
    const isSellableFish = (fish: SaveState['keepnet'][number]) => {
      const species = FISH_MAP[fish.speciesId];
      return !fish.isMutant && !species?.isMutant &&
        (fish.faunaKind ?? species?.faunaKind ?? 'fish') === 'fish';
    };
    const sellable = cur.keepnet.filter(isSellableFish);
    if (sellable.length === 0) return;
    const sum = sellable.reduce((total, fish) => total + Math.max(0, fish.value), 0);
    audioEngine.playCoin();
    showToast(`Продано звичайну рибу Тарасу за ₴ ${sum}!`);
    setGameState((prev) => {
      const currentSellable = prev.keepnet.filter(isSellableFish);
      if (currentSellable.length === 0) return prev;
      const currentIds = new Set(currentSellable.map((fish) => fish.uid));
      const total = currentSellable.reduce((value, fish) => value + Math.max(0, fish.value), 0);
      return {
        ...prev,
        credits: prev.credits + total,
        totalEarnedCredits: prev.totalEarnedCredits + total,
        keepnet: prev.keepnet.filter((fish) => !currentIds.has(fish.uid)),
      };
    });
  }, [showToast]);

  const handleSellLoot = useCallback(
    (uid: string, finalPrice?: number): boolean => {
      const current = stateRef.current;
      const target = current.foundLoot.find((loot) => loot.uid === uid);
      if (!target || ['loot_amber', 'loot_coin', 'mdx_treasure_map', 'treasure_map'].includes(target.itemId) ||
        /(^|[_-])map($|[_-])/i.test(target.itemId) || !LOOT_MAP[target.itemId] ||
        LOOT_MAP[target.itemId]?.category === 'consumable') return false;
      const payout = Math.max(1, Math.round(finalPrice ?? target.value));
      const nextState: SaveState = {
        ...current,
        credits: current.credits + payout,
        totalEarnedCredits: current.totalEarnedCredits + payout,
        foundLoot: current.foundLoot.filter((loot) => loot.uid !== uid),
      };
      stateRef.current = nextState;
      setGameState(nextState);
      audioEngine.playCoin();
      showToast(`Знахідку продано Баризі за ₴ ${payout.toLocaleString('uk-UA')}`);
      return true;
    },
    [showToast]
  );

  const handleSellPawnshopLoot = useCallback((uid: string): boolean => {
    const current = stateRef.current;
    const target = current.foundLoot.find((entry) => entry.uid === uid);
    const item = target ? LOOT_MAP[target.itemId] : undefined;
    const soldUids = current.pawnshopSoldLootUids ?? [];
    if (!target || !item || item.category === 'consumable' ||
      (item.rarity !== 'epic' && item.rarity !== 'legendary') ||
      ['loot_amber', 'mdx_treasure_map', 'treasure_map'].includes(target.itemId) ||
      /(^|[_-])map($|[_-])/i.test(target.itemId) ||
      soldUids.includes(uid) || !Number.isFinite(target.value) || target.value <= 0) return false;

    const payout = getPawnshopOfferPrice(target.value, item.rarity === 'legendary' ? 'legendary' : 'epic');
    const nextState: SaveState = {
      ...current,
      foundLoot: current.foundLoot.filter((entry) => entry.uid !== uid),
      pawnshopSoldLootUids: [...new Set([...soldUids, uid])],
      credits: current.credits + payout,
      totalEarnedCredits: current.totalEarnedCredits + payout,
    };
    stateRef.current = nextState;
    setGameState(nextState);
    audioEngine.playCoin();
    showToast('Скупник придбав «' + item.name + '» за ₴ ' + payout.toLocaleString('uk-UA') + '!');
    return true;
  }, [showToast]);

  const handleSellAllLoot = useCallback(
    (totalPrice?: number) => {
      const isSellableLoot = (entry: SaveState['foundLoot'][number]) =>
        !!LOOT_MAP[entry.itemId] &&
        !['loot_amber', 'loot_coin', 'mdx_treasure_map', 'treasure_map'].includes(entry.itemId) &&
        !/(^|[_-])map($|[_-])/i.test(entry.itemId);
      const cur = stateRef.current;
      const sellable = cur.foundLoot.filter(isSellableLoot);
      if (sellable.length === 0) return;
      const sum = totalPrice ?? sellable.reduce((s, l) => s + Math.max(0, l.value), 0);
      audioEngine.playCoin();
      showToast(`Продано знахідки, які приймає Барига, за ₴ ${sum}!`);
      setGameState((prev) => {
        const currentSellable = prev.foundLoot.filter(isSellableLoot);
        if (currentSellable.length === 0) return prev;
        const payout = totalPrice ?? currentSellable.reduce((s, l) => s + Math.max(0, l.value), 0);
        const soldIds = new Set(currentSellable.map((entry) => entry.uid));
        return {
          ...prev,
          credits: prev.credits + payout,
          totalEarnedCredits: prev.totalEarnedCredits + payout,
          foundLoot: prev.foundLoot.filter((entry) => !soldIds.has(entry.uid)),
        };
      });
    },
    [showToast]
  );

  const handleHaggleBaryga = useCallback(() => {
    const cur = stateRef.current;
    if (cur.haggleDay === cur.day && (cur.haggleBonusPct ?? 0) > 0) return;
    const bonusPct = 8 + Math.floor(Math.random() * 5);
    audioEngine.playBiteBell();
    showToast(`Торг із Баризою вдався! +${bonusPct}% до ціни скупки на весь день.`);
    setGameState((prev) => ({
      ...prev,
      haggleDay: prev.day,
      haggleBonusPct: bonusPct,
    }));
  }, [showToast]);

  const handleBuyMarketBundle = useCallback(
    (bundleId: string) => {
      const bundle = MARKET_BUNDLES.find((b) => b.id === bundleId);
      if (!bundle || stateRef.current.credits < bundle.price) return;
      audioEngine.playCoin();
      showToast(`Придбано на ринку: ${bundle.name}`);
      setGameState((prev) => {
        if (prev.credits < bundle.price) return prev;
        const nextBaits = { ...prev.baitInventory };
        if (bundle.baits) {
          for (const [k, qty] of Object.entries(bundle.baits)) {
            nextBaits[k] = (nextBaits[k] ?? 0) + qty;
          }
        }
        const nextGbs = { ...prev.groundbaitInventory };
        if (bundle.groundbaits) {
          for (const [k, qty] of Object.entries(bundle.groundbaits)) {
            nextGbs[k] = (nextGbs[k] ?? 0) + qty;
          }
        }
        const nextCons = { ...prev.consumableInventory };
        if (bundle.consumables) {
          for (const [k, qty] of Object.entries(bundle.consumables)) {
            nextCons[k] = (nextCons[k] ?? 0) + qty;
          }
        }
        return {
          ...prev,
          credits: prev.credits - bundle.price,
          baitInventory: nextBaits,
          groundbaitInventory: nextGbs,
          consumableInventory: nextCons,
        };
      });
    },
    [showToast]
  );

  const handleBuyOrEquipRod = useCallback(
    (rodId: string) => {
      const rod = RODS.find((r) => r.id === rodId);
      if (!rod) return;
      const cur = stateRef.current;
      const owned = cur.ownedRodIds.includes(rodId);
      if (!owned && cur.credits < rod.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Взято вудилище: ${rod.name}` : `Куплено вудилище: ${rod.name}`);
      setGameState((prev) => {
        const has = prev.ownedRodIds.includes(rodId);
        if (!has && prev.credits < rod.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - rod.price,
          ownedRodIds: has ? prev.ownedRodIds : [...prev.ownedRodIds, rodId],
          equippedRodId: rodId,
          itemDurability: has
            ? prev.itemDurability
            : { ...prev.itemDurability, [rodId]: 100 },
        };
      });
    },
    [showToast]
  );

  const handleEquipOwnedRod = useCallback((rodId: string) => {
    const rod = RODS.find((entry) => entry.id === rodId);
    if (!rod) return;
    setGameState((prev) => {
      const isOwned = prev.ownedRodIds.includes(rodId) || prev.equippedRodId === rodId;
      if (!isOwned) return prev;
      return {
        ...prev,
        ownedRodIds: [...new Set([...prev.ownedRodIds, rodId])],
        equippedRodId: rodId,
      };
    });
    showToast(`Встановлено: ${rod.name}`);
  }, [showToast]);

  const handleBuyOrEquipReel = useCallback(
    (reelId: string) => {
      const reel = REELS.find((r) => r.id === reelId);
      if (!reel) return;
      const cur = stateRef.current;
      const owned = cur.ownedReelIds.includes(reelId);
      if (!owned && cur.credits < reel.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Встановлено: ${reel.name}` : `Куплено: ${reel.name}`);
      setGameState((prev) => {
        const has = prev.ownedReelIds.includes(reelId);
        if (!has && prev.credits < reel.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - reel.price,
          ownedReelIds: has ? prev.ownedReelIds : [...prev.ownedReelIds, reelId],
          equippedReelId: reelId,
          itemDurability: has
            ? prev.itemDurability
            : { ...prev.itemDurability, [reelId]: 100 },
        };
      });
    },
    [showToast]
  );

  const handleBuyOrEquipLine = useCallback(
    (lineId: string) => {
      const line = LINES.find((l) => l.id === lineId);
      if (!line) return;
      const cur = stateRef.current;
      const owned = cur.ownedLineIds.includes(lineId);
      if (!owned && cur.credits < line.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Намотано: ${line.name}` : `Куплено: ${line.name}`);
      setGameState((prev) => {
        const has = prev.ownedLineIds.includes(lineId);
        if (!has && prev.credits < line.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - line.price,
          ownedLineIds: has ? prev.ownedLineIds : [...prev.ownedLineIds, lineId],
          equippedLineId: lineId,
          itemDurability: has
            ? prev.itemDurability
            : { ...prev.itemDurability, [lineId]: 100 },
        };
      });
    },
    [showToast]
  );

  const handleBuyOrEquipFloat = useCallback(
    (floatId: string) => {
      const item = FLOATS.find((f) => f.id === floatId);
      if (!item) return;
      const cur = stateRef.current;
      const owned = cur.ownedFloatIds.includes(floatId);
      if (!owned && cur.credits < item.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Встановлено поплавок: ${item.name}` : `Куплено поплавок: ${item.name}`);
      setGameState((prev) => {
        const has = prev.ownedFloatIds.includes(floatId);
        if (!has && prev.credits < item.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - item.price,
          ownedFloatIds: has ? prev.ownedFloatIds : [...prev.ownedFloatIds, floatId],
          equippedFloatId: floatId,
        };
      });
    },
    [showToast]
  );

  const handleEquipOwnedFeeder = useCallback((feederId: string) => {
    const item = FEEDERS.find((entry) => entry.id === feederId);
    const current = stateRef.current;
    const isOwned = current.ownedFeederIds.includes(feederId) || current.equippedFeederId === feederId;
    if (!item || !isOwned) return;
    setGameState((prev) => {
      const stillOwned = prev.ownedFeederIds.includes(feederId) || prev.equippedFeederId === feederId;
      if (!stillOwned) return prev;
      return {
        ...prev,
        ownedFeederIds: [...new Set([...prev.ownedFeederIds, feederId])],
        equippedFeederId: feederId,
      };
    });
    showToast(`Встановлено: ${item.name}`);
  }, [showToast]);

  const handleBuyOrEquipFeeder = useCallback(
    (feederId: string) => {
      const item = FEEDERS.find((f) => f.id === feederId);
      if (!item) return;
      const cur = stateRef.current;
      const owned = cur.ownedFeederIds.includes(feederId) || cur.equippedFeederId === feederId;
      if (!owned && cur.credits < item.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Встановлено: ${item.name}` : `Куплено годівницю: ${item.name}`);
      setGameState((prev) => {
        const has = prev.ownedFeederIds.includes(feederId) || prev.equippedFeederId === feederId;
        if (!has && prev.credits < item.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - item.price,
          ownedFeederIds: [...new Set([...prev.ownedFeederIds, feederId])],
          equippedFeederId: feederId,
        };
      });
    },
    [showToast]
  );

  const handleEquipHook = useCallback((hookId: string) => {
    const item = HOOKS.find((entry) => entry.id === hookId);
    if (!item || !stateRef.current.ownedHookIds.includes(hookId)) return;
    setGameState((prev) => prev.ownedHookIds.includes(hookId) ? { ...prev, equippedHookId: hookId } : prev);
    showToast(`Встановлено гачок: ${item.name}`);
  }, [showToast]);

  const handleEquipSinker = useCallback((sinkerId: string) => {
    const item = SINKERS.find((entry) => entry.id === sinkerId);
    if (!item || !stateRef.current.ownedSinkerIds.includes(sinkerId)) return;
    setGameState((prev) => prev.ownedSinkerIds.includes(sinkerId) ? { ...prev, equippedSinkerId: sinkerId } : prev);
    showToast(`Встановлено грузило: ${item.name}`);
  }, [showToast]);

  const handleEquipBottomRig = useCallback((rigId: string) => {
    const item = BOTTOM_RIGS.find((entry) => entry.id === rigId);
    if (!item || !stateRef.current.ownedBottomRigIds.includes(rigId)) return;
    setGameState((prev) => prev.ownedBottomRigIds.includes(rigId) ? { ...prev, equippedBottomRigId: rigId } : prev);
    showToast(`Встановлено монтаж: ${item.name}`);
  }, [showToast]);

  const handleBuyOrEquipHook = useCallback((hookId: string) => {
    const item = HOOKS.find((entry) => entry.id === hookId);
    if (!item) return;
    const owned = stateRef.current.ownedHookIds.includes(hookId);
    if (!owned && stateRef.current.credits < item.price) return;
    if (!owned) audioEngine.playCoin();
    setGameState((prev) => {
      const has = prev.ownedHookIds.includes(hookId);
      if (!has && prev.credits < item.price) return prev;
      return { ...prev, credits: has ? prev.credits : prev.credits - item.price,
        ownedHookIds: has ? prev.ownedHookIds : [...prev.ownedHookIds, hookId], equippedHookId: hookId };
    });
    showToast(owned ? `Встановлено гачок: ${item.name}` : `Куплено гачок: ${item.name}`);
  }, [showToast]);

  const handleBuyOrEquipSinker = useCallback((sinkerId: string) => {
    const item = SINKERS.find((entry) => entry.id === sinkerId);
    if (!item) return;
    const owned = stateRef.current.ownedSinkerIds.includes(sinkerId);
    if (!owned && stateRef.current.credits < item.price) return;
    if (!owned) audioEngine.playCoin();
    setGameState((prev) => {
      const has = prev.ownedSinkerIds.includes(sinkerId);
      if (!has && prev.credits < item.price) return prev;
      return { ...prev, credits: has ? prev.credits : prev.credits - item.price,
        ownedSinkerIds: has ? prev.ownedSinkerIds : [...prev.ownedSinkerIds, sinkerId], equippedSinkerId: sinkerId };
    });
    showToast(owned ? `Встановлено грузило: ${item.name}` : `Куплено грузило: ${item.name}`);
  }, [showToast]);

  const handleBuyOrEquipBottomRig = useCallback((rigId: string) => {
    const item = BOTTOM_RIGS.find((entry) => entry.id === rigId);
    if (!item) return;
    const owned = stateRef.current.ownedBottomRigIds.includes(rigId);
    if (!owned && stateRef.current.credits < item.price) return;
    if (!owned) audioEngine.playCoin();
    setGameState((prev) => {
      const has = prev.ownedBottomRigIds.includes(rigId);
      if (!has && prev.credits < item.price) return prev;
      return { ...prev, credits: has ? prev.credits : prev.credits - item.price,
        ownedBottomRigIds: has ? prev.ownedBottomRigIds : [...prev.ownedBottomRigIds, rigId], equippedBottomRigId: rigId,
        itemDurability: has ? prev.itemDurability : { ...prev.itemDurability, [rigId]: item.maxDurability } };
    });
    showToast(owned ? `Встановлено монтаж: ${item.name}` : `Куплено монтаж: ${item.name}`);
  }, [showToast]);

  const handleBuyOrToggleGearItem = useCallback(
    (gearId: string) => {
      const item = GEAR_ITEMS.find((g) => g.id === gearId);
      if (!item) return;
      if ((item.goldPrice || item.amberPrice) && !stateRef.current.ownedGearIds.includes(gearId)) return;
      const cur = stateRef.current;
      const owned = cur.ownedGearIds.includes(gearId);
      if (!owned && cur.credits < item.price) return;

      audioEngine.playCoin();
      const willEquip = !owned || !cur.equippedGearIds.includes(gearId);
      showToast(
        !owned
          ? `Придбано та активовано: ${item.name}`
          : willEquip
            ? `Споряджено: ${item.name}`
            : `Прибрано в рюкзак: ${item.name}`
      );
      setGameState((prev) => {
        const has = prev.ownedGearIds.includes(gearId);
        if (!has && prev.credits < item.price) return prev;
        const isEq = prev.equippedGearIds.includes(gearId);
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - item.price,
          ownedGearIds: has ? prev.ownedGearIds : [...prev.ownedGearIds, gearId],
          equippedGearIds: (() => {
            if (!has || !isEq) {
              const group = item.gearGroup;
              const base = prev.equippedGearIds.filter((id) => GEAR_ITEMS.find((entry) => entry.id === id)?.gearGroup !== group);
              return [...base, gearId];
            }
            return prev.equippedGearIds.filter((id) => id !== gearId);
          })(),
          itemDurability: has
            ? prev.itemDurability
            : { ...prev.itemDurability, [gearId]: 100 },
        };
      });
    },
    [showToast]
  );

  const handleBuyPremiumGear = useCallback(
    (gearId: string) => {
      const item = GEAR_ITEMS.find((g) => g.id === gearId);
      if (!item || (!item.goldPrice && !item.amberPrice)) return;
      const goldCost = item.goldPrice ?? 0;
      const amberCost = item.amberPrice ?? 0;
      const cur = stateRef.current;
      if (cur.ownedGearIds.includes(gearId) || (cur.goldCoins ?? 0) < goldCost || (cur.amberShards ?? 0) < amberCost) return;
      audioEngine.playCoin();
      showToast(`Придбано рідкісне спорядження: ${item.name}`);
      setGameState((prev) => {
        if (prev.ownedGearIds.includes(gearId) || (prev.goldCoins ?? 0) < goldCost || (prev.amberShards ?? 0) < amberCost) return prev;
        return {
          ...prev,
          goldCoins: (prev.goldCoins ?? 0) - goldCost,
          amberShards: (prev.amberShards ?? 0) - amberCost,
          ownedGearIds: [...prev.ownedGearIds, gearId],
          equippedGearIds: (() => {
            const group = item.gearGroup;
            const base = prev.equippedGearIds.filter((id) => GEAR_ITEMS.find((entry) => entry.id === id)?.gearGroup !== group);
            return [...base, gearId];
          })(),
          itemDurability: { ...prev.itemDurability, [gearId]: 100 },
        };
      });
    },
    [showToast]
  );

  const handleBuyBaitPack = useCallback(
    (baitId: string) => {
      const b = BAITS.find((item) => item.id === baitId);
      if (!b || b.pricePerPack <= 0 || stateRef.current.credits < b.pricePerPack) return;
      audioEngine.playCoin();
      showToast(`Куплено: ${b.name} (+${b.packSize} шт.)`);
      setGameState((prev) => {
        if (prev.credits < b.pricePerPack) return prev;
        return {
          ...prev,
          credits: prev.credits - b.pricePerPack,
          baitInventory: {
            ...prev.baitInventory,
            [baitId]: (prev.baitInventory[baitId] ?? 0) + b.packSize,
          },
        };
      });
    },
    [showToast]
  );

  const handleBuyFlavoringPack = useCallback(
    (flavId: string) => {
      const fl = FLAVORINGS.find((f) => f.id === flavId);
      if (!fl || fl.pricePerPack <= 0 || stateRef.current.credits < fl.pricePerPack) return;
      audioEngine.playCoin();
      showToast(`Куплено ароматизатор: ${fl.name} (+${fl.packSize} доз)`);
      setGameState((prev) => {
        if (prev.credits < fl.pricePerPack) return prev;
        return {
          ...prev,
          credits: prev.credits - fl.pricePerPack,
          equippedFlavoringId:
            prev.equippedFlavoringId === 'flav_none' ? flavId : prev.equippedFlavoringId,
          flavoringInventory: {
            ...prev.flavoringInventory,
            [flavId]: (prev.flavoringInventory[flavId] ?? 0) + fl.packSize,
          },
        };
      });
    },
    [showToast]
  );

  const handleBuyGroundbaitPack = useCallback(
    (gbId: string) => {
      const g = GROUNDBAITS.find((item) => item.id === gbId);
      if (!g || stateRef.current.credits < g.pricePerPack) return;
      audioEngine.playCoin();
      showToast(`Куплено: ${g.name} (+${g.packSize} пачки)`);
      setGameState((prev) => {
        if (prev.credits < g.pricePerPack) return prev;
        return {
          ...prev,
          credits: prev.credits - g.pricePerPack,
          groundbaitInventory: {
            ...prev.groundbaitInventory,
            [gbId]: (prev.groundbaitInventory[gbId] ?? 0) + g.packSize,
          },
        };
      });
    },
    [showToast]
  );

  const handleBuyConsumable = useCallback(
    (itemId: string) => {
      const item = LOOT_MAP[itemId];
      if (!item || !item.buyPrice || stateRef.current.credits < item.buyPrice) return;
      audioEngine.playCoin();
      showToast(`Куплено: ${item.name}`);
      const cost = item.buyPrice;
      setGameState((prev) => {
        if (prev.credits < cost) return prev;
        return {
          ...prev,
          credits: prev.credits - cost,
          consumableInventory: {
            ...prev.consumableInventory,
            [itemId]: (prev.consumableInventory[itemId] ?? 0) + 1,
          },
        };
      });
    },
    [showToast]
  );

  const handleUpgradeKeepnet = useCallback(() => {
    const cur = stateRef.current;
    const next = KEEPNET_UPGRADES[cur.keepnetLevel];
    if (!next || cur.credits < next.price) return;
    audioEngine.playCoin();
    showToast(`Садок покращено: ${next.name}`);
    setGameState((prev) => {
      const upg = KEEPNET_UPGRADES[prev.keepnetLevel];
      if (!upg || prev.credits < upg.price) return prev;
      return {
        ...prev,
        credits: prev.credits - upg.price,
        keepnetLevel: prev.keepnetLevel + 1,
      };
    });
  }, [showToast]);

  const handleUpgradeDetector = useCallback(() => {
    const current = stateRef.current;
    // Модернізація доступна лише після придбання самого металошукача.
    if (!current.ownedGearIds.includes('gear_metal_detector')) return;
    const level = Math.max(1, Math.min(5, Math.floor(current.detectorLevel ?? 1)));
    const upgrade = DETECTOR_UPGRADES[level];
    if (!upgrade || current.credits < upgrade.price) return;

    const nextState = {
      ...current,
      credits: current.credits - upgrade.price,
      detectorLevel: level + 1,
    };
    // Оновлюємо ref синхронно, щоб повторний дотик не витратив старий баланс.
    stateRef.current = nextState;
    setGameState(nextState);
    audioEngine.playCoin();
    showToast(`Металошукач покращено: ${upgrade.name}`);
  }, [showToast]);

  const handleClaimQuest = useCallback(
    (questId: string) => {
      const q = QUESTS.find((item) => item.id === questId);
      const cur = stateRef.current;
      if (!q || cur.completedQuestIds.includes(questId)) return;
      if ((cur.questProgress[questId] ?? 0) < q.targetCount) return;

      audioEngine.playCatch(false);
      const amberReward = q.rewardAmberShards ?? 0;
      showToast(
        `Завдання «${q.title}» здано! +₴ ${q.rewardCredits.toLocaleString('uk-UA')} · +${q.rewardGoldCoins ?? 0} зол. · +${amberReward} бурштину · +${q.rewardXp} XP`
      );

      setGameState((prev) => {
        if (prev.completedQuestIds.includes(questId) ||
          (prev.questProgress[questId] ?? 0) < q.targetCount) return prev;
        const nextXp = prev.xp + q.rewardXp;
        const nextBaits = { ...prev.baitInventory };
        if (q.rewardBaitId && q.rewardBaitQty) {
          nextBaits[q.rewardBaitId] = (nextBaits[q.rewardBaitId] ?? 0) + q.rewardBaitQty;
        }
        return {
          ...prev,
          credits: prev.credits + q.rewardCredits,
          totalEarnedCredits: prev.totalEarnedCredits + q.rewardCredits,
          goldCoins: (prev.goldCoins ?? 0) + (q.rewardGoldCoins ?? 0),
          amberShards: (prev.amberShards ?? 0) + amberReward,
          xp: nextXp,
          level: calcLevel(nextXp),
          baitInventory: nextBaits,
          completedQuestIds: [...prev.completedQuestIds, questId],
        };
      });
    },
    [showToast]
  );

  const handleCompleteRestaurantTask = useCallback((taskId: string) => {
    const current = stateRef.current;
    const task = getRestaurantTasks(getRestaurantDayKey()).find((entry) => entry.id === taskId);
    if (!task || current.completedQuestIds.includes(taskId)) return;
    const eligible = getRestaurantTaskMatches(current.keepnet, task).slice(0, task.targetCount);
    if (eligible.length < task.targetCount) return;

    audioEngine.playCatch(false);
    showToast(`Замовлення «${task.title}» виконано! +₴ ${task.rewardCredits.toLocaleString('uk-UA')} · +${task.rewardXp} XP`);
    setGameState((prev) => {
      const currentTask = getRestaurantTasks(getRestaurantDayKey()).find((entry) => entry.id === taskId);
      if (!currentTask || prev.completedQuestIds.includes(taskId)) return prev;
      const currentMatches = getRestaurantTaskMatches(prev.keepnet, currentTask).slice(0, currentTask.targetCount);
      if (currentMatches.length < currentTask.targetCount) return prev;
      const currentUids = new Set(currentMatches.map((entry) => entry.uid));
      const nextXp = prev.xp + currentTask.rewardXp;
      return {
        ...prev,
        keepnet: prev.keepnet.filter((entry) => !currentUids.has(entry.uid)),
        credits: prev.credits + currentTask.rewardCredits,
        totalEarnedCredits: prev.totalEarnedCredits + currentTask.rewardCredits,
        xp: nextXp,
        level: calcLevel(nextXp),
        completedQuestIds: [...prev.completedQuestIds, taskId],
      };
    });
  }, [showToast]);

  const handleRestToTime = useCallback(
    (targetHour: number, advanceDay: boolean) => {
      const cur = stateRef.current;
      const shouldAdvance = advanceDay || targetHour <= cur.timeOfDay;
      const nextDay = shouldAdvance ? cur.day + 1 : cur.day;
      const slot = nextDay * 4 + Math.floor(targetHour / 6);
      const nextWeather = WEATHER_CYCLE[slot % WEATHER_CYCLE.length];
      showToast(
        `Відпочинок у бункері завершено. Витривалість відновлено. Час виходу — ${String(Math.floor(targetHour)).padStart(2, '0')}:${targetHour % 1 === 0.5 ? '30' : '00'}.`
      );
      setGameState((prev) => ({
        ...prev,
        day: nextDay,
        timeOfDay: targetHour,
        weather: nextWeather,
        stamina: 100,
      }));
    },
    [showToast]
  );

  const handleHomeRest = useCallback(() => {
    const cur = stateRef.current;
    let nextTod = cur.timeOfDay + 8;
    let nextDay = cur.day;
    if (nextTod >= 24) { nextTod -= 24; nextDay += 1; }
    const nextWeather = WEATHER_CYCLE[(nextDay * 4 + Math.floor(nextTod / 6)) % WEATHER_CYCLE.length];
    setGameState((prev) => ({ ...prev, day: nextDay, timeOfDay: nextTod, weather: nextWeather, stamina: 100 }));
    showToast('Відпочинок удома завершено: витривалість відновлено.');
  }, [showToast]);

  const handleSaveTackleSet = useCallback((name: string) => {
    const cur = stateRef.current;
    const set: SavedTackleSet = {
      id: `home-set-${Date.now()}`, name: name.trim() || `Комплект ${cur.savedTackleSets?.length ? cur.savedTackleSets.length + 1 : 1}`,
      equippedRodId: cur.equippedRodId, equippedReelId: cur.equippedReelId, equippedLineId: cur.equippedLineId,
      equippedBaitId: cur.equippedBaitId, equippedFloatId: cur.equippedFloatId, equippedHookId: cur.equippedHookId,
      equippedSinkerId: cur.equippedSinkerId, equippedFeederId: cur.equippedFeederId, equippedBottomRigId: cur.equippedBottomRigId,
      equippedFlavoringId: cur.equippedFlavoringId, equippedAccessoryIds: [...cur.equippedAccessoryIds], equippedGearIds: [...cur.equippedGearIds],
    };
    setGameState((prev) => ({ ...prev, savedTackleSets: [...(prev.savedTackleSets ?? []), set] }));
    showToast(`Комплект «${set.name}» збережено вдома.`);
  }, [showToast]);

  const handleEquipTackleSet = useCallback((set: SavedTackleSet) => {
    setGameState((prev) => ({ ...prev, ...set, equippedGearIds: normalizeEquippedGearIds(set.equippedGearIds) }));
    showToast(`Комплект «${set.name}» встановлено.`);
  }, [showToast]);

  const handleDeleteTackleSet = useCallback((id: string) => {
    setGameState((prev) => ({ ...prev, savedTackleSets: (prev.savedTackleSets ?? []).filter((set) => set.id !== id) }));
    showToast('Збережений комплект видалено.');
  }, [showToast]);

  const handleHomeStoreFish = useCallback((uid: string) => {
    setGameState((prev) => {
      const fish = prev.keepnet.find((item) => item.uid === uid);
      return fish ? { ...prev, keepnet: prev.keepnet.filter((item) => item.uid !== uid), homeStoredFish: [...prev.homeStoredFish, fish] } : prev;
    });
  }, []);
  const handleHomeTakeFish = useCallback((uid: string) => {
    setGameState((prev) => {
      const fish = prev.homeStoredFish.find((item) => item.uid === uid);
      return fish ? { ...prev, homeStoredFish: prev.homeStoredFish.filter((item) => item.uid !== uid), keepnet: [...prev.keepnet, fish] } : prev;
    });
  }, []);
  const handleHomeStoreLoot = useCallback((uid: string) => {
    setGameState((prev) => {
      const item = prev.foundLoot.find((entry) => entry.uid === uid);
      return item ? { ...prev, foundLoot: prev.foundLoot.filter((entry) => entry.uid !== uid), homeStoredLoot: [...prev.homeStoredLoot, item] } : prev;
    });
  }, []);
  const handleHomeTakeLoot = useCallback((uid: string) => {
    setGameState((prev) => {
      const item = prev.homeStoredLoot.find((entry) => entry.uid === uid);
      return item ? { ...prev, homeStoredLoot: prev.homeStoredLoot.filter((entry) => entry.uid !== uid), foundLoot: [...prev.foundLoot, item] } : prev;
    });
  }, []);
  const handleHomeMountFish = useCallback((uid: string) => {
    setGameState((prev) => {
      const fish = prev.homeStoredFish.find((item) => item.uid === uid);
      return fish ? { ...prev, homeStoredFish: prev.homeStoredFish.filter((item) => item.uid !== uid), homeTrophyFish: [...prev.homeTrophyFish, fish] } : prev;
    });
  }, []);
  const handleHomeUnmountFish = useCallback((uid: string) => {
    setGameState((prev) => {
      const fish = prev.homeTrophyFish.find((item) => item.uid === uid);
      return fish ? { ...prev, homeTrophyFish: prev.homeTrophyFish.filter((item) => item.uid !== uid), homeStoredFish: [...prev.homeStoredFish, fish] } : prev;
    });
  }, []);
  const handleHomeMountLoot = useCallback((uid: string) => {
    setGameState((prev) => {
      const item = prev.homeStoredLoot.find((entry) => entry.uid === uid);
      return item ? { ...prev, homeStoredLoot: prev.homeStoredLoot.filter((entry) => entry.uid !== uid), homeTrophyLoot: [...prev.homeTrophyLoot, item] } : prev;
    });
  }, []);
  const handleHomeUnmountLoot = useCallback((uid: string) => {
    setGameState((prev) => {
      const item = prev.homeTrophyLoot.find((entry) => entry.uid === uid);
      return item ? { ...prev, homeTrophyLoot: prev.homeTrophyLoot.filter((entry) => entry.uid !== uid), homeStoredLoot: [...prev.homeStoredLoot, item] } : prev;
    });
  }, []);

  const handleFullBunkerRest = useCallback(() => {
    const cur = stateRef.current;
    let nextTod = cur.timeOfDay + 2.5;
    let nextDay = cur.day;
    if (nextTod >= 24) {
      nextTod -= 24;
      nextDay += 1;
    }
    audioEngine.playCatch(false);
    showToast('Повноцінний сон у Бункері Рокитне: витривалість відновлено!');
    setGameState((prev) => ({
      ...prev,
      day: nextDay,
      timeOfDay: nextTod,
      stamina: 100,
    }));
  }, [showToast]);

  const handleAdvanceWeather = useCallback(
    (targetWeather?: WeatherType) => {
      const cur = stateRef.current;
      const curIdx = WEATHER_CYCLE.indexOf(cur.weather);
      const nextWeather =
        targetWeather ?? WEATHER_CYCLE[(curIdx + 1) % WEATHER_CYCLE.length];
      let nextTod = cur.timeOfDay + 3.5;
      let nextDay = cur.day;
      if (nextTod >= 24) {
        nextTod -= 24;
        nextDay += 1;
      }
      const wLabels: Record<WeatherType, string> = {
        clear: 'Ясно',
        fog: 'Густий туман',
        rain: 'Мряка / Дощ',
      };
      showToast(`Зміна погоди на Поліссі: ${wLabels[nextWeather]}`);
      setGameState((prev) => ({
        ...prev,
        day: nextDay,
        timeOfDay: nextTod,
        weather: nextWeather,
      }));
    },
    [showToast]
  );

  const currentLoc = LOCATIONS[gameState.currentLocationId] ?? LOCATIONS.tomashgorod;
  const keepnetGearBonus = gameState.equippedGearIds.reduce(
    (s, id) => s + (GEAR_MAP[id]?.keepnetBonusKg ?? 0),
    0
  );
  const keepnetCap =
    (KEEPNET_UPGRADES[gameState.keepnetLevel - 1]?.capacityKg ?? 15) + keepnetGearBonus;
  const keepnetWeight = gameState.keepnet.reduce((s, f) => s + f.weightKg, 0);
  const activeGroundbaitLocs = Object.keys(gameState.activeGroundbaitByLoc) as LocationId[];
  const readyQuestsCount = QUESTS.filter(
    (q) =>
      !gameState.completedQuestIds.includes(q.id) &&
      (gameState.questProgress[q.id] ?? 0) >= q.targetCount
  ).length;

  return (
    <div
      className={`game-viewport relative w-screen h-screen overflow-hidden bg-[#060a08] ${screen !== 'CITY' && !showRiverIntro && !showBunkerIntro && !showGamePresentation ? 'dp-readable-game-type' : ''}`}
    >
      <Suspense fallback={<div className="dp-loading-screen fixed inset-0 z-[145] flex items-center justify-center bg-[#060a08] text-xs font-semibold text-emerald-100">Завантаження локації…</div>}>
      {!cloudSaveReady && screen === 'TITLE' && (
        <div className="dp-loading-screen dp-cloud-loading fixed inset-0 z-[150] flex items-center justify-center bg-black/65 text-sm font-bold text-emerald-100 backdrop-blur-sm">Завантаження профілю та збереження…</div>
      )}
      {/* Немає дубльованого меню акаунта: стартові кнопки гри залишаються єдиними. */}
      <video
        ref={presentationVideoRef}
        className={showGamePresentation ? "presentation-video-enter fixed inset-0 z-[100] h-full w-full object-cover bg-black" : "hidden"}
        muted
        playsInline
        preload="none"
        onEnded={finishGamePresentation}
        onError={finishGamePresentation}
        src={`${import.meta.env.BASE_URL}Presentation_and_promo_video_340f25b1.mp4`}
      />
      {showRiverIntro && (
        <div className="river-intro-enter fixed inset-0 z-[120] bg-black">
          <video
            className="h-full w-full object-cover"
            autoPlay
            muted={muted}
            playsInline
            preload="none"
            onEnded={() => setShowRiverIntro(false)}
            onError={() => setShowRiverIntro(false)}
            src={`${import.meta.env.BASE_URL}assets/aistudio/Stalker_goes_fishing_93c283a9.mp4`}
          />
        </div>
      )}
      <audio
        ref={presentationAudioRef}
        preload="none"
        muted={muted}
        src={`${import.meta.env.BASE_URL}${encodeURIComponent('Полісся на заставку_2026_11_25_18_24_12.mp3')}`}
      />
      {screen === 'TITLE' && (
        <>
          <div className="absolute inset-0 z-10">
            <TitleScreen
              menuVisible={cloudSaveReady}
              hasSave={hasCloudSave || existingSave !== null}
              onNewGame={handleNewGame}
              onContinue={handleContinue}
            />
          </div>

        </>
      )}

      {screen === 'HOME' && (
        <HomeView
          gameState={gameState}
          savedTackleSets={gameState.savedTackleSets ?? []}
          onBack={() => setScreen('MAP')}
          onOpenInventory={openInventory}
          discovered={gameState.discovered}
          onSaveTackleSet={handleSaveTackleSet}
          onEquipTackleSet={handleEquipTackleSet}
          onDeleteTackleSet={handleDeleteTackleSet}
          onUseConsumable={handleUseConsumable}
          onRest={handleHomeRest}
          onStoreFish={handleHomeStoreFish}
          onTakeFish={handleHomeTakeFish}
          onStoreLoot={handleHomeStoreLoot}
          onTakeLoot={handleHomeTakeLoot}
          onMountFish={handleHomeMountFish}
          onUnmountFish={handleHomeUnmountFish}
          onMountLoot={handleHomeMountLoot}
          onUnmountLoot={handleHomeUnmountLoot}
        />
      )}

      {screen === 'CITY' && (
        <CityView
          userId={user.uid}
          playerName={displayName || user.displayName || 'Гравець'}
          playerAvatar={user.photoURL || ''}
          credits={gameState.credits}
          goldCoins={gameState.goldCoins ?? 0}
          amberShards={gameState.amberShards ?? 0}
          gameState={gameState}
          onCompleteRestaurantTask={handleCompleteRestaurantTask}
          onSellMarketFish={handleSellFish}
          onSellMarketWildlife={handleSellWildlife}
          onSellMarketLoot={handleSellLoot}
          onSellPawnshopLoot={handleSellPawnshopLoot}
          onSellMarketInventory={handleSellMarketInventory}
          onSellAmberProduct={handleSellAmberProduct}
          onSellAmberRaw={handleSellAmberRaw}
          onExchangeAmberRaw={handleExchangeAmberRaw}
          onStartAmberProduction={handleStartAmberProduction}
          onCollectAmberProduct={handleCollectAmberProduct}
          onSellAllMarketGoods={handleSellAllMarketGoods}
          onBuyMarketLoot={handleBuyMarketLoot}
          onUpdateThiefDailyStock={handleUpdateThiefDailyStock}
          onBuyVehicle={handleBuyVehicle}
          onBuyRod={handleBuyOrEquipRod}
          onBuyReel={handleBuyOrEquipReel}
          onBuyLine={handleBuyOrEquipLine}
          onBuyFloat={handleBuyOrEquipFloat}
          onBuyFeeder={handleBuyOrEquipFeeder}
          onBuyHook={handleBuyOrEquipHook}
          onBuySinker={handleBuyOrEquipSinker}
          onBuyBottomRig={handleBuyOrEquipBottomRig}
          onBuyGear={handleBuyOrToggleGearItem}
          onBuyPremiumGear={handleBuyPremiumGear}
          onBuyBait={handleBuyBaitPack}
          onBuyFlavoring={handleBuyFlavoringPack}
          onBuyGroundbait={handleBuyGroundbaitPack}
          onBuyConsumable={handleBuyConsumable}
          onBack={() => setScreen('MAP')}
          onChangeCredits={(delta) => setGameState((current) => ({ ...current, credits: Math.max(0, current.credits + delta) }))}
        />
      )}

      {screen === 'MAP' && (
        <PolissiaMapView
          userId={user.uid}
          currentLocationId={gameState.currentLocationId}
          day={gameState.day}
          timeOfDay={gameState.timeOfDay}
          weather={gameState.weather}
          credits={gameState.credits}
          goldCoins={gameState.goldCoins ?? 0}
          amberShards={gameState.amberShards ?? 0}
          level={gameState.level}
          keepnetCount={gameState.keepnet.length}
          keepnetWeightKg={keepnetWeight}
          keepnetCapacityKg={keepnetCap}
          readyQuestsCount={readyQuestsCount}
          visitedLocationIds={gameState.visitedLocationIds}
          activeGroundbaitLocs={activeGroundbaitLocs}
          muted={muted}
          onSelectDestination={handleSelectDestination}
          onOpenAmberBanyky={() => setScreen('AMBER_BANYKY')}
          onOpenHome={() => setScreen('HOME')}
          onOpenQuests={openQuests}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'AMBER_BANYKY' && (
        <AmberBanykyView
          gameState={gameState}
          onBack={() => setScreen('MAP')}
          onResolveSpot={handleResolveAmberSpot}
        />
      )}

      {screen === 'DETECTOR' && (
        <DetectorBunkerView
          mapImageUrl={MAP_IMAGE_URL}
          locationId="zone-9"
          locationName="Зона 9 · Полісся"
          gameState={gameState}
          muted={muted}
          onFindLoot={handleFindLoot}
          onRecordMiss={handleDetectorMiss}
          onDamageTackle={handleDamageTackle}
          onBack={() => setScreen('MAP')}
          onConsumeTreasureMap={() => setGameState((prev) => ({ ...prev, treasureMapActive: false }))}
        />
      )}

      {screen === 'CHAPEL_2D' && gameState.currentLocationId === 'forgotten_chapel' && (
        <ForgottenChapel2DView
          onBack={() => setScreen('MAP')}
          onEnter3D={() => setScreen('CHAPEL_3D')}
        />
      )}

      {screen === 'CHAPEL_3D' && gameState.currentLocationId === 'forgotten_chapel' && (
        <iframe
          title="Забута каплиця — 3D-локація"
          src={`${import.meta.env.BASE_URL}assets/forgotten-chapel/dist/index.html`}
          className="fixed inset-0 z-[1] h-[100dvh] w-screen border-0 bg-[#0e1410]"
          allow="autoplay; fullscreen"
          referrerPolicy="same-origin"
          ref={chapelGameFrameRef}
          onLoad={() => sendChapelGameSync()}
        />
      )}

      {screen === 'RESERVE_HUNT' && gameState.currentLocationId === 'rivnensky_reserve' && (
        <iframe
          title="Заповідник — Заборонена пуща, 3D-полювання"
          key={import.meta.env.VITE_BUILD_ID || 'dev'}
          src={`${import.meta.env.BASE_URL}assets/reserve-hunt/app/index.html?v=${encodeURIComponent(import.meta.env.VITE_BUILD_ID || 'dev')}`}
          className="fixed inset-0 z-[2] h-[100dvh] w-screen border-0 bg-[#080d0b]"
          allow="autoplay; fullscreen"
          referrerPolicy="same-origin"
        />
      )}

      {screen === 'FISHING' && !currentLoc.isBunker && !currentLoc.isCity && !currentLoc.is3D && (
        <FishingView
          key={currentLoc.id}
          location={currentLoc}
          gameState={gameState}
          muted={muted}
          isModalOpen={showInventory || showQuests || showJournal || showProfile}
          onToggleMute={handleToggleMute}
          onSelectBait={handleSelectBait}
          onConsumeBait={handleConsumeBait}
          onLineSnap={handleLineSnap}
          onThrowGroundbait={handleThrowGroundbait}
          onCatchFish={handleCatchFish}
          onFindLoot={handleFindLoot}
          onRecordMiss={handleDetectorMiss}
          onConsumeTreasureMap={() => setGameState((prev) => ({ ...prev, treasureMapActive: false }))}
          onUseConsumable={handleUseConsumable}
          onClockAndRadTick={handleClockAndRadTick}
          onSelectRod={handleBuyOrEquipRod}
          onSelectReel={handleBuyOrEquipReel}
          onSelectLine={handleBuyOrEquipLine}
          onSelectFloat={handleBuyOrEquipFloat}
          onSelectFeeder={handleBuyOrEquipFeeder}
          onSelectHook={handleEquipHook}
          onSelectSinker={handleEquipSinker}
          onSelectFlavoring={handleSelectFlavoring}
          onDamageTackle={handleDamageTackle}
          onOpenMap={() => setScreen('MAP')}
        />
      )}

      {screen === 'BUNKER' && (
        <BunkerView
          gameState={gameState}
          playIntro={showBunkerIntro}
          onIntroEnded={() => setShowBunkerIntro(false)}
          muted={muted}

          onToggleMute={handleToggleMute}
          onOpenMap={() => setShowBunkerMap(true)}

          onSellFish={handleSellFish}
          onSellAll={handleSellAll}
          onSellLoot={handleSellLoot}
          onSellAllLoot={handleSellAllLoot}
          onHaggleBaryga={handleHaggleBaryga}
          onBuyMarketBundle={handleBuyMarketBundle}
          onBuyOrEquipReel={handleBuyOrEquipReel}
          onBuyOrEquipLine={handleBuyOrEquipLine}
          onBuyOrEquipFloat={handleBuyOrEquipFloat}
          onBuyOrEquipFeeder={handleBuyOrEquipFeeder}
          onBuyOrToggleGearItem={handleBuyOrToggleGearItem}
          onBuyBaitPack={handleBuyBaitPack}
          onBuyFlavoringPack={handleBuyFlavoringPack}
          onBuyGroundbaitPack={handleBuyGroundbaitPack}
          onBuyConsumable={handleBuyConsumable}
          onRepairTackle={handleRepairTackle}
          onUpgradeKeepnet={handleUpgradeKeepnet}
          onUpgradeDetector={handleUpgradeDetector}
          onUseConsumable={handleUseConsumable}
          onClaimQuest={handleClaimQuest}
          onRestToTime={handleRestToTime}
          onFullRest={handleFullBunkerRest}
          onAdvanceWeather={handleAdvanceWeather}
        />
      )}

      {screen === 'BUNKER' && showBunkerMap && (
        <PolissiaMapView
          compact
          userId={user.uid}
          currentLocationId={gameState.currentLocationId} day={gameState.day} timeOfDay={gameState.timeOfDay}
          weather={gameState.weather} credits={gameState.credits} goldCoins={gameState.goldCoins ?? 0} amberShards={gameState.amberShards ?? 0} level={gameState.level}
          keepnetCount={gameState.keepnet.length} keepnetWeightKg={keepnetWeight}
          keepnetCapacityKg={keepnetCap} readyQuestsCount={readyQuestsCount}
          visitedLocationIds={gameState.visitedLocationIds} activeGroundbaitLocs={activeGroundbaitLocs}
          onSelectDestination={handleSelectDestination}
          onOpenAmberBanyky={() => setScreen('AMBER_BANYKY')}
          muted={muted} onToggleMute={handleToggleMute}
          onOpenHome={() => { setShowBunkerMap(false); setScreen('HOME'); }}
          onClose={() => setShowBunkerMap(false)}
          onOpenQuests={openQuests}
        />
      )}
      {screen !== 'TITLE' && screen !== 'HOME' && !showProfile && !showInventory && !showJournal && !showQuests && (
        <nav aria-label="Навігація гри" data-collapsed={isPrimaryDockCollapsed ? 'true' : 'false'} className={`game-primary-dock fixed z-[260]${isPrimaryDockCollapsed ? ' game-primary-dock-collapsed' : ''}`} onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()} onPointerCancel={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
          <button type="button" className="game-dock-toggle" aria-expanded={!isPrimaryDockCollapsed} aria-label={isPrimaryDockCollapsed ? 'Показати панель іконок' : 'Сховати панель іконок'} title={isPrimaryDockCollapsed ? 'Показати іконки' : 'Сховати іконки'}
            onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()} onPointerCancel={(event) => event.stopPropagation()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); setIsPrimaryDockCollapsed((collapsed) => !collapsed); }}>
            {isPrimaryDockCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </button>
          {!isPrimaryDockCollapsed && <>
            <button type="button" onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()}
              onClick={(event) => { event.preventDefault(); event.stopPropagation(); window.dispatchEvent(new Event('polissia:open-chat')); }}
              className="game-dock-button" aria-label="Відкрити чат" title="Чат">
              <MessageCircle className="h-7 w-7" />
            </button>
            <button type="button" onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()}
              onClick={(event) => { event.preventDefault(); event.stopPropagation(); openInventory(); }}
              className="game-dock-button" aria-label="Відкрити рюкзак" title="Рюкзак">
              <img src={`${import.meta.env.BASE_URL}assets/рюкзак.webp`} alt="" className="h-9 w-9 rounded-full object-contain" />
            </button>
            <button type="button" onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()}
              onClick={(event) => { event.preventDefault(); event.stopPropagation(); openProfile(); }}
              className="game-dock-button" aria-label="Мій акаунт" title="Мій акаунт">
              {user.photoURL ? <img src={user.photoURL} alt="" className="h-9 w-9 rounded-full object-cover" /> : <UserRound className="h-7 w-7" />}
            </button>
            <button type="button" onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()}
              onClick={(event) => { event.preventDefault(); event.stopPropagation(); closeGamePanels(); if (screen === 'BUNKER') setShowBunkerMap(true); else setScreen('MAP'); }}
              className="game-dock-button" aria-label="Відкрити карту" title="Карта">
              <img src={MAP_IMAGE_URL} alt="" className="h-9 w-9 rounded-full object-cover" />
            </button>
          </>}
        </nav>
      )}

{screen !== 'TITLE' && screen !== 'HOME' && cloudSaveReady && <CityChat externalTrigger hidden={showProfile || showInventory || showJournal || showQuests} />}

      {showProfile && (
        <PlayerProfileModal
          user={user}
          displayName={displayName}
          gameState={gameState}
          onOpenInventory={openInventory}
          onSignOut={async () => {
            const snapshot = stateRef.current;
            persistLocalSave(snapshot, getCloudRevision(), user.uid);
            const saved = await saveGame(snapshot);
            if (!saved) throw new Error('Не вдалося підтвердити хмарне збереження. Спробуй ще раз, щоб не ризикувати прогресом.');
            cloudSaveDirtyRef.current = false;
            await signOutGame();
          }}
          onClose={closeGamePanels}
        />
      )}

      {showInventory && (
        <InventoryModal
          gameState={gameState}
          initialTab={inventoryInitialTab}
          inFishing={screen === 'FISHING'}
          onEquipRod={handleEquipOwnedRod}
          onEquipReel={handleBuyOrEquipReel}
          onEquipLine={handleBuyOrEquipLine}
          onEquipFloat={handleBuyOrEquipFloat}
          onEquipFeeder={handleEquipOwnedFeeder}
          onEquipHook={handleEquipHook}
          onEquipSinker={handleEquipSinker}
          onEquipBottomRig={handleEquipBottomRig}
          onToggleGearItem={handleBuyOrToggleGearItem}
          onEquipBait={handleSelectBait}
          onThrowGroundbait={handleThrowGroundbait}
          onSelectFlavoring={handleSelectFlavoring}
          onUseConsumable={handleUseConsumable}
          onProcessWildlife={handleProcessWildlife}
          onClose={closeGamePanels}
        />
      )}

      {chapelDiscovery && (
        <ChapelDiscoveryModal itemId={chapelDiscovery.itemId} vdi={chapelDiscovery.vdi} metal={chapelDiscovery.metal} depthCm={chapelDiscovery.depthCm} foundDay={gameState.day} onClose={() => setChapelDiscovery(null)} />
      )}

      {showJournal && (
        <JournalModal
          gameState={gameState}
          onClose={closeGamePanels}
        />
      )}

      {showQuests && (
        <QuestsModal
          gameState={gameState}
          onClose={closeGamePanels}
        />
      )}

      <WindowSystem />

      {saveStatus.startsWith('Конфлікт збережень:') && screen !== 'TITLE' && (
        <div role="alert" className="dp-save-conflict-toast fixed top-3 left-1/2 z-[260] w-[min(92vw,520px)] -translate-x-1/2 rounded-xl border border-amber-400/40 bg-[#171208]/95 px-4 py-3 text-center text-xs font-semibold text-amber-100 shadow-2xl">
          {saveStatus} Не очищай дані браузера.
        </div>
      )}

      {toast && (
        <div className="dp-game-toast fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 py-2 bg-[#0a1510]/95 border border-emerald-400/40 rounded-md shadow-xl text-xs font-medium text-emerald-100 whitespace-nowrap">
          {toast}
        </div>
      )}

      {hospitalTreatmentEndsAt > hospitalNow && screen !== 'TITLE' && (
        <section role="alert" aria-live="assertive" className="dp-hospital-screen fixed inset-0 z-[500] flex items-end justify-center overflow-hidden bg-black text-white">
          <img
            src={`${import.meta.env.BASE_URL}assets/hospital/file_00000000e0bc8210be7857438511370d.png`}
            alt="Лікарняна палата та лікар"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-black/45" />
          <div className="dp-hospital-card relative z-10 mb-[max(18px,env(safe-area-inset-bottom))] mx-3 w-full max-w-xl rounded-2xl border-2 border-[#9a7444] bg-[#111512]/95 p-5 text-center shadow-2xl backdrop-blur-sm">
            <p className="text-[10px] font-black tracking-[.2em] text-amber-200">МІСЬКА ЛІКАРНЯ · РОКИТНЕ</p>
            <h2 className="mt-2 text-xl font-black">Ти проходиш лікування</h2>
            <p className="mt-2 text-sm text-white/90">Ти погано виглядаєш. Ми тебе пролікуємо.</p>
            <p className="mt-4 text-[10px] font-black tracking-[.18em] text-emerald-200">ДО ЗАВЕРШЕННЯ ЛІКУВАННЯ</p>
            <p className="mt-1 text-4xl font-black tabular-nums text-white">
              {Math.floor((hospitalTreatmentEndsAt - hospitalNow) / 3600000).toString().padStart(2,'0')}:{Math.floor(((hospitalTreatmentEndsAt - hospitalNow) % 3600000) / 60000).toString().padStart(2,'0')}:{Math.floor(((hospitalTreatmentEndsAt - hospitalNow) % 60000) / 1000).toString().padStart(2,'0')}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-white/75">Тимчасовий режим: ти можеш одразу залишити лікарню та продовжити гру.</p>
            <button
              type="button"
              onClick={() => {
                try { localStorage.removeItem(hospitalTimerKey); } catch { /* storage may be unavailable */ }
                setHospitalTreatmentEndsAt(0);
                setHospitalNow(Date.now());
              }}
              className="mt-5 w-full rounded-xl border border-emerald-300/60 bg-emerald-800 px-5 py-3 text-base font-black text-white shadow-lg active:scale-[.98]"
            >
              Вийти з лікарні
            </button>
          </div>
        </section>
      )}
      </Suspense>

      {user.uid === 'hopzl7sDg6RIIXXZw8hXIoyxbX93' && ['blazhove', 'kysorychi', 'flooded_square'].includes(new URLSearchParams(window.location.search).get('waterEditor') || '') && (
        <Suspense fallback={<div className="fixed inset-0 z-[9999] bg-black text-white p-4">Завантаження редактора меж водойми…</div>}>
          {new URLSearchParams(window.location.search).get('waterEditor') === 'kysorychi' ? (
            <BlazhoveWaterEditor imageUrl={LOCATIONS.kysorychi?.backdropPhotoUrl} locationTitle="Кисоричі · Торф’яне болото" filePrefix="kysorychi" />
          ) : new URLSearchParams(window.location.search).get('waterEditor') === 'flooded_square' ? (
            <BlazhoveWaterEditor imageUrl={LOCATIONS.flooded_square?.backdropPhotoUrl} locationTitle="Затоплений сквер · Рокитне" filePrefix="flooded-square" initialPoints={FLOODED_SQUARE_WATER_POLY_UV.map(([x, y]) => ({ x, y }))} />
          ) : (
            <BlazhoveWaterEditor imageUrl={LOCATIONS.blazhove?.backdropPhotoUrl} />
          )}
        </Suspense>
      )}

      {screen !== 'TITLE' && screen !== 'MAP' && (
        <div
          aria-label="Поточна локація"
          className={`pointer-events-none select-none fixed left-2 z-[189] max-w-[68vw] truncate rounded-md border border-white/15 bg-black/55 px-2 py-1 text-[11px] font-semibold leading-tight text-white shadow-md backdrop-blur-sm ${topPanelExpanded ? 'top-[calc(env(safe-area-inset-top)+3.25rem)]' : 'top-[calc(env(safe-area-inset-top)+0.5rem)]'}`}
          style={{ userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties}
        >
          {screen === 'HOME' ? 'мій дім' : currentLoc.name.toLocaleLowerCase('uk-UA')}
        </div>
      )}

      {screen !== 'TITLE' && !showProfile && !showInventory && !showJournal && !showQuests && (
        <>
          {topPanelExpanded ? (
            <header aria-label="Панель гри" className="dp-game-statusbar fixed inset-x-0 top-0 z-[190] border-b border-emerald-100/20 bg-gradient-to-b from-[#101c16]/95 to-[#07100c]/90 px-1 pt-[env(safe-area-inset-top)] shadow-[0_4px_18px_rgba(0,0,0,.48)] backdrop-blur-lg">
              <div className="flex h-12 w-full items-center gap-1 overflow-hidden whitespace-nowrap">
                <button type="button" onClick={() => { closeGamePanels(); if (screen === 'CHAPEL_3D') setScreen('CHAPEL_2D'); else if (screen === 'MAP') setScreen(currentLoc.isBunker ? 'BUNKER' : currentLoc.isCity ? 'CITY' : currentLoc.is3D ? 'CHAPEL_2D' : 'FISHING'); else if (screen === 'BUNKER' && showBunkerMap) setShowBunkerMap(false); else setScreen('MAP'); }} aria-label="Назад" title="Назад" className="flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-100/25 bg-emerald-950/55 text-emerald-100 shadow-inner active:scale-95">
                  <ArrowLeft className="h-5 w-5" strokeWidth={2.5} />
                </button>
                <div aria-label="Баланс гравця" className="flex min-w-0 flex-1 items-center justify-start gap-1 overflow-hidden">
                  <span title="Гривні" aria-label="Баланс гривень" className="flex min-w-0 items-center gap-0.5 rounded-lg border border-amber-300/20 bg-amber-300/10 px-1.5 py-1 text-[9px] font-extrabold tabular-nums text-amber-100"><img src={import.meta.env.BASE_URL + 'icons/game/46_hryvnia.webp'} alt="" aria-hidden="true" className="h-4 w-4 shrink-0 rounded-sm object-cover" /><span className="truncate">{Math.floor(gameState.credits).toLocaleString('uk-UA')}</span></span>
                  <span title="Золоті монети" aria-label="Баланс золотих монет" className="flex min-w-0 items-center gap-0.5 rounded-lg border border-yellow-200/20 bg-yellow-200/10 px-1.5 py-1 text-[9px] font-extrabold tabular-nums text-yellow-100"><img src={import.meta.env.BASE_URL + 'icons/game/47_gold.webp'} alt="" aria-hidden="true" className="h-4 w-4 shrink-0 rounded-sm object-cover" /><span className="truncate">{(gameState.goldCoins ?? 0).toLocaleString('uk-UA')}</span></span>
                  <span title="Бурштинова валюта" aria-label="Баланс бурштинової валюти" className="flex min-w-0 items-center gap-0.5 rounded-lg border border-orange-300/20 bg-orange-300/10 px-1.5 py-1 text-[9px] font-extrabold tabular-nums text-orange-100"><img src={import.meta.env.BASE_URL + 'icons/game/48_amber_currency.webp'} alt="" aria-hidden="true" className="h-4 w-4 shrink-0 rounded-sm object-cover" /><span className="truncate">{(gameState.amberShards ?? 0).toLocaleString('uk-UA', { maximumFractionDigits: 3 })}</span></span>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button type="button" onClick={handleToggleMute} aria-label={muted ? 'Увімкнути звук' : 'Вимкнути звук'} aria-pressed={!muted} title={muted ? 'Увімкнути звук' : 'Вимкнути звук'} className="relative flex h-9 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-200/15 bg-amber-300/10 text-amber-100 active:bg-white/10"><img src={import.meta.env.BASE_URL + 'icons/game/10_audio.webp'} alt="" aria-hidden="true" className="h-6 w-6 rounded object-cover" />{muted && <span className="absolute inset-x-1 top-1/2 h-0.5 -rotate-45 bg-white shadow-[0_0_2px_black]" />}</button>
                </div>
                <span aria-label="Ігровий час" title={`День ${gameState.day}`} className="flex shrink-0 items-center rounded-lg border border-sky-200/15 bg-sky-300/10 px-1.5 py-1 text-[9px] font-black tabular-nums text-sky-100">{formatClock(gameState.timeOfDay).clock}</span>
                <button type="button" onClick={toggleTopPanel} aria-label="Сховати всю панель" title="Сховати всю панель" aria-expanded="true" className="flex h-9 w-7 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-black/35 text-white shadow-md active:scale-95">
                  <ChevronUp className="h-5 w-5" strokeWidth={2.5} />
                </button>
              </div>
            </header>
          ) : (
            <button type="button" onClick={toggleTopPanel} aria-label="Показати панель" title="Показати панель" aria-expanded="false" className="dp-game-statusbar-toggle fixed right-2 top-[env(safe-area-inset-top)] z-[191] flex h-9 w-10 items-center justify-center rounded-b-xl border border-t-0 border-emerald-100/30 bg-[#07100c]/75 text-emerald-50 shadow-lg backdrop-blur-md active:scale-95">
              <ChevronDown className="h-5 w-5" strokeWidth={2.5} />
            </button>
          )}
        </>
      )}
    </div>
  );
}
