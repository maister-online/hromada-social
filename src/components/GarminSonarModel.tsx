import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_URL = new URL('../../garmin_striker_vivid_5cv (1).glb', import.meta.url).href;

/** Lightweight real 3D Garmin STRIKER Vivid 5cv body; live sonar data stays in FishingView. */
type GarminSonarModelProps = { screen: ReactNode; controls: ReactNode; visible?: boolean };
type SonarLayout = { x: number; y: number; width: number; height: number };
const SONAR_LAYOUT_KEY = 'polissia-garmin-sonar-layout';
const DEFAULT_LAYOUT: SonarLayout = { x: 0, y: 0, width: 360, height: 250 };

export function GarminSonarModel({ screen, controls, visible = true }: GarminSonarModelProps) {
  const [layout, setLayout] = useState<SonarLayout>(() => {
    try {
      const saved = localStorage.getItem(SONAR_LAYOUT_KEY);
      return saved ? { ...DEFAULT_LAYOUT, ...JSON.parse(saved) } : DEFAULT_LAYOUT;
    } catch {
      return DEFAULT_LAYOUT;
    }
  });
  const dragRef = useRef<{ pointerX: number; pointerY: number; startX: number; startY: number } | null>(null);
  const resizeRef = useRef<{ pointerX: number; pointerY: number; width: number; height: number } | null>(null);

  useEffect(() => {
    try { localStorage.setItem(SONAR_LAYOUT_KEY, JSON.stringify(layout)); } catch { /* storage may be unavailable */ }
  }, [layout]);

  const clampLayout = (next: SonarLayout): SonarLayout => ({
    x: Math.max(0, Math.min(next.x, window.innerWidth - 120)),
    y: Math.max(0, Math.min(next.y, window.innerHeight - 90)),
    width: Math.max(200, Math.min(next.width, window.innerWidth * 0.95)),
    height: Math.max(140, Math.min(next.height, window.innerHeight * 0.85)),
  });
  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragRef.current = { pointerX: event.clientX, pointerY: event.clientY, startX: layout.x, startY: layout.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const drag = dragRef.current;
    setLayout(current => clampLayout({ ...current, x: drag.startX + event.clientX - drag.pointerX, y: drag.startY + event.clientY - drag.pointerY }));
  };
  const stopDrag = () => { dragRef.current = null; };
  const startResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    resizeRef.current = { pointerX: event.clientX, pointerY: event.clientY, width: layout.width, height: layout.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    const resize = resizeRef.current;
    setLayout(current => clampLayout({ ...current, width: resize.width + event.clientX - resize.pointerX, height: resize.height + event.clientY - resize.pointerY }));
  };
  const stopResize = () => { resizeRef.current = null; };
  const zoom = (factor: number) => setLayout(current => clampLayout({ ...current, width: current.width * factor, height: current.height * factor }));
  const resetLayout = () => setLayout({ ...DEFAULT_LAYOUT, width: Math.min(360, window.innerWidth * 0.9), height: Math.min(250, window.innerHeight * 0.6) });
  const hostRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let frame = 0;
    let mixer: THREE.AnimationMixer | null = null;
    let model: THREE.Group | null = null;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
    camera.position.set(0, 0, 5);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '1';
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xddeeff, 0x202a32, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.8);
    key.position.set(-3, 4, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x8bb8d5, 1.15);
    fill.position.set(4, 1, -3);
    scene.add(fill);
 
    const fitCameraToModel = () => {
      if (!model || !host) return;
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * Math.max(0.1, camera.aspect));
      // Fit the real bounding box (not its oversized bounding sphere) so the Garmin
      // uses the available panel instead of appearing small with empty margins.
      const fitDistance = Math.max(
        (size.y * 0.5) / Math.tan(verticalHalfFov),
        (size.x * 0.5) / Math.tan(horizontalHalfFov)
      ) + size.z * 0.5;
      const distance = Math.max(0.5, fitDistance * 1.04);
      camera.near = Math.max(0.001, distance / 100);
      camera.far = distance * 10;
      camera.updateProjectionMatrix();
      camera.position.set(0, 0, distance);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld(true);

      // Shift the camera target so the visible 3D корпус, not just its wrapper,
      // is aligned flush with the upper-left edge. Keep a small safety margin
      // on the right/bottom by fitting with the 1.04 distance multiplier.
      const corners = [
        new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.min.z),
        new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.min.z),
        new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.min.z),
        new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.min.z),
        new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.max.z),
        new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.max.z),
        new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.max.z),
        new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.max.z),
      ];
      const projected = corners.map((point) => point.project(camera));
      const left = Math.min(...projected.map((point) => (point.x * 0.5 + 0.5) * host.clientWidth));
      const top = Math.min(...projected.map((point) => (-point.y * 0.5 + 0.5) * host.clientHeight));
      const worldPerPixel = (2 * distance * Math.tan(verticalHalfFov)) / Math.max(1, host.clientHeight);
      const targetX = left * worldPerPixel;
      const targetY = -top * worldPerPixel;
      camera.position.set(targetX, targetY, distance);
      camera.lookAt(targetX, targetY, 0);
      camera.updateMatrixWorld(true);
    };

    const resize = () => {
      if (!host || disposed) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (model) {
        fitCameraToModel();
        positionOverlays();
      }
    };

    const projectMeshBounds = (object: THREE.Object3D | undefined, target: HTMLDivElement | null) => {
      if (!object || !target || !host) return;
      const mesh = object as THREE.Mesh;
      if (!mesh.geometry) return;
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox;
      if (!box) return;
      model?.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const corners = [
        new THREE.Vector3(box.min.x, box.min.y, box.min.z),
        new THREE.Vector3(box.max.x, box.min.y, box.min.z),
        new THREE.Vector3(box.min.x, box.max.y, box.min.z),
        new THREE.Vector3(box.max.x, box.max.y, box.min.z),
        new THREE.Vector3(box.min.x, box.min.y, box.max.z),
        new THREE.Vector3(box.max.x, box.min.y, box.max.z),
        new THREE.Vector3(box.min.x, box.max.y, box.max.z),
        new THREE.Vector3(box.max.x, box.max.y, box.max.z),
      ];
      const points = corners.map(point => {
        mesh.localToWorld(point);
        point.project(camera);
        return { x: (point.x * 0.5 + 0.5) * host.clientWidth, y: (-point.y * 0.5 + 0.5) * host.clientHeight };
      });
      const left = Math.min(...points.map(p => p.x));
      const top = Math.min(...points.map(p => p.y));
      const right = Math.max(...points.map(p => p.x));
      const bottom = Math.max(...points.map(p => p.y));
      target.style.left = left + "px";
      target.style.top = top + "px";
      target.style.width = Math.max(1, right - left) + "px";
      target.style.height = Math.max(1, bottom - top) + "px";
    };
    const positionOverlays = () => {
      if (!model) return;
      projectMeshBounds(model.getObjectByName("Screen_Surface"), screenRef.current);
      projectMeshBounds(model.getObjectByName("Side_Buttons"), controlsRef.current);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    new GLTFLoader().load(
      MODEL_URL,
      (gltf) => {
        if (disposed) return;
        model = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        model.position.sub(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        model.scale.setScalar(2.15 / maxDim);
        // Keep the unit level and front-facing even when the source export uses a different up-axis.
        model.rotation.x = 0;
        model.rotation.y = 0;
        model.rotation.z = 0;
        scene.add(model);
        model.updateMatrixWorld(true);

        // Fit the complete 3D volume to the available viewport on load and every resize.
        fitCameraToModel();
        positionOverlays();

        if (gltf.animations.length) {
          mixer = new THREE.AnimationMixer(model);
          gltf.animations.forEach((clip) => mixer?.clipAction(clip).play());
        }
      },
      undefined,
      (error) => {
        console.error('Не вдалося завантажити 3D-модель ехолота Garmin:', error);
      }
    );

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      mixer?.update(Math.min(clock.getDelta(), 0.05));
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      mixer?.stopAllAction();
      if (model) {
        model.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.geometry.dispose();
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material) => material.dispose());
          }
        });
      }
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return createPortal(
    <div
      className={`pointer-events-none fixed z-[200] select-none ${visible ? "" : "hidden"}`}
      style={{ left: layout.x, top: layout.y, width: layout.width, height: layout.height }}
    >
      {/* Drag the toolbar; resize from the bottom-right corner. Layout is saved on this device. */}
      <div ref={hostRef} aria-hidden="true" className="absolute inset-0 overflow-visible bg-transparent" />
      <div ref={screenRef} className="pointer-events-none absolute z-10 overflow-hidden bg-[#031522]">{screen}</div>
      <div ref={controlsRef} className="pointer-events-auto absolute z-20 flex flex-col items-center justify-center gap-1 bg-transparent">{controls}</div>
      <div onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag}
        className="pointer-events-auto absolute -top-1 left-1 z-30 flex h-7 items-center gap-1 rounded-md border border-white/30 bg-slate-950/90 px-1.5 text-white shadow-lg"
        style={{ touchAction: 'none', cursor: 'move' }} title="Перетягни ехолот за цю панель">
        <span className="px-1 text-xs font-bold">⠿</span>
        <button type="button" className="h-6 min-w-6 rounded bg-white/15 px-1 text-sm" onPointerDown={(event) => event.stopPropagation()} onClick={() => zoom(1.15)} aria-label="Збільшити ехолот">+</button>
        <button type="button" className="h-6 min-w-6 rounded bg-white/15 px-1 text-sm" onPointerDown={(event) => event.stopPropagation()} onClick={() => zoom(0.87)} aria-label="Зменшити ехолот">−</button>
        <button type="button" className="h-6 rounded bg-white/15 px-1.5 text-[10px]" onPointerDown={(event) => event.stopPropagation()} onClick={resetLayout}>Скинути</button>
      </div>
      <div onPointerDown={startResize} onPointerMove={moveResize} onPointerUp={stopResize} onPointerCancel={stopResize}
        className="pointer-events-auto absolute -bottom-1 -right-1 z-30 h-7 w-7 rounded-tl-lg border-l-2 border-t-2 border-white/80 bg-slate-950/80"
        style={{ touchAction: 'none', cursor: 'nwse-resize' }} title="Потягни, щоб змінити розмір" />
    </div>,
    document.body
  );
}
