import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const file = join(root, 'src/game/landmarksBuilder.ts');
let source = readFileSync(file, 'utf8');

const startMarker = '  // 2. CURSED GNARLED OAK GROVE WITH CRUCIFIED SKELETONS (North-West)';
const endMarker = '  group.add(groveG);';
const start = source.indexOf(startMarker);
const endStart = source.indexOf(endMarker, start);
if (start < 0 || endStart < 0 || source.indexOf(startMarker, start + startMarker.length) >= 0) {
  throw new Error('Could not uniquely locate the original cursed oak grove block; refusing a broad edit.');
}
const end = endStart + endMarker.length;
const original = source.slice(start, end);
if (!original.includes('createCrucifiedSkeleton') || !original.includes('skeletonSpots') || !original.includes('tree.add(baseSkull)')) {
  throw new Error('The expected four-tree skeleton grove has changed; refusing to replace an unexpected block.');
}

const replacement = `  // 2. MEMORIAL GROVE: four monumental timber crosses (North-West).
  // The original oak trunks, hanging skeletons and ground skulls are removed.
  // Every beam uses the supplied Rough Wood 1K PBR material, never Pine Bark.
  const groveG = new THREE.Group();
  const crossSpots = [
    { x: GROVE_CENTER.x - 4.2, z: GROVE_CENTER.z + 2.2, yaw: 0.72, scale: 1.00, lean: -0.012 },
    { x: GROVE_CENTER.x + 4.4, z: GROVE_CENTER.z + 1.5, yaw: -0.68, scale: 1.08, lean: 0.016 },
    { x: GROVE_CENTER.x - 0.4, z: GROVE_CENTER.z - 5.2, yaw: 0.08, scale: 0.96, lean: -0.008 },
    { x: GROVE_CENTER.x + 1.6, z: GROVE_CENTER.z + 6.8, yaw: -0.9, scale: 1.04, lean: 0.01 },
  ];
  const crossWoodMat = woodMat.clone();
  crossWoodMat.color.set(0xffffff);
  crossWoodMat.roughness = 0.94;
  crossWoodMat.metalness = 0.0;

  crossSpots.forEach((spot, idx) => {
    const ty = groundHeightAt(spot.x, spot.z);
    const cross = new THREE.Group();
    cross.position.set(spot.x, ty, spot.z);
    cross.rotation.set(0, spot.yaw, spot.lean);
    cross.scale.setScalar(spot.scale);

    // Thick, fully three-dimensional Orthodox-style timber cross.
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.62, 8.1, 0.68), crossWoodMat);
    upright.position.set(0, 4.05, 0);
    const upperBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.38, 0.72), crossWoodMat);
    upperBar.position.set(0, 6.62, 0);
    const mainBar = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.54, 0.78), crossWoodMat);
    mainBar.position.set(0, 5.28, 0);
    const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.42, 0.72), crossWoodMat);
    lowerBar.position.set(0, 3.48, 0);
    lowerBar.rotation.z = -0.2;

    for (const beam of [upright, upperBar, mainBar, lowerBar]) {
      beam.castShadow = castShadows;
      beam.receiveShadow = castShadows;
      cross.add(beam);
    }

    groveG.add(cross);
    // Keep the upright post physically solid; the high crossbars remain above the player.
    colliders.push({
      minX: spot.x - 0.42,
      maxX: spot.x + 0.42,
      minY: ty,
      maxY: ty + 8.1 * spot.scale,
      minZ: spot.z - 0.42,
      maxZ: spot.z + 0.42,
      blocksBullets: true,
    });
  });

  group.add(groveG);`;

source = source.slice(0, start) + replacement + source.slice(end);
if (source.includes('skeletonSpots') || source.includes('tree.add(skel)')) {
  throw new Error('Old crucified-skeleton grove references remain after replacement.');
}
if (!source.includes('crossWoodMat.color.set(0xffffff)') || !source.includes('crossSpots.forEach')) {
  throw new Error('Wooden cross replacement verification failed.');
}
writeFileSync(file, source);
console.log('Replaced the four crucified-oak trees with four large 3D timber crosses using the supplied Rough Wood PBR material. Pine Bark is not used.');
