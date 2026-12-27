import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const naturePath = join(root, 'src/game/natureBuilder.ts');
let nature = readFileSync(naturePath, 'utf8');

const oldMaterial = `  const barkMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    bumpMap: tex.barkBump,
    bumpScale: 0.28,
    roughness: 0.96,
    metalness: 0.01,
    color: 0xffffff,
  });`;

const newMaterial = `  // Use the supplied seamless Pine Bark 1K PBR maps on every tree trunk.
  // Keep the original trunk geometry, UVs, tree placement and foliage materials unchanged.
  const barkTextureLoader = new THREE.TextureLoader();
  const configureBarkTexture = (texture: THREE.Texture, colorTexture = false) => {
    texture.flipY = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 1);
    texture.anisotropy = 8;
    if (colorTexture) texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  const barkAlbedo = configureBarkTexture(
    barkTextureLoader.load('./pine_bark_diff_1k.jpg'),
    true,
  );
  const barkNormal = configureBarkTexture(
    barkTextureLoader.load('./pine_bark_nor_gl_1k.jpg'),
  );
  const barkArm = configureBarkTexture(
    barkTextureLoader.load('./pine_bark_arm_1k.jpg'),
  );
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkAlbedo,
    normalMap: barkNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: barkArm,
    roughness: 1.0,
    metalness: 0.0,
    color: 0xffffff,
  });`;

const count = nature.split(oldMaterial).length - 1;
if (count !== 1) {
  throw new Error(`Expected exactly one shared tree bark material block, found ${count}; refusing an unsafe tree patch.`);
}
nature = nature.replace(oldMaterial, newMaterial);

if (!nature.includes("barkTextureLoader.load('./pine_bark_diff_1k.jpg')") ||
    !nature.includes("barkTextureLoader.load('./pine_bark_nor_gl_1k.jpg')") ||
    !nature.includes("barkTextureLoader.load('./pine_bark_arm_1k.jpg')") ||
    !nature.includes('const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, treePositions.length)')) {
  throw new Error('Pine bark material patch verification failed.');
}

writeFileSync(naturePath, nature);
console.log('Pine Bark 1K installed on all Reserve Hunt tree trunks; tree geometry, UVs, positions, collisions and foliage are unchanged.');
