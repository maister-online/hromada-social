import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const files = [
  'src/game/manorBuilder.ts',
  'src/game/villageBuilder.ts',
  'src/game/castleTrailBuilder.ts',
  'src/game/landmarksBuilder.ts',
];

for (const relativePath of files) {
  const path = join(root, relativePath);
  let source = readFileSync(path, 'utf8');
  const mapCount = source.split('map: tex.slateMap,').length - 1;
  const bumpCount = source.split('bumpMap: tex.slateBump,').length - 1;
  if (mapCount !== 1 || bumpCount !== 1) {
    throw new Error(`Expected one slate roof material in ${relativePath}; found map=${mapCount}, bump=${bumpCount}. Refusing an unsafe roof patch.`);
  }

  const fn = source.match(/export function [^{]+\{/);
  if (!fn) throw new Error(`Could not locate exported builder entry in ${relativePath}`);

  const loader = `
  // Supplied Clay Roof Tiles 03 PBR. Only the existing slate roof material is replaced.
  const ceramicRoofLoader = new THREE.TextureLoader();
  const configureCeramicRoofMap = (texture: THREE.Texture, colorMap = false) => {
    texture.flipY = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    texture.anisotropy = 8;
    if (colorMap) texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  const ceramicRoofAlbedo = configureCeramicRoofMap(
    ceramicRoofLoader.load('./clay_roof_tiles_03_diff_1k.jpg'),
    true,
  );
  const ceramicRoofNormal = configureCeramicRoofMap(
    ceramicRoofLoader.load('./clay_roof_tiles_03_nor_gl_1k.jpg'),
  );
  const ceramicRoofArm = configureCeramicRoofMap(
    ceramicRoofLoader.load('./clay_roof_tiles_03_arm_1k.jpg'),
  );
  `;

  source = source.slice(0, fn.index + fn[0].length) + loader + source.slice(fn.index + fn[0].length);
  source = source.replace('map: tex.slateMap,', 'map: ceramicRoofAlbedo,');
  source = source.replace(
    'bumpMap: tex.slateBump,',
    'normalMap: ceramicRoofNormal,\n    normalScale: new THREE.Vector2(0.8, 0.8),\n    roughnessMap: ceramicRoofArm,\n    metalnessMap: ceramicRoofArm,',
  );

  if (!source.includes("ceramicRoofLoader.load('./clay_roof_tiles_03_diff_1k.jpg')") ||
      !source.includes("ceramicRoofLoader.load('./clay_roof_tiles_03_nor_gl_1k.jpg')") ||
      !source.includes("ceramicRoofLoader.load('./clay_roof_tiles_03_arm_1k.jpg')") ||
      source.includes('map: tex.slateMap,') ||
      source.includes('bumpMap: tex.slateBump,')) {
    throw new Error(`Ceramic roof material verification failed in ${relativePath}`);
  }

  writeFileSync(path, source);
  console.log(`Clay Roof Tiles 03 PBR applied to existing slate roof material in ${relativePath}; roof geometry, walls, timber and original per-builder color tint preserved.`);
}
