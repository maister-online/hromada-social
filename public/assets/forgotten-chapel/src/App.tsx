import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PolissyaViewport,
  type DetectorHudState,
  type DiscoveredRelicInfo,
  type PolissyaViewportHandle,
} from './components/PolissyaViewport';
import { ControlOverlay } from './components/ControlOverlay';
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
  const [mobileQuality] = useState(() => /Android|iPhone|iPad/i.test(navigator.userAgent));
  const [contextError, setContextError] = useState(false);
  const [detector, setDetector] = useState<DetectorHudState>(INITIAL_DETECTOR);
  const [foundRelics, setFoundRelics] = useState<DiscoveredRelicInfo[]>([]);
  const [emptyDigNotice, setEmptyDigNotice] = useState(false);

  useEffect(() => {
    const handleHostSync = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const message = event.data as { type?: string; relicIds?: unknown } | null;
      if (message?.type !== 'polissia:chapel-sync-found' || !Array.isArray(message.relicIds)) return;
      const ids = message.relicIds.filter((id): id is string => typeof id === 'string');
      viewportRef.current?.restoreFoundRelics(ids);
      setFoundRelics(
        POLISSYA_RELICS
          .filter((relic) => ids.includes(relic.id))
          .map(({ id, name, era, metal, vdi, depthCm, valuePts, rarity, description }) => ({
            id, name, era, metal, vdi, depthCm, valuePts, rarity, description,
          }))
      );
    };
    window.addEventListener('message', handleHostSync);
    return () => window.removeEventListener('message', handleHostSync);
  }, []);

  useEffect(() => {
    if (!emptyDigNotice) return;
    const timeout = window.setTimeout(() => setEmptyDigNotice(false), 1500);
    return () => window.clearTimeout(timeout);
  }, [emptyDigNotice]);

  const handleJoystickChange = useCallback((dx: number, dz: number) => {
    viewportRef.current?.setJoystickInput(dx, dz);
  }, []);

  const handleDig = useCallback(() => {
    viewportRef.current?.triggerDig();
  }, []);

  const handleRelicFound = useCallback((relic: DiscoveredRelicInfo) => {
    setFoundRelics((current) => current.some((item) => item.id === relic.id) ? current : [...current, relic]);
    setEmptyDigNotice(false);
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'polissia:chapel-relic-found', relic }, window.location.origin);
    }
  }, []);

  const handleEmptyDig = useCallback(() => setEmptyDigNotice(true), []);

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#0e1410]">
      {contextError ? (
        <div className="flex h-full w-full items-center justify-center bg-[#121914] px-6 text-center text-sm text-[#d8e0d4]">
          WebGL тимчасово недоступний. Перезавантажте гру або увімкніть апаратне прискорення графіки.
        </div>
      ) : (
        <>
          <PolissyaViewport
            ref={viewportRef}
            mobileQuality={mobileQuality}
            onStatsReady={() => undefined}
            onContextError={setContextError}
            onDetectorUpdate={setDetector}
            onRelicFound={handleRelicFound}
            onEmptyDig={handleEmptyDig}
          />
          <ControlOverlay
            detector={detector}
            emptyDigNotice={emptyDigNotice}
            onJoystickChange={handleJoystickChange}
            onDig={handleDig}
          />
        </>
      )}
    </main>
  );
}
