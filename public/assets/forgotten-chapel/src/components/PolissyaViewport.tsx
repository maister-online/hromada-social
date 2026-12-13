import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createPolissyaMaterials } from '../scene/textures';
import { createTerrainGroup, groundHeightAt } from '../scene/terrain';
import { buildChurchGroup, buildGraveyardGroup, buildRuinedHutGroup } from '../scene/structures';
import {
  buildCampfiresGroup,
  buildCartAndBarrelsGroup,
  buildFencesGroup,
  buildLogsAndRocksGroup,
} from '../scene/props';
import { buildInstancedFoliageGroup, buildTreesGroups } from '../scene/foliage';
import { createPolissyaLighting, type PolissyaLightingRig } from '../scene/lighting';
import { computeSceneStats, exportObjectToGltf, type SceneStats } from '../scene/exporter';
import { PolissyaAudioEngine } from '../scene/audio';
import { RelicsManager, type ChapelLootItem, type RelicMetalType, type RelicRuntime } from '../scene/relics';
import {
  ExplorerCharacterRig,
  FirstPersonViewRig,
  resolveCharacterMovement,
} from '../scene/playerRig';
import { applyWindSwayToMaterial, createSkyAndMist, type SkyAndAtmosphere } from '../scene/skyAndWind';

export type AppPlayMode = 'game' | 'inspect';
export type GamePerspective = 'third' | 'first';
export type CameraPresetId = 'photo' | 'church' | 'graveyard' | 'camp' | 'hut' | 'stream';
export type LightingPresetId = 'golden' | 'morning' | 'overcast';

export interface DetectorHudState {
  signal: number;
  vdi: number;
  metal: RelicMetalType | null;
  canDig: boolean;
  distanceMeters: number;
  camHeadingDeg: number;
  nearestBearingDeg: number | null;
  nearestSignalMeters: number | null;
  depthCm: number | null;
}

export interface DiscoveredRelicInfo {
  id: string;
  itemId: string;
  name: string;
  era: string;
  metal: RelicMetalType;
  vdi: number;
  depthCm: number;
  valuePts: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  description: string;
}

export interface PolissyaViewportHandle {
  setPlayMode: (mode: AppPlayMode) => void;
  setPerspective: (perspective: GamePerspective) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  setLightingPreset: (preset: LightingPresetId) => void;
  setLayerVisibility: (layerKey: string, visible: boolean) => void;
  exportScene: (partKey: string | 'ALL', binary: boolean) => Promise<void>;
  setJoystickInput: (dx: number, dz: number) => void;
  setSprint: (sprinting: boolean) => void;
  setPinpoint: (pinpoint: boolean) => void;
  setMuted: (muted: boolean) => void;
  triggerDig: () => void;
  resetRelics: () => void;
  restoreFoundRelics: (ids: string[]) => void;
  configureFinds: (items: ChapelLootItem[], foundIds: string[], detectorLevel: number) => void;
}

interface PolissyaViewportProps {
  mobileQuality: boolean;
  onStatsReady: (stats: SceneStats) => void;
  onContextError: (hasError: boolean) => void;
  onDetectorUpdate: (state: DetectorHudState) => void;
  onRelicFound: (relic: DiscoveredRelicInfo) => void;
  onEmptyDig: () => void;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  photo: { pos: [0.4, 24.5, 25.0], target: [0.0, 2.4, 2.8] },
  church: { pos: [6.4, 3.8, 9.0], target: [0.1, 4.3, -0.8] },
  graveyard: { pos: [5.8, 4.2, -13.8], target: [0.3, 1.4, -9.4] },
  camp: { pos: [12.4, 3.4, 8.6], target: [7.9, 1.1, 3.6] },
  hut: { pos: [-1.0, 3.1, 22.8], target: [-5.6, 1.3, 17.1] },
  stream: { pos: [-2.2, 6.2, -11.5], target: [-4.3, 0.2, -26.5] },
};

// Natural photographic colorimetry + adaptive micro-detail sharpening
const PolissyaUE5GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uSharpen: { value: 0.44 },
    uVibrance: { value: 0.04 },
    uVignette: { value: 0.14 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexelSize;
    uniform float uSharpen;
    uniform float uVibrance;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, uTexelSize.y)).rgb;
      vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, uTexelSize.y)).rgb;
      vec3 e = texture2D(tDiffuse, vUv + vec2(uTexelSize.x, 0.0)).rgb;
      vec3 w = texture2D(tDiffuse, vUv - vec2(uTexelSize.x, 0.0)).rgb;

      // Crisp adaptive micro-detail sharpening (CAS-style)
      vec3 blur = (n + s + e + w) * 0.25;
      vec3 col = clamp(c + (c - blur) * uSharpen, 0.0, 1.5);

      // Subtle true-to-life color fidelity (eliminates artificial oversaturation)
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      float vibAmt = uVibrance * (1.0 - sat * 0.75);
      col = mix(vec3(lum), col, 1.0 + vibAmt);

      // Natural filmic daylight S-curve & gentle warm sun highlights
      col = mix(col, col * vec3(1.03, 1.01, 0.96), smoothstep(0.48, 0.95, lum) * 0.16);
      col = smoothstep(-0.02, 1.02, col) * 0.16 + col * 0.84;

      // Soft natural optical vignette
      vec2 d = vUv - 0.5;
      float vig = smoothstep(0.48, 0.98, length(d));
      col *= (1.0 - vig * uVignette);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

const _coilWorldPos = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

function toDiscoveredInfo(r: RelicRuntime): DiscoveredRelicInfo {
  return {
    id: r.id,
    itemId: r.itemId,
    name: r.name,
    era: r.era,
    metal: r.metal,
    vdi: r.vdi,
    depthCm: r.depthCm,
    valuePts: r.valuePts,
    rarity: r.rarity,
    description: r.description,
  };
}

export const PolissyaViewport = forwardRef<PolissyaViewportHandle, PolissyaViewportProps>(
  function PolissyaViewport(
    {
      mobileQuality,
      onStatsReady,
      onContextError,
      onDetectorUpdate,
      onRelicFound,
      onEmptyDig,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement>(null);

    const callbacksRef = useRef({
      onStatsReady,
      onContextError,
      onDetectorUpdate,
      onRelicFound,
      onEmptyDig,
    });
    callbacksRef.current = {
      onStatsReady,
      onContextError,
      onDetectorUpdate,
      onRelicFound,
      onEmptyDig,
    };

    const stateRef = useRef<{
      playMode: AppPlayMode;
      perspective: GamePerspective;
      scene: THREE.Scene;
      worldRoot: THREE.Group;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      controls: OrbitControls;
      lighting: PolissyaLightingRig;
      sky: SkyAndAtmosphere;
      audio: PolissyaAudioEngine;
      relics: RelicsManager;
      playerRig: ExplorerCharacterRig;
      fpRig: FirstPersonViewRig;
      isTransitioning: boolean;
      goalPos: THREE.Vector3;
      goalLook: THREE.Vector3;
      camYaw: number;
      camPitch: number;
      orbitDist: number;
      charYaw: number;
      charPos: THREE.Vector3;
      joy: { dx: number; dz: number };
      sprinting: boolean;
      pinpoint: boolean;
      keys: Record<string, boolean>;
      performDig: () => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      setPlayMode: (mode) => {
        const s = stateRef.current;
        if (!s) return;
        s.playMode = mode;
        if (mode === 'game') {
          s.controls.enabled = false;
          s.isTransitioning = false;
          s.fpRig.root.visible = s.perspective === 'first';
          s.playerRig.root.visible = s.perspective === 'third';
          s.playerRig.scanRing.visible = true;
        } else {
          s.audio.stopPinpoint();
          s.fpRig.root.visible = false;
          s.playerRig.root.visible = false;
          s.playerRig.scanRing.visible = false;
          s.controls.enabled = true;
          const cfg = CAMERA_PRESETS.photo;
          s.goalPos.set(...cfg.pos);
          s.goalLook.set(...cfg.target);
          s.isTransitioning = true;
        }
      },
      setPerspective: (perspective) => {
        const s = stateRef.current;
        if (!s) return;
        s.perspective = perspective;
        if (s.playMode === 'game') {
          s.fpRig.root.visible = perspective === 'first';
          s.playerRig.root.visible = perspective === 'third';
          s.playerRig.scanRing.visible = true;
        }
        if (perspective === 'first') {
          s.camPitch = THREE.MathUtils.clamp(s.camPitch, -1.05, 0.95);
        } else {
          s.camPitch = THREE.MathUtils.clamp(s.camPitch, -0.82, 0.34);
        }
      },
      setCameraPreset: (preset) => {
        const s = stateRef.current;
        if (!s) return;
        s.playMode = 'inspect';
        s.audio.stopPinpoint();
        s.fpRig.root.visible = false;
        s.playerRig.root.visible = false;
        s.playerRig.scanRing.visible = false;
        s.controls.enabled = true;
        const cfg = CAMERA_PRESETS[preset];
        s.goalPos.set(...cfg.pos);
        s.goalLook.set(...cfg.target);
        s.isTransitioning = true;
      },
      setLightingPreset: (preset) => {
        stateRef.current?.lighting.setTimeOfDay(preset);
        stateRef.current?.sky.setMode(preset);
      },
      setLayerVisibility: (layerKey, visible) => {
        const child = stateRef.current?.worldRoot.getObjectByName(layerKey);
        if (child) child.visible = visible;
      },
      exportScene: async (partKey, binary) => {
        const s = stateRef.current;
        if (!s) return;
        const target =
          partKey === 'ALL' ? s.worldRoot : s.worldRoot.getObjectByName(partKey) ?? s.worldRoot;
        const name = partKey === 'ALL' ? 'dyke_polissya_scene' : partKey.toLowerCase();
        await exportObjectToGltf(target, name, binary);
      },
      setJoystickInput: (dx, dz) => {
        if (stateRef.current) {
          stateRef.current.audio.unlock();
          stateRef.current.joy.dx = dx;
          stateRef.current.joy.dz = dz;
        }
      },
      setSprint: (sprinting) => {
        if (stateRef.current) stateRef.current.sprinting = sprinting;
      },
      setPinpoint: (pinpoint) => {
        if (stateRef.current) {
          stateRef.current.audio.unlock();
          stateRef.current.pinpoint = pinpoint;
        }
      },
      setMuted: (muted) => {
        stateRef.current?.audio.setMuted(muted);
      },
      triggerDig: () => {
        stateRef.current?.performDig();
      },
      resetRelics: () => {
        stateRef.current?.relics.resetAll();
      },
      restoreFoundRelics: (ids) => {
        stateRef.current?.relics.restoreFoundIds(ids);
      },
      configureFinds: (items, foundIds, detectorLevel) => {
        const state = stateRef.current;
        if (!state) return;
        state.relics.configureLootCatalog(items, detectorLevel);
        state.relics.restoreFoundIds(foundIds);
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        try {
          const probe = document.createElement('canvas').getContext('webgl2');
          if (!probe) return true;
          const ext = probe.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
          const gpu = String(probe.getParameter(param));
          probe.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return true;
        }
      })();

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        callbacksRef.current.onContextError(true);
        return;
      }

      // Maximum crisp pixel density for ultra-sharp open-world detail
      const targetDpr = isSoftwareGl
        ? 1
        : mobileQuality
          ? Math.min(window.devicePixelRatio || 1, 2.0)
          : Math.min(window.devicePixelRatio || 1, 2.5);

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.setPixelRatio(targetDpr);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      renderer.setSize(width, height);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        callbacksRef.current.onContextError(true);
      };
      const handleContextRestored = () => {
        callbacksRef.current.onContextError(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();

      // Mandatory PMREM Environment Reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      scene.environmentIntensity = 0.64;
      pmrem.dispose();

      // Default: First-Person ("Своїми очима") looking along the trail toward the sunlit church & pines
      const camera = new THREE.PerspectiveCamera(60, width / height, 0.08, 220);
      const spawnX = 1.65;
      const spawnZ = 14.5;
      const spawnY = groundHeightAt(spawnX, spawnZ);
      const startCamYaw = 0.16;
      const startCamPitch = -0.14;
      const startOrbitDist = 3.55;
      const startCharYaw = Math.PI + startCamYaw;

      camera.position.set(spawnX, spawnY + 1.66, spawnZ);
      camera.rotation.order = 'YXZ';
      camera.rotation.set(startCamPitch, startCamYaw, 0);
      scene.add(camera);

      // OrbitControls (only enabled in Inspect mode)
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enabled = false;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minDistance = 2.0;
      controls.maxDistance = 64.0;
      controls.maxPolarAngle = Math.PI * 0.485;
      controls.minPolarAngle = 0.12;

      // Build Materials, Wind Sway, Sky & Mist, World Objects, Relics, Audio, 1st & 3rd Person Rigs
      const mats = createPolissyaMaterials(renderer, mobileQuality);
      applyWindSwayToMaterial(mats.grassBladeMat, 0.055);
      applyWindSwayToMaterial(mats.fernMat, 0.045);
      applyWindSwayToMaterial(mats.leafClusterMat, 0.025);
      applyWindSwayToMaterial(mats.pineBoughMat, 0.018);

      const lighting = createPolissyaLighting(scene, isSoftwareGl, mobileQuality);
      const sky = createSkyAndMist(scene, mobileQuality);
      const audio = new PolissyaAudioEngine();
      const relics = new RelicsManager();

      const playerRig = new ExplorerCharacterRig();
      playerRig.root.visible = false; // Start in 1st-person; toggled visible when switching to 3rd-person
      scene.add(playerRig.root);
      scene.add(playerRig.scanRing);

      const fpRig = new FirstPersonViewRig();
      fpRig.root.visible = true;
      camera.add(fpRig.root);

      const worldRoot = new THREE.Group();
      worldRoot.name = 'Polissya_World';

      const terrain = createTerrainGroup(mats, mobileQuality);
      const church = buildChurchGroup(mats);
      const graveyard = buildGraveyardGroup(mats);
      const hut = buildRuinedHutGroup(mats);
      const cartBarrels = buildCartAndBarrelsGroup(mats);
      const campfires = buildCampfiresGroup(mats);
      const fences = buildFencesGroup(mats);
      const logsRocks = buildLogsAndRocksGroup(mats);
      const { conifers, deciduous } = buildTreesGroups(mats, mobileQuality);
      const { group: foliage, motes } = buildInstancedFoliageGroup(mats, mobileQuality);

      worldRoot.add(
        terrain,
        church,
        graveyard,
        hut,
        cartBarrels,
        campfires,
        fences,
        logsRocks,
        conifers,
        deciduous,
        foliage
      );
      scene.add(worldRoot);
      scene.add(relics.group);
      scene.add(motes);

      // Sync initial matrix world & ground scan ring
      camera.updateMatrixWorld(true);
      fpRig.getCoilWorldPosition(_coilWorldPos);
      playerRig.scanRing.position.set(
        _coilWorldPos.x,
        groundHeightAt(_coilWorldPos.x, _coilWorldPos.z) + 0.04,
        _coilWorldPos.z
      );

      // Post-processing composer on GPU devices (skipped cleanly on software WebGL)
      let composer: EffectComposer | null = null;
      let bloomPass: UnrealBloomPass | null = null;
      let gradePass: ShaderPass | null = null;
      if (!isSoftwareGl) {
        composer = new EffectComposer(renderer);
        composer.setPixelRatio(targetDpr);
        composer.addPass(new RenderPass(scene, camera));

        const bloomScale = mobileQuality ? 0.55 : 0.85;
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.floor(width * bloomScale), Math.floor(height * bloomScale)),
          0.09,
          0.45,
          0.92
        );
        composer.addPass(bloomPass);

        gradePass = new ShaderPass(PolissyaUE5GradeShader);
        gradePass.uniforms.uTexelSize.value.set(1 / (width * targetDpr), 1 / (height * targetDpr));
        composer.addPass(gradePass);
        composer.addPass(new OutputPass());
      }

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      const keys: Record<string, boolean> = {};
      const performDig = () => {
        const s = stateRef.current;
        if (!s || s.playMode !== 'game') return;
        s.audio.unlock();
        s.audio.playDigSound();
        if (s.perspective === 'first') {
          s.fpRig.triggerDig();
          s.fpRig.getCoilWorldPosition(_coilWorldPos);
        } else {
          s.playerRig.triggerDig();
          s.playerRig.getCoilWorldPosition(_coilWorldPos);
        }
        const found = s.relics.digAt(_coilWorldPos.x, _coilWorldPos.z);
        if (found) {
          s.audio.playDiscoveryChime(found.rarity);
          callbacksRef.current.onRelicFound(toDiscoveredInfo(found));
        } else {
          callbacksRef.current.onEmptyDig();
        }
      };

      stateRef.current = {
        playMode: 'game',
        perspective: 'first',
        scene,
        worldRoot,
        camera,
        renderer,
        controls,
        lighting,
        sky,
        audio,
        relics,
        playerRig,
        fpRig,
        isTransitioning: false,
        goalPos: new THREE.Vector3(...CAMERA_PRESETS.photo.pos),
        goalLook: new THREE.Vector3(...CAMERA_PRESETS.photo.target),
        camYaw: startCamYaw,
        camPitch: startCamPitch,
        orbitDist: startOrbitDist,
        charYaw: startCharYaw,
        charPos: new THREE.Vector3(spawnX, spawnY, spawnZ),
        joy: { dx: 0, dz: 0 },
        sprinting: false,
        pinpoint: false,
        keys,
        performDig,
      };

      // Invisible touch controls: drag on the left half to walk, on the right
      // half to rotate the camera. A second finger can do both simultaneously.
      const canvas = renderer.domElement;
      canvas.style.touchAction = 'none';
      const activePointers = new Map<number, {
        mode: 'move' | 'look';
        startX: number;
        startY: number;
        lastX: number;
        lastY: number;
      }>();

      const onPointerDown = (e: PointerEvent) => {
        audio.unlock();
        const s = stateRef.current;
        if (s?.playMode !== 'game') return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mode = e.clientX < rect.left + rect.width * 0.5 ? 'move' : 'look';
        activePointers.set(e.pointerId, {
          mode, startX: e.clientX, startY: e.clientY,
          lastX: e.clientX, lastY: e.clientY,
        });
        canvas.setPointerCapture(e.pointerId);
        if (mode === 'move') {
          s.joy.dx = 0;
          s.joy.dz = 0;
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const s = stateRef.current;
        const pointer = activePointers.get(e.pointerId);
        if (!s || s.playMode !== 'game' || !pointer) return;
        e.preventDefault();
        if (pointer.mode === 'move') {
          const radius = 58;
          s.joy.dx = THREE.MathUtils.clamp((e.clientX - pointer.startX) / radius, -1, 1);
          s.joy.dz = THREE.MathUtils.clamp((e.clientY - pointer.startY) / radius, -1, 1);
        } else {
          const dx = e.clientX - pointer.lastX;
          const dy = e.clientY - pointer.lastY;
          const sens = 0.0044;
          s.camYaw -= dx * sens;
          const minPitch = s.perspective === 'third' ? -0.82 : -1.05;
          const maxPitch = s.perspective === 'third' ? 0.34 : 0.95;
          s.camPitch = THREE.MathUtils.clamp(s.camPitch - dy * sens, minPitch, maxPitch);
        }
        pointer.lastX = e.clientX;
        pointer.lastY = e.clientY;
      };

      const onPointerUp = (e: PointerEvent) => {
        const pointer = activePointers.get(e.pointerId);
        if (pointer?.mode === 'move' && stateRef.current) {
          stateRef.current.joy.dx = 0;
          stateRef.current.joy.dz = 0;
        }
        activePointers.delete(e.pointerId);
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      };

      const onWheel = (e: WheelEvent) => {
        const s = stateRef.current;
        if (!s || s.playMode !== 'game' || s.perspective !== 'third') return;
        s.orbitDist = THREE.MathUtils.clamp(s.orbitDist + e.deltaY * 0.0022, 2.2, 6.5);
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      canvas.addEventListener('wheel', onWheel, { passive: true });

      controls.addEventListener('start', () => {
        if (stateRef.current) {
          stateRef.current.isTransitioning = false;
        }
      });

      const onKeyDown = (e: KeyboardEvent) => {
        keys[e.code] = true;
        if (e.code === 'KeyE' || e.code === 'Space') {
          performDig();
        } else if (e.code === 'KeyF' || e.code === 'KeyQ') {
          if (stateRef.current) {
            stateRef.current.audio.unlock();
            stateRef.current.pinpoint = !stateRef.current.pinpoint;
          }
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keys[e.code] = false;
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (composer) composer.setSize(w, h);
        if (bloomPass) {
          const bloomScale = mobileQuality ? 0.55 : 0.85;
          bloomPass.resolution.set(Math.floor(w * bloomScale), Math.floor(h * bloomScale));
        }
        if (gradePass) {
          gradePass.uniforms.uTexelSize.value.set(1 / (w * targetDpr), 1 / (h * targetDpr));
        }
      };
      window.addEventListener('resize', handleResize);

      // Initial render & scene stats
      if (composer) composer.render();
      else renderer.render(scene, camera);
      callbacksRef.current.onStatsReady(computeSceneStats(worldRoot, renderer));

      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;
      let lastHudPush = 0;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const motePositions = motes.geometry.attributes.position as THREE.BufferAttribute;

      function tick() {
        if (disposed) return;
        const delta = Math.min(clock.getDelta(), 0.08);
        const elapsed = clock.getElapsedTime();
        const s = stateRef.current;

        if (s) {
          s.sky.updateWindUniforms(elapsed);
          s.relics.update(delta);

          if (s.playMode === 'game') {
            _forward.set(-Math.sin(s.camYaw), 0, -Math.cos(s.camYaw)).normalize();
            _right.crossVectors(_forward, _up).normalize();

            const forwardInput =
              (s.keys['KeyW'] || s.keys['ArrowUp'] ? 1 : 0) -
              (s.keys['KeyS'] || s.keys['ArrowDown'] ? 1 : 0) -
              s.joy.dz;
            const strafeInput =
              (s.keys['KeyD'] || s.keys['ArrowRight'] ? 1 : 0) -
              (s.keys['KeyA'] || s.keys['ArrowLeft'] ? 1 : 0) +
              s.joy.dx;

            const inputLen = Math.hypot(forwardInput, strafeInput);
            const isMoving = inputLen > 0.06;
            const sprintActive = s.sprinting || !!s.keys['ShiftLeft'] || !!s.keys['ShiftRight'];

            if (isMoving) {
              const normScale = inputLen > 1 ? 1 / inputLen : 1;
              const moveX = (_forward.x * forwardInput + _right.x * strafeInput) * normScale;
              const moveZ = (_forward.z * forwardInput + _right.z * strafeInput) * normScale;

              const moveSpeed = (sprintActive ? 6.4 : 3.8) * delta;
              const nx = s.charPos.x + moveX * moveSpeed;
              const nz = s.charPos.z + moveZ * moveSpeed;

              const resolved = resolveCharacterMovement(s.charPos.x, s.charPos.z, nx, nz);
              s.charPos.set(resolved.x, resolved.y, resolved.z);

              const targetFacing = Math.atan2(moveX, moveZ);
              s.charYaw += shortestAngleDiff(s.charYaw, targetFacing) * Math.min(1, delta * 10);
            } else if (s.perspective === 'first' || s.pinpoint) {
              const camLookFacing = Math.atan2(_forward.x, _forward.z);
              s.charYaw += shortestAngleDiff(s.charYaw, camLookFacing) * Math.min(1, delta * 12);
            }

            // Position Camera first so First-Person coil world position is current!
            if (s.perspective === 'first') {
              const bobY = isMoving ? Math.sin(elapsed * (sprintActive ? 14 : 9.5)) * 0.032 : 0;
              camera.position.set(s.charPos.x, s.charPos.y + 1.66 + bobY, s.charPos.z);
              camera.rotation.order = 'YXZ';
              camera.rotation.set(s.camPitch, s.camYaw, 0);
              camera.updateMatrixWorld(true);
              s.fpRig.getCoilWorldPosition(_coilWorldPos);
            } else {
              const focusX = s.charPos.x + _right.x * 0.34;
              const focusY = s.charPos.y + 1.32;
              const focusZ = s.charPos.z + _right.z * 0.34;

              const horiz = s.orbitDist * Math.cos(s.camPitch);
              const camX = focusX - _forward.x * horiz;
              const camZ = focusZ - _forward.z * horiz;
              const rawCamY = focusY - s.orbitDist * Math.sin(s.camPitch);
              const minSafeY = groundHeightAt(camX, camZ) + 0.55;
              const camY = Math.max(minSafeY, rawCamY);

              camera.position.set(camX, camY, camZ);
              camera.lookAt(focusX + _forward.x * 0.4, focusY + 0.12, focusZ + _forward.z * 0.4);
              s.playerRig.getCoilWorldPosition(_coilWorldPos);
            }

            // Check metal detector coil against buried relics
            const { relic, signal, distance } = s.relics.getNearestSignal(
              _coilWorldPos.x,
              _coilWorldPos.z
            );
            const vdi = relic ? relic.vdi : 0;
            const canDig = relic !== null && distance <= 1.45;

            let stepTrigger = false;
            if (s.perspective === 'first') {
              const res = s.fpRig.update(
                delta,
                isMoving,
                sprintActive,
                signal,
                vdi,
                s.pinpoint,
                canDig
              );
              stepTrigger = res.stepTrigger;
              camera.updateMatrixWorld(true);
              s.fpRig.getCoilWorldPosition(_coilWorldPos);
              s.playerRig.scanRing.position.set(
                _coilWorldPos.x,
                groundHeightAt(_coilWorldPos.x, _coilWorldPos.z) + 0.04,
                _coilWorldPos.z
              );
              const pulseScale = canDig ? 1.15 + Math.sin(performance.now() * 0.008) * 0.12 : 1.0;
              s.playerRig.scanRing.scale.setScalar(pulseScale);
              const ringMat = s.playerRig.scanRing.material as THREE.MeshBasicMaterial;
              if (canDig) {
                ringMat.color.set('#ffd452');
                ringMat.opacity = 0.8;
              } else if (signal > 0.16) {
                ringMat.color.set('#8cf075');
                ringMat.opacity = 0.55;
              } else {
                ringMat.color.set('#59b870');
                ringMat.opacity = 0.34;
              }
            } else {
              const res = s.playerRig.update(
                delta,
                s.charPos.x,
                s.charPos.z,
                s.charYaw,
                isMoving,
                sprintActive,
                signal,
                vdi,
                s.pinpoint,
                canDig
              );
              stepTrigger = res.stepTrigger;
            }

            if (stepTrigger) {
              s.audio.playFootstep();
            }
            s.audio.updateDetectorSignal(signal, vdi, s.pinpoint, elapsed);

            if (elapsed - lastHudPush > 0.075) {
              lastHudPush = elapsed;
              const camHeadingDeg =
                ((Math.atan2(_forward.x, -_forward.z) * 180) / Math.PI + 360) % 360;

              let nearestBearingDeg: number | null = null;
              let nearestSignalMeters: number | null = null;
              let minRelicD = Infinity;
              for (const r of s.relics.relics) {
                if (r.found) continue;
                const d = Math.hypot(r.x - s.charPos.x, r.z - s.charPos.z);
                if (d < minRelicD) {
                  minRelicD = d;
                  if (d <= 14.0) {
                    nearestSignalMeters = d;
                    nearestBearingDeg =
                      ((Math.atan2(r.x - s.charPos.x, -(r.z - s.charPos.z)) * 180) / Math.PI +
                        360) %
                      360;
                  }
                }
              }

              callbacksRef.current.onDetectorUpdate({
                signal,
                vdi,
                metal: relic && signal > 0.14 ? relic.metal : null,
                canDig,
                distanceMeters: distance,
                camHeadingDeg,
                nearestBearingDeg,
                nearestSignalMeters,
                depthCm: relic && signal > 0.14 ? relic.depthCm : null,
              });
            }
          } else {
            // Inspect Mode (Orbit camera presets)
            if (s.isTransitioning) {
              camera.position.x = THREE.MathUtils.damp(camera.position.x, s.goalPos.x, 5.0, delta);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, s.goalPos.y, 5.0, delta);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, s.goalPos.z, 5.0, delta);
              controls.target.x = THREE.MathUtils.damp(controls.target.x, s.goalLook.x, 5.5, delta);
              controls.target.y = THREE.MathUtils.damp(controls.target.y, s.goalLook.y, 5.5, delta);
              controls.target.z = THREE.MathUtils.damp(controls.target.z, s.goalLook.z, 5.5, delta);

              if (
                camera.position.distanceTo(s.goalPos) < 0.06 &&
                controls.target.distanceTo(s.goalLook) < 0.06
              ) {
                s.isTransitioning = false;
              }
            }
            controls.update();
          }

          s.sky.skyDome.position.set(camera.position.x, 0, camera.position.z);

          if (!isSoftwareGl) {
            for (let i = 0; i < motePositions.count; i++) {
              const mx = motePositions.getX(i) + Math.sin(elapsed * 0.4 + i) * 0.0025;
              let my = motePositions.getY(i) + Math.cos(elapsed * 0.3 + i * 0.7) * 0.002;
              if (my > 12.5) my = 1.0;
              motePositions.setXY(i, mx, my);
            }
            motePositions.needsUpdate = true;
          }
        }

        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        canvas.removeEventListener('wheel', onWheel);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

        audio.dispose();
        fpRig.dispose();
        playerRig.dispose();
        relics.dispose();
        controls.dispose();
        lighting.dispose();
        sky.dispose();
        mats.dispose();
        envTexture.dispose();
        if (composer) composer.dispose();

        worldRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).geometry.dispose();
          }
        });
        motes.geometry.dispose();
        (motes.material as THREE.Material).dispose();

        renderer.dispose();
        stateRef.current = null;
      };
    }, [mobileQuality]);

    return (
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full touch-none"
        aria-label="3D-гра Дике Полісся"
      />
    );
  }
);
