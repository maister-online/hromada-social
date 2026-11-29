import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ArrowLeft, AudioLines, CheckCircle2, Crosshair, Footprints, Pickaxe, Radar, ScanSearch, Signal } from 'lucide-react';
import { LOOT_ITEMS } from '../game/data';
import { FoundLootEntry, LootItemDef, SaveState } from '../game/types';

type DetectorTarget = {
  id: string;
  itemId: string;
  x: number;
  y: number;
  depth: string;
};

const DETECTOR_TARGETS: DetectorTarget[] = [
  { id: 'coin-cache', itemId: 'loot_coin', x: 22, y: 28, depth: 'мілко' },
  { id: 'horseshoe', itemId: 'loot_horseshoe', x: 48, y: 22, depth: 'середньо' },
  { id: 'compass', itemId: 'loot_brass_compass', x: 76, y: 34, depth: 'середньо' },
  { id: 'watch', itemId: 'loot_pocket_watch', x: 31, y: 67, depth: 'глибоко' },
  { id: 'gold-chain', itemId: 'loot_gold_chain', x: 65, y: 73, depth: 'мілко' },
  { id: 'isotope-case', itemId: 'loot_isotope_case', x: 84, y: 61, depth: 'глибоко' },
  { id: 'blue-tear', itemId: 'loot_blue_tear', x: 51, y: 48, depth: 'дуже глибоко' },
];

function MetalDetectorModel() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer | null = null;
    let frame = 0;
    let disposed = false;
    let model: THREE.Object3D | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;

    try {
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(34, 1, 0.01, 100);
      camera.position.set(0, 0.15, 3.2);
      camera.lookAt(0, 0, 0);
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(host.clientWidth || 150, host.clientHeight || 150);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      host.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xffffff, 0x26352b, 2.1));
      const key = new THREE.DirectionalLight(0xffffff, 2.4);
      key.position.set(2, 3, 4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x7dd3fc, 1.1);
      rim.position.set(-3, 1, -2);
      scene.add(rim);

      new GLTFLoader().load(
        `${import.meta.env.BASE_URL}assets/swarm-metal-detector-stalker.glb`,
        (gltf) => {
          if (disposed || !scene || !camera) return;
          model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDimension = Math.max(size.x, size.y, size.z) || 1;
          model.position.sub(center);
          model.scale.setScalar(1.45 / maxDimension);
          scene.add(model);
          const normalizedBox = new THREE.Box3().setFromObject(model);
          const sphere = normalizedBox.getBoundingSphere(new THREE.Sphere());
          camera.position.set(0, Math.max(0.08, sphere.radius * 0.12), Math.max(2.1, sphere.radius * 3.4));
          camera.lookAt(0, 0, 0);
        },
        undefined,
        (error) => console.error('Не вдалося завантажити 3D-модель металошукача:', error)
      );

      const resize = () => {
        if (!host || !renderer || !camera) return;
        const width = host.clientWidth || 150;
        const height = host.clientHeight || 150;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
      };
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      const clock = new THREE.Clock();
      const render = () => {
        if (disposed || !renderer || !scene || !camera) return;
        const elapsed = clock.getElapsedTime();
        if (model) model.rotation.y = Math.sin(elapsed * 0.45) * 0.16;
        renderer.render(scene, camera);
        frame = requestAnimationFrame(render);
      };
      render();

      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        observer.disconnect();
        if (scene) scene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => material.dispose());
          }
        });
        renderer?.dispose();
        if (renderer?.domElement.parentNode === host) host.removeChild(renderer.domElement);
      };
    } catch (error) {
      console.error('3D-перегляд металошукача недоступний:', error);
    }
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      renderer?.dispose();
      if (renderer?.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={hostRef} className="h-28 w-28 sm:h-36 sm:w-36 pointer-events-none" aria-label="3D-модель металошукача" />;
}

interface DetectorBunkerViewProps {
  mapImageUrl: string;
  gameState: SaveState;
  muted: boolean;
  onFindLoot: (item: LootItemDef, entry: FoundLootEntry) => void;
  onBack: () => void;
}

export const DetectorBunkerView: React.FC<DetectorBunkerViewProps> = ({
  mapImageUrl,
  gameState,
  muted,
  onFindLoot,
  onBack,
}) => {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const scanTimer = useRef<number | null>(null);
  const [player, setPlayer] = useState({ x: 13, y: 83 });
  const [scanning, setScanning] = useState(false);
  const [readyTargetId, setReadyTargetId] = useState<string | null>(null);
  const [status, setStatus] = useState('Натисни на карту, щоб пройти до потрібної ділянки. Потім проскануй ґрунт.');
  const [imageFailed, setImageFailed] = useState(false);

  const availableTargets = useMemo(() => DETECTOR_TARGETS.flatMap((target) => {
    if (gameState.foundLoot.some((entry) => entry.uid === `md_bunker_${target.id}`)) return [];
    const item = LOOT_ITEMS.find((entry) => entry.id === target.itemId);
    return item ? [{ ...target, item }] : [];
  }), [gameState.foundLoot]);

  const nearest = useMemo(() => {
    if (!availableTargets.length) return null;
    return availableTargets
      .map((target) => ({
        ...target,
        distance: Math.hypot((target.x - player.x) * 0.82, target.y - player.y),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
  }, [availableTargets, player]);

  const signalStrength = nearest ? Math.max(0, Math.min(1, 1 - nearest.distance / 27)) : 0;
  const foundCount = DETECTOR_TARGETS.length - availableTargets.length;
  const canDig = Boolean(nearest && signalStrength >= 0.82 && readyTargetId === nearest.id);

  useEffect(() => () => {
    if (scanTimer.current !== null) window.clearTimeout(scanTimer.current);
  }, []);

  const movePlayer = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(4, Math.min(96, ((event.clientY - rect.top) / rect.height) * 100));
    setPlayer({ x, y });
    setScanning(false);
    setReadyTargetId(null);
    setStatus('Ти змінив позицію. Проведи сканування, повільно ведучи котушку над землею.');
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
      setStatus('У цій зоні знайдено всі предмети. Інші ділянки додамо після тестування.');
      return;
    }
    setScanning(true);
    playSignal(signalStrength);
    if (signalStrength >= 0.82 && nearest) {
      setReadyTargetId(nearest.id);
      setStatus(`Сильний сигнал! Під котушкою є метал. Глибина залягання: ${nearest.depth}. Можна копати.`);
    } else if (signalStrength >= 0.35) {
      setReadyTargetId(null);
      setStatus('Є відгук. Повільно зміщуйся в напрямку сильнішого сигналу й скануй ще раз.');
    } else {
      setReadyTargetId(null);
      setStatus('Слабкий або відсутній сигнал. Перейди на іншу ділянку та повтори сканування.');
    }
    if (scanTimer.current !== null) window.clearTimeout(scanTimer.current);
    scanTimer.current = window.setTimeout(() => setScanning(false), 900);
  };

  const digTarget = () => {
    if (!nearest || !canDig) {
      setStatus('Сигнал ще недостатньо точний. Зроби кілька коротких проходів металошукачем поруч.');
      return;
    }
    const entry: FoundLootEntry = {
      uid: `md_bunker_${nearest.id}`,
      itemId: nearest.item.id,
      locationId: 'snovydovychi',
      foundDay: gameState.day,
      value: nearest.item.sellValue,
      depthLayer: 'bottom',
    };
    onFindLoot(nearest.item, entry);
    setStatus(`Знахідка: ${nearest.item.name}. Предмет додано до рюкзака!`);
    setScanning(false);
    setReadyTargetId(null);
  };

  return (
    <div className="fixed inset-0 z-[80] flex flex-col overflow-hidden bg-[#070b09] text-white select-none">
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-amber-200/15 bg-[#0b120e]/95 px-3 py-2.5 sm:px-5">
        <button type="button" onClick={onBack} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-bold">
          <ArrowLeft className="h-4 w-4" /> До Сновидовичів
        </button>
        <div className="min-w-0 text-right">
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">Тестова зона пошуку</div>
          <div className="truncate text-sm font-extrabold sm:text-base">Підземний бункер</div>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden p-2 sm:p-4">
        <div className="absolute left-3 top-3 z-10 rounded-xl border border-white/10 bg-black/75 px-3 py-2 text-[11px] shadow-lg backdrop-blur">
          <div className="flex items-center gap-2 font-bold text-emerald-200"><Radar className="h-4 w-4" /> Знахідки: {foundCount}/{DETECTOR_TARGETS.length}</div>
          <div className="mt-1 text-slate-300">Металошукач: <span className="text-emerald-300">активний</span></div>
        </div>

        {!imageFailed ? (
          <div
            ref={mapRef}
            onClick={movePlayer}
            className="relative inline-block max-h-full max-w-full cursor-crosshair overflow-hidden rounded-xl border border-amber-100/20 shadow-[0_18px_70px_rgba(0,0,0,.55)]"
            style={{ touchAction: 'manipulation' }}
          >
            <img
              src={mapImageUrl}
              alt="План підземного бункера для пошуку металошукачем"
              onError={() => setImageFailed(true)}
              draggable={false}
              className="block max-h-[72dvh] max-w-[96vw] object-contain"
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(4,8,6,.10),transparent_30%,rgba(4,8,6,.22))]" />
            {nearest && signalStrength > 0.08 && (
              <div
                className="pointer-events-none absolute rounded-full border border-emerald-300/70 bg-emerald-300/10 transition-all duration-300"
                style={{
                  left: `${nearest.x}%`,
                  top: `${nearest.y}%`,
                  width: `${Math.max(4, signalStrength * 13)}%`,
                  aspectRatio: '1',
                  transform: 'translate(-50%, -50%)',
                  opacity: scanning ? 0.85 : 0.28,
                  boxShadow: scanning ? '0 0 24px rgba(52,211,153,.7)' : 'none',
                }}
              />
            )}
            <div
              className="pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ left: `${player.x}%`, top: `${player.y}%` }}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-black shadow-[0_0_18px_rgba(52,211,153,.8)]">
                <Footprints className="h-4 w-4" />
              </div>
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
        ) : (
          <div className="rounded-xl border border-amber-200/20 bg-[#111a14] p-6 text-center text-sm">
            <p className="font-bold text-amber-200">Не вдалося завантажити план бункера</p>
            <p className="mt-2 text-xs text-slate-400">Перевір файл карти у public/assets.</p>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-2 right-2 z-10 rounded-xl border border-white/10 bg-black/60 p-1 backdrop-blur sm:bottom-4 sm:right-5">
          <MetalDetectorModel />
        </div>
      </div>

      <footer className="relative z-20 grid shrink-0 grid-cols-1 gap-2 border-t border-white/10 bg-[#0b120e]/96 p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:grid-cols-[1fr_auto_auto] sm:items-center sm:px-5">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            <Signal className="h-3.5 w-3.5" /> Сигнал металошукача
            <span className="ml-auto font-mono text-white">{Math.round(signalStrength * 100)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-yellow-300 to-amber-400 transition-all duration-200" style={{ width: `${signalStrength * 100}%` }} />
          </div>
          <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-slate-300">{status}</p>
        </div>
        <button type="button" onClick={scanGround} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-300/35 bg-emerald-500/15 px-4 text-xs font-extrabold text-emerald-100 active:scale-[.98]">
          <ScanSearch className="h-4 w-4" /> {scanning ? 'Сканую…' : 'СКАНУВАТИ'}
        </button>
        <button type="button" onClick={digTarget} disabled={!canDig} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-200/25 bg-amber-400/15 px-4 text-xs font-extrabold text-amber-100 disabled:cursor-not-allowed disabled:opacity-35 active:scale-[.98]">
          <Pickaxe className="h-4 w-4" /> КОПАТИ
        </button>
      </footer>
    </div>
  );
};
