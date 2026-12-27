import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const targets = [
  ['src/game/manorBuilder.ts', ['woodMat', 'darkTimberMat']],
  ['src/game/villageBuilder.ts', ['woodMat', 'darkBeamMat']],
  ['src/game/castleTrailBuilder.ts', ['woodMat', 'darkWoodMat']],
  ['src/game/landmarksBuilder.ts', ['woodMat']],
];

const loader = `
  // Rough Wood 1K PBR: shared by timber, planks, decks, bridges and wooden structures.
  // The original geometry, UVs, transforms, colors and collision shapes are preserved.
  const roughWoodTextureLoader = new THREE.TextureLoader();
  const configureRoughWoodTexture = (texture: THREE.Texture, colorTexture = false) => {
    texture.flipY = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 1);
    texture.anisotropy = 8;
    if (colorTexture) texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  const roughWoodAlbedo = configureRoughWoodTexture(
    roughWoodTextureLoader.load('./rough_wood_diff_1k.jpg'),
    true,
  );
  const roughWoodNormal = configureRoughWoodTexture(
    roughWoodTextureLoader.load('./rough_wood_nor_gl_1k.jpg'),
  );
  const roughWoodRoughness = configureRoughWoodTexture(
    roughWoodTextureLoader.load('./rough_wood_rough_1k.jpg'),
  );
`;

for (const [relativePath, materialNames] of targets) {
  const path = join(root, relativePath);
  let source = readFileSync(path, 'utf8');
  if (source.includes('roughWoodTextureLoader')) {
    throw new Error(`Rough Wood installer already appears in ${relativePath}; refusing a duplicate patch.`);
  }
  const materialPositions = materialNames.map((name) => {
    const marker = `const ${name} = new THREE.MeshStandardMaterial({`;
    const index = source.indexOf(marker);
    if (index < 0 || source.indexOf(marker, index + marker.length) >= 0) {
      throw new Error(`Expected exactly one ${name} material in ${relativePath}.`);
    }
    return index;
  });
  const firstMaterialPosition = Math.min(...materialPositions);
  source = source.slice(0, firstMaterialPosition) + loader + source.slice(firstMaterialPosition);

  for (const name of materialNames) {
    const marker = `const ${name} = new THREE.MeshStandardMaterial({`;
    const count = source.split(marker).length - 1;
    if (count !== 1) {
      throw new Error(`Expected exactly one ${name} material in ${relativePath}; found ${count}.`);
    }
    const materialStart = source.indexOf(marker);
    const materialEnd = source.indexOf('});', materialStart);
    if (materialEnd < 0) throw new Error(`Could not locate end of ${name} material in ${relativePath}`);
    let materialBlock = source.slice(materialStart, materialEnd + 3);
    const pbrProperties = [
      ['map', 'roughWoodAlbedo'],
      ['normalMap', 'roughWoodNormal'],
      ['normalScale', 'new THREE.Vector2(0.8, 0.8)'],
      ['roughnessMap', 'roughWoodRoughness'],
    ];
    for (const [property, value] of pbrProperties) {
      const propertyPattern = new RegExp('(^\\\\s*)' + property + '\\\\s*:\\\\s*[^,\\\\n]+,?', 'm');
      if (propertyPattern.test(materialBlock)) {
        materialBlock = materialBlock.replace(propertyPattern, (_, indent) => indent + property + ': ' + value + ',');
      } else {
        materialBlock = materialBlock.replace(marker, marker + '\\\\n    ' + property + ': ' + value + ',');
      }
    }
    source = source.slice(0, materialStart) + materialBlock + source.slice(materialEnd + 3);
  }

  if (!source.includes("roughWoodTextureLoader.load('./rough_wood_diff_1k.jpg')") ||
      !source.includes("roughWoodTextureLoader.load('./rough_wood_nor_gl_1k.jpg')") ||
      !source.includes("roughWoodTextureLoader.load('./rough_wood_rough_1k.jpg')")) {
    throw new Error(`Rough Wood texture references missing in ${relativePath}`);
  }
  for (const name of materialNames) {
    const start = source.indexOf(`const ${name} = new THREE.MeshStandardMaterial({`);
    const end = source.indexOf('});', start);
    const block = source.slice(start, end);
    if (!block.includes('map: roughWoodAlbedo') ||
        !block.includes('normalMap: roughWoodNormal') ||
        !block.includes('roughnessMap: roughWoodRoughness')) {
      throw new Error(`Rough Wood material verification failed for ${name} in ${relativePath}`);
    }
  }
  writeFileSync(path, source);
  console.log(`Rough Wood PBR applied to ${materialNames.join(', ')} in ${relativePath}; all geometry and original color tints preserved.`);
}
