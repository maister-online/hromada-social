import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

type Stalker3DProps = { walking: boolean; facing: number; searching?: boolean; amberMode?: boolean };
const MODEL_URL = `${import.meta.env.BASE_URL}assets/treasure_hunter_rigged.glb`;
const TARGET_HEIGHT = 1.5;

function makeMaterialsVisible(root: THREE.Object3D) {
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.visible = true;
    node.frustumCulled = false;
    node.castShadow = true;
    node.receiveShadow = true;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      material.transparent = false;
      material.opacity = 1;
      material.alphaTest = 0;
      material.depthWrite = true;
      material.side = THREE.DoubleSide;
      material.needsUpdate = true;
      if ('transmission' in material) (material as THREE.MeshPhysicalMaterial).transmission = 0;
    });
  });
}

export const Stalker3D: React.FC<Stalker3DProps> = ({ walking, facing, searching = false, amberMode = false }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const walkingRef = useRef(walking);
  const searchingRef = useRef(searching);
  const facingRef = useRef(facing);
  useEffect(() => { walkingRef.current = walking; }, [walking]);
  useEffect(() => { searchingRef.current = searching; }, [searching]);
  useEffect(() => { facingRef.current = facing; }, [facing]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;
    let mixer: THREE.AnimationMixer | null = null;
    let activeAction: THREE.AnimationAction | null = null;
    const actions = new Map<string, THREE.AnimationAction>();

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1.25, 1.25, 1.55, -0.85, 0.01, 100);
    camera.position.set(0, 2.25, 5.2);
    camera.lookAt(0, 0.9, 0);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance', premultipliedAlpha: false });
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
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), new THREE.MeshBasicMaterial({ color: 0x080a08, transparent: true, opacity: 0.42, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.008;
    shadow.scale.set(0.9, 1.45, 1);
    scene.add(shadow);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    void fetch(MODEL_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${MODEL_URL}`);
        return response.arrayBuffer();
      })
      .then((data) => new Promise<any>((resolve, reject) => loader.parse(data, '', resolve, reject)))
      .then((gltf) => {
        if (disposed) return;
        const model = gltf.scene as THREE.Group;
        makeMaterialsVisible(model);
        if (amberMode) {
          const detector = model.getObjectByName('MetalDetector');
          if (detector) detector.visible = false;
          const shovel = model.getObjectByName('FieldShovel');
          if (shovel) shovel.visible = true;
        }
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        if (!Number.isFinite(size.y) || size.y < 0.01) throw new Error('У GLB не знайдено геометрії персонажа.');
        model.scale.setScalar(TARGET_HEIGHT / size.y);
        model.updateMatrixWorld(true);
        const normalized = new THREE.Box3().setFromObject(model);
        const center = normalized.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -normalized.min.y, -center.z);
        model.updateMatrixWorld(true);
        actor.add(model);

        mixer = new THREE.AnimationMixer(model);
        for (const clip of (gltf.animations ?? []) as THREE.AnimationClip[]) {
          actions.set(clip.name.toLowerCase(), mixer.clipAction(clip));
        }
        const initial = actions.get('idle') ?? actions.values().next().value;
        if (initial) {
          initial.reset().fadeIn(0.15).play();
          activeAction = initial;
        }
        console.info('Treasure hunter loaded', {
          height: TARGET_HEIGHT,
          animations: [...actions.keys()],
          meshes: (() => { let n = 0; model.traverse(o => { if (o instanceof THREE.Mesh) n++; }); return n; })(),
        });
      })
      .catch((error) => {
        console.error('Не вдалося завантажити 3D-модель шукача скарбів:', error);
        if (!disposed) {
          host.dataset.modelError = 'true';
          host.dataset.modelErrorMessage = error instanceof Error ? error.message : String(error);
        }
      });

    const clock = new THREE.Clock();
    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const moving = walkingRef.current;
      const scanning = searchingRef.current;
      if (mixer) {
        const desiredName = moving ? (scanning ? 'walksearch' : 'walk') : (scanning ? 'search' : 'idle');
        const nextAction = actions.get(desiredName) ?? actions.get('idle') ?? actions.values().next().value;
        if (nextAction && activeAction !== nextAction) {
          nextAction.reset().fadeIn(0.22).play();
          activeAction?.fadeOut(0.22);
          activeAction = nextAction;
        }
        mixer.update(delta);
      }
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, THREE.MathUtils.degToRad(180 - facingRef.current), 10, delta);
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(render);
    };
    render();

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      camera.left = -1.25 * aspect;
      camera.right = 1.25 * aspect;
      camera.top = 1.55;
      camera.bottom = -0.85;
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

  return <div ref={hostRef} className="h-[76px] w-[56px] overflow-visible" aria-label="3D-модель шукача скарбів" />;
};
