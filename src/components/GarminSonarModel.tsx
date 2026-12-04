import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_URL = new URL('../../garmin_striker_vivid_5cv (1).glb', import.meta.url).href;

/** Lightweight real 3D Garmin STRIKER Vivid 5cv body; live sonar data stays in FishingView. */
type GarminSonarModelProps = { screen: ReactNode; controls: ReactNode };

export function GarminSonarModel({ screen, controls }: GarminSonarModelProps) {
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
      if (!model) return;
      const bounds = new THREE.Box3().setFromObject(model);
      const sphere = bounds.getBoundingSphere(new THREE.Sphere());
      const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * Math.max(0.1, camera.aspect));
      const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov);
      const fitDistance = sphere.radius / Math.sin(limitingHalfFov);
      // Bring the Garmin closer so the physical unit fills more of its top-left panel.
      camera.position.set(0, sphere.radius * 0.06, Math.max(0.5, fitDistance * 1.05));
      camera.lookAt(0, 0, 0);
      camera.near = Math.max(0.001, fitDistance / 100);
      camera.far = fitDistance * 10;
      camera.updateProjectionMatrix();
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
    <div className="pointer-events-none fixed left-0 top-0 z-[200] h-[min(250px,64vw)] w-[min(360px,90vw)] select-none">
      {/* Portal keeps the sonar fixed to the real screen, outside animated game containers. */}
      <div ref={hostRef} aria-hidden="true" className="absolute inset-0 overflow-visible bg-transparent" />
      <div ref={screenRef} className="pointer-events-none absolute z-10 overflow-hidden bg-[#031522]">{screen}</div>
      <div ref={controlsRef} className="pointer-events-auto absolute z-20 flex flex-col items-center justify-center gap-1 bg-transparent">{controls}</div>
    </div>,
    document.body
  );
}
