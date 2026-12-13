import * as THREE from 'three';
import { distToPolyline2D, fbm2D } from './noise';
import type { PolissyaMaterialLibrary } from './textures';

// Expanded open-world trail & stream coordinates in real meters (148m x 148m terrain)
export const MAIN_TRAIL_PTS: ReadonlyArray<readonly [number, number]> = [
  [-5.2, 52.0],
  [-3.2, 40.0],
  [-1.8, 30.0],
  [-1.0, 23.0],
  [1.4, 18.0],
  [3.0, 12.2],
  [2.5, 8.2],
  [-1.4, 6.2],
  [-6.2, 3.6],
  [-7.5, -1.8],
  [-5.6, -8.5],
  [-4.6, -15.5],
  [-12.0, -24.0],
  [-22.0, -34.0],
  [-34.0, -45.0],
];

export const RIGHT_BRANCH_PTS: ReadonlyArray<readonly [number, number]> = [
  [2.5, 8.2],
  [6.2, 7.6],
  [10.2, 6.4],
  [17.5, 4.0],
  [28.0, 0.5],
  [40.0, -4.0],
];

export const HUT_BRANCH_PTS: ReadonlyArray<readonly [number, number]> = [
  [1.1, 14.8],
  [-2.8, 15.6],
  [-5.8, 16.9],
  [-10.5, 20.5],
  [-22.0, 25.0],
  [-34.0, 30.0],
];

export const STREAM_PTS: ReadonlyArray<readonly [number, number]> = [
  [-6.4, -15.0],
  [-4.4, -22.0],
  [-3.8, -28.0],
  [-4.6, -38.0],
  [-6.8, -50.0],
  [-9.5, -62.0],
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function trailFactorAt(x: number, z: number): number {
  const dMain = distToPolyline2D(x, z, MAIN_TRAIL_PTS);
  const dRight = distToPolyline2D(x, z, RIGHT_BRANCH_PTS);
  const dHut = distToPolyline2D(x, z, HUT_BRANCH_PTS);

  const fMain = 1 - smoothstep(0.68, 1.95, dMain);
  const fRight = 1 - smoothstep(0.45, 1.45, dRight);
  const fHut = 1 - smoothstep(0.45, 1.35, dHut);

  const plazaDist = Math.hypot((x - 3.6) * 0.85, z - 6.8);
  const fPlaza = (1 - smoothstep(1.2, 3.8, plazaDist)) * 0.72;

  return Math.min(1, Math.max(fMain, fRight, fHut, fPlaza));
}

export function streamFactorAt(x: number, z: number): number {
  const d = distToPolyline2D(x, z, STREAM_PTS);
  return 1 - smoothstep(1.0, 3.0, d);
}

export function groundHeightAt(x: number, z: number): number {
  const macro = (fbm2D(x * 0.036 + 12.3, z * 0.036 - 7.1, 4, 2.0, 0.52, 303) - 0.5) * 2.1;
  const medium = (fbm2D(x * 0.12 - 3.7, z * 0.12 + 5.2, 3, 2.1, 0.5, 404) - 0.5) * 0.42;
  const micro = (fbm2D(x * 0.42, z * 0.42, 2, 2.0, 0.5, 505) - 0.5) * 0.09;

  // Raised church knoll + gentle graveyard terrace behind the church
  const churchDist = Math.hypot((x - 0.2) * 0.92, (z + 1.0) * 0.95);
  const churchKnoll = (1 - smoothstep(2.2, 10.5, churchDist)) * 0.62;

  const graveDist = Math.hypot((x - 0.2) * 0.75, (z + 10.2) * 0.85);
  const graveTerrace = (1 - smoothstep(2.5, 7.5, graveDist)) * 0.34;

  const slopeZ = -z * 0.012;

  // Outer rolling Polissya hills beyond r = 34m
  const radial = Math.hypot(x, z);
  const outerHills = smoothstep(32.0, 68.0, radial) * (2.6 + macro * 1.1);

  const padDist = Math.hypot((x - 0.0) * 0.9, (z + 1.0) * 0.85);
  const padBlend = 1 - smoothstep(3.2, 5.8, padDist);

  let y =
    macro * (1 - padBlend * 0.72) +
    medium * (1 - padBlend * 0.8) +
    micro +
    churchKnoll +
    graveTerrace +
    slopeZ +
    outerHills;

  const tf = trailFactorAt(x, z);
  y -= tf * 0.12;

  const sf = streamFactorAt(x, z);
  y -= sf * 0.96;

  return y;
}

export function createTerrainGroup(
  mats: PolissyaMaterialLibrary,
  mobileQuality: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Terrain_Polissya';

  const size = 148;
  const segs = mobileQuality ? 192 : 300;

  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color('#445e25');
  const cSunGrass = new THREE.Color('#657832');
  const cDarkMoss = new THREE.Color('#2c3e1b');
  const cForestLitter = new THREE.Color('#423322');
  const cTrailSand = new THREE.Color('#9c8462');
  const cTrailEdge = new THREE.Color('#695d40');
  const cStreamBed = new THREE.Color('#1d231a');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    const n1 = fbm2D(x * 0.18, z * 0.18, 3, 2.0, 0.5, 777);
    const n2 = fbm2D(x * 0.58, z * 0.58, 2, 2.0, 0.5, 888);
    const tf = trailFactorAt(x, z);
    const sf = streamFactorAt(x, z);
    const radial = Math.hypot(x * 0.9, z - 2.0);
    const forestShade = smoothstep(13.0, 32.0, radial);

    tmpColor.copy(cGrass).lerp(cSunGrass, smoothstep(0.32, 0.78, n1));
    tmpColor.lerp(cDarkMoss, smoothstep(0.45, 0.85, n2) * 0.48);

    // Pine needles & forest humus under outer pine/spruce canopy
    tmpColor.lerp(cForestLitter, forestShade * (0.42 + 0.34 * n1));

    // Subtle baked Ambient Occlusion around church foundation & grave mounds
    const churchDist = Math.hypot(x, z + 1.0);
    if (churchDist < 5.6) {
      const ao = 0.68 + 0.32 * smoothstep(3.0, 5.6, churchDist);
      tmpColor.multiplyScalar(ao);
    }

    if (tf > 0.01) {
      const edgeMix = smoothstep(0.05, 0.45, tf);
      const centerMix = smoothstep(0.42, 0.88, tf);
      tmpColor.lerp(cTrailEdge, edgeMix * 0.75);
      tmpColor.lerp(cTrailSand, centerMix * 0.92);
    }

    if (sf > 0.02) {
      tmpColor.lerp(cStreamBed, smoothstep(0.1, 0.7, sf));
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(geo, mats.terrainMat);
  terrainMesh.name = 'Ground_Heightfield';
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;
  group.add(terrainMesh);

  // Extended forest stream water plane
  const waterGeo = new THREE.PlaneGeometry(7.2, 48.0, 16, 40);
  waterGeo.rotateX(-Math.PI / 2);
  const wPos = waterGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < wPos.count; i++) {
    const wx = wPos.getX(i);
    const wz = wPos.getZ(i);
    wPos.setY(i, Math.sin(wx * 3.1 + wz * 1.4) * 0.015);
  }
  waterGeo.computeVertexNormals();
  const waterMesh = new THREE.Mesh(waterGeo, mats.streamWaterMat);
  waterMesh.name = 'Stream_Water';
  waterMesh.position.set(-6.0, -0.32, -37.0);
  waterMesh.rotation.y = 0.14;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  return group;
}
