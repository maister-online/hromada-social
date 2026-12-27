import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const villagePath = join(root, 'src/game/villageBuilder.ts');
let village = readFileSync(villagePath, 'utf8');

function replaceExpectedCount(source, from, to, expected, label) {
  const count = source.split(from).length - 1;
  if (count !== expected) {
    throw new Error(`Expected ${expected} ${label} blocks, found ${count}; refusing an unsafe brick-wall patch.`);
  }
  return source.split(from).join(to);
}

village = replaceExpectedCount(
  village,
  `  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.stoneMap,
    bumpMap: tex.stoneBump,
    bumpScale: 0.16,
    roughness: 0.9,
    metalness: 0.04,
    color: 0x9aa49e,
  });`,
  `  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.stoneMap,
    bumpMap: tex.stoneBump,
    bumpScale: 0.16,
    roughness: 0.9,
    metalness: 0.04,
    color: 0x9aa49e,
  });

  // Supplied Broken Brick Wall 1K PBR maps: use only on the cottages' masonry walls.
  // The original wall meshes, UVs, dimensions, colliders and placement stay unchanged.
  const brickTextureLoader = new THREE.TextureLoader();
  const configureBrickTexture = (texture: THREE.Texture, colorTexture = false) => {
    texture.flipY = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 1);
    texture.anisotropy = 8;
    if (colorTexture) texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  const brickAlbedo = configureBrickTexture(
    brickTextureLoader.load('./broken_brick_wall_diff_1k.jpg'),
    true,
  );
  const brickNormal = configureBrickTexture(
    brickTextureLoader.load('./broken_brick_wall_nor_gl_1k.jpg'),
  );
  const brickArm = configureBrickTexture(
    brickTextureLoader.load('./broken_brick_wall_arm_1k.jpg'),
  );
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickAlbedo,
    normalMap: brickNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: brickArm,
    roughness: 1.0,
    metalness: 0.0,
    color: 0xffffff,
  });`,
  1,
  'shared village stone material declaration'
);

for (const [from, to, expected, label] of [
  ['sideW, h1, wallT, stoneMat);', 'sideW, h1, wallT, brickMat);', 2, 'front cottage brick wall'],
  ['wallT, h1, d, stoneMat);', 'wallT, h1, d, brickMat);', 2, 'side cottage brick wall'],
  ['w, h1, wallT, stoneMat);', 'w, h1, wallT, brickMat);', 1, 'back cottage brick wall'],
  ['new THREE.BoxGeometry(w, h1, d), stoneMat)', 'new THREE.BoxGeometry(w, h1, d), brickMat)', 1, 'closed cottage masonry shell'],
]) {
  village = replaceExpectedCount(village, from, to, expected, label);
}

const expectedWallUses = [
  'sideW, h1, wallT, brickMat);',
  'wallT, h1, d, brickMat);',
  'w, h1, wallT, brickMat);',
  'new THREE.BoxGeometry(w, h1, d), brickMat)',
];
for (const token of expectedWallUses) {
  if (!village.includes(token)) throw new Error(`Brick wall verification failed: ${token}`);
}
if (!village.includes('new THREE.BoxGeometry(w + 0.2, 1.4, d + 0.2), stoneMat)') ||
    !village.includes('new THREE.BoxGeometry(0.82, 2.2, 0.82), stoneMat')) {
  throw new Error('Stone foundation or chimney was unexpectedly changed.');
}
writeFileSync(villagePath, village);
console.log('Broken Brick Wall 1K PBR installed only on existing village cottage masonry walls; stone plinths, chimneys, manor, timber upper floors, roofs, geometry and collision data are preserved.');
