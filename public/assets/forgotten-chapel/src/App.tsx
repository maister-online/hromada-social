import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PolissyaViewport,
  type DetectorHudState,
  type DiscoveredRelicInfo,
  type PolissyaViewportHandle,
} from './components/PolissyaViewport';
import { ControlOverlay } from './components/ControlOverlay';
import type { ChapelLootItem } from './scene/relics';

const INITIAL_DETECTOR: DetectorHudState = {
  signal: 0,
  vdi: 0,
  metal: null,
  canDig: false,
  distanceMeters: 99,
  camHeadingDeg: 352,
  nearestBearingDeg: null,
  nearestSignalMeters: null,
  depthCm: null,
};

export default function App() {
  const viewportRef = useRef<PolissyaViewportHandle>(null);
  const [mobileQuality] = useState(() => /Android|iPhone|iPad/i.test(navigator.userAgent));
  const [contextError, setContextError] = useState(false);
  const [detector, setDetector] = useState<DetectorHudState>(INITIAL_DETECTOR);
  const [emptyDigNotice, setEmptyDigNotice] = useState(false);

  useEffect(() => {
    const handleHostSync = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const message = event.data as { type?: string; relicIds?: unknown; lootItems?: unknown; detectorLevel?: unknown } | null;
      if (message?.type !== 'polissia:chapel-sync-found' || !Array.isArray(message.relicIds) || !Array.isArray(message.lootItems)) return;
      const ids = message.relicIds.filter((id): id is string => typeof id === 'string');
      const lootItems = message.lootItems.filter((entry): entry is ChapelLootItem => {
        if (!entry || typeof entry !== 'object') return false;
        const item = entry as Record<string, unknown>;
        return typeof item.id === 'string' &&
          (item.id.startsWith('md_') || item.id.startsWith('mdx_')) &&
          typeof item.name === 'string' &&
          (item.category === 'relic' || item.category === 'artifact') &&
          ['common', 'uncommon', 'rare', 'epic', 'legendary'].includes(String(item.rarity)) &&
          typeof item.sellValue === 'number' &&
          typeof item.description === 'string' &&
          typeof item.accentColor === 'string' &&
          typeof item.iconKey === 'string' &&
          (item.marketGroup === undefined || typeof item.marketGroup === 'string');
      });
      const detectorLevel = typeof message.detectorLevel === 'number'
        ? Math.max(1, Math.min(5, Math.floor(message.detectorLevel)))
        : 1;
      viewportRef.current?.configureFinds(lootItems, ids, detectorLevel);
    };
    window.addEventListener('message', handleHostSync);
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'polissia:chapel-ready' }, window.location.origin);
    }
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
