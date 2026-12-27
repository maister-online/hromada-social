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
        { x: -17.5, z: -31.5, scale: 1.05, yaw: 0.35 },
        { x: 23.5, z: -45.0, scale: 0.92, yaw: 2.1 },
        { x: -39.0, z: 18.0, scale: 1.12, yaw: 4.0 },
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
      ],
    },
    {
      url: './nature/namaqualand_boulder_03_1k/namaqualand_boulder_03_1k.gltf',
      positions: [
        { x: -26.0, z: -17.0, scale: 1.15, yaw: 0.4 },
        { x: 27.0, z: -22.0, scale: 1.25, yaw: 1.7 },
        { x: -47.0, z: -4.0, scale: 1.05, yaw: 2.8 },
        { x: 48.0, z: 18.0, scale: 1.35, yaw: 3.6 },
        { x: -28.0, z: 35.0, scale: 1.2, yaw: 4.5 },
        { x: 29.0, z: 42.0, scale: 1.1, yaw: 5.4 },
      ],
    },
    {
      url: './nature/stone_fire_pit_1k/stone_fire_pit_1k.gltf',
      positions: [{ x: 16.5, z: 24.0, scale: 1.0, yaw: 0.0 }],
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
        for (const spot of asset.positions) {
          const instance = template.clone(true);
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
writeFileSync(file, source);
console.log('Installed original GLTF dead trunk, grass clumps, boulders and stone fire pit in Reserve Hunt nature scene.');
