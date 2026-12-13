import * as THREE from 'three';
import { createRng, fbm2D } from './noise';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface PolissyaMaterialLibrary {
  terrainMat: THREE.MeshStandardMaterial;
  streamWaterMat: THREE.MeshPhysicalMaterial;
  weatheredWoodMat: THREE.MeshStandardMaterial;
  sunlitWoodMat: THREE.MeshStandardMaterial;
  darkWoodMat: THREE.MeshStandardMaterial;
  stumpTopMat: THREE.MeshStandardMaterial;
  shingleRoofMat: THREE.MeshStandardMaterial;
  sunlitShingleMat: THREE.MeshStandardMaterial;
  copperDomeMat: THREE.MeshStandardMaterial;
  ironMetalMat: THREE.MeshStandardMaterial;
  rustIronMat: THREE.MeshStandardMaterial;
  ropeBurlapMat: THREE.MeshStandardMaterial;
  fungusMat: THREE.MeshStandardMaterial;
  amberGlassMat: THREE.MeshPhysicalMaterial;
  mossClusterMat: THREE.MeshStandardMaterial;
  stoneRockMat: THREE.MeshStandardMaterial;
  graveStoneMat: THREE.MeshStandardMaterial;
  spruceBarkMat: THREE.MeshStandardMaterial;
  pineBarkMat: THREE.MeshStandardMaterial;
  deciduousBarkMat: THREE.MeshStandardMaterial;
  spruceBoughMat: THREE.MeshStandardMaterial;
  pineBoughMat: THREE.MeshStandardMaterial;
  leafClusterMat: THREE.MeshStandardMaterial;
  fernMat: THREE.MeshStandardMaterial;
  grassBladeMat: THREE.MeshStandardMaterial;
  leafLitterMat: THREE.MeshStandardMaterial;
  wildflowerMat: THREE.MeshStandardMaterial;
  ashEmberMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  moteTexture: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createNormalFromHeight(
  heightData: Float32Array,
  size: number,
  strength: number,
  wrap = true
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x: number, y: number) => {
    const sx = wrap ? ((x % size) + size) % size : Math.max(0, Math.min(size - 1, x));
    const sy = wrap ? ((y % size) + size) % size : Math.max(0, Math.min(size - 1, y));
    return heightData[sy * size + sx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = tr + 2 * r + br - (tl + 2 * l + bl);
      const dy = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function buildWoodPlanksTextures(
  size: number,
  anisotropy: number,
  warmTint: boolean,
  seed: number
): PbrTextureSet {
  const [albedoCanvas, aCtx] = makeCanvas(size);
  const [roughCanvas, rCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const planks = 8;
  const plankH = size / planks;

  for (let y = 0; y < size; y++) {
    const plankIdx = Math.floor(y / plankH);
    const localY = (y % plankH) / plankH;
    const seam = localY < 0.055 || localY > 0.945;
    const plankVar = fbm2D(plankIdx * 3.7, 1.3, 2, 2, 0.5, seed);

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const grain = fbm2D(u * 6.5 + plankIdx * 11.3, v * 46.0, 4, 2.2, 0.55, seed);
      const fine = fbm2D(u * 32.0, v * 128.0, 3, 2.0, 0.5, seed + 51);
      const streak = fbm2D(u * 14.0, v * 5.0, 3, 2.0, 0.5, seed + 99);
      const lichen = fbm2D(u * 11.0, v * 11.0, 3, 2.1, 0.55, seed + 177);

      // Subtle wood knots per plank
      const knotX = ((plankIdx * 0.37 + 0.21) % 0.78) + 0.11;
      const knotDist = Math.hypot((u - knotX) * 1.4, (localY - 0.5) * 0.65);
      const isKnot = knotDist < 0.095;
      const knotFactor = isKnot ? 1 - knotDist / 0.095 : 0;

      // Forged nail heads near plank edges
      const nailU = Math.abs(((u * 3 + plankIdx * 0.27) % 1) - 0.5);
      const nailV = Math.min(Math.abs(localY - 0.16), Math.abs(localY - 0.84));
      const isNail = nailU < 0.014 && nailV < 0.05;

      let h = grain * 0.62 + fine * 0.38 - knotFactor * 0.28 + (isNail ? 0.22 : 0);
      if (seam) h *= 0.12;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      let r: number, g: number, b: number;
      if (warmTint) {
        // Authentic aged sunlit pine timber (muted honey-taupe, not artificial yellow)
        r = 128 + plankVar * 28 + grain * 30 - knotFactor * 36 - (seam ? 52 : 0);
        g = 104 + plankVar * 22 + grain * 24 - knotFactor * 32 - (seam ? 44 : 0);
        b = 78 + plankVar * 16 + grain * 18 - knotFactor * 26 - (seam ? 36 : 0);
      } else {
        // Authentic silvered weathered Polissya oak/pine boards
        r = 98 + plankVar * 24 + grain * 24 - streak * 14 - knotFactor * 30 - (seam ? 46 : 0);
        g = 92 + plankVar * 22 + grain * 22 - streak * 12 - knotFactor * 28 - (seam ? 44 : 0);
        b = 82 + plankVar * 18 + grain * 19 - streak * 10 - knotFactor * 24 - (seam ? 40 : 0);
      }

      if (isNail) {
        r = 46;
        g = 40;
        b = 36;
      } else if (streak > 0.66 && localY < 0.28) {
        const mossBlend = Math.min(0.75, (streak - 0.66) * 3.0);
        r = r * (1 - mossBlend) + 64 * mossBlend;
        g = g * (1 - mossBlend) + 82 * mossBlend;
        b = b * (1 - mossBlend) + 44 * mossBlend;
      } else if (!warmTint && lichen > 0.72) {
        const lBlend = Math.min(0.45, (lichen - 0.72) * 2.1);
        r = r * (1 - lBlend) + 124 * lBlend;
        g = g * (1 - lBlend) + 130 * lBlend;
        b = b * (1 - lBlend) + 104 * lBlend;
      }

      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[idx + 3] = 255;

      const rough = isNail
        ? 110
        : Math.max(152, Math.min(248, Math.round(206 - grain * 34 + (seam ? 32 : 0))));
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalMap = createNormalFromHeight(height, size, 2.6);
  normalMap.anisotropy = anisotropy;
  return {
    map: finalizeTexture(albedoCanvas, true, anisotropy),
    normalMap,
    roughnessMap: finalizeTexture(roughCanvas, false, anisotropy),
  };
}

function buildShingleTextures(size: number, anisotropy: number, sunlit: boolean): PbrTextureSet {
  const [albedoCanvas, aCtx] = makeCanvas(size);
  const [roughCanvas, rCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const rows = 10;
  const cols = 8;
  const rowH = size / rows;
  const colW = size / cols;

  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / rowH);
    const localY = (y % rowH) / rowH;
    const rowEdge = localY > 0.9;

    for (let x = 0; x < size; x++) {
      const shiftedX = (x + (row % 2) * (colW * 0.5)) % size;
      const col = Math.floor(shiftedX / colW);
      const localX = (shiftedX % colW) / colW;
      const colGap = localX < 0.05 || localX > 0.95;

      const tileSeed = fbm2D(col * 5.3 + row * 1.9, row * 4.1, 2, 2, 0.5, 412);
      const grain = fbm2D((x / size) * 28, (y / size) * 9, 4, 2.0, 0.55, 709);
      const moss = fbm2D((x / size) * 7.2, (y / size) * 7.2, 4, 2.1, 0.55, 887);

      let h = (1 - localY) * 0.45 + grain * 0.45;
      if (rowEdge || colGap) h *= 0.2;
      height[y * size + x] = h;

      let r: number, g: number, b: number;
      if (sunlit) {
        r = 144 + tileSeed * 28 + grain * 24 - (rowEdge || colGap ? 48 : 0);
        g = 112 + tileSeed * 20 + grain * 18 - (rowEdge || colGap ? 42 : 0);
        b = 78 + tileSeed * 15 + grain * 14 - (rowEdge || colGap ? 34 : 0);
        if (moss > 0.65) {
          const m = Math.min(0.62, (moss - 0.65) * 2.1);
          r = r * (1 - m) + 74 * m;
          g = g * (1 - m) + 92 * m;
          b = b * (1 - m) + 46 * m;
        }
      } else {
        r = 86 + tileSeed * 18 + grain * 18 - (rowEdge || colGap ? 36 : 0);
        g = 83 + tileSeed * 17 + grain * 17 - (rowEdge || colGap ? 34 : 0);
        b = 75 + tileSeed * 14 + grain * 14 - (rowEdge || colGap ? 30 : 0);
        if (moss > 0.46) {
          const m = Math.min(0.88, (moss - 0.46) * 2.5);
          r = r * (1 - m) + 68 * m;
          g = g * (1 - m) + 89 * m;
          b = b * (1 - m) + 42 * m;
        }
      }

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[idx + 3] = 255;

      const rough = Math.max(170, Math.min(250, Math.round(218 - grain * 24 + (rowEdge ? 24 : 0))));
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = createNormalFromHeight(height, size, 2.7);
  normalMap.anisotropy = anisotropy;
  return {
    map: finalizeTexture(albedoCanvas, true, anisotropy),
    normalMap,
    roughnessMap: finalizeTexture(roughCanvas, false, anisotropy),
  };
}

function buildCopperDomeTextures(size: number, anisotropy: number): PbrTextureSet {
  const [albedoCanvas, aCtx] = makeCanvas(size);
  const [roughCanvas, rCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const ribs = 16;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const ribPhase = Math.abs(Math.sin(u * Math.PI * ribs));
      const ribSeam = Math.pow(ribPhase, 8);
      const streak = fbm2D(u * 20, v * 6, 4, 2.1, 0.55, 313);
      const patina = fbm2D(u * 9, v * 9, 4, 2.0, 0.5, 521);

      height[y * size + x] = (1 - ribSeam) * 0.4 + streak * 0.4;

      let r = 150 + streak * 44 - ribSeam * 30;
      let g = 108 + streak * 32 - ribSeam * 24;
      let b = 80 + streak * 24 - ribSeam * 18;

      if (patina > 0.58) {
        const p = Math.min(0.58, (patina - 0.58) * 1.9);
        r = r * (1 - p) + 106 * p;
        g = g * (1 - p) + 124 * p;
        b = b * (1 - p) + 104 * p;
      }

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[idx + 3] = 255;

      const rough = Math.max(92, Math.min(225, Math.round(130 + patina * 75)));
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = createNormalFromHeight(height, size, 1.9);
  normalMap.anisotropy = anisotropy;
  return {
    map: finalizeTexture(albedoCanvas, true, anisotropy),
    normalMap,
    roughnessMap: finalizeTexture(roughCanvas, false, anisotropy),
  };
}

function buildBarkTextures(
  size: number,
  anisotropy: number,
  variant: 'spruce' | 'pine' | 'deciduous'
): PbrTextureSet {
  const [albedoCanvas, aCtx] = makeCanvas(size);
  const [roughCanvas, rCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const ridge = fbm2D(
        u * (variant === 'pine' ? 14 : variant === 'spruce' ? 22 : 16),
        v * (variant === 'pine' ? 7 : 5.0),
        4,
        2.2,
        0.58,
        variant === 'pine' ? 509 : variant === 'spruce' ? 611 : 733
      );
      const scaleNoise = fbm2D(u * 44, v * 20, 3, 2.0, 0.5, 641);
      const moss = fbm2D(u * 8, v * 4, 3, 2.0, 0.5, 911);
      const lichen = fbm2D(u * 18, v * 12, 3, 2.0, 0.5, 937);

      const h = ridge * 0.7 + scaleNoise * 0.3;
      height[y * size + x] = h;

      let r: number, g: number, b: number;
      if (variant === 'pine') {
        // Real Polissya Scots Pine: dark gray-brown lower plates -> warm russet-ochre upper bark
        const upperWarm = Math.max(0, 1 - v * 1.45);
        r = (76 + h * 46) * (1 - upperWarm * 0.5) + (142 + h * 42) * (upperWarm * 0.5);
        g = (56 + h * 34) * (1 - upperWarm * 0.5) + (88 + h * 30) * (upperWarm * 0.5);
        b = (44 + h * 24) * (1 - upperWarm * 0.5) + (56 + h * 22) * (upperWarm * 0.5);
      } else if (variant === 'spruce') {
        r = 68 + h * 42;
        g = 57 + h * 34;
        b = 48 + h * 26;
      } else {
        r = 82 + h * 40;
        g = 76 + h * 36;
        b = 65 + h * 30;
      }

      if (moss > 0.67 && (variant !== 'pine' || v > 0.58)) {
        const m = Math.min(0.6, (moss - 0.67) * 2.0);
        r = r * (1 - m) + 58 * m;
        g = g * (1 - m) + 78 * m;
        b = b * (1 - m) + 42 * m;
      } else if (lichen > 0.74) {
        const l = Math.min(0.45, (lichen - 0.74) * 2.0);
        r = r * (1 - l) + 128 * l;
        g = g * (1 - l) + 136 * l;
        b = b * (1 - l) + 114 * l;
      }

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[idx + 3] = 255;

      const rough = Math.round(215 + (1 - h) * 34);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = createNormalFromHeight(height, size, 3.2);
  normalMap.anisotropy = anisotropy;
  return {
    map: finalizeTexture(albedoCanvas, true, anisotropy),
    normalMap,
    roughnessMap: finalizeTexture(roughCanvas, false, anisotropy),
  };
}

function buildStumpTopTextures(size: number, anisotropy: number): PbrTextureSet {
  const [albedoCanvas, aCtx] = makeCanvas(size);
  const [roughCanvas, rCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x / size - 0.5) * 2;
      const dy = (y / size - 0.5) * 2;
      const dist = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const warp = fbm2D(dx * 3 + 2, dy * 3 + 2, 3, 2.0, 0.5, 443) * 0.09;
      const ringPhase = Math.sin((dist + warp) * 58.0);
      const ring = ringPhase * 0.5 + 0.5;

      // Radial drying cracks from pith
      const crackAngle = Math.abs(Math.sin(ang * 3.5 + warp * 4.0));
      const isCrack = dist > 0.08 && dist < 0.85 && crackAngle > 0.992;
      const outerBark = dist > 0.88;

      const h = outerBark ? 0.35 : isCrack ? 0.05 : 0.45 + ring * 0.4;
      height[y * size + x] = h;

      let r = 152 - dist * 22 + ring * 26;
      let g = 122 - dist * 20 + ring * 22;
      let b = 88 - dist * 16 + ring * 16;

      if (outerBark) {
        r = 76;
        g = 62;
        b = 48;
      } else if (isCrack) {
        r = 48;
        g = 36;
        b = 26;
      }

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[idx + 3] = 255;

      const rough = isCrack ? 245 : Math.round(188 + (1 - ring) * 34);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = createNormalFromHeight(height, size, 2.3, false);
  normalMap.anisotropy = anisotropy;
  return {
    map: finalizeTexture(albedoCanvas, true, anisotropy),
    normalMap,
    roughnessMap: finalizeTexture(roughCanvas, false, anisotropy),
  };
}

function buildTerrainDetailTextures(size: number, anisotropy: number): PbrTextureSet {
  const [albedoCanvas, aCtx] = makeCanvas(size);
  const [roughCanvas, rCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm2D(u * 8, v * 8, 4, 2.0, 0.55, 101);
      const micro = fbm2D(u * 48, v * 48, 3, 2.2, 0.5, 202);
      const grit = fbm2D(u * 96, v * 96, 2, 2.0, 0.5, 309);
      const h = macro * 0.5 + micro * 0.35 + grit * 0.15;
      height[y * size + x] = h;

      const lum = Math.round(200 + (h - 0.5) * 92);
      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(122, Math.min(255, lum + 4));
      aImg.data[idx + 1] = Math.max(122, Math.min(255, lum + 3));
      aImg.data[idx + 2] = Math.max(116, Math.min(255, lum - 3));
      aImg.data[idx + 3] = 255;

      const rough = Math.round(215 + (1 - micro) * 34);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = createNormalFromHeight(height, size, 2.7);
  normalMap.repeat.set(34, 34);
  normalMap.anisotropy = anisotropy;
  return {
    map: finalizeTexture(albedoCanvas, true, anisotropy, 34, 34),
    normalMap,
    roughnessMap: finalizeTexture(roughCanvas, false, anisotropy, 34, 34),
  };
}

function buildRockTextures(size: number, anisotropy: number, heavyMoss = true): PbrTextureSet {
  const [albedoCanvas, aCtx] = makeCanvas(size);
  const [roughCanvas, rCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const base = fbm2D(u * 10, v * 10, 4, 2.1, 0.55, 811);
      const grit = fbm2D(u * 48, v * 48, 3, 2.0, 0.5, 823);
      const mica = fbm2D(u * 90, v * 90, 2, 2.0, 0.5, 853);
      const moss = fbm2D(u * 6, v * 6, 3, 2.0, 0.55, 839);
      const lichen = fbm2D(u * 15, v * 15, 3, 2.1, 0.5, 863);
      const h = base * 0.65 + grit * 0.25 + mica * 0.1;
      height[y * size + x] = h;

      // Natural granite feldspar/mica tone
      let r = 104 + h * 54 + (mica > 0.72 ? 22 : 0);
      let g = 105 + h * 52 + (mica > 0.72 ? 20 : 0);
      let b = 100 + h * 48 + (mica > 0.72 ? 18 : 0);

      const mossThreshold = heavyMoss ? 0.56 : 0.66;
      if (moss > mossThreshold) {
        const m = Math.min(0.82, (moss - mossThreshold) * 2.4);
        r = r * (1 - m) + 64 * m;
        g = g * (1 - m) + 84 * m;
        b = b * (1 - m) + 44 * m;
      } else if (lichen > 0.68) {
        const l = Math.min(0.55, (lichen - 0.68) * 2.2);
        r = r * (1 - l) + 132 * l;
        g = g * (1 - l) + 140 * l;
        b = b * (1 - l) + 108 * l;
      }

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[idx + 3] = 255;

      const rough = Math.round(196 + (1 - grit) * 45);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = createNormalFromHeight(height, size, 2.8);
  normalMap.anisotropy = anisotropy;
  return {
    map: finalizeTexture(albedoCanvas, true, anisotropy),
    normalMap,
    roughnessMap: finalizeTexture(roughCanvas, false, anisotropy),
  };
}

function buildSpruceBoughTexture(size: number, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const rng = createRng(4041);
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = '#473422';
  ctx.lineWidth = size * 0.025;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.96);
  ctx.lineTo(size * 0.5, size * 0.1);
  ctx.stroke();

  const branches = 11;
  for (let b = 0; b < branches; b++) {
    const t = b / (branches - 1);
    const yBase = size * (0.91 - t * 0.74);
    const spread = (1 - t * 0.72) * size * 0.44;

    for (const side of [-1, 1]) {
      const tipX = size * 0.5 + side * spread;
      const tipY = yBase - size * (0.095 + (1 - t) * 0.06);

      ctx.strokeStyle = '#523b26';
      ctx.lineWidth = Math.max(2, size * 0.013 * (1 - t * 0.5));
      ctx.beginPath();
      ctx.moveTo(size * 0.5, yBase);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      const needleCount = Math.round(54 * (1 - t * 0.4));
      for (let n = 0; n < needleCount; n++) {
        const nt = n / needleCount;
        const nx = size * 0.5 + (tipX - size * 0.5) * nt;
        const ny = yBase + (tipY - yBase) * nt;
        const nLen = size * (0.048 + rng() * 0.036) * (1 - t * 0.25);
        const angle = (side > 0 ? -0.45 : Math.PI + 0.45) + (rng() - 0.5) * 1.15;

        // Authentic deep forest spruce needles with slight olive sunlit tips
        const tipGlow = nt * 24;
        const gVal = Math.round(58 + rng() * 34 + tipGlow);
        const rVal = Math.round(32 + rng() * 20 + tipGlow * 0.78);
        const bVal = Math.round(24 + rng() * 14);
        ctx.strokeStyle = `rgb(${rVal},${gVal},${bVal})`;
        ctx.lineWidth = Math.max(1.5, size * 0.0085);
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + Math.cos(angle) * nLen, ny + Math.sin(angle) * nLen);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildPineBoughTexture(size: number, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const rng = createRng(5221);
  ctx.clearRect(0, 0, size, size);

  const tuftCenters: Array<[number, number, number]> = [
    [0.5, 0.52, 0.24],
    [0.32, 0.42, 0.2],
    [0.68, 0.42, 0.2],
    [0.42, 0.28, 0.19],
    [0.58, 0.28, 0.19],
    [0.5, 0.72, 0.18],
  ];

  ctx.strokeStyle = '#5c3f26';
  ctx.lineWidth = size * 0.022;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.92);
  ctx.lineTo(size * 0.5, size * 0.35);
  ctx.moveTo(size * 0.5, size * 0.62);
  ctx.lineTo(size * 0.32, size * 0.42);
  ctx.moveTo(size * 0.5, size * 0.62);
  ctx.lineTo(size * 0.68, size * 0.42);
  ctx.stroke();

  for (const [cxN, cyN, radN] of tuftCenters) {
    const cx = size * cxN;
    const cy = size * cyN;
    const rad = size * radN;
    const needles = 112;
    for (let i = 0; i < needles; i++) {
      const ang = rng() * Math.PI * 2;
      const len = rad * (0.55 + rng() * 0.55);
      const sx = cx + (rng() - 0.5) * size * 0.04;
      const sy = cy + (rng() - 0.5) * size * 0.04;
      const ex = sx + Math.cos(ang) * len;
      const ey = sy + Math.sin(ang) * len;

      const light = rng();
      const isDry = rng() > 0.9;
      const r = isDry ? 102 : Math.round(38 + light * 38);
      const g = isDry ? 82 : Math.round(68 + light * 42);
      const b = isDry ? 46 : Math.round(30 + light * 18);

      ctx.strokeStyle = `rgb(${r},${g},${b})`;
      ctx.lineWidth = Math.max(1.4, size * 0.0072);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildLeafClusterTexture(size: number, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const rng = createRng(5152);
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = '#533f2b';
  ctx.lineWidth = size * 0.018;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.95);
  ctx.quadraticCurveTo(size * 0.46, size * 0.55, size * 0.52, size * 0.18);
  ctx.moveTo(size * 0.48, size * 0.68);
  ctx.lineTo(size * 0.25, size * 0.46);
  ctx.moveTo(size * 0.49, size * 0.56);
  ctx.lineTo(size * 0.76, size * 0.38);
  ctx.stroke();

  // Natural Polissya oak/alder/hornbeam veined leaves (photorealistic olive-forest tones)
  for (let i = 0; i < 168; i++) {
    const cx = size * (0.13 + rng() * 0.74);
    const cy = size * (0.1 + rng() * 0.76);
    const dist = Math.hypot(cx - size * 0.5, cy - size * 0.48);
    if (dist > size * 0.44) continue;

    const rx = size * (0.042 + rng() * 0.042);
    const ry = rx * (0.52 + rng() * 0.22);
    const rot = rng() * Math.PI * 2;
    const shade = rng();

    const r = Math.round(44 + shade * 50);
    const g = Math.round(70 + shade * 54);
    const b = Math.round(28 + shade * 20);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry * 1.15, rx, 0);
    ctx.quadraticCurveTo(0, ry * 1.15, -rx, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(${Math.min(255, r + 34)},${Math.min(255, g + 34)},${Math.min(255, b + 16)},0.68)`;
    ctx.lineWidth = Math.max(1, size * 0.0028);
    ctx.beginPath();
    ctx.moveTo(-rx * 0.85, 0);
    ctx.lineTo(rx * 0.85, 0);
    ctx.moveTo(-rx * 0.25, 0);
    ctx.lineTo(rx * 0.05, -ry * 0.55);
    ctx.moveTo(-rx * 0.25, 0);
    ctx.lineTo(rx * 0.05, ry * 0.55);
    ctx.stroke();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildFernTexture(size: number, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = '#3d5224';
  ctx.lineWidth = size * 0.018;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.98);
  ctx.quadraticCurveTo(size * 0.52, size * 0.5, size * 0.5, size * 0.05);
  ctx.stroke();

  const pairs = 19;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = size * (0.9 - t * 0.81);
    const w = size * (0.37 * Math.sin(Math.pow(1 - t, 0.7) * Math.PI * 0.88) + 0.04);
    for (const side of [-1, 1]) {
      ctx.fillStyle = i % 2 === 0 ? '#416127' : '#4e6f2f';
      ctx.beginPath();
      ctx.moveTo(size * 0.5, y);
      ctx.quadraticCurveTo(
        size * 0.5 + side * w * 0.55,
        y - size * 0.034,
        size * 0.5 + side * w,
        y - size * 0.01
      );
      ctx.quadraticCurveTo(size * 0.5 + side * w * 0.5, y + size * 0.022, size * 0.5, y + size * 0.018);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildGrassTuftTexture(size: number, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const rng = createRng(909);
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const bx = size * (0.14 + rng() * 0.72);
    const tipX = bx + (rng() - 0.5) * size * 0.46;
    const tipY = size * (0.05 + rng() * 0.46);
    const w = size * (0.016 + rng() * 0.015);
    const isDryStraw = rng() > 0.84;

    const grad = ctx.createLinearGradient(bx, size, tipX, tipY);
    if (isDryStraw) {
      grad.addColorStop(0, '#443b24');
      grad.addColorStop(0.55, '#7c6f44');
      grad.addColorStop(1, '#9f8f5c');
    } else {
      grad.addColorStop(0, '#263a18');
      grad.addColorStop(0.5, '#4b6829');
      grad.addColorStop(1, '#758c3c');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - w, size);
    ctx.quadraticCurveTo(bx + (tipX - bx) * 0.42, size * 0.58, tipX, tipY);
    ctx.quadraticCurveTo(bx + (tipX - bx) * 0.42 + w, size * 0.58, bx + w, size);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildLeafLitterTexture(size: number, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const rng = createRng(7741);
  ctx.clearRect(0, 0, size, size);

  const colors = ['#744b27', '#895f2e', '#585a27', '#663a21', '#957038'];
  for (let i = 0; i < 20; i++) {
    const cx = size * (0.14 + rng() * 0.72);
    const cy = size * (0.14 + rng() * 0.72);
    const rx = size * (0.075 + rng() * 0.068);
    const ry = rx * (0.5 + rng() * 0.25);
    const rot = rng() * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry * 1.15, rx, 0);
    ctx.quadraticCurveTo(0, ry * 1.15, -rx, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildBurlapRopeTexture(size: number, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const weave = ((Math.sin(x * 0.7) + Math.cos(y * 0.7)) * 0.5) * 18;
      const n = (fbm2D((x / size) * 24, (y / size) * 24, 3, 2, 0.5, 619) - 0.5) * 28;
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.max(0, Math.min(255, Math.round(134 + weave + n)));
      img.data[idx + 1] = Math.max(0, Math.min(255, Math.round(115 + weave * 0.9 + n)));
      img.data[idx + 2] = Math.max(0, Math.min(255, Math.round(84 + weave * 0.7 + n)));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas, true, anisotropy, 2, 2);
}

function buildContactShadowTexture(size: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(8, 12, 8, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 12, 8, 0.34)');
  grad.addColorStop(1, 'rgba(8, 12, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMoteTexture(size: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(255, 240, 195, 1)');
  grad.addColorStop(0.4, 'rgba(255, 232, 165, 0.55)');
  grad.addColorStop(1, 'rgba(255, 232, 165, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPolissyaMaterials(
  renderer: THREE.WebGLRenderer,
  mobileQuality: boolean
): PolissyaMaterialLibrary {
  const anisotropy = mobileQuality ? 8 : Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const texSize = mobileQuality ? 384 : 512;
  const foliageSize = mobileQuality ? 512 : 1024;

  const terrainDetail = buildTerrainDetailTextures(texSize, anisotropy);
  const weatheredWood = buildWoodPlanksTextures(texSize, anisotropy, false, 111);
  const sunlitWood = buildWoodPlanksTextures(texSize, anisotropy, true, 222);
  const shingleShade = buildShingleTextures(texSize, anisotropy, false);
  const shingleSun = buildShingleTextures(texSize, anisotropy, true);
  const copperDome = buildCopperDomeTextures(texSize, anisotropy);
  const spruceBark = buildBarkTextures(texSize, anisotropy, 'spruce');
  const pineBark = buildBarkTextures(texSize, anisotropy, 'pine');
  const decBark = buildBarkTextures(texSize, anisotropy, 'deciduous');
  const rockTex = buildRockTextures(texSize, anisotropy, true);
  const graveTex = buildRockTextures(texSize, anisotropy, false);
  const stumpTopTex = buildStumpTopTextures(mobileQuality ? 256 : 384, anisotropy);
  const burlapTex = buildBurlapRopeTexture(256, anisotropy);

  const spruceBoughTex = buildSpruceBoughTexture(foliageSize, anisotropy);
  const pineBoughTex = buildPineBoughTexture(foliageSize, anisotropy);
  const leafClusterTex = buildLeafClusterTexture(foliageSize, anisotropy);
  const fernTex = buildFernTexture(foliageSize / 2, anisotropy);
  const grassTex = buildGrassTuftTexture(foliageSize / 2, anisotropy);
  const leafLitterTex = buildLeafLitterTexture(256, anisotropy);
  const contactTex = buildContactShadowTexture(128);
  const moteTexture = buildMoteTexture(64);

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: terrainDetail.map,
    normalMap: terrainDetail.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: terrainDetail.roughnessMap,
    roughness: 0.94,
    metalness: 0.0,
  });

  const streamWaterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#20342e'),
    roughness: 0.1,
    metalness: 0.08,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    reflectivity: 0.92,
  });

  const weatheredWoodMat = new THREE.MeshStandardMaterial({
    map: weatheredWood.map,
    normalMap: weatheredWood.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: weatheredWood.roughnessMap,
    roughness: 0.9,
    metalness: 0.02,
  });

  const sunlitWoodMat = new THREE.MeshStandardMaterial({
    map: sunlitWood.map,
    normalMap: sunlitWood.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: sunlitWood.roughnessMap,
    roughness: 0.86,
    metalness: 0.02,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1a1613'),
    roughness: 0.95,
    metalness: 0.0,
  });

  const stumpTopMat = new THREE.MeshStandardMaterial({
    map: stumpTopTex.map,
    normalMap: stumpTopTex.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: stumpTopTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.0,
  });

  const shingleRoofMat = new THREE.MeshStandardMaterial({
    map: shingleShade.map,
    normalMap: shingleShade.normalMap,
    normalScale: new THREE.Vector2(1.08, 1.08),
    roughnessMap: shingleShade.roughnessMap,
    roughness: 0.92,
    metalness: 0.02,
  });

  const sunlitShingleMat = new THREE.MeshStandardMaterial({
    map: shingleSun.map,
    normalMap: shingleSun.normalMap,
    normalScale: new THREE.Vector2(1.08, 1.08),
    roughnessMap: shingleSun.roughnessMap,
    roughness: 0.86,
    metalness: 0.03,
  });

  const copperDomeMat = new THREE.MeshStandardMaterial({
    map: copperDome.map,
    normalMap: copperDome.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: copperDome.roughnessMap,
    roughness: 0.48,
    metalness: 0.64,
  });

  const ironMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2a2827'),
    roughness: 0.56,
    metalness: 0.82,
  });

  const rustIronMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b2c25'),
    roughness: 0.78,
    metalness: 0.52,
  });

  const ropeBurlapMat = new THREE.MeshStandardMaterial({
    map: burlapTex,
    roughness: 0.94,
    metalness: 0.0,
  });

  const fungusMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b8ab92'),
    roughness: 0.88,
    metalness: 0.0,
  });

  const amberGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d9943b'),
    emissive: new THREE.Color('#6b3808'),
    emissiveIntensity: 0.35,
    roughness: 0.16,
    metalness: 0.0,
    transmission: 0.45,
    transparent: true,
    opacity: 0.85,
  });

  const mossClusterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4a622a'),
    normalMap: rockTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.95,
    metalness: 0.0,
  });

  const stoneRockMat = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    normalScale: new THREE.Vector2(1.08, 1.08),
    roughnessMap: rockTex.roughnessMap,
    roughness: 0.9,
    metalness: 0.02,
  });

  const graveStoneMat = new THREE.MeshStandardMaterial({
    map: graveTex.map,
    normalMap: graveTex.normalMap,
    normalScale: new THREE.Vector2(1.08, 1.08),
    roughnessMap: graveTex.roughnessMap,
    roughness: 0.9,
    metalness: 0.02,
  });

  const spruceBarkMat = new THREE.MeshStandardMaterial({
    map: spruceBark.map,
    normalMap: spruceBark.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: spruceBark.roughnessMap,
    roughness: 0.95,
    metalness: 0.0,
  });

  const pineBarkMat = new THREE.MeshStandardMaterial({
    map: pineBark.map,
    normalMap: pineBark.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: pineBark.roughnessMap,
    roughness: 0.94,
    metalness: 0.0,
  });

  const deciduousBarkMat = new THREE.MeshStandardMaterial({
    map: decBark.map,
    normalMap: decBark.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: decBark.roughnessMap,
    roughness: 0.93,
    metalness: 0.0,
  });

  const spruceBoughMat = new THREE.MeshStandardMaterial({
    map: spruceBoughTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.0,
  });

  const pineBoughMat = new THREE.MeshStandardMaterial({
    map: pineBoughTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.0,
  });

  const leafClusterMat = new THREE.MeshStandardMaterial({
    map: leafClusterTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.0,
  });

  const fernMat = new THREE.MeshStandardMaterial({
    map: fernTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.0,
  });

  const grassBladeMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0,
  });

  const leafLitterMat = new THREE.MeshStandardMaterial({
    map: leafLitterTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.0,
  });

  const wildflowerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    roughness: 0.7,
    metalness: 0.0,
  });

  const ashEmberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#24201e'),
    emissive: new THREE.Color('#4d1c08'),
    emissiveIntensity: 0.42,
    roughness: 0.96,
    metalness: 0.0,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });

  const allTextures: THREE.Texture[] = [
    terrainDetail.map,
    terrainDetail.normalMap,
    terrainDetail.roughnessMap,
    weatheredWood.map,
    weatheredWood.normalMap,
    weatheredWood.roughnessMap,
    sunlitWood.map,
    sunlitWood.normalMap,
    sunlitWood.roughnessMap,
    stumpTopTex.map,
    stumpTopTex.normalMap,
    stumpTopTex.roughnessMap,
    shingleShade.map,
    shingleShade.normalMap,
    shingleShade.roughnessMap,
    shingleSun.map,
    shingleSun.normalMap,
    shingleSun.roughnessMap,
    copperDome.map,
    copperDome.normalMap,
    copperDome.roughnessMap,
    spruceBark.map,
    spruceBark.normalMap,
    spruceBark.roughnessMap,
    pineBark.map,
    pineBark.normalMap,
    pineBark.roughnessMap,
    decBark.map,
    decBark.normalMap,
    decBark.roughnessMap,
    rockTex.map,
    rockTex.normalMap,
    rockTex.roughnessMap,
    graveTex.map,
    graveTex.normalMap,
    graveTex.roughnessMap,
    burlapTex,
    spruceBoughTex,
    pineBoughTex,
    leafClusterTex,
    fernTex,
    grassTex,
    leafLitterTex,
    contactTex,
    moteTexture,
  ];

  const allMaterials: THREE.Material[] = [
    terrainMat,
    streamWaterMat,
    weatheredWoodMat,
    sunlitWoodMat,
    darkWoodMat,
    stumpTopMat,
    shingleRoofMat,
    sunlitShingleMat,
    copperDomeMat,
    ironMetalMat,
    rustIronMat,
    ropeBurlapMat,
    fungusMat,
    amberGlassMat,
    mossClusterMat,
    stoneRockMat,
    graveStoneMat,
    spruceBarkMat,
    pineBarkMat,
    deciduousBarkMat,
    spruceBoughMat,
    pineBoughMat,
    leafClusterMat,
    fernMat,
    grassBladeMat,
    leafLitterMat,
    wildflowerMat,
    ashEmberMat,
    contactShadowMat,
  ];

  return {
    terrainMat,
    streamWaterMat,
    weatheredWoodMat,
    sunlitWoodMat,
    darkWoodMat,
    stumpTopMat,
    shingleRoofMat,
    sunlitShingleMat,
    copperDomeMat,
    ironMetalMat,
    rustIronMat,
    ropeBurlapMat,
    fungusMat,
    amberGlassMat,
    mossClusterMat,
    stoneRockMat,
    graveStoneMat,
    spruceBarkMat,
    pineBarkMat,
    deciduousBarkMat,
    spruceBoughMat,
    pineBoughMat,
    leafClusterMat,
    fernMat,
    grassBladeMat,
    leafLitterMat,
    wildflowerMat,
    ashEmberMat,
    contactShadowMat,
    moteTexture,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
