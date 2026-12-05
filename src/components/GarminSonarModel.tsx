import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_URL = new URL('../../garmin_striker_vivid_5cv (1).glb', import.meta.url).href;
const STORAGE_KEY = 'polissia-garmin-sonar-layout-v5';
const LEGACY_STORAGE_KEYS = ['polissia-garmin-sonar-layout-v2', 'polissia-garmin-sonar-layout-v3', 'polissia-garmin-sonar-layout-v4'];

type Layout = { left: number; top: number; width: number; height: number };
type Gesture = { mode: 'resize'; pointerId: number; startX: number; startY: number; originWidth: number; originHeight: number };

type Props = { screen: ReactNode; controls: ReactNode; visible?: boolean };

function defaultLayout(): Layout {
  const width = Math.min(360, Math.round(window.innerWidth * 0.92));
  return {
    left: 0,
    top: 0,
    width,
    height: Math.round(width * 0.69),
  };
}

function fitLayout(layout: Layout): Layout {
  const width = Math.max(190, Math.min(layout.width, window.innerWidth));
  const height = Math.max(130, Math.min(layout.height, window.innerHeight));
  return {
    left: 0,
    top: 0,
    width,
    height,
  };
}

function readLayout(): Layout {
  const fallback = defaultLayout();
  try {
    LEGACY_STORAGE_KEYS.forEach(key => localStorage.removeItem(key));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<Layout>;
    if (
      typeof saved.width !== 'number' || !Number.isFinite(saved.width) ||
      typeof saved.height !== 'number' || !Number.isFinite(saved.height)
    ) return fallback;
    return fitLayout({ left: 0, top: 0, width: saved.width, height: saved.height });
  } catch {
    return fallback;
  }
}

/**
 * Garmin overlay is rendered in a body portal so game panels cannot move it.
 * Its initial anchor is always the physical top-left screen corner.
 */
export function GarminSonarModel({ screen, controls, visible = true }: Props) {
  const [layout, setLayout] = useState<Layout>(readLayout);
  const [isSaved, setIsSaved] = useState(() => {
    try { return Boolean(localStorage.getItem(STORAGE_KEY)); } catch { return false; }
  });
  const gestureRef = useRef<Gesture | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      event.preventDefault();

      setIsSaved(false);
      setLayout(current => fitLayout({
        ...current,
        width: gesture.originWidth + event.clientX - gesture.startX,
        height: gesture.originHeight + event.clientY - gesture.startY,
      }));
    };

    const onEnd = (event: PointerEvent) => {
      if (gestureRef.current?.pointerId === event.pointerId) gestureRef.current = null;
    };

    const onViewportResize = () => setLayout(current => fitLayout(current));
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    window.addEventListener('resize', onViewportResize);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      window.removeEventListener('resize', onViewportResize);
    };
  }, []);

  const beginResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    gestureRef.current = {
      mode: 'resize',
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originWidth: layout.width,
      originHeight: layout.height,
    };
  };

  const changeScale = (factor: number) => {
    setIsSaved(false);
    setLayout(current => fitLayout({
      ...current,
      width: current.width * factor,
      height: current.height * factor,
    }));
  };

  const resetPosition = () => {
    setIsSaved(false);
    setLayout(defaultLayout());
  };

  const saveLayout = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...layout, left: 0, top: 0 }));
      setIsSaved(true);
    } catch {
      // Keep editing available if browser storage is unavailable.
      setIsSaved(false);
    }
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let animationFrame = 0;
    let model: THREE.Group | null = null;
    let mixer: THREE.AnimationMixer | null = null;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    Object.assign(renderer.domElement.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      zIndex: '1',
      pointerEvents: 'none',
    });
    host.appendChild(renderer.domElement);

    // New Polissia sonar palette: cool teal body highlights with a warm copper rim.
    scene.add(new THREE.HemisphereLight(0xc9fff6, 0x101e28, 2.25));
    const keyLight = new THREE.DirectionalLight(0xffd6a3, 2.45);
    keyLight.position.set(-3, 4, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x29d7c6, 1.55);
    fillLight.position.set(4, 1, -3);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0xe58a52, 0.8);
    rimLight.position.set(0, 2, -4);
    scene.add(rimLight);

    const fitCamera = () => {
      if (!model) return;
      // Fit the actual model dimensions to the viewport instead of fitting its
      // enclosing sphere. The sphere left excessive empty margins around the unit.
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const halfWidth = Math.max(size.x * 0.5, 0.001);
      const halfHeight = Math.max(size.y * 0.5, 0.001);
      const halfDepth = Math.max(size.z * 0.5, 0.001);
      const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * Math.max(0.1, camera.aspect));
      const distanceForHeight = halfHeight / Math.tan(verticalHalfFov);
      const distanceForWidth = halfWidth / Math.tan(horizontalHalfFov);
      const distance = Math.max(0.5, halfDepth + Math.max(distanceForHeight, distanceForWidth) * 1.08);
      camera.near = Math.max(0.001, distance / 100);
      camera.far = distance * 10;
      camera.position.set(0, 0, distance);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };

    const placeMeshOverlay = (name: string, target: HTMLDivElement | null) => {
      const mesh = model?.getObjectByName(name) as THREE.Mesh | undefined;
      if (!mesh || !target || !mesh.geometry) return;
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
        return {
          x: (point.x * 0.5 + 0.5) * host.clientWidth,
          y: (-point.y * 0.5 + 0.5) * host.clientHeight,
        };
      });
      const left = Math.min(...points.map(point => point.x));
      const top = Math.min(...points.map(point => point.y));
      const right = Math.max(...points.map(point => point.x));
      const bottom = Math.max(...points.map(point => point.y));
      // The side-button mesh is physically tiny; enlarge its interactive overlay
      // so the depth controls remain usable on touch screens without covering the sonar.
      const isSideControls = name === 'Side_Buttons';
      // The control hit-area must stay entirely in the physical right-side strip,
      // never extending over the sonar display.
      const screenLeft = Number.parseFloat(screenRef.current?.style.left ?? '0') || 0;
      const screenWidth = Number.parseFloat(screenRef.current?.style.width ?? '0') || 0;
      const screenRight = screenLeft + screenWidth;
      const overlayLeft = isSideControls ? Math.min(host.clientWidth - 1, Math.max(left, screenRight + 1)) : left;
      const overlayWidth = isSideControls ? Math.max(1, host.clientWidth - overlayLeft) : right - left;
      const overlayHeight = isSideControls ? Math.min(host.clientHeight, Math.max(bottom - top, host.clientHeight * 0.58)) : bottom - top;
      const overlayTop = isSideControls ? Math.max(0, Math.min(host.clientHeight - overlayHeight, (top + bottom) / 2 - overlayHeight / 2)) : top;
      Object.assign(target.style, {
        left: `${overlayLeft}px`,
        top: `${overlayTop}px`,
        width: `${Math.max(1, overlayWidth)}px`,
        height: `${Math.max(1, overlayHeight)}px`,
      });
    };

    const positionOverlays = () => {
      placeMeshOverlay('Screen_Surface', screenRef.current);
      placeMeshOverlay('Side_Buttons', controlsRef.current);
    };

    const resizeRenderer = () => {
      if (disposed) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      fitCamera();
      positionOverlays();
    };

    const observer = new ResizeObserver(resizeRenderer);
    observer.observe(host);
    resizeRenderer();

    new GLTFLoader().load(
      MODEL_URL,
      gltf => {
        if (disposed) return;
        model = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        model.position.sub(center);
        model.scale.setScalar(2.15 / Math.max(size.x, size.y, size.z, 0.001));
        scene.add(model);
        model.updateMatrixWorld(true);
        fitCamera();
        positionOverlays();

        if (gltf.animations.length) {
          mixer = new THREE.AnimationMixer(model);
          gltf.animations.forEach(clip => mixer?.clipAction(clip).play());
        }
      },
      undefined,
      error => console.error('Не вдалося завантажити 3D-модель Garmin:', error),
    );

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      animationFrame = requestAnimationFrame(animate);
      mixer?.update(Math.min(clock.getDelta(), 0.05));
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
      mixer?.stopAllAction();
      model?.traverse(object => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach(material => {
          Object.values(material).forEach(value => {
            if (value instanceof THREE.Texture) value.dispose();
          });
          material.dispose();
        });
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return createPortal(
    <div
      className="pointer-events-none fixed z-[200] select-none"
      style={{
        left: layout.left,
        top: layout.top,
        width: layout.width,
        height: layout.height,
        display: visible ? 'block' : 'none',
      }}
    >
      <div ref={hostRef} aria-hidden="true" className="absolute inset-0 overflow-visible bg-transparent" />
      <div ref={screenRef} className="pointer-events-none absolute z-10 overflow-hidden rounded-[2px] bg-[#031522]">{screen}</div>
      <div ref={controlsRef} className="pointer-events-auto absolute z-20 flex flex-col items-center justify-center gap-1 bg-transparent">{controls}</div>

      {!isSaved ? (
        <>
          <div
            className="pointer-events-auto absolute left-1 top-1 z-30 flex h-7 items-center gap-1 rounded-md border border-white/35 bg-slate-950/95 px-1.5 text-white shadow-lg"
            title="Налаштування розміру ехолота"
          >
            <button type="button" onPointerDown={event => event.stopPropagation()} onClick={() => changeScale(1.12)} className="h-6 min-w-6 rounded bg-white/15 px-1 text-sm" aria-label="Збільшити ехолот">+</button>
            <button type="button" onPointerDown={event => event.stopPropagation()} onClick={() => changeScale(0.89)} className="h-6 min-w-6 rounded bg-white/15 px-1 text-sm" aria-label="Зменшити ехолот">−</button>
            <button type="button" onPointerDown={event => event.stopPropagation()} onClick={resetPosition} className="h-6 rounded bg-white/15 px-1.5 text-[10px]">Скинути</button>
            <button type="button" onPointerDown={event => event.stopPropagation()} onClick={saveLayout} className="h-6 rounded bg-emerald-600 px-2 text-[10px] font-bold">Зберегти</button>
          </div>

          <div
            onPointerDown={beginResize}
            className="pointer-events-auto absolute bottom-0 right-0 z-30 h-7 w-7 rounded-tl-lg border-l border-t border-white/60 bg-slate-950/90"
            style={{ touchAction: 'none', cursor: 'nwse-resize' }}
            role="separator"
            aria-label="Змінити розмір ехолота"
          >
            <span className="absolute bottom-1 right-1 text-xs leading-none text-white">◢</span>
          </div>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
