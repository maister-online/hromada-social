import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const file = join(root, 'src/game/natureBuilder.ts');
let source = readFileSync(file, 'utf8');

if (!source.includes("from 'three/addons/loaders/GLTFLoader.js'")) {
  const threeImport = "import * as THREE from 'three';";
  if (!source.includes(threeImport)) throw new Error('Three.js import not found in natureBuilder.ts');
  source = source.replace(threeImport, threeImport + "\nimport { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';");
}
if (source.includes('reserveNatureAssetLoader')) {
  throw new Error('Reserve nature GLTF loader already installed; refusing duplicate patch.');
}

const anchor = '  return {\n    group,\n    colliders,\n    skyMat,';
const at = source.indexOf(anchor);
if (at < 0 || source.indexOf(anchor, at + anchor.length) >= 0) {
  throw new Error('Could not uniquely locate buildNatureAndAtmosphere return block.');
}

const patch = `
  // Original GLTF nature props: loaded asynchronously so the scene can start immediately.
  // The source meshes, material slots, UVs and PBR maps are kept intact.
  const reserveNatureAssetLoader = new GLTFLoader();
  const reserveNatureAssets = [
    {
      url: './nature/dead_tree_trunk_02_1k/dead_tree_trunk_02_1k.gltf',
      positions: [
        { x: -34.0, z: -42.0, scale: 1.05, yaw: 0.35 },
        { x: 36.0, z: -48.0, scale: 0.92, yaw: 2.1 },
        { x: -46.0, z: 24.0, scale: 1.12, yaw: 4.0 },
        { x: 47.0, z: 31.0, scale: 1.18, yaw: 1.4 },
        { x: -22.0, z: 46.0, scale: 0.96, yaw: 3.4 },
        { x: 18.0, z: -52.0, scale: 1.08, yaw: 5.1 },
        { x: 52.0, z: -12.0, scale: 0.9, yaw: 2.7 },
      ],
    },
    {
      url: './nature/grass_medium_02_1k/grass_medium_02_1k.gltf',
      positions: [
        { x: -8.5, z: -19.0, scale: 1.5, yaw: 0.2 },
        { x: 8.5, z: -21.5, scale: 1.4, yaw: 1.1 },
        { x: -20.0, z: -10.0, scale: 1.7, yaw: 2.4 },
        { x: 20.0, z: -12.0, scale: 1.6, yaw: 3.2 },
        { x: -31.0, z: -34.0, scale: 1.8, yaw: 4.1 },
        { x: 31.0, z: -38.0, scale: 1.6, yaw: 5.0 },
        { x: -42.0, z: 8.0, scale: 1.7, yaw: 0.7 },
        { x: 42.0, z: 10.0, scale: 1.5, yaw: 2.8 },
        { x: -12.0, z: 28.0, scale: 1.6, yaw: 3.8 },
        { x: 13.0, z: 31.0, scale: 1.5, yaw: 5.2 },
        { x: -47.0, z: -24.0, scale: 1.8, yaw: 0.4 },
        { x: 48.0, z: -30.0, scale: 1.7, yaw: 1.8 },
        { x: -36.0, z: 42.0, scale: 1.9, yaw: 2.6 },
        { x: 34.0, z: 45.0, scale: 1.7, yaw: 3.7 },
        { x: -53.0, z: 2.0, scale: 1.6, yaw: 4.8 },
        { x: 53.0, z: 5.0, scale: 1.8, yaw: 5.4 },
        { x: -4.0, z: -48.0, scale: 1.7, yaw: 2.1 },
        { x: 6.0, z: 50.0, scale: 1.6, yaw: 3.3 },
        { x: -25.0, z: 50.0, scale: 1.8, yaw: 0.9 },
        { x: 25.0, z: -50.0, scale: 1.7, yaw: 4.4 },
        { x: -54.0, z: -12.0, scale: 1.6, yaw: 5.8 },
        { x: 54.0, z: 25.0, scale: 1.8, yaw: 1.2 },
        { x: -18.0, z: 45.0, scale: 1.5, yaw: 2.9 },
        { x: 18.0, z: -44.0, scale: 1.6, yaw: 3.9 },
      ],
    },
    {
      url: './nature/namaqualand_boulder_03_1k/namaqualand_boulder_03_1k.gltf',
      positions: [
        { x: 48.0, z: -42.0, scale: 1.0, yaw: 0.0 },
        { x: -49.0, z: 43.0, scale: 0.82, yaw: 1.7 },
        { x: 50.0, z: 39.0, scale: 1.15, yaw: 3.1 },
      ],
    },
    {
      url: './nature/stone_fire_pit_1k/stone_fire_pit_1k.gltf',
      positions: [{ x: -36.0, z: 36.0, scale: 1.0, yaw: 0.0 }],
    },
  ];

  for (const asset of reserveNatureAssets) {
    reserveNatureAssetLoader.load(
      asset.url,
      (gltf) => {
        const template = gltf.scene;
        template.traverse((object) => {
          if ((object as THREE.Mesh).isMesh) {
            const mesh = object as THREE.Mesh;
            mesh.castShadow = castShadows;
            mesh.receiveShadow = true;
            mesh.frustumCulled = true;
          }
        });
        const isGrass = asset.url.includes('grass_medium_02_1k');
        const grassVariants = isGrass ? template.children : [];
        if (isGrass && grassVariants.length !== 5) {
          throw new Error('Expected all five original grass variants, found ' + grassVariants.length);
        }
        // Scatter many individual clumps, cycling through the five distinct meshes
        // supplied in the original GLTF instead of repeating the whole five-clump row.
        const grassScatter = isGrass
          ? Array.from({ length: 120 }, (_, index) => {
              const angle = index * 2.399963229728653;
              const radius = 22 + Math.sqrt((index + 0.5) / 120) * 32;
              return {
                x: Math.cos(angle) * radius,
                z: Math.sin(angle) * radius,
                scale: 0.78 + ((index * 17) % 58) / 100,
                yaw: ((index * 47) % 360) * Math.PI / 180,
              };
            })
          : [];
        const placements = isGrass ? [...asset.positions, ...grassScatter] : asset.positions;
        for (let index = 0; index < placements.length; index += 1) {
          const spot = placements[index];
          const instance = isGrass
            ? grassVariants[index % grassVariants.length].clone(true)
            : template.clone(true);
          instance.position.set(spot.x, groundHeightAt(spot.x, spot.z), spot.z);
          instance.rotation.y = spot.yaw;
          instance.scale.setScalar(spot.scale);
          group.add(instance);
        }
      },
      undefined,
      (error) => console.error('Reserve nature asset failed to load:', asset.url, error),
    );
  }

`;
source = source.slice(0, at) + patch + source.slice(at);

// Increase the existing mixed pine/oak forest population without changing its
// validated terrain sampling, spacing rules, or collision generation.
const treeLimit = 'treePositions.length < 235';
if (!source.includes(treeLimit)) {
  throw new Error('Could not locate the existing forest density limit.');
}
source = source.replace(treeLimit, 'treePositions.length < 300');
writeFileSync(file, source);

// Remove only the two old smooth-procedural boulders placed in front of the manor.
const manorFile = join(root, 'src/game/manorBuilder.ts');
let manorSource = readFileSync(manorFile, 'utf8');
const oldRockStart = manorSource.indexOf('  // Smooth organically displaced foreground boulders');
const oldRockEnd = manorSource.indexOf('  // Climbing ivy', oldRockStart);
if (oldRockStart < 0 || oldRockEnd < 0 || oldRockEnd <= oldRockStart) {
  throw new Error('Could not locate the old foreground boulders in manorBuilder.ts');
}
const oldRockBlock = manorSource.slice(oldRockStart, oldRockEnd);
if (!oldRockBlock.includes('rightBoulder') || !oldRockBlock.includes('leftBoulder')) {
  throw new Error('Old foreground boulder pair not found; refusing broad removal.');
}
manorSource = manorSource.slice(0, oldRockStart) + manorSource.slice(oldRockEnd);
writeFileSync(manorFile, manorSource);

// The Pages image optimizer publishes these model textures as WebP.
// Rewrite each model's relative image URI in the copied public GLTF files.
for (const name of [
  'dead_tree_trunk_02_1k',
  'grass_medium_02_1k',
  'namaqualand_boulder_03_1k',
  'stone_fire_pit_1k',
]) {
  const modelPath = join(root, 'public/nature', name, name + '.gltf');
  const gltf = JSON.parse(readFileSync(modelPath, 'utf8'));
  for (const image of gltf.images ?? []) {
    if (typeof image.uri === 'string' && image.uri.toLowerCase().endsWith('.jpg')) {
      image.uri = image.uri.replace(/\\.jpg$/i, '.webp');
    }
  }
  writeFileSync(modelPath, JSON.stringify(gltf, null, 2));
}
console.log('Installed original GLTF nature assets, increased grass/log density, moved boulders away from buildings, and removed the two old manor-front boulders.');
