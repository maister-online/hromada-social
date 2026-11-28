import { useCallback, useEffect, useRef, useState } from 'react';
import { Backpack } from 'lucide-react';
import { BestiaryModal } from './components/BestiaryModal';
import { BunkerView } from './components/BunkerView';
import { FishingView } from './components/FishingView';
import { InventoryModal } from './components/InventoryModal';
import { JournalModal } from './components/JournalModal';
import { PolissiaMapView } from './components/PolissiaMapView';
import { QuestsModal } from './components/QuestsModal';
import { TitleScreen } from './components/TitleScreen';
import { HomeView } from './components/HomeView';
import { CityView } from './components/CityView';
import { audioEngine } from './game/audio';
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
  MARKET_BUNDLES,
  QUESTS,
  RADSUIT_UPGRADES,
  REELS,
  RODS,
  ROD_MAP,
  SINKERS,
  formatClock,
} from './game/data';
import {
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

const SAVE_KEY = 'polissia_fishing_save_v1';
const MAP_BGM_TRACK_URL = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Музика на карту_2026_11_26_10_12_26.mp3')}`;

const WEATHER_CYCLE: WeatherType[] = ['clear', 'fog', 'rain'];

function calcLevel(xp: number): number {
  return Math.floor(xp / 250) + 1;
}

function createFreshSave(): SaveState {
  return {
    day: 1,
    timeOfDay: 6.5,
    weather: 'clear',
    credits: 180,
    goldCoins: 0,
    amberShards: 0,
    xp: 0,
    level: 1,
    radiation: 0,
    hunger: 100,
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
    equippedGearIds: [],
    keepnetLevel: 1,
    radSuitLevel: 0,
    ownedRodIds: ['rod_bamboo'],
    ownedReelIds: ['reel_simple'],
    ownedLineIds: ['line_mono_4'],
    ownedFloatIds: ['float_wood'],
    ownedHookIds: ['hook_small'],
    ownedSinkerIds: ['sinker_small'],
    ownedFeederIds: ['feeder_none'],
    ownedAccessoryIds: [],
    ownedBottomRigIds: ['brig_none'],
    ownedGearIds: [],
    baitInventory: {
      worm: 20,
      bloodworm: 8,
    },
    flavoringInventory: {},
    groundbaitInventory: {
      gb_universal: 2,
    },
    consumableInventory: {
      antirad_ai2: 1,
      energy_stalker: 1,
      herbal_tea: 1,
    },
    itemDurability: {
      rod_bamboo: 100,
      reel_simple: 100,
      line_mono_4: 100,
    },
    foundLoot: [],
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

function loadSavedGame(): SaveState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveState> & { sanity?: number };
    if (!parsed || !parsed.equippedRodId) return null;
    const { sanity: _legacySanity, ...saved } = parsed;
    const base = createFreshSave();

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
      weather: parsed.weather === 'fog' || parsed.weather === 'rain' ? parsed.weather : 'clear',
      ownedRodIds: parsed.ownedRodIds?.length ? parsed.ownedRodIds : base.ownedRodIds,
      ownedReelIds: parsed.ownedReelIds?.length ? parsed.ownedReelIds : base.ownedReelIds,
      ownedLineIds: parsed.ownedLineIds?.length ? parsed.ownedLineIds : base.ownedLineIds,
      ownedFloatIds: parsed.ownedFloatIds?.length ? parsed.ownedFloatIds : base.ownedFloatIds,
      ownedHookIds: parsed.ownedHookIds?.length ? parsed.ownedHookIds : base.ownedHookIds,
      ownedSinkerIds: parsed.ownedSinkerIds?.length ? parsed.ownedSinkerIds : base.ownedSinkerIds,
      ownedFeederIds: parsed.ownedFeederIds?.length ? parsed.ownedFeederIds : base.ownedFeederIds,
      ownedAccessoryIds: (parsed.ownedAccessoryIds ?? []).filter((id) =>
        ACCESSORIES.some((item) => item.id === id)
      ),
      ownedBottomRigIds: (() => {
        const validIds = (parsed.ownedBottomRigIds ?? []).filter((id) =>
          BOTTOM_RIGS.some((item) => item.id === id)
        );
        return validIds.length ? validIds : base.ownedBottomRigIds;
      })(),
      ownedGearIds: (parsed.ownedGearIds ?? []).filter((id) =>
        GEAR_ITEMS.some((item) => item.id === id)
      ),
      equippedAccessoryIds: (parsed.equippedAccessoryIds ?? []).filter((id) =>
        ACCESSORIES.some((item) => item.id === id)
      ),
      equippedGearIds: (parsed.equippedGearIds ?? []).filter((id) =>
        GEAR_ITEMS.some((item) => item.id === id)
      ),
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
        ...(parsed.consumableInventory ?? {}),
      },
      itemDurability: {
        ...base.itemDurability,
        ...(parsed.itemDurability ?? {}),
      },
      foundLoot: parsed.foundLoot ?? [],
      hunger: typeof parsed.hunger === 'number' ? Math.max(0, Math.min(100, parsed.hunger)) : 100,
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
    return null;
  }
}

export default function App() {
  const { user, displayName, saveStatus, saveGame, loadGame, signOutGame } = useOnlineGame();
  const [cloudSaveReady, setCloudSaveReady] = useState(false);
  const [hasCloudSave, setHasCloudSave] = useState(false);
  const [cloudSaveMessage, setCloudSaveMessage] = useState('Підключення до сервера…');
  const [existingSave] = useState<SaveState | null>(() => loadSavedGame());
  const [gameState, setGameState] = useState<SaveState>(() => existingSave ?? createFreshSave());
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [showGamePresentation, setShowGamePresentation] = useState(false);
  const [showRiverIntro, setShowRiverIntro] = useState(false);
  const [showBunkerIntro, setShowBunkerIntro] = useState(false);
  const [showCityPromo, setShowCityPromo] = useState(false);
  const [cityPromoFadingOut, setCityPromoFadingOut] = useState(false);
  const [cityPromoNeedsStart, setCityPromoNeedsStart] = useState(false);
  const cityPromoVideoRef = useRef<HTMLVideoElement | null>(null);
  const presentationVideoRef = useRef<HTMLVideoElement | null>(null);
  const presentationAudioRef = useRef<HTMLAudioElement | null>(null);
  const mapMusicRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(false);
  // Фонова музика за замовчуванням увімкнена, але звучить тільки в бункері.
  const [showBestiary, setShowBestiary] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showQuests, setShowQuests] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showBunkerMap, setShowBunkerMap] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [exitBusy, setExitBusy] = useState(false);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;
  const toastTimerRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const cloudSave = await loadGame();
      if (!active) return;
      if (cloudSave) {
        setGameState(cloudSave);
        setHasCloudSave(true);
        setCloudSaveMessage('Онлайн-збереження завантажено');
      } else if (existingSave) {
        // Migrate the old device save into the first signed-in player account.
        const migrated = await saveGame(existingSave);
        if (!active) return;
        setGameState(existingSave);
        setHasCloudSave(migrated);
        setCloudSaveMessage(migrated ? 'Старе збереження перенесено в акаунт' : 'Локальне збереження; хмара недоступна');
      } else {
        setCloudSaveMessage('Новий профіль гравця');
      }
      setCloudSaveReady(true);
    })().catch((error) => {
      console.error('Initial cloud load:', error);
      if (active) {
        setCloudSaveMessage('Не вдалося перевірити хмарне збереження');
        setCloudSaveReady(true);
      }
    });
    return () => { active = false; };
  }, [user.uid, loadGame, saveGame, existingSave]);


  useEffect(() => {
    audioEngine.setMusicEnabled(false);
    return audioEngine.installUnlockListener();
  }, []);

  useEffect(() => {
    if (screen === 'BUNKER' && !showBunkerMap) {
      audioEngine.init();
      audioEngine.setMusicEnabled(true);
      audioEngine.startBackgroundMusic();
      return;
    }
    // Музика бункера вимикається на водоймі та під час відкритої карти.
    audioEngine.setMusicEnabled(false);
  }, [screen, showBunkerMap]);

  useEffect(() => {
    // Одна й та сама музика безперервно звучить на карті, у проморолику міста та в самому місті.
    // Перехід між цими екранами не повинен перезапускати або зупиняти аудіо.
    const shouldPlayMapTrack =
      !muted &&
      (screen === 'MAP' || screen === 'CITY' || showCityPromo || (screen === 'BUNKER' && showBunkerMap));

    if (!mapMusicRef.current) {
      const audio = new Audio(MAP_BGM_TRACK_URL);
      audio.loop = true;
      audio.preload = 'auto';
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
  }, [screen, showBunkerMap, showCityPromo, muted]);

  useEffect(() => () => {
    mapMusicRef.current?.pause();
    mapMusicRef.current = null;
  }, []);

  useEffect(() => {
    if (screen === 'TITLE' || !cloudSaveReady) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
    } catch {
      // Ignore quota errors
    }
  }, [gameState, screen]);


  useEffect(() => {
    if (!cloudSaveReady || screen === 'TITLE' || showGamePresentation) return;
    const timer = window.setTimeout(async () => {
      const saved = await saveGame(gameState);
      setCloudSaveMessage(saved ? 'Автозбереження в хмарі' : 'Помилка онлайн-збереження');
      if (saved) setHasCloudSave(true);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [gameState, screen, showGamePresentation, cloudSaveReady, saveGame]);

  // Додатковий захист: періодичне збереження та збереження при згортанні/закритті вкладки.
  // На мобільних браузерах асинхронне збереження під час фактичного закриття не гарантоване,
  // тому основний захист — автозбереження з паузою 1,8 с і цей резервний механізм.
  useEffect(() => {
    if (!cloudSaveReady) return;
    const saveCurrent = () => {
      const snapshot = stateRef.current;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot)); } catch { /* quota */ }
      void saveGame(snapshot);
    };
    const interval = window.setInterval(saveCurrent, 30000);
    const onVisibilityChange = () => { if (document.visibilityState === 'hidden') saveCurrent(); };
    const onPageHide = () => saveCurrent();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [cloudSaveReady, saveGame]);

  const handleManualCloudSave = useCallback(async () => {
    const saved = await saveGame(stateRef.current);
    setCloudSaveMessage(saved ? 'Гру збережено на сервері' : 'Не вдалося зберегти гру');
    if (saved) {
      setHasCloudSave(true);
      showToast('Збереження успішно записано в акаунт.');
    } else {
      showToast('Помилка онлайн-збереження. Перевір підключення та правила Firebase.');
    }
  }, [saveGame, showToast]);

  const handleConfirmSignOut = useCallback(async (saveBeforeExit: boolean) => {
    setExitBusy(true);
    if (saveBeforeExit) {
      const saved = await saveGame(stateRef.current);
      if (!saved) {
        setExitBusy(false);
        setCloudSaveMessage('Не вдалося зберегти. Ти залишився у грі.');
        showToast('Не вдалося зберегти гру. Перевір інтернет і спробуй ще раз.');
        return;
      }
      setHasCloudSave(true);
      setCloudSaveMessage('Гру збережено перед виходом');
    }
    setShowExitConfirm(false);
    await signOutGame();
  }, [saveGame, signOutGame, showToast]);

  const handleManualCloudLoad = useCallback(async () => {
    const saved = await loadGame();
    if (!saved) {
      showToast('Хмарного збереження поки немає.');
      return;
    }
    setGameState(saved);
    const loc = saved.currentLocationId;
    setScreen(loc === 'rokitne_bunker' ? 'BUNKER' : loc === 'rokitne_city' ? 'CITY' : 'FISHING');
    setHasCloudSave(true);
    setCloudSaveMessage('Завантажено з сервера');
    showToast('Онлайн-збереження завантажено.');
  }, [loadGame, showToast]);

  const handleToggleMute = useCallback(() => {
    audioEngine.init();
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  // Системні вікна працюють як один стек: одночасно відкрите тільки одне.
  const closeGamePanels = useCallback(() => {
    setShowInventory(false); setShowJournal(false); setShowQuests(false); setShowBestiary(false);
  }, []);
  const openInventory = useCallback(() => {
    setShowJournal(false); setShowQuests(false); setShowBestiary(false); setShowInventory(true);
  }, []);
  const openJournal = useCallback(() => {
    setShowInventory(false); setShowQuests(false); setShowBestiary(false); setShowJournal(true);
  }, []);
  const openQuests = useCallback(() => {
    setShowInventory(false); setShowJournal(false); setShowBestiary(false); setShowQuests(true);
  }, []);
  const openBestiary = useCallback(() => {
    setShowInventory(false); setShowJournal(false); setShowQuests(false); setShowBestiary(true);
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
    if (audio) {
      audio.currentTime = 0;
      audio.volume = 1;
      void audio.play().catch(() => {});
    }
  }, [finishGamePresentation, closeGamePanels]);

  const handleContinue = useCallback(() => {
    closeGamePanels();
    const loc = stateRef.current.currentLocationId;
    setScreen(loc === 'rokitne_bunker' ? 'BUNKER' : loc === 'rokitne_city' ? 'CITY' : 'FISHING');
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

      if (target.isCity) {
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

  const finishCityPromo = useCallback(() => {
    const video = cityPromoVideoRef.current;
    if (video) video.pause();

    // Спочатку показуємо міське фото під останнім кадром відео,
    // потім плавно прибираємо відео — без чорного проміжного екрану.
    setCityPromoNeedsStart(false);
    openDestinationNow('rokitne_city');
    setCityPromoFadingOut(true);
    window.setTimeout(() => {
      if (video) video.currentTime = 0;
      setShowCityPromo(false);
      setCityPromoFadingOut(false);
    }, 700);
  }, [openDestinationNow]);

  const handleSelectDestination = useCallback((locId: LocationId) => {
    if (locId === 'rokitne_city') {
      closeGamePanels();
      setShowCityPromo(true);
      setCityPromoNeedsStart(false);
      return;
    }
    openDestinationNow(locId);
  }, [openDestinationNow]);

  useEffect(() => {
    if (!showCityPromo) return;
    const video = cityPromoVideoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = true;
    video.volume = 0;
    void video.play().then(() => {
      setCityPromoNeedsStart(false);
    }).catch(() => {
      setCityPromoNeedsStart(true);
    });
  }, [showCityPromo]);

  const startCityPromo = useCallback(() => {
    const video = cityPromoVideoRef.current;
    if (!video) {
      finishCityPromo();
      return;
    }
    video.muted = true;
    video.volume = 0;
    void video.play().then(() => setCityPromoNeedsStart(false)).catch(() => setCityPromoNeedsStart(true));
  }, [finishCityPromo]);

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
      if (activeGb) {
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
      const baseXp = Math.round(
        18 + fish.weightKg * 12 + (fish.isMutant ? 45 : 0) + (fish.isTrophy ? 30 : 0)
      );
      const earnedXp = released ? Math.round(baseXp * 1.45) : baseXp;
      const goldCoinDrop = fish.isMutant && Math.random() < (sp?.rarity === 'legendary' ? 0.28 : 0.12) ? 1 : 0;
      const amberShardDrop = fish.isMutant && Math.random() < (sp?.rarity === 'legendary' ? 0.12 : 0.035) ? 1 : 0;

      const cur = stateRef.current;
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

      if (goldCoinDrop || amberShardDrop) {
        showToast(`Рідкісна здобич мутанта: ${goldCoinDrop ? '+1 золота монета ' : ''}${amberShardDrop ? '+1 шматочок бурштину' : ''}!`);
      } else if (newlyReadyTitles.length > 0) {
        showToast(`Завдання «${newlyReadyTitles[0]}» готове до здачі в Бункері!`);
      } else if (!cur.discovered[fish.speciesId] && sp) {
        showToast(`Новий вид у бестіарії: ${sp.name}!`);
      } else if (isRecord && sp) {
        showToast(`Новий особистий рекорд: ${sp.name} (${fish.weightKg} кг)!`);
      }

      setGameState((prev) => {
        const nextXp = prev.xp + earnedXp;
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
          xp: nextXp,
          level: calcLevel(nextXp),
          totalCaughtCount: prev.totalCaughtCount + 1,
          goldCoins: (prev.goldCoins ?? 0) + goldCoinDrop,
          amberShards: (prev.amberShards ?? 0) + amberShardDrop,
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

      const amberShardDrop = item.id === 'loot_amber'
        ? 1 + (Math.random() < 0.2 ? 1 : 0)
        : item.rarity === 'legendary' && Math.random() < 0.3
          ? 1
          : item.category === 'artifact' && item.rarity === 'rare' && Math.random() < 0.08
            ? 1
            : 0;
      const goldCoinDrop = (item.id === 'loot_coin' || item.id === 'loot_gold_chain') && Math.random() < 0.18
        ? 1
        : item.rarity === 'legendary' && Math.random() < 0.12
          ? 1
          : 0;

      if (goldCoinDrop || amberShardDrop) {
        showToast(`Рідкісна знахідка: ${goldCoinDrop ? '+1 золота монета ' : ''}${amberShardDrop ? `+${amberShardDrop} шмат. бурштину` : ''}!`);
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
          amberShards: (prev.amberShards ?? 0) + amberShardDrop,
          foundLoot: [...prev.foundLoot, entry],
          questProgress: nextProgressMap,
        };
      });
    },
    [showToast]
  );

  const handleUseConsumable = useCallback(
    (itemId: string) => {
      const cur = stateRef.current;
      const qty = cur.consumableInventory[itemId] ?? 0;
      if (qty <= 0) return;
      const def = LOOT_MAP[itemId];

      if (itemId === 'antirad_ai2') {
        audioEngine.playCatch(false);
        showToast('Використано Антирад АІ-2 (-40 мЗв радіації).');
        setGameState((prev) => {
          const c = prev.consumableInventory[itemId] ?? 0;
          if (c <= 0) return prev;
          return {
            ...prev,
            radiation: Math.max(0, prev.radiation - 40),
            consumableInventory: { ...prev.consumableInventory, [itemId]: c - 1 },
          };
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
      } else if (def?.isFood || def?.hungerRestore) {
        if (cur.hunger >= 98 && !(def.staminaRestore && cur.stamina < 100)) {
          showToast('Ви не голодні. Збережіть їжу на потім.');
          return;
        }
        const restoreAmt = def.hungerRestore ?? 25;
        audioEngine.playCatch(false);
        showToast(
          `Вжито «${def.name}»: голод зменшився на ${restoreAmt}%${def.staminaRestore ? ', сили відновлено' : ''}.`
        );
        setGameState((prev) => {
          const c = prev.consumableInventory[itemId] ?? 0;
          if (c <= 0) return prev;
          return {
            ...prev,
            hunger: Math.min(100, prev.hunger + restoreAmt),
            stamina: def.staminaRestore ? 100 : prev.stamina,
            consumableInventory: { ...prev.consumableInventory, [itemId]: c - 1 },
          };
        });
      }
    },
    [showToast]
  );

  const handleClockAndRadTick = useCallback(
    (deltaHours: number, radDelta: number) => {
      const cur = stateRef.current;
      const nextRadProjected = Math.max(0, Math.min(100, cur.radiation + radDelta));

      if (nextRadProjected >= 100 && cur.currentLocationId !== 'rokitne_bunker') {
        const evacCost = Math.min(30, cur.credits);
        showToast(
          'Критична доза радіації! Екстрена евакуація до Бункер Рокитне.'
        );
        setGameState((prev) => ({
          ...prev,
          radiation: 20,
          credits: Math.max(0, prev.credits - evacCost),
          currentLocationId: 'rokitne_bunker',
        }));
        setScreen('BUNKER');
        return;
      }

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
        const nextRad = Math.max(0, Math.min(100, prev.radiation + radDelta));
        return {
          ...prev,
          day: nextDay,
          timeOfDay: nextTod,
          weather: nextWeather,
          radiation: nextRad,
          hunger: Math.max(0, prev.hunger - deltaHours * 1.8),
        };
      });
    },
    [showToast]
  );

  // Bunker & Inventory Handlers
  const handleSellFish = useCallback(
    (uid: string) => {
      const target = stateRef.current.keepnet.find((f) => f.uid === uid);
      if (!target) return;
      audioEngine.playCoin();
      showToast(`Продано за ₴ ${target.value}`);
      setGameState((prev) => {
        const item = prev.keepnet.find((f) => f.uid === uid);
        if (!item) return prev;
        return {
          ...prev,
          credits: prev.credits + item.value,
          totalEarnedCredits: prev.totalEarnedCredits + item.value,
          keepnet: prev.keepnet.filter((f) => f.uid !== uid),
        };
      });
    },
    [showToast]
  );

  const handleSellAll = useCallback(() => {
    const cur = stateRef.current;
    if (cur.keepnet.length === 0) return;
    const sum = cur.keepnet.reduce((s, f) => s + f.value, 0);
    audioEngine.playCoin();
    showToast(`Весь улов продано Тарасу за ₴ ${sum}!`);
    setGameState((prev) => {
      const total = prev.keepnet.reduce((s, f) => s + f.value, 0);
      if (total <= 0) return prev;
      return {
        ...prev,
        credits: prev.credits + total,
        totalEarnedCredits: prev.totalEarnedCredits + total,
        keepnet: [],
      };
    });
  }, [showToast]);

  const handleSellLoot = useCallback(
    (uid: string, finalPrice?: number) => {
      const target = stateRef.current.foundLoot.find((l) => l.uid === uid);
      if (!target) return;
      const payout = finalPrice ?? target.value;
      audioEngine.playCoin();
      showToast(`Знахідку продано Баризі за ₴ ${payout}`);
      setGameState((prev) => {
        const item = prev.foundLoot.find((l) => l.uid === uid);
        if (!item) return prev;
        return {
          ...prev,
          credits: prev.credits + payout,
          totalEarnedCredits: prev.totalEarnedCredits + payout,
          foundLoot: prev.foundLoot.filter((l) => l.uid !== uid),
        };
      });
    },
    [showToast]
  );

  const handleSellAllLoot = useCallback(
    (totalPrice?: number) => {
      const cur = stateRef.current;
      if (cur.foundLoot.length === 0) return;
      const sum = totalPrice ?? cur.foundLoot.reduce((s, l) => s + l.value, 0);
      audioEngine.playCoin();
      showToast(`Усі знахідки продано Баризі за ₴ ${sum}!`);
      setGameState((prev) => {
        if (prev.foundLoot.length === 0) return prev;
        const payout = totalPrice ?? prev.foundLoot.reduce((s, l) => s + l.value, 0);
        return {
          ...prev,
          credits: prev.credits + payout,
          totalEarnedCredits: prev.totalEarnedCredits + payout,
          foundLoot: [],
        };
      });
    },
    [showToast]
  );

  const handleHaggleBaryga = useCallback(() => {
    const cur = stateRef.current;
    if (cur.haggleDay === cur.day && (cur.haggleBonusPct ?? 0) > 0) return;
    const bonusPct = 12 + Math.floor(Math.random() * 14);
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

  const handleBuyOrEquipHook = useCallback(
    (hookId: string) => {
      const item = HOOKS.find((h) => h.id === hookId);
      if (!item) return;
      const cur = stateRef.current;
      const owned = cur.ownedHookIds.includes(hookId);
      if (!owned && cur.credits < item.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Встановлено гачок: ${item.name}` : `Куплено гачок: ${item.name}`);
      setGameState((prev) => {
        const has = prev.ownedHookIds.includes(hookId);
        if (!has && prev.credits < item.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - item.price,
          ownedHookIds: has ? prev.ownedHookIds : [...prev.ownedHookIds, hookId],
          equippedHookId: hookId,
        };
      });
    },
    [showToast]
  );

  const handleBuyOrEquipSinker = useCallback(
    (sinkerId: string) => {
      const item = SINKERS.find((s) => s.id === sinkerId);
      if (!item) return;
      const cur = stateRef.current;
      const owned = cur.ownedSinkerIds.includes(sinkerId);
      if (!owned && cur.credits < item.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Встановлено грузило: ${item.name}` : `Куплено грузило: ${item.name}`);
      setGameState((prev) => {
        const has = prev.ownedSinkerIds.includes(sinkerId);
        if (!has && prev.credits < item.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - item.price,
          ownedSinkerIds: has ? prev.ownedSinkerIds : [...prev.ownedSinkerIds, sinkerId],
          equippedSinkerId: sinkerId,
        };
      });
    },
    [showToast]
  );

  const handleBuyOrEquipFeeder = useCallback(
    (feederId: string) => {
      const item = FEEDERS.find((f) => f.id === feederId);
      if (!item) return;
      const cur = stateRef.current;
      const owned = cur.ownedFeederIds.includes(feederId);
      if (!owned && cur.credits < item.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Встановлено: ${item.name}` : `Куплено годівницю: ${item.name}`);
      setGameState((prev) => {
        const has = prev.ownedFeederIds.includes(feederId);
        if (!has && prev.credits < item.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - item.price,
          ownedFeederIds: has ? prev.ownedFeederIds : [...prev.ownedFeederIds, feederId],
          equippedFeederId: feederId,
        };
      });
    },
    [showToast]
  );

  const handleBuyOrEquipBottomRig = useCallback(
    (rigId: string) => {
      const item = BOTTOM_RIGS.find((b) => b.id === rigId);
      if (!item) return;
      const cur = stateRef.current;
      const owned = cur.ownedBottomRigIds.includes(rigId);
      if (!owned && cur.credits < item.price) return;

      audioEngine.playCoin();
      showToast(owned ? `Активовано: ${item.name}` : `Куплено монтаж: ${item.name}`);
      setGameState((prev) => {
        const has = prev.ownedBottomRigIds.includes(rigId);
        if (!has && prev.credits < item.price) return prev;
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - item.price,
          ownedBottomRigIds: has ? prev.ownedBottomRigIds : [...prev.ownedBottomRigIds, rigId],
          equippedBottomRigId: rigId,
          itemDurability: has
            ? prev.itemDurability
            : { ...prev.itemDurability, [rigId]: 100 },
        };
      });
    },
    [showToast]
  );

  const handleBuyOrToggleAccessory = useCallback(
    (accId: string) => {
      const item = ACCESSORIES.find((a) => a.id === accId);
      if (!item) return;
      const cur = stateRef.current;
      const owned = cur.ownedAccessoryIds.includes(accId);
      if (!owned && cur.credits < item.price) return;

      audioEngine.playCoin();
      const willEquip = !owned || !cur.equippedAccessoryIds.includes(accId);
      showToast(
        !owned
          ? `Куплено та встановлено: ${item.name}`
          : willEquip
            ? `Встановлено: ${item.name}`
            : `Знято: ${item.name}`
      );
      setGameState((prev) => {
        const has = prev.ownedAccessoryIds.includes(accId);
        if (!has && prev.credits < item.price) return prev;
        const isEq = prev.equippedAccessoryIds.includes(accId);
        return {
          ...prev,
          credits: has ? prev.credits : prev.credits - item.price,
          ownedAccessoryIds: has ? prev.ownedAccessoryIds : [...prev.ownedAccessoryIds, accId],
          equippedAccessoryIds: !has
            ? [...prev.equippedAccessoryIds, accId]
            : isEq
              ? prev.equippedAccessoryIds.filter((id) => id !== accId)
              : [...prev.equippedAccessoryIds, accId],
        };
      });
    },
    [showToast]
  );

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
          equippedGearIds: !has
            ? [...prev.equippedGearIds, gearId]
            : isEq
              ? prev.equippedGearIds.filter((id) => id !== gearId)
              : [...prev.equippedGearIds, gearId],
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
          equippedGearIds: [...prev.equippedGearIds, gearId],
          itemDurability: { ...prev.itemDurability, [gearId]: 100 },
        };
      });
    },
    [showToast]
  );

  const handleBuyBaitPack = useCallback(
    (baitId: string) => {
      const b = BAITS.find((item) => item.id === baitId);
      if (!b || stateRef.current.credits < b.pricePerPack) return;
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

  const handleUpgradeRadSuit = useCallback(() => {
    const cur = stateRef.current;
    const next = RADSUIT_UPGRADES[cur.radSuitLevel + 1];
    if (!next || cur.credits < next.price) return;
    audioEngine.playCoin();
    showToast(`Придбано захист: ${next.name}`);
    setGameState((prev) => {
      const upg = RADSUIT_UPGRADES[prev.radSuitLevel + 1];
      if (!upg || prev.credits < upg.price) return prev;
      return {
        ...prev,
        credits: prev.credits - upg.price,
        radSuitLevel: prev.radSuitLevel + 1,
      };
    });
  }, [showToast]);

  const handleClearRadiation = useCallback(() => {
    const cur = stateRef.current;
    if (cur.radiation <= 0 || cur.credits < 40) return;
    audioEngine.playCoin();
    showToast('Дезактивацію проведено. Рівень радіації знижено до 0 мЗв.');
    setGameState((prev) => {
      if (prev.credits < 40) return prev;
      return {
        ...prev,
        credits: prev.credits - 40,
        radiation: 0,
      };
    });
  }, [showToast]);

  const handleClaimQuest = useCallback(
    (questId: string) => {
      const q = QUESTS.find((item) => item.id === questId);
      const cur = stateRef.current;
      if (!q || cur.completedQuestIds.includes(questId)) return;
      if ((cur.questProgress[questId] ?? 0) < q.targetCount) return;

      audioEngine.playCatch(false);
      showToast(`Завдання «${q.title}» здано! +₴ ${q.rewardCredits} · +${q.rewardGoldCoins ?? 0} зол. · +${q.rewardAmberShards ?? 0} бурштину · +${q.rewardXp} XP`);

      setGameState((prev) => {
        if (prev.completedQuestIds.includes(questId)) return prev;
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
          amberShards: (prev.amberShards ?? 0) + (q.rewardAmberShards ?? 0),
          xp: nextXp,
          level: calcLevel(nextXp),
          baitInventory: nextBaits,
          completedQuestIds: [...prev.completedQuestIds, questId],
        };
      });
    },
    [showToast]
  );

  const handleRestToTime = useCallback(
    (targetHour: number, advanceDay: boolean) => {
      const cur = stateRef.current;
      const shouldAdvance = advanceDay || targetHour <= cur.timeOfDay;
      const nextDay = shouldAdvance ? cur.day + 1 : cur.day;
      const slot = nextDay * 4 + Math.floor(targetHour / 6);
      const nextWeather = WEATHER_CYCLE[slot % WEATHER_CYCLE.length];
      showToast(
        `Відпочинок у бункері завершено. Голод і сили відновлено. Час виходу — ${String(Math.floor(targetHour)).padStart(2, '0')}:${targetHour % 1 === 0.5 ? '30' : '00'}.`
      );
      setGameState((prev) => ({
        ...prev,
        day: nextDay,
        timeOfDay: targetHour,
        weather: nextWeather,
        stamina: 100,
        hunger: 100,
        radiation: Math.max(0, prev.radiation - 15),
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
    setGameState((prev) => ({ ...prev, day: nextDay, timeOfDay: nextTod, weather: nextWeather, stamina: 100, hunger: 100, radiation: Math.max(0, prev.radiation - 15) }));
    showToast('Відпочинок удома завершено: сили й ситість відновлено, радіацію знижено.');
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
    setGameState((prev) => ({ ...prev, ...set }));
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
    showToast('Повноцінний сон у Бункері Рокитне: голод і сили відновлено!');
    setGameState((prev) => ({
      ...prev,
      day: nextDay,
      timeOfDay: nextTod,
      stamina: 100,
      hunger: 100,
      radiation: Math.max(0, prev.radiation - 20),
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
        stamina: 100,
        hunger: Math.max(0, prev.hunger - 8),
        radiation: Math.max(0, prev.radiation - 8),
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
      className="game-viewport relative w-screen h-screen overflow-hidden bg-[#060a08]"
    >
      {!cloudSaveReady && screen === 'TITLE' && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/65 text-sm font-bold text-emerald-100 backdrop-blur-sm">Завантаження профілю та збереження…</div>
      )}
      {cloudSaveReady && (
        <div className="fixed right-2 top-[max(8px,env(safe-area-inset-top))] z-[160] flex flex-col items-end gap-1">
          <button type="button" aria-expanded={showAccountMenu} onClick={() => setShowAccountMenu((open) => !open)} className="flex max-w-[min(70vw,240px)] items-center gap-2 rounded-xl border border-emerald-300/25 bg-[#07110e]/95 px-3 py-2 text-[11px] font-bold text-emerald-100 shadow-xl backdrop-blur-md">
            <span className="max-w-36 truncate">{displayName || user.email}</span>
            <span className="text-white/50">{showAccountMenu ? '▲' : '▼'}</span>
          </button>
          {showAccountMenu && (
            <div className="flex max-w-[calc(100vw-16px)] flex-wrap items-center justify-end gap-1 rounded-xl border border-emerald-300/20 bg-[#07110e]/95 p-2 text-[10px] text-white shadow-xl backdrop-blur-md">
              <span className="w-full px-1 text-right text-white/45">{cloudSaveMessage || saveStatus}</span>
              <button type="button" onClick={handleManualCloudSave} className="rounded-lg bg-emerald-800 px-2 py-1.5 font-bold text-white">Зберегти</button>
              <button type="button" disabled={!hasCloudSave} onClick={handleManualCloudLoad} className="rounded-lg bg-white/10 px-2 py-1.5 font-bold text-white disabled:opacity-35">Завантажити</button>
              <button type="button" onClick={() => { setShowAccountMenu(false); setShowExitConfirm(true); }} className="rounded-lg bg-white/10 px-2 py-1.5 text-white/75">Вийти</button>
            </div>
          )}
        </div>
      )}
      {showExitConfirm && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="exit-game-title" className="w-full max-w-sm rounded-2xl border border-emerald-300/25 bg-[#09140e] p-5 text-white shadow-2xl">
            <h2 id="exit-game-title" className="text-lg font-black">Вихід з гри</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">Зберегти поточний прогрес у твоєму акаунті перед виходом?</p>
            <div className="mt-5 grid grid-cols-1 gap-2">
              <button type="button" disabled={exitBusy} onClick={() => void handleConfirmSignOut(true)} className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-black disabled:opacity-50">{exitBusy ? 'Зберігаємо…' : 'ЗБЕРЕГТИ Й ВИЙТИ'}</button>
              <button type="button" disabled={exitBusy} onClick={() => void handleConfirmSignOut(false)} className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-bold disabled:opacity-50">Вийти без збереження</button>
              <button type="button" disabled={exitBusy} onClick={() => setShowExitConfirm(false)} className="px-4 py-2 text-sm text-white/55">Продовжити гру</button>
            </div>
          </section>
        </div>
      )}
      <video
        ref={presentationVideoRef}
        className={showGamePresentation ? "presentation-video-enter fixed inset-0 z-[100] h-full w-full object-cover bg-black" : "hidden"}
        muted
        playsInline
        preload="auto"
        onEnded={finishGamePresentation}
        onError={finishGamePresentation}
        src={`${import.meta.env.BASE_URL}Presentation_and_promo_video_340f25b1.mp4`}
      />
      {showCityPromo && (
        <div className={`city-promo-overlay fixed inset-0 z-[130] flex items-center justify-center ${cityPromoFadingOut ? "city-promo-fade-out" : ""}`}>
          <video
            ref={cityPromoVideoRef}
            className={`city-promo-video ${cityPromoFadingOut ? "city-promo-video-fade-out" : ""}`}
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={finishCityPromo}
            onError={() => setCityPromoNeedsStart(true)}
            src={`https://raw.githubusercontent.com/maister-online/hromada-social/main/${encodeURIComponent('3д_моделювання_4366d1e4.mp4')}`}
          />
          <div className="city-promo-controls">
            {cityPromoNeedsStart && (
              <button type="button" onClick={startCityPromo} className="city-promo-button">
                Відтворити промо
              </button>
            )}
            <button type="button" onClick={finishCityPromo} className="city-promo-skip">
              {cityPromoNeedsStart ? 'Відкрити місто' : 'Пропустити'}
            </button>
          </div>
        </div>
      )}
      {showRiverIntro && (
        <div className="river-intro-enter fixed inset-0 z-[120] bg-black">
          <video
            className="h-full w-full object-cover"
            autoPlay
            playsInline
            preload="auto"
            onEnded={() => setShowRiverIntro(false)}
            onError={() => setShowRiverIntro(false)}
            src="https://raw.githubusercontent.com/maister-online/hromada-social/main/public/assets/aistudio/Stalker_goes_fishing_93c283a9.mp4"
          />
        </div>
      )}
      <audio
        ref={presentationAudioRef}
        preload="auto"
        src={`${import.meta.env.BASE_URL}${encodeURIComponent('Полісся на заставку_2026_11_25_18_24_12.mp3')}`}
      />
      {screen === 'TITLE' && (
        <>
          <div className="absolute inset-0 z-10">
            <TitleScreen
              menuVisible={cloudSaveReady}
              hasSave={hasCloudSave || existingSave !== null}
              discoveredCount={Object.keys(gameState.discovered).length}
              totalSpeciesCount={FISH_SPECIES.length}
              onNewGame={handleNewGame}
              onContinue={handleContinue}
              onOpenBestiary={openBestiary}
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
          credits={gameState.credits}
          goldCoins={gameState.goldCoins ?? 0}
          amberShards={gameState.amberShards ?? 0}
          onBack={() => setScreen('MAP')}
        />
      )}

      {screen === 'MAP' && (
        <PolissiaMapView
          currentLocationId={gameState.currentLocationId}
          day={gameState.day}
          timeOfDay={gameState.timeOfDay}
          weather={gameState.weather}
          credits={gameState.credits}
          goldCoins={gameState.goldCoins ?? 0}
          amberShards={gameState.amberShards ?? 0}
          level={gameState.level}
          radSuitLevel={gameState.radSuitLevel}
          hunger={gameState.hunger} keepnetCount={gameState.keepnet.length}
          keepnetWeightKg={keepnetWeight}
          keepnetCapacityKg={keepnetCap}
          lootCount={gameState.foundLoot.length}
          readyQuestsCount={readyQuestsCount}
          visitedLocationIds={gameState.visitedLocationIds}
          activeGroundbaitLocs={activeGroundbaitLocs}
          muted={muted}
          onSelectDestination={handleSelectDestination}
          onOpenHome={() => setScreen('HOME')}
          onOpenInventory={openInventory}
          onOpenQuests={openQuests}
          onOpenBestiary={openBestiary}
          onOpenJournal={openJournal}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'FISHING' && !currentLoc.isBunker && !currentLoc.isCity && (
        <FishingView
          key={currentLoc.id}
          location={currentLoc}
          gameState={gameState}
          muted={muted}
          isModalOpen={showInventory || showQuests || showBestiary || showJournal}
          onToggleMute={handleToggleMute}
          onSelectBait={handleSelectBait}
          onConsumeBait={handleConsumeBait}
          onLineSnap={handleLineSnap}
          onThrowGroundbait={handleThrowGroundbait}
          onCatchFish={handleCatchFish}
          onFindLoot={handleFindLoot}
          onUseConsumable={handleUseConsumable}
          onClockAndRadTick={handleClockAndRadTick}
          onSelectRod={handleBuyOrEquipRod}
          onSelectReel={handleBuyOrEquipReel}
          onSelectLine={handleBuyOrEquipLine}
          onSelectFloat={handleBuyOrEquipFloat}
          onSelectHook={handleBuyOrEquipHook}
          onSelectSinker={handleBuyOrEquipSinker}
          onSelectFeeder={handleBuyOrEquipFeeder}
          onSelectBottomRig={handleBuyOrEquipBottomRig}
          onToggleAccessory={handleBuyOrToggleAccessory}
          onToggleGearItem={handleBuyOrToggleGearItem}
          onSelectFlavoring={handleSelectFlavoring}
          onDamageTackle={handleDamageTackle}
          onOpenInventory={openInventory}
          onOpenJournal={openJournal}
          onOpenQuests={openQuests}
          onOpenMap={() => setScreen('MAP')}
          onGoToBunker={() => handleSelectDestination('rokitne_bunker')}
        />
      )}

      {screen === 'BUNKER' && (
        <BunkerView
          gameState={gameState}
          playIntro={showBunkerIntro}
          onIntroEnded={() => setShowBunkerIntro(false)}
          onOpenMap={() => setShowBunkerMap(true)}
          muted={muted}

          onToggleMute={handleToggleMute}

          onOpenJournal={openJournal}
          onSellFish={handleSellFish}
          onSellAll={handleSellAll}
          onSellLoot={handleSellLoot}
          onSellAllLoot={handleSellAllLoot}
          onHaggleBaryga={handleHaggleBaryga}
          onBuyMarketBundle={handleBuyMarketBundle}
          onBuyOrEquipRod={handleBuyOrEquipRod}
          onBuyOrEquipReel={handleBuyOrEquipReel}
          onBuyOrEquipLine={handleBuyOrEquipLine}
          onBuyOrEquipFloat={handleBuyOrEquipFloat}
          onBuyOrEquipHook={handleBuyOrEquipHook}
          onBuyOrEquipSinker={handleBuyOrEquipSinker}
          onBuyOrEquipFeeder={handleBuyOrEquipFeeder}
          onBuyOrEquipBottomRig={handleBuyOrEquipBottomRig}
          onBuyOrToggleAccessory={handleBuyOrToggleAccessory}
          onBuyOrToggleGearItem={handleBuyOrToggleGearItem}
          onBuyPremiumGear={handleBuyPremiumGear}
          onBuyBaitPack={handleBuyBaitPack}
          onBuyFlavoringPack={handleBuyFlavoringPack}
          onBuyGroundbaitPack={handleBuyGroundbaitPack}
          onBuyConsumable={handleBuyConsumable}
          onRepairTackle={handleRepairTackle}
          onUpgradeKeepnet={handleUpgradeKeepnet}
          onUpgradeRadSuit={handleUpgradeRadSuit}
          onClearRadiation={handleClearRadiation}
          onUseConsumable={handleUseConsumable}
          onClaimQuest={handleClaimQuest}
          onRestToTime={handleRestToTime}
          onFullRest={handleFullBunkerRest}
          onAdvanceWeather={handleAdvanceWeather}
          onExitToMap={() => setShowBunkerMap(true)}
        />
      )}

      {screen === 'BUNKER' && showBunkerMap && (
        <PolissiaMapView
          compact onClose={() => setShowBunkerMap(false)}
          currentLocationId={gameState.currentLocationId} day={gameState.day} timeOfDay={gameState.timeOfDay}
          weather={gameState.weather} credits={gameState.credits} goldCoins={gameState.goldCoins ?? 0} amberShards={gameState.amberShards ?? 0} level={gameState.level} radSuitLevel={gameState.radSuitLevel}
          hunger={gameState.hunger} keepnetCount={gameState.keepnet.length} keepnetWeightKg={keepnetWeight}
          keepnetCapacityKg={keepnetCap} lootCount={gameState.foundLoot.length} readyQuestsCount={readyQuestsCount}
          visitedLocationIds={gameState.visitedLocationIds} activeGroundbaitLocs={activeGroundbaitLocs}
          onSelectDestination={handleSelectDestination}
          muted={muted} onToggleMute={handleToggleMute}
          onOpenHome={() => { setShowBunkerMap(false); setScreen('HOME'); }}
          onOpenInventory={openInventory} onOpenQuests={openQuests}
          onOpenBestiary={openBestiary} onOpenJournal={openJournal}
        />
      )}

      {screen !== 'TITLE' && !showInventory && (
        <button
          type="button"
          onClick={openInventory}
          aria-label="Відкрити рюкзак"
          title="Рюкзак"
          className="fixed right-3 top-[calc(env(safe-area-inset-top)+5.5rem)] z-[45] inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300/60 bg-[#101b15]/95 px-3 py-2 text-xs font-extrabold tracking-wider text-emerald-100 shadow-[0_4px_18px_rgba(0,0,0,.65)] backdrop-blur-sm hover:bg-[#1c3023]"
        >
          <Backpack className="h-5 w-5" />
          <span>РЮКЗАК</span>
        </button>
      )}

      {showInventory && (
        <InventoryModal
          gameState={gameState}
          inFishing={screen === 'FISHING'}
          onEquipRod={handleBuyOrEquipRod}
          onEquipReel={handleBuyOrEquipReel}
          onEquipLine={handleBuyOrEquipLine}
          onEquipFloat={handleBuyOrEquipFloat}
          onEquipHook={handleBuyOrEquipHook}
          onEquipSinker={handleBuyOrEquipSinker}
          onEquipFeeder={handleBuyOrEquipFeeder}
          onEquipBottomRig={handleBuyOrEquipBottomRig}
          onToggleAccessory={handleBuyOrToggleAccessory}
          onToggleGearItem={handleBuyOrToggleGearItem}
          onEquipBait={handleSelectBait}
          onSelectFlavoring={handleSelectFlavoring}
          onUseConsumable={handleUseConsumable}
          onClose={closeGamePanels}
        />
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

      {showBestiary && (
        <BestiaryModal
          discovered={gameState.discovered}
          onClose={closeGamePanels}
        />
      )}

      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 py-2 bg-[#0a1510]/95 border border-emerald-400/40 rounded-md shadow-xl text-xs font-medium text-emerald-100 whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
