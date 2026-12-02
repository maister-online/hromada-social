import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { unzipSync } from 'fflate';

type Stalker3DProps = { walking: boolean; facing: number };

const ASSET_BASE = `${import.meta.env.BASE_URL}assets/`;
// Load the exact character file uploaded to the repository root. The Pages workflow copies it into public/assets.
const SOLDIER_URL = `${ASSET_BASE}${encodeURIComponent('aiprintgen_Post-Apocalyptic Assault Survivor Character Model - Rigged-preview.glb')}`;
// The Pages workflow also copies the detector ZIP into public/assets (not the site root).
const DETECTOR_URL = `${ASSET_BASE}metal_detector_2k.gltf.zip`;

function loadGltf(loader: GLTFLoader, source: ArrayBuffer | string, path = '') {
  return new Promise<any>((resolve, reject) => loader.parse(source, path, resolve, reject));
}

async function loadDetectorFromZip(): Promise<{ scene: THREE.Group; urls: string[] }> {
  const response = await fetch(DETECTOR_URL);
  if (!response.ok) throw new Error(`Металошукач: HTTP ${response.status} при завантаженні ZIP`);
  const zip = unzipSync(new Uint8Array(await response.arrayBuffer()));
  const entries = Object.keys(zip);
  const gltfPath = entries.find((entry) => entry.toLowerCase().endsWith('.gltf'));
  if (!gltfPath) throw new Error('У metal_detector_2k.gltf.zip немає файлу .gltf');

  const urls: string[] = [];
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((requestedUrl) => {
    const clean = decodeURIComponent(requestedUrl.split(/[?#]/, 1)[0]).replace(/\\/g, '/').replace(/^\.\//, '');
    const basename = clean.split('/').pop() ?? clean;
    const match = entries.find((entry) => entry.replace(/\\/g, '/') === clean)
      ?? entries.find((entry) => entry.replace(/\\/g, '/').endsWith('/' + basename))
      ?? entries.find((entry) => entry.split('/').pop() === basename);
    if (!match) throw new Error(`У ZIP не знайдено ресурс металошукача: ${requestedUrl}`);
    const extension = match.split('.').pop()?.toLowerCase();
    const mime = extension === 'png' ? 'image/png'
      : extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg'
      : extension === 'webp' ? 'image/webp'
      : extension === 'ktx2' ? 'image/ktx2'
      : 'application/octet-stream';
    const objectUrl = URL.createObjectURL(new Blob([zip[match]], { type: mime }));
    urls.push(objectUrl);
    return objectUrl;
  });

  try {
    const loader = new GLTFLoader(manager);
    const json = new TextDecoder().decode(zip[gltfPath]);
    const gltf = await loadGltf(loader, json, '');
    return { scene: gltf.scene as THREE.Group, urls };
  } catch (error) {
    urls.forEach((url) => URL.revokeObjectURL(url));
    throw error;
  }
}

function findHand(root: THREE.Object3D): THREE.Object3D | null {
  const candidates: THREE.Object3D[] = [];
  root.traverse((node) => {
    const n = node.name.toLowerCase().replace(/[_.\s-]/g, '');
    if (/righthand|handright|mixamorigrighthand|handr$/.test(n) || (n.includes('hand') && (n.includes('right') || n.endsWith('r')))) candidates.push(node);
  });
  return candidates[0] ?? null;
}


function makeFallbackDetector(): THREE.Group {
  const group = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x202725, metalness: 0.65, roughness: 0.38 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x8b9690, metalness: 0.82, roughness: 0.28 });
  const screen = new THREE.MeshStandardMaterial({ color: 0x14251d, emissive: 0x0a2b18, roughness: 0.3 });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.15, 10), dark);
  grip.position.y = 0.02;
  group.add(grip);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.66, 8), metal);
  shaft.position.set(0.05, -0.34, 0.02);
  shaft.rotation.z = -0.12;
  group.add(shaft);
  const control = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.055), dark);
  control.position.set(0.02, -0.11, 0.035);
  group.add(control);
  const display = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.035, 0.009), screen);
  display.position.set(0.02, -0.09, 0.066);
  group.add(display);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 24), dark);
  coil.position.set(0.05, -0.7, 0.04);
  coil.rotation.x = Math.PI / 2;
  group.add(coil);
  return group;
}

export const Stalker3D: React.FC<Stalker3DProps> = ({ walking, facing }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const walkingRef = useRef(walking);
  const facingRef = useRef(facing);
  useEffect(() => { walkingRef.current = walking; }, [walking]);
  useEffect(() => { facingRef.current = facing; }, [facing]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;
    let mixer: THREE.AnimationMixer | null = null;
    let soldierRoot: THREE.Group | null = null;
    let detectorRoot: THREE.Group | null = null;
    let detectorUrls: string[] = [];
    let handBone: THREE.Object3D | null = null;
    let walkAction: THREE.AnimationAction | null = null;
    let idleAction: THREE.AnimationAction | null = null;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1.15, 1.15, 1.45, -0.95, 0.1, 80);
    camera.position.set(0, 2.65, 5.8);
    camera.lookAt(0, 0.88, 0);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 88, host.clientHeight || 100);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe7eee8, 0x30352b, 2.1));
    const key = new THREE.DirectionalLight(0xffe8cb, 3.0);
    key.position.set(4, 8, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xa8c5d1, 1.25);
    fill.position.set(-5, 4, -4);
    scene.add(fill);

    const actor = new THREE.Group();
    scene.add(actor);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: 0x080b08, transparent: true, opacity: 0.34, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    shadow.scale.set(0.85, 1.5, 1);
    scene.add(shadow);

    const loader = new GLTFLoader();
    void awaitFetchBuffer(SOLDIER_URL).then((buffer) => loadGltf(loader, buffer)).then(async (gltf) => {
      if (disposed) return;
      soldierRoot = gltf.scene as THREE.Group;
      soldierRoot.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.castShadow = true;
          node.receiveShadow = true;
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          materials.forEach((material) => { material.side = THREE.DoubleSide; });
        }
      });
      const bounds = new THREE.Box3().setFromObject(soldierRoot);
      const size = bounds.getSize(new THREE.Vector3());
      // Character height must come from the model's vertical axis; using its longest
      // dimension can shrink a lying/rotated preview into a tiny dot.
      const height = size.y > 0.001 ? size.y : Math.max(size.x, size.z);
      const scale = 1.82 / (height || 1);
      soldierRoot.scale.setScalar(scale);
      const scaledBounds = new THREE.Box3().setFromObject(soldierRoot);
      soldierRoot.position.y -= scaledBounds.min.y;
      const centered = new THREE.Box3().setFromObject(soldierRoot);
      soldierRoot.position.x -= (centered.min.x + centered.max.x) / 2;
      soldierRoot.position.z -= (centered.min.z + centered.max.z) / 2;
      actor.add(soldierRoot);
      mixer = new THREE.AnimationMixer(soldierRoot);
      const clips: THREE.AnimationClip[] = gltf.animations ?? [];
      const walkClip = clips.find((clip) => /walk|run|move/i.test(clip.name));
      const idleClip = clips.find((clip) => /idle|stand|breath/i.test(clip.name));
      if (walkClip) walkAction = mixer.clipAction(walkClip);
      if (idleClip) idleAction = mixer.clipAction(idleClip);
      const initial = idleClip ?? walkClip ?? clips[0];
      if (initial) mixer.clipAction(initial).play();
      handBone = findHand(soldierRoot);
      try {
        const loadedDetector = await loadDetectorFromZip();
        if (disposed) { loadedDetector.urls.forEach(URL.revokeObjectURL); return; }
        detectorUrls = loadedDetector.urls;
        detectorRoot = loadedDetector.scene as THREE.Group;
        detectorRoot.traverse((node) => {
          if (node instanceof THREE.Mesh) { node.castShadow = true; node.receiveShadow = true; }
        });
        const db = new THREE.Box3().setFromObject(detectorRoot);
        const ds = db.getSize(new THREE.Vector3());
        const longest = Math.max(ds.x, ds.y, ds.z) || 1;
        detectorRoot.scale.setScalar(0.82 / longest);
        const normalized = new THREE.Box3().setFromObject(detectorRoot);
        detectorRoot.position.sub(normalized.getCenter(new THREE.Vector3()));
        const holder = new THREE.Group();
        holder.add(detectorRoot);
        holder.rotation.set(-0.15, 0, Math.PI / 2);
        holder.scale.setScalar(1);
        if (handBone) {
          handBone.add(holder);
          holder.position.set(0.02, -0.02, 0.03);
        } else {
          actor.add(holder);
          holder.position.set(0.36, 1.05, 0.22);
          holder.rotation.set(-0.15, 0, -0.28);
        }
      } catch (error) {
        console.warn('3D-модель металошукача не завантажилась; використовую резервну модель.', error);
        const fallback = makeFallbackDetector();
        if (handBone) {
          handBone.add(fallback);
          fallback.position.set(0.02, -0.03, 0.02);
          fallback.rotation.set(0, 0, Math.PI / 2);
        } else {
          actor.add(fallback);
          fallback.position.set(0.36, 1.05, 0.22);
          fallback.rotation.z = -0.28;
        }
      }
    }).catch((error) => console.error('Stalker GLB loading failed:', error));

    const clock = new THREE.Clock();
    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const moving = walkingRef.current;
      if (mixer) {
        if (walkAction && idleAction) {
          const target = moving ? walkAction : idleAction;
          const other = moving ? idleAction : walkAction;
          if (!target.isRunning()) target.reset().fadeIn(0.18).play();
          other.fadeOut(0.18);
        } else if (walkAction && moving && !walkAction.isRunning()) {
          walkAction.reset().fadeIn(0.18).play();
        }
        mixer.update(delta);
      }
      const targetYaw = THREE.MathUtils.degToRad(180 - facingRef.current);
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, targetYaw, 11, delta);
      if (!mixer || !soldierRoot) actor.position.y = moving ? Math.abs(Math.sin(t * 11)) * 0.018 : 0;
      if (detectorRoot) detectorRoot.rotation.x = Math.sin(t * 7) * (moving ? 0.025 : 0.008);
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(render);
    };
    render();

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      camera.left = -1.15 * aspect;
      camera.right = 1.15 * aspect;
      camera.top = 1.45;
      camera.bottom = -0.95;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.geometry.dispose();
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach((material) => material.dispose());
        }
      });
      detectorUrls.forEach(URL.revokeObjectURL);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="h-[164px] w-[124px] overflow-visible" aria-label="3D-модель сталкера з металошукачем" />;
};

async function awaitFetchBuffer(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Не вдалося завантажити 3D-модель сталкера');
  return response.arrayBuffer();
}
