import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

type Stalker3DProps = { walking: boolean; facing: number };

const MODEL_URL = `${import.meta.env.BASE_URL}assets/aiprintgen_Post-Apocalyptic%20Assault%20Survivor%20Character%20Model%20-%20Rigged-preview.glb`;
const TARGET_HEIGHT = 1.78; // gameplay scale: keep the same world height as the previous stalker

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

type BonePose = { bone: THREE.Bone; base: THREE.Quaternion; kind: 'leg' | 'arm' | 'body' | 'head'; side: number; segment: 'upper' | 'lower' | 'other' };
function collectRig(root: THREE.Object3D): BonePose[] {
  const result: BonePose[] = [];
  root.traverse((node) => {
    if (!(node instanceof THREE.Bone)) return;
    const name = node.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    let kind: BonePose['kind'] | null = null;
    // Support Mixamo, Rigify, Blender and common auto-rig naming conventions.
    if (/(upleg|thigh|calf|shin|lowerleg|upperleg|leg|foot)/.test(name)) kind = 'leg';
    else if (/(upperarm|lowerarm|forearm|shoulder|arm|hand)/.test(name)) kind = 'arm';
    else if (/(spine|hips|pelvis|chest|torso)/.test(name)) kind = 'body';
    else if (/(head|neck)/.test(name)) kind = 'head';
    if (!kind) return;
    // Some auto-rig exports use names like "mixamorig:LeftUpLeg";
    // when names do not encode a side, infer it from the bind-pose position.
    const lowerName = node.name.toLowerCase();
    let side = /(left|mixamorig:?l)/.test(lowerName) ? -1
      : /(right|mixamorig:?r)/.test(lowerName) ? 1 : 0;
    if (side === 0 && (kind === 'leg' || kind === 'arm')) {
      const p = node.getWorldPosition(new THREE.Vector3());
      if (Math.abs(p.x) > 0.025) side = p.x < 0 ? -1 : 1;
    }
    const segment: BonePose['segment'] = /(calf|shin|lowerleg|loleg|forearm|lowerarm|hand|foot|toe)/.test(name)
      ? 'lower'
      : /(upleg|upperleg|thigh|upperarm|shoulder)/.test(name) ? 'upper' : 'other';
    result.push({ bone: node, base: node.quaternion.clone(), kind, side, segment });
  });
  return result;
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
    let rig: BonePose[] = [];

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
    void fetch(MODEL_URL, { cache: 'no-cache' })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${MODEL_URL}`);
        return response.arrayBuffer();
      })
      .then((data) => new Promise<any>((resolve, reject) => loader.parse(data, '', resolve, reject)))
      .then((gltf) => {
        if (disposed) return;
        const model = gltf.scene as THREE.Group;
        makeMaterialsVisible(model);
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

        rig = collectRig(model);
        mixer = new THREE.AnimationMixer(model);
        const clips: THREE.AnimationClip[] = gltf.animations ?? [];
        const walkClip = clips.find((clip) => /walk|run|move|locomotion/i.test(clip.name));
        const idleClip = clips.find((clip) => /idle|stand|breath/i.test(clip.name));
        if (walkClip) walkAction = mixer.clipAction(walkClip);
        if (idleClip) idleAction = mixer.clipAction(idleClip);
        if (idleAction) idleAction.play();
        else if (walkAction) walkAction.play();
        else if (clips[0]) mixer.clipAction(clips[0]).play();
        console.info('Stalker loaded', { height: TARGET_HEIGHT, meshes: (() => { let n = 0; model.traverse(o => { if (o instanceof THREE.Mesh) n++; }); return n; })(), bones: rig.length, animations: clips.map(c => c.name) });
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
          if (!target.isRunning()) target.reset().fadeIn(0.22).play();
          other.fadeOut(0.22);
        } else if (walkAction && moving && !walkAction.isRunning()) {
          walkAction.reset().fadeIn(0.22).play();
        }
        mixer.update(delta);
      }
      // Prefer the embedded clips only when both locomotion and idle clips exist.
      // A lone clip is often a bind-pose/preview animation, so drive the rig procedurally.
      const hasCompleteClipPair = Boolean(walkAction && idleAction);
      if (rig.length && !hasCompleteClipPair) {
        const phase = t * (moving ? 9.2 : 1.7);
        rig.forEach(({ bone, base, kind, side, segment }) => {
          // Left/right limbs must swing in opposite phases. For centered or
          // ambiguously named bones, alternate phase by bone order as a fallback.
          const stride = side === -1 ? -1 : 1;
          const limbPhase = phase * stride;
          let x = 0, z = 0;
          if (kind === 'leg') {
            // In this GLB the limb bones run along their local Y axis.
            // Swing around local Z (not local X, which only twists the limb).
            const amplitude = segment === 'lower' ? 0.34 : 0.9;
            z = moving ? Math.sin(limbPhase + (segment === 'lower' ? 0.7 : 0)) * amplitude : Math.sin(t * 1.7) * 0.012;
          }
          if (kind === 'arm') {
            const amplitude = segment === 'lower' ? 0.2 : 0.62;
            z = moving ? -Math.sin(limbPhase) * amplitude : Math.sin(t * 1.7) * 0.01;
          }
          if (kind === 'body') {
            x = moving ? Math.sin(phase * 2) * 0.045 : Math.sin(t * 1.7) * 0.012;
            z = moving ? Math.sin(phase) * 0.035 : 0;
          }
          if (kind === 'head') z = Math.sin(phase * 0.5) * 0.018;
          bone.quaternion.copy(base).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z)));
        });
      }
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, THREE.MathUtils.degToRad(180 - facingRef.current), 10, delta);
      // A visible body gait remains even if the supplied GLB has no usable skeleton.
      actor.position.y = moving ? Math.abs(Math.sin(t * 9.2)) * (rig.length ? 0.025 : 0.085) : Math.sin(t * 1.7) * 0.006;
      actor.rotation.z = moving ? Math.sin(t * 9.2) * (rig.length ? 0.035 : 0.06) : Math.sin(t * 1.7) * 0.008;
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

  return <div ref={hostRef} className="h-[76px] w-[56px] overflow-visible" aria-label="3D-модель сталкера на карті" />;
};
