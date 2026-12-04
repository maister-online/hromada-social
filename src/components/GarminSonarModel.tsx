import { useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_URL = new URL('../../garmin_striker_vivid_5cv (1).glb', import.meta.url).href;

/** Lightweight real 3D Garmin STRIKER Vivid 5cv body; live sonar data stays in FishingView. */
type GarminSonarModelProps = { screen: ReactNode; controls: ReactNode };

export function GarminSonarModel({ screen, controls }: GarminSonarModelProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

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
    renderer.domElement.style.zIndex = '2';
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '2';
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

    const resize = () => {
      if (!host || disposed) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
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

        const fittedBounds = new THREE.Box3().setFromObject(model);
        const fittedSize = fittedBounds.getSize(new THREE.Vector3());
        const fittedMax = Math.max(fittedSize.x, fittedSize.y, fittedSize.z);
        camera.position.set(0, Math.max(0.08, fittedSize.y * 0.12), fittedMax * 2.35);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();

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

  return (
    <div className="pointer-events-none fixed left-2 top-2 z-[200] w-[min(188px,49vw)] select-none">
      <div className="relative aspect-[1.64/1] w-full overflow-visible">
        {/* GLB is the only device housing; live sonar is composited into its display aperture. */}
        <div ref={hostRef} aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[13px] bg-transparent" />
        <div className="absolute left-[7%] top-[17%] z-10 h-[67%] w-[68%] overflow-hidden rounded-[2px] border border-[#9baeb7] bg-[#031522] shadow-[inset_0_0_8px_rgba(0,0,0,.9)]">{screen}</div>
        <div className="pointer-events-auto absolute right-[7%] top-[20%] bottom-[18%] z-20 flex w-[15%] flex-col items-center justify-center gap-1">{controls}</div>
      </div>
    </div>
  );
}
