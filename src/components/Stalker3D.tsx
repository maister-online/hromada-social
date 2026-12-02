import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

type Stalker3DProps = { walking: boolean; facing: number };

const MODEL_URL = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('aiprintgen_Post-Apocalyptic Assault Survivor Character Model - Rigged-preview.glb')}`;

function parseGlb(loader: GLTFLoader, data: ArrayBuffer) {
  return new Promise<any>((resolve, reject) => loader.parse(data, '', resolve, reject));
}

async function fetchModel(): Promise<ArrayBuffer> {
  const response = await fetch(MODEL_URL, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${MODEL_URL}`);
  return response.arrayBuffer();
}

function makeMaterialsVisible(root: THREE.Object3D) {
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.visible = true;
    node.frustumCulled = false;
    node.castShadow = true;
    node.receiveShadow = true;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      // Some preview GLBs export every surface as alpha-blended. That makes the
      // character look ghosted on top of the transparent game map.
      material.transparent = false;
      material.opacity = 1;
      material.alphaTest = 0;
      material.depthWrite = true;
      material.side = THREE.DoubleSide;
      material.needsUpdate = true;
      if ('transmission' in material) {
        (material as THREE.MeshPhysicalMaterial).transmission = 0;
      }
    });
  });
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
    let walkAction: THREE.AnimationAction | null = null;
    let idleAction: THREE.AnimationAction | null = null;
    let soldierRoot: THREE.Group | null = null;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1.05, 1.05, 1.35, -0.35, 0.01, 100);
    camera.position.set(0, 2.25, 5.2);
    camera.lookAt(0, 0.9, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setSize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x555044, 2.4));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(3, 7, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xb9d7ff, 1.8);
    fill.position.set(-4, 3, -4);
    scene.add(fill);
    const front = new THREE.DirectionalLight(0xffffff, 1.1);
    front.position.set(0, 2, 6);
    scene.add(front);

    const actor = new THREE.Group();
    scene.add(actor);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.38, 32),
      new THREE.MeshBasicMaterial({ color: 0x080a08, transparent: true, opacity: 0.42, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.008;
    shadow.scale.set(0.9, 1.45, 1);
    scene.add(shadow);

    const loader = new GLTFLoader();
    // The uploaded GLB marks EXT_meshopt_compression as REQUIRED. Without this
    // decoder GLTFLoader rejects the mesh and only the empty player placeholder moves.
    loader.setMeshoptDecoder(MeshoptDecoder);
    void fetchModel()
      .then((data) => parseGlb(loader, data))
      .then((gltf) => {
        if (disposed) return;
        soldierRoot = gltf.scene as THREE.Group;
        makeMaterialsVisible(soldierRoot);
        soldierRoot.updateMatrixWorld(true);

        const originalBounds = new THREE.Box3().setFromObject(soldierRoot);
        const originalSize = originalBounds.getSize(new THREE.Vector3());
        const originalHeight = originalSize.y;
        if (!Number.isFinite(originalHeight) || originalHeight < 0.01) {
          throw new Error(`У GLB не знайдено вертикальної геометрії персонажа (bounds: ${originalSize.x.toFixed(3)} × ${originalSize.y.toFixed(3)} × ${originalSize.z.toFixed(3)})`);
        }

        // Normalize only by the actual vertical extent, then place the feet at y=0.
        soldierRoot.scale.setScalar(1.78 / originalHeight);
        soldierRoot.updateMatrixWorld(true);
        const normalizedBounds = new THREE.Box3().setFromObject(soldierRoot);
        const center = normalizedBounds.getCenter(new THREE.Vector3());
        soldierRoot.position.x -= center.x;
        soldierRoot.position.y -= normalizedBounds.min.y;
        soldierRoot.position.z -= center.z;
        soldierRoot.updateMatrixWorld(true);
        actor.add(soldierRoot);

        mixer = new THREE.AnimationMixer(soldierRoot);
        const clips: THREE.AnimationClip[] = gltf.animations ?? [];
        if (clips.length === 0) {
          console.warn('Цей GLB не має скелета або анімацій: використовується статична 3D-модель.');
        }
        const walkClip = clips.find((clip) => /walk|run|move/i.test(clip.name));
        const idleClip = clips.find((clip) => /idle|stand|breath/i.test(clip.name));
        if (walkClip) walkAction = mixer.clipAction(walkClip);
        if (idleClip) idleAction = mixer.clipAction(idleClip);
        const firstClip = idleClip ?? walkClip ?? clips[0];
        if (firstClip) mixer.clipAction(firstClip).play();
        else console.warn('У GLB немає анімацій; персонаж буде показаний у статичній позі.');

        console.info('Stalker GLB loaded', {
          meshes: (() => { let count = 0; soldierRoot?.traverse(n => { if (n instanceof THREE.Mesh) count++; }); return count; })(),
          animations: clips.map((clip) => clip.name),
          bounds: [originalSize.x, originalSize.y, originalSize.z],
        });
      })
      .catch((error) => {
        console.error('Не вдалося завантажити 3D-модель сталкера:', error);
        if (!disposed) {
          host.dataset.modelError = 'true';
          host.dataset.modelErrorMessage = error instanceof Error ? error.message : String(error);
        }
      });

    const clock = new THREE.Clock();
    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const moving = walkingRef.current;
      const t = clock.elapsedTime;
      if (mixer) {
        if (walkAction && idleAction) {
          const target = moving ? walkAction : idleAction;
          const other = moving ? idleAction : walkAction;
          if (!target.isRunning()) target.reset().fadeIn(0.2).play();
          other.fadeOut(0.2);
        } else if (walkAction && moving && !walkAction.isRunning()) {
          walkAction.reset().fadeIn(0.2).play();
        }
        mixer.update(delta);
      }
      actor.rotation.y = THREE.MathUtils.damp(
        actor.rotation.y,
        THREE.MathUtils.degToRad(180 - facingRef.current),
        10,
        delta
      );
      if (!mixer) actor.position.y = moving ? Math.abs(Math.sin(t * 10)) * 0.018 : 0;
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(render);
    };
    render();

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      camera.left = -1.05 * aspect;
      camera.right = 1.05 * aspect;
      camera.top = 1.35;
      camera.bottom = -0.35;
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
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="h-[184px] w-[144px] overflow-visible" aria-label="3D-модель сталкера" />;
};
