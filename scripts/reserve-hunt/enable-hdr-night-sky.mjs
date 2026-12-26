import { readFileSync, writeFileSync } from 'node:fs';

const enginePath = 'src/game/engine.ts';

// Use a genuinely wide but still usable first-person field of view.
// 110 degrees shows substantially more of the HDR horizon on a portrait phone
// without the severe fisheye distortion caused by 170 degrees or invalid values
// above 180. This changes camera coverage, not the HDR texture resolution.
const cameraFovPattern = /new THREE\.PerspectiveCamera\(\s*\d+(?:\.\d+)?/;
let engine = readFileSync(enginePath, 'utf8');

const importAnchor = "import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';";
if (!engine.includes(importAnchor)) throw new Error('Reserve engine RoomEnvironment import anchor not found.');
if (!engine.includes("RGBELoader")) {
  engine = engine.replace(importAnchor, importAnchor + "\nimport { RGBELoader } from 'three/addons/loaders/RGBELoader.js';");
}

if (!cameraFovPattern.test(engine)) {
  throw new Error('Reserve camera PerspectiveCamera anchor not found; refusing to publish a partial sky adjustment.');
}
engine = engine.replace(cameraFovPattern, 'new THREE.PerspectiveCamera(110');

const environmentAnchor = '  pmrem.dispose();';
if (!engine.includes(environmentAnchor)) throw new Error('Reserve engine PMREM environment anchor not found.');
if (!engine.includes('rogland_clear_night_1k.hdr')) {
  engine = engine.replace(environmentAnchor, `${environmentAnchor}

  // Real 360-degree HDR night sky: visible background plus physically based reflections.
  // The HDR file is copied into this location's public root by the Pages workflow.
  const nightSkyLoader = new RGBELoader();
  // The HDR is copied into the imported project's public root by the workflow.
  // Resolve it from Vite's configured base URL (the reserve app is hosted in a
  // nested GitHub Pages directory), not relative to src/game/engine.ts.
  const nightSkyUrl = new URL(
    `${import.meta.env.BASE_URL}rogland_clear_night_1k.hdr`,
    window.location.href,
  ).href;
  nightSkyLoader.load(
    nightSkyUrl,
    (nightSky) => {
      nightSky.mapping = THREE.EquirectangularReflectionMapping;
      scene.background = nightSky;
      scene.backgroundIntensity = 0.12;
      const nightPmrem = new THREE.PMREMGenerator(renderer);
      nightPmrem.compileEquirectangularShader();
      const nightEnvironment = nightPmrem.fromEquirectangular(nightSky).texture;
      scene.environment = nightEnvironment;
      scene.environmentIntensity = 0.18;
      nightPmrem.dispose();
      // Keep the HDR texture alive: scene.background still renders from it.
      console.info('Rogland clear night HDR sky loaded.');
    },
    undefined,
    (error) => console.error('Could not load Rogland HDR night sky:', error),
  );`);
}

// The procedural daytime/dusk dome would cover the HDR background. Hide only
// the mesh(es) using the exact procedural sky material; keep trees and mist.
const natureAnchor = '  scene.add(nature.group);';
if (!engine.includes(natureAnchor)) throw new Error('Reserve nature group anchor not found.');
if (!engine.includes('hideProceduralSkyForHdr')) {
  engine = engine.replace(natureAnchor, `${natureAnchor}
  const hideProceduralSkyForHdr = (root: THREE.Object3D) => {
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh && mesh.material === nature.skyMat) mesh.visible = false;
    });
  };
  hideProceduralSkyForHdr(nature.group);`);
}

const fogAnchor = '  applyWeatherVisuals(weather);';
if (!engine.includes(fogAnchor)) throw new Error('Initial weather setup anchor not found.');
if (!engine.includes('scene.fog = null;')) {
  engine = engine.replace(fogAnchor, `${fogAnchor}
  // Clear atmospheric fog entirely: the HDR night horizon must remain crisp.
  scene.fog = null;`);
}

// Weather changes may update the detached fog settings, but never reattach fog.
const weatherAnchor = '    (scene.background as THREE.Color).setHex(cfg.fogColor);';
if (!engine.includes(weatherAnchor)) throw new Error('Reserve weather background anchor not found.');
engine = engine.replace(weatherAnchor, '    // Keep the loaded 360-degree HDR night sky; weather still controls fog and lighting.');

writeFileSync(enginePath, engine);
console.log('Rogland HDR night sky installed: 360-degree background, PMREM reflections, procedural sky hidden.');
