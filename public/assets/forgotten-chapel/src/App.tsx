import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PolissyaViewport,
  type AppPlayMode,
  type CameraPresetId,
  type DetectorHudState,
  type DiscoveredRelicInfo,
  type GamePerspective,
  type LightingPresetId,
  type PolissyaViewportHandle,
} from './components/PolissyaViewport';
import { ControlOverlay } from './components/ControlOverlay';
import type { SceneStats } from './scene/exporter';
import { POLISSYA_RELICS } from './scene/relics';

const INITIAL_DETECTOR: DetectorHudState = {
  signal: 0,
  vdi: 0,
  metal: null,
  canDig: false,
  distanceMeters: 99,
  camHeadingDeg: 352,
  nearestBearingDeg: null,
  nearestSignalMeters: null,
};

export default function App() {
  const viewportRef = useRef<PolissyaViewportHandle>(null);

  const [playMode, setPlayMode] = useState<AppPlayMode>('game');
  const [perspective, setPerspective] = useState<GamePerspective>('first');
  const [activeCamera, setActiveCamera] = useState<CameraPresetId>('photo');
  const [activeLighting, setActiveLighting] = useState<LightingPresetId>('golden');
  const [mobileQuality, setMobileQuality] = useState<boolean>(() =>
    /Android|iPhone|iPad/i.test(navigator.userAgent)
  );
  const [stats, setStats] = useState<SceneStats | null>(null);
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [contextError, setContextError] = useState(false);

  const [detector, setDetector] = useState<DetectorHudState>(INITIAL_DETECTOR);
  const [foundRelics, setFoundRelics] = useState<DiscoveredRelicInfo[]>([]);
  const [lastFound, setLastFound] = useState<DiscoveredRelicInfo | null>(null);
  const [emptyDigNotice, setEmptyDigNotice] = useState(0);
  const [muted, setMuted] = useState(false);
  const [pinpoint, setPinpoint] = useState(false);
  const [sprinting, setSprinting] = useState(false);

  useEffect(() => {
    const handleHostSync = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const message = event.data as { type?: string; relicIds?: unknown } | null;
      if (message?.type !== 'polissia:chapel-sync-found' || !Array.isArray(message.relicIds)) return;
      const ids = message.relicIds.filter((id): id is string => typeof id === 'string');
      viewportRef.current?.restoreFoundRelics(ids);
      const restored = POLISSYA_RELICS
        .filter((relic) => ids.includes(relic.id))
        .map(({ id, name, era, metal, vdi, depthCm, valuePts, rarity, description }) => ({
          id, name, era, metal, vdi, depthCm, valuePts, rarity, description,
        }));
      setFoundRelics(restored);
    };
    window.addEventListener('message', handleHostSync);
    return () => window.removeEventListener('message', handleHostSync);
  }, []);

  useEffect(() => {
    if (!lastFound) return;
    const t = window.setTimeout(() => setLastFound(null), 4800);
    return () => window.clearTimeout(t);
  }, [lastFound]);

  useEffect(() => {
    if (emptyDigNotice === 0) return;
    const t = window.setTimeout(() => setEmptyDigNotice(0), 2200);
    return () => window.clearTimeout(t);
  }, [emptyDigNotice]);

  const handleChangeMode = useCallback((mode: AppPlayMode) => {
    setPlayMode(mode);
    viewportRef.current?.setPlayMode(mode);
  }, []);

  const handleTogglePerspective = useCallback(() => {
    setPerspective((prev) => {
      const next: GamePerspective = prev === 'first' ? 'third' : 'first';
      viewportRef.current?.setPerspective(next);
      return next;
    });
  }, []);

  const handleSelectCamera = useCallback((id: CameraPresetId) => {
    setPlayMode('inspect');
    setActiveCamera(id);
    viewportRef.current?.setCameraPreset(id);
  }, []);

  const handleSelectLighting = useCallback((id: LightingPresetId) => {
    setActiveLighting(id);
    viewportRef.current?.setLightingPreset(id);
  }, []);

  const handleToggleQuality = useCallback((mobile: boolean) => {
    setMobileQuality(mobile);
    setHiddenLayers({});
  }, []);

  const handleToggleLayer = useCallback((key: string) => {
    setHiddenLayers((prev) => {
      const nextHidden = !prev[key];
      viewportRef.current?.setLayerVisibility(key, !nextHidden);
      return { ...prev, [key]: nextHidden };
    });
  }, []);

  const handleExport = useCallback(async (partKey: string | 'ALL', binary: boolean) => {
    const keyTag = partKey === 'ALL' ? (binary ? 'ALL_GLB' : 'ALL_GLTF') : partKey;
    setExportingKey(keyTag);
    try {
      await viewportRef.current?.exportScene(partKey, binary);
    } finally {
      setExportingKey(null);
    }
  }, []);

  const handleJoystickChange = useCallback((dx: number, dz: number) => {
    viewportRef.current?.setJoystickInput(dx, dz);
  }, []);

  const handleToggleSprint = useCallback(() => {
    setSprinting((prev) => {
      const next = !prev;
      viewportRef.current?.setSprint(next);
      return next;
    });
  }, []);

  const handleTogglePinpoint = useCallback(() => {
    setPinpoint((prev) => {
      const next = !prev;
      viewportRef.current?.setPinpoint(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      viewportRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleDig = useCallback(() => {
    viewportRef.current?.triggerDig();
  }, []);

  const handleRelicFound = useCallback((relic: DiscoveredRelicInfo) => {
    setFoundRelics((prev) => (prev.some((r) => r.id === relic.id) ? prev : [...prev, relic]));
    setLastFound(relic);
    setEmptyDigNotice(0);
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'polissia:chapel-relic-found', relic }, window.location.origin);
    }
  }, []);

  const handleEmptyDig = useCallback(() => {
    setEmptyDigNotice((n) => n + 1);
  }, []);

  const handleResetGame = useCallback(() => {
    viewportRef.current?.resetRelics();
    setFoundRelics([]);
    setLastFound(null);
    setEmptyDigNotice(0);
  }, []);

  const totalScore = foundRelics.reduce((acc, r) => acc + r.valuePts, 0);
  const foundIds = foundRelics.map((r) => r.id);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e1410]">
      {contextError ? (
        <div className="flex flex-col items-center justify-center w-full h-full p-6 text-center bg-[#121914]">
          <img
            src={`${import.meta.env.BASE_URL}assets/aistudio/___________________________dcdfee70_2K_92ec5642.jpg`}
            alt="Дике Полісся"
            referrerPolicy="no-referrer"
            className="max-h-[55vh] rounded-xl border border-white/10 mb-4 object-contain"
          />
          <h1 className="font-display text-2xl font-bold text-[#f4f1e6]">
            WebGL-контекст тимчасово недоступний
          </h1>
          <p className="text-sm text-[#aeb9a8] mt-1 max-w-md">
            Перезавантажте сторінку або увімкніть апаратне прискорення графіки у браузері.
          </p>
        </div>
      ) : (
        <>
          <PolissyaViewport
            ref={viewportRef}
            mobileQuality={mobileQuality}
            onStatsReady={setStats}
            onContextError={setContextError}
            onDetectorUpdate={setDetector}
            onRelicFound={handleRelicFound}
            onEmptyDig={handleEmptyDig}
          />
          <ControlOverlay
            playMode={playMode}
            perspective={perspective}
            activeCamera={activeCamera}
            activeLighting={activeLighting}
            mobileQuality={mobileQuality}
            stats={stats}
            hiddenLayers={hiddenLayers}
            exportingKey={exportingKey}
            detector={detector}
            foundIds={foundIds}
            totalScore={totalScore}
            lastFound={lastFound}
            emptyDigNotice={emptyDigNotice}
            muted={muted}
            pinpoint={pinpoint}
            sprinting={sprinting}
            onChangeMode={handleChangeMode}
            onTogglePerspective={handleTogglePerspective}
            onSelectCamera={handleSelectCamera}
            onSelectLighting={handleSelectLighting}
            onToggleQuality={handleToggleQuality}
            onToggleLayer={handleToggleLayer}
            onExport={handleExport}
            onJoystickChange={handleJoystickChange}
            onToggleSprint={handleToggleSprint}
            onTogglePinpoint={handleTogglePinpoint}
            onToggleMute={handleToggleMute}
            onDig={handleDig}
            onDismissLastFound={() => setLastFound(null)}
            onResetGame={handleResetGame}
          />
        </>
      )}
    </main>
  );
}
