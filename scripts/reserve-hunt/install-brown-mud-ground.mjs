import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const naturePath = join(root, 'src/game/natureBuilder.ts');
let nature = readFileSync(naturePath, 'utf8');

function replaceExactlyOnce(source, from, to, label) {
  const count = source.split(from).length - 1;
  if (count !== 1) {
    throw new Error(`Expected exactly one ${label} source block, found ${count}; refusing an unsafe ground patch.`);
  }
  return source.replace(from, to);
}

nature = replaceExactlyOnce(
  nature,
  `  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: tex.soilMap,
    bumpMap: tex.soilBump,
    bumpScale: 0.28,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.02,
    color: 0xffffff,
  });`,
  `  // Keep the original heightfield, slopes, paths and vertex shading, but use
  // the supplied brown_mud_leaves_01 PBR surface maps for the actual ground.
  // Normalize the old dark vertex palette to a subtle neutral tint so it does
  // not multiply the new albedo into near-black; path/shore/rock variation remains.
  for (let i = 0; i < posAttr.count; i++) {
    const luminance =
      colors[i * 3] * 0.2126 +
      colors[i * 3 + 1] * 0.7152 +
      colors[i * 3 + 2] * 0.0722;
    const tint = THREE.MathUtils.clamp(0.78 + luminance * 0.9, 0.78, 1.0);
    colors[i * 3] = tint;
    colors[i * 3 + 1] = tint;
    colors[i * 3 + 2] = tint;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const groundPbrLoader = new THREE.TextureLoader();
  const configureGroundTexture = (texture: THREE.Texture, colorTexture = false) => {
    texture.flipY = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(70, 70);
    if (colorTexture) texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  const groundAlbedo = configureGroundTexture(
    groundPbrLoader.load('./brown_mud_leaves_01_diff_1k.jpg'),
    true,
  );
  const groundNormal = configureGroundTexture(
    groundPbrLoader.load('./brown_mud_leaves_01_nor_gl_1k.jpg'),
  );
  const groundRoughness = configureGroundTexture(
    groundPbrLoader.load('./brown_mud_leaves_01_arm_1k.jpg'),
  );

  const terrainMat = new THREE.MeshStandardMaterial({
    map: groundAlbedo,
    normalMap: groundNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: groundRoughness,
    roughness: 1.0,
    metalness: 0.0,
    vertexColors: true,
    // Slight warm darkening for the reserve's nighttime scene; keep soil detail readable.
    color: 0xd6cec4,
  });`,
  'original terrain material and color-buffer block'
);

if (nature.includes('map: tex.soilMap') || nature.includes('bumpMap: tex.soilBump')) {
  throw new Error('The old procedural soil material is still active after the PBR ground patch.');
}

writeFileSync(naturePath, nature);
console.log('Rivne Reserve terrain patched: original 280m heightfield and collision geometry preserved; supplied brown mud/leaves albedo, normal and roughness maps installed with tiled UVs.');
