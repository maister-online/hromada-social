import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ArrowLeft, Footprints, Package, Pickaxe, Radar, ScanSearch, Settings2, Signal, X } from 'lucide-react';
import { LOOT_ITEMS } from '../game/data';
import { DETECTOR_UPGRADES } from '../game/catalogDetector';
import { FoundLootEntry, LootItemDef, SaveState } from '../game/types';
import { CatalogPhoto } from './CatalogPhoto';

type DetectorTarget = {
  id: string;
  x: number;
  y: number;
  depth: string;
};

const DETECTOR_JUNK_IDS = [
  'md_nail','md_screw','md_beercap','md_milkfoil','md_wire','md_can_tab','md_button',
  'md_bullet_case','md_can','md_pipe','md_plate','md_chain','md_hinge','md_poker',
  'md_stove_frame','md_rail','md_stove_door','md_bearing','md_spade_piece','md_iron_weight',
  'md_brass_shell','md_rail_spike','md_bullet_belt','md_pipe_wrench','md_mil_radio_part',
  'md_mil_shovel_head','md_mil_shell_casing_large','md_house_padlock'
];

const DETECTOR_RARITY_CHANCE = [1.5, 2, 3, 4.5, 6]; // рідкісні + епічні + легендарні, від усіх розкопок

const DETECTOR_TARGETS: DetectorTarget[] = Array.from({ length: 140 }, (_, index) => ({
  id: `bunker-spot-${index + 1}`,
  x: 8 + ((index * 37 + index * index * 3) % 89),
  y: 8 + ((index * 53 + index * index * 5) % 89),
  depth: ['мілко', 'середньо', 'глибоко', 'дуже глибоко'][index % 4],
}));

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

function weightedDetectorPick(pool: LootItemDef[], random: () => number): LootItemDef {
  const weight = (item: LootItemDef) => {
    const id = item.id;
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

function rollDetectorLoot(random: () => number, detectorLevel = 1, treasureMapActive = false): LootItemDef | null {
  const detectorItems = LOOT_ITEMS.filter((item) => item.id.startsWith('md_') || item.id.startsWith('mdx_'));
  const junkPool = detectorItems.filter((item) => DETECTOR_JUNK_IDS.includes(item.id) || item.id.startsWith('mdx_junk_'));
  const commonPool = detectorItems.filter((item) =>
    !DETECTOR_JUNK_IDS.includes(item.id) && !item.id.startsWith('mdx_junk_') && (item.rarity === 'common' || item.rarity === 'uncommon')
  );
  const rarePool = detectorItems.filter((item) => item.rarity === 'rare');
  const epicPool = detectorItems.filter((item) => item.rarity === 'epic');
  const legendaryPool = detectorItems.filter((item) => item.rarity === 'legendary');

  // Шанс порожньої ями однаковий на всіх рівнях — 48%.
  // Апгрейд поступово перерозподіляє шанс зі звичайного брухту на цінніші знахідки.
  // Відсотки наведені від усіх розкопок; цвяхи, шурупи й пробки лишаються частими.
  const chancesByLevel = [
    { junk: 45.5, common: 5, rare: 1.1, epic: 0.3, legendary: 0.1 },
    { junk: 44, common: 5.5, rare: 1.5, epic: 0.4, legendary: 0.1 },
    { junk: 42, common: 6, rare: 2.2, epic: 0.6, legendary: 0.2 },
    { junk: 39, common: 7, rare: 3.2, epic: 0.9, legendary: 0.4 },
    { junk: 36, common: 8, rare: 4, epic: 1.4, legendary: 0.6 },
  ];
  const baseChances = chancesByLevel[Math.max(1, Math.min(5, detectorLevel)) - 1];
  const baseNormal = baseChances.common + baseChances.rare + baseChances.epic + baseChances.legendary;
  const bonusNormal = treasureMapActive ? baseNormal * 1.5 : baseNormal;
  const chances = treasureMapActive
    ? { ...baseChances, junk: Math.max(0, baseChances.junk - (bonusNormal - baseNormal)), common: baseChances.common * 1.5, rare: baseChances.rare * 1.5, epic: baseChances.epic * 1.5, legendary: baseChances.legendary * 1.5 }
    : baseChances;
  const roll = random() * 100;
  if (roll < 48) return null;
  const findRoll = roll - 48;
  const pool = findRoll < chances.junk ? junkPool
    : findRoll < chances.junk + chances.common ? commonPool
    : findRoll < chances.junk + chances.common + chances.rare ? rarePool
    : findRoll < chances.junk + chances.common + chances.rare + chances.epic ? epicPool
    : legendaryPool;
  return weightedDetectorPick(pool.length ? pool : junkPool, random);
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

function detectorPhotoQuery(item: LootItemDef): string {
  const id = item.id.toLowerCase();
  if (id.startsWith('mdx_junk')) return 'rusty metal scrap nails washers bottle caps archaeological finds';
  if (id.startsWith('mdx_tools')) return 'antique hand tools hammer pliers wrench museum collection';
  if (id.startsWith('mdx_crockery')) return 'antique metal kitchenware enamel bowl copper kettle spoon';
  if (id.startsWith('mdx_personal')) return 'antique personal accessories belt buckle pocket watch brooch';
  if (id.startsWith('mdx_coins')) return 'historical European coins numismatic museum collection';
  if (id.startsWith('mdx_military')) return 'historical military field equipment insignia canteen museum';
  if (id.startsWith('mdx_awards')) return 'historical medals badges orders decorations collection';
  if (id.startsWith('mdx_arms')) return 'historical deactivated rifle bayonet scabbard museum display';
  if (id.startsWith('mdx_containers')) return 'antique leather purse clay jug wooden chest treasure finds';
  if (id.startsWith('mdx_misc')) return 'antique brass seals plaques tools artifacts museum';
  if (id === 'mdx_treasure_map') return 'antique treasure map parchment historical map museum collection';
  if (id.includes('roman')) return 'ancient Roman coin ' + item.name + ' museum collection';
  if (id.includes('poland') || id.includes('polish')) return 'historical Polish coin ' + item.name + ' numismatic museum';
  if (id === 'md_ussr_silver_ruble') return 'Russian Empire silver ruble coin numismatic museum';
  if (id.includes('ussr')) return 'Soviet coin ' + item.name + ' numismatic collection';
  if (id.includes('imperial') || id.includes('catherine')) return 'Russian Empire coin ' + item.name + ' numismatic museum';
  if (id.includes('mil_')) return 'historical military artifact ' + item.name + ' museum';
  if (id.includes('figurine')) return 'antique bronze brass figurine ' + item.name + ' museum';
  if (id.includes('jewelry') || id.includes('polissia')) return 'antique historical jewelry ' + item.name + ' museum';
  if (id.includes('house')) return 'antique household object ' + item.name + ' museum';
  return 'historical metal detecting find ' + item.name + ' museum';
}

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

  return <div ref={hostRef} className="h-24 w-20 sm:h-28 sm:w-24 pointer-events-none" aria-label="3D-модель металошукача" />;
}

interface DetectorBunkerViewProps {
  mapImageUrl: string;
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
  const [player, setPlayer] = useState({ x: 13, y: 83 });
  const [scanning, setScanning] = useState(false);
  const [readyTargetId, setReadyTargetId] = useState<string | null>(null);
  const [status, setStatus] = useState('Веди позначку пальцем. Скануй, знайди сильний сигнал і копай точно на ньому.');
  const [imageFailed, setImageFailed] = useState(false);
  const [showUpgradeShop, setShowUpgradeShop] = useState(false);
  const [digging, setDigging] = useState(false);
  const [result, setResult] = useState<{ item: LootItemDef | null; message: string; value?: number; conditionPct?: number } | null>(null);
  const digTimer = useRef<number | null>(null);
  const pointerActive = useRef(false);
  const detectorLevel = Math.max(1, Math.min(5, Math.floor(gameState.detectorLevel ?? 1)));
  const detectorStats = DETECTOR_UPGRADES[detectorLevel - 1];
  const nextUpgrade = DETECTOR_UPGRADES[detectorLevel] ?? null;
  const depthLabels = ['мілко', 'середньо', 'глибоко', 'дуже глибоко'];

  const availableTargets = useMemo(
    () => DETECTOR_TARGETS.filter((target) =>
      depthLabels.indexOf(target.depth) + 1 <= detectorStats.maxDepth &&
      !gameState.foundLoot.some((entry) => entry.uid === `md_bunker_${target.id}`) &&
      !(gameState.detectorMissedSpotIds ?? []).includes(target.id)
    ),
    [gameState.foundLoot, gameState.detectorMissedSpotIds, detectorStats.maxDepth]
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

  const signalStrength = nearest ? Math.max(0, Math.min(1, 1 - nearest.distance / detectorStats.range)) : 0;
  const displayedSignalStrength = scanning ? signalStrength : 0;
  const foundCount = new Set([...(gameState.detectorMissedSpotIds ?? []), ...gameState.foundLoot.filter((entry) => entry.uid.startsWith('md_bunker_')).map((entry) => entry.uid.replace('md_bunker_', ''))]).size;
  const detectorDurability = Math.round(gameState.itemDurability.gear_metal_detector ?? 100);
  const canDig = Boolean(detectorDurability > 0 && nearest && signalStrength >= detectorStats.precision && readyTargetId === nearest.id);

  const movePlayerToPointer = (clientX: number, clientY: number) => {
    if (!mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(4, Math.min(96, ((clientY - rect.top) / rect.height) * 100));
    setPlayer({ x, y });
    setScanning(false);
    setReadyTargetId(null);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (digging || result) return;
    event.preventDefault();
    pointerActive.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    movePlayerToPointer(event.clientX, event.clientY);
    setStatus('Веди позначку пальцем по плану бункера. Зупинись на ділянці та натисни «СКАНУВАТИ».');
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerActive.current) return;
    event.preventDefault();
    movePlayerToPointer(event.clientX, event.clientY);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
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
      setStatus(foundCount < DETECTOR_TARGETS.length ? 'Усі доступні для цього рівня сигнали перевірені. Покращ металошукач, щоб відкрити глибші шари.' : 'У цій зоні знайдено всі предмети.');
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
      if (!availableTargets.length) setStatus(foundCount < DETECTOR_TARGETS.length ? 'Глибші шари поки недоступні. Потрібна модернізація металошукача.' : 'Усі позначені сигнали в цій тестовій зоні вже перевірені.');
      return;
    }
    if (detectorDurability <= 0) {
      setStatus('Металошукач зношений. Повернись до бункера та відремонтуй його у майстра Олега.');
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
      const item = rollDetectorLoot(seededRandom((Number(target.id.replace('bunker-spot-', '')) || 1) + 73021), detectorLevel, Boolean(gameState.treasureMapActive));
      if (gameState.treasureMapActive) onConsumeTreasureMap();
      if (!item) {
        onRecordMiss(target.id);
        setResult({ item: null, message: 'У ямі нічого цінного. Сигнал міг дати дрібний уламок, залізний ґрунт або перешкода.' });
        setStatus('Промах. Позначку обстежено — шукай наступний сигнал.');
      } else {
        const conditionPct = 55 + Math.floor(Math.random() * 46);
        const value = Math.round(item.sellValue * (0.5 + conditionPct / 200));
        const contents = rollContainerContents(item, seededRandom(Number(target.id.replace('bunker-spot-', '')) + 98117));
        const entry: FoundLootEntry = { uid: `md_bunker_${target.id}`, itemId: item.id, locationId: 'snovydovychi', foundDay: gameState.day, value, depthLayer: 'bottom', conditionPct, mapX: target.x, mapY: target.y, ...(contents.length ? { contents } : {}) };
        onFindLoot(item, entry);
        setResult({ item, value, conditionPct, message: contents.length ? `Знахідка: ${item.name}. Усередині ${contents.length} видів речей — перевір список у рюкзаку.` : `Знахідка: ${item.weightKg < 1 ? Math.round(item.weightKg * 1000) + ' г' : item.weightKg.toFixed(2) + ' кг'}. Предмет додано до рюкзака.` });
        setStatus(`Знайдено: ${item.name} · вага ${item.weightKg < 1 ? Math.round(item.weightKg * 1000) + ' г' : item.weightKg.toFixed(2) + ' кг'}.`);
      }
      setDigging(false); digTimer.current = null;
    }, 3000);
  };

  useEffect(() => () => { if (digTimer.current !== null) window.clearTimeout(digTimer.current); }, []);

  return (
    <div className="fixed inset-0 z-[80] flex flex-col overflow-hidden bg-[#070b09] text-white select-none">
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-amber-200/15 bg-[#0b120e]/95 px-3 py-2.5 sm:px-5">
        <button type="button" onClick={onBack} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-bold">
          <ArrowLeft className="h-4 w-4" /> До Сновидовичів
        </button>
        <div className="flex min-w-0 items-center gap-2">
          <div className="hidden min-w-0 text-right sm:block">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">Тестова зона пошуку</div>
            <div className="truncate text-sm font-extrabold sm:text-base">Пошук у Сновидовичах</div>
            <div className={`text-[10px] font-bold ${detectorDurability <= 20 ? 'text-rose-300' : 'text-emerald-300'}`}>Ресурс приладу: {detectorDurability}%</div>
          </div>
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
          <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-2xl border border-emerald-200/25 bg-[#0b1510] p-4 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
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
            <p className="mt-2 text-center text-[10px] text-slate-500">Модернізація не ремонтує прилад. Зношення усувається окремо у майстра в бункері.</p>
          </div>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden p-2 sm:p-4">
        <div className="absolute left-3 top-3 z-10 rounded-xl border border-white/10 bg-black/75 px-3 py-2 text-[11px] shadow-lg backdrop-blur">
          <div className="flex items-center gap-2 font-bold text-emerald-200"><Radar className="h-4 w-4" /> Обстежено: {foundCount}/{DETECTOR_TARGETS.length}</div>
          <div className="mt-1 text-slate-300">Металошукач: <span className="text-emerald-300">L{detectorLevel} · {detectorStats.range} м</span></div>
        </div>

        {!imageFailed ? (
          <div
            ref={mapRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative inline-block max-h-full max-w-full cursor-crosshair overflow-hidden rounded-xl border border-amber-100/20 shadow-[0_18px_70px_rgba(0,0,0,.55)]"
            style={{ touchAction: 'none' }}
          >
            <img
              src={mapImageUrl}
              alt="План підземного бункера для пошуку металошукачем"
              onError={() => setImageFailed(true)}
              draggable={false}
              className="block max-h-[calc(100dvh-220px)] max-w-[96vw] object-contain"
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(4,8,6,.10),transparent_30%,rgba(4,8,6,.22))]" />
            {scanning && nearest && signalStrength > 0.08 && (
              <div
                className="pointer-events-none absolute rounded-full border border-emerald-300/70 bg-emerald-300/10 transition-all duration-300"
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

        <div className="pointer-events-none absolute bottom-2 right-1 z-10 opacity-90 sm:bottom-4 sm:right-4">
          <MetalDetectorModel />
        </div>
      </div>

      {digging && <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/35"><div className="rounded-2xl border border-amber-300/50 bg-black/90 px-7 py-5 text-center shadow-2xl"><div className="mx-auto mb-3 h-12 w-12 animate-bounce rounded-full border-2 border-amber-300/70 bg-amber-400/15 p-2"><Pickaxe className="h-full w-full text-amber-200" /></div><div className="text-lg font-black tracking-widest text-amber-200">РОЗКОПУВАННЯ</div><div className="mt-1 text-xs text-slate-300">Перевіряємо, що приховано під землею…</div><div className="mt-3 h-1.5 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full w-full origin-left animate-[digProgress_3s_linear_forwards] rounded-full bg-amber-400" /></div></div></div>}
      {result && <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4"><div className="w-full max-w-sm rounded-2xl border border-amber-300/35 bg-[#101812] p-5 text-center shadow-2xl"><button type="button" onClick={() => setResult(null)} className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/10"><X className="h-4 w-4" /></button><div className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-300">Результат розкопки</div>{result.item ? <><div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/10"><Radar className="h-10 w-10 text-emerald-200" /></div><div className="mx-auto mb-3 h-24 w-32 overflow-hidden rounded-xl border border-white/15 bg-black/30"><CatalogPhoto query={detectorPhotoQuery(result.item)} fallbackQueries={['historical metal detecting find museum']} alt={result.item.name} className="h-full w-full rounded-md" /></div><div className="text-xl font-black text-emerald-200">{result.item.name}</div><div className="mt-1 text-sm text-slate-300">{result.message}</div><div className="mt-2 text-xs text-slate-300">{result.item.description}</div><div className="mt-2 grid grid-cols-2 gap-2 text-left text-[11px] text-slate-300"><div className="rounded-lg bg-white/5 p-2">Рідкість: <b className="text-amber-200">{({ common: 'звичайна', uncommon: 'незвичайна', rare: 'рідкісна', epic: 'епічна', legendary: 'легендарна' } as Record<string, string>)[result.item.rarity]}</b></div><div className="rounded-lg bg-white/5 p-2">Стан: <b className="text-emerald-200">{result.conditionPct ?? 100}%</b></div><div className="rounded-lg bg-white/5 p-2">Вага: <b>{result.item.weightKg < 1 ? `${Math.round(result.item.weightKg * 1000)} г` : `${result.item.weightKg.toFixed(2)} кг`}</b></div><div className="rounded-lg bg-white/5 p-2">Група: <b>{result.item.marketGroup === 'scrap' ? 'Брухт' : result.item.marketGroup === 'jewelry' ? 'Прикраси' : result.item.marketGroup === 'relics' ? 'Реліквії' : 'Артефакти'}</b></div></div><div className="mt-1 text-sm font-bold text-amber-200">Орієнтовна скупка: ₴ {result.value ?? result.item.sellValue}</div></> : <><div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-400/20 bg-white/5"><Pickaxe className="h-10 w-10 text-slate-400" /></div><div className="text-xl font-black text-slate-100">Порожньо</div><div className="mt-1 text-sm text-slate-300">{result.message}</div></>}<button type="button" onClick={() => setResult(null)} className="mt-5 min-h-11 w-full rounded-xl border border-amber-200/40 bg-amber-500/20 px-4 text-sm font-extrabold text-amber-100">ПРОДОВЖИТИ ПОШУК</button></div></div>}
      <footer className="relative z-20 grid shrink-0 grid-cols-1 gap-2 border-t border-white/10 bg-[#0b120e]/96 p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:grid-cols-[1fr_auto_auto] sm:items-center sm:px-5">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            <Signal className="h-3.5 w-3.5" /> Сигнал металошукача
            <span className="ml-auto font-mono text-white">{scanning ? `${Math.round(displayedSignalStrength * 100)}%` : '—'}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-yellow-300 to-amber-400 transition-all duration-200" style={{ width: `${displayedSignalStrength * 100}%` }} />
          </div>
          <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-slate-300">{status}</p>
        </div>
        <button type="button" onClick={scanGround} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-300/35 bg-emerald-500/15 px-4 text-xs font-extrabold text-emerald-100 active:scale-[.98]">
          <ScanSearch className="h-4 w-4" /> {scanning ? 'Сканую…' : 'СКАНУВАТИ'}
        </button>
        <button type="button" onClick={digTarget} disabled={digging || availableTargets.length === 0} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-amber-200/25 bg-amber-400/15 px-5 text-sm font-black text-amber-100 disabled:cursor-not-allowed disabled:opacity-40 active:scale-[.98]">
          <Pickaxe className="h-5 w-5" /> {digging ? "КОПАЮ…" : "КОПАТИ"}
        </button>
      </footer>
    </div>
  );
};
