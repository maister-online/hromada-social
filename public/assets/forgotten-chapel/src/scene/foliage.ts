import * as THREE from 'three';
import { createRng } from './noise';
import { groundHeightAt, streamFactorAt, trailFactorAt } from './terrain';
import type { PolissyaMaterialLibrary } from './textures';

function createDroopingBoughGeometry(width: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 2, 4);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, length / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const t = Math.max(0, z / length);
    const droop = -Math.pow(t, 1.45) * (length * 0.24) + Math.pow(t, 3) * (length * 0.06);
    const arch = -Math.abs(x) * 0.14;
    pos.setY(i, droop + arch);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCrossedGrassGeometry(): THREE.BufferGeometry {
  const p1 = new THREE.PlaneGeometry(0.48, 0.44, 1, 1);
  p1.translate(0, 0.2, 0);
  const p2 = p1.clone();
  p2.rotateY(Math.PI / 2.2);

  const pos1 = p1.attributes.position.array as Float32Array;
  const pos2 = p2.attributes.position.array as Float32Array;
  const norm1 = p1.attributes.normal.array as Float32Array;
  const norm2 = p2.attributes.normal.array as Float32Array;
  const uv1 = p1.attributes.uv.array as Float32Array;
  const uv2 = p2.attributes.uv.array as Float32Array;
  const idx1 = p1.index!.array;
  const idx2 = p2.index!.array;

  const merged = new THREE.BufferGeometry();
  const positions = new Float32Array(pos1.length + pos2.length);
  positions.set(pos1, 0);
  positions.set(pos2, pos1.length);

  const normals = new Float32Array(norm1.length + norm2.length);
  normals.set(norm1, 0);
  normals.set(norm2, norm1.length);

  const uvs = new Float32Array(uv1.length + uv2.length);
  uvs.set(uv1, 0);
  uvs.set(uv2, uv1.length);

  const vertOffset = pos1.length / 3;
  const indices = new Uint16Array(idx1.length + idx2.length);
  indices.set(idx1, 0);
  for (let i = 0; i < idx2.length; i++) {
    indices[idx1.length + i] = idx2[i] + vertOffset;
  }

  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));

  p1.dispose();
  p2.dispose();
  return merged;
}

function buildSpruceTree(
  x: number,
  z: number,
  height: number,
  baseRadius: number,
  mats: PolissyaMaterialLibrary,
  rng: () => number,
  options: { bareLowerRatio?: number; goldenCrown?: boolean; mobileQuality?: boolean } = {}
): THREE.Group {
  const tree = new THREE.Group();
  const y = groundHeightAt(x, z);
  tree.position.set(x, y, z);

  const bareLowerRatio = options.bareLowerRatio ?? 0.16;
  const mobile = options.mobileQuality ?? false;

  const trunkGeo = new THREE.CylinderGeometry(baseRadius * 0.14, baseRadius, height, mobile ? 7 : 9);
  const trunk = new THREE.Mesh(trunkGeo, mats.spruceBarkMat);
  trunk.position.y = height / 2 - 0.2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const rootGeo = new THREE.CylinderGeometry(baseRadius * 0.25, baseRadius * 0.55, baseRadius * 2.6, 5);
  for (let r = 0; r < 4; r++) {
    const angle = (r / 4) * Math.PI * 2 + rng() * 0.5;
    const root = new THREE.Mesh(rootGeo, mats.spruceBarkMat);
    root.position.set(Math.cos(angle) * baseRadius * 0.72, 0.15, Math.sin(angle) * baseRadius * 0.72);
    root.rotation.order = 'YXZ';
    root.rotation.y = -angle + Math.PI / 2;
    root.rotation.x = 0.95;
    root.castShadow = true;
    tree.add(root);
  }

  const tiers = mobile ? 7 : 10;
  const startY = height * bareLowerRatio;
  const crownSpan = height * (0.97 - bareLowerRatio);
  const boughMat = options.goldenCrown
    ? new THREE.MeshStandardMaterial({
        map: mats.spruceBoughMat.map,
        color: new THREE.Color('#b6ab6c'),
        alphaTest: 0.34,
        side: THREE.DoubleSide,
        roughness: 0.85,
      })
    : mats.spruceBoughMat;

  const branchGeo = new THREE.CylinderGeometry(0.025, 0.065, 1.0, 5);

  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1);
    const tierY = startY + frac * crownSpan;
    const maxRadius = (1 - Math.pow(frac, 0.82)) * (height * 0.21) + 0.55;
    const boughsInTier = Math.max(4, Math.round((mobile ? 5 : 6) - frac * 2.5));
    const boughGeo = createDroopingBoughGeometry(maxRadius * 0.98, maxRadius * 1.18);

    for (let b = 0; b < boughsInTier; b++) {
      const yaw = (b / boughsInTier) * Math.PI * 2 + t * 0.72 + (rng() - 0.5) * 0.35;

      if (frac < 0.75) {
        const woody = new THREE.Mesh(branchGeo, mats.spruceBarkMat);
        woody.scale.set(1, maxRadius * 0.75, 1);
        woody.position.set(
          Math.sin(yaw) * maxRadius * 0.3,
          tierY - 0.12,
          Math.cos(yaw) * maxRadius * 0.3
        );
        woody.rotation.order = 'YXZ';
        woody.rotation.y = yaw;
        woody.rotation.x = Math.PI / 2 + 0.25;
        tree.add(woody);
      }

      const bough = new THREE.Mesh(boughGeo, boughMat);
      bough.position.set(0, tierY, 0);
      bough.rotation.order = 'YXZ';
      bough.rotation.y = yaw;
      bough.rotation.x = 0.22 + (1 - frac) * 0.22 + (rng() - 0.5) * 0.12;
      bough.rotation.z = (rng() - 0.5) * 0.18;
      bough.castShadow = true;
      bough.receiveShadow = true;
      tree.add(bough);
    }
  }

  return tree;
}

// Authentic Polissya Scots Pine (Сосна звичайна) with warm flaky bark & layered upper needle crown
function buildScotsPineTree(
  x: number,
  z: number,
  height: number,
  baseRadius: number,
  mats: PolissyaMaterialLibrary,
  rng: () => number,
  options: { goldenCrown?: boolean; mobileQuality?: boolean } = {}
): THREE.Group {
  const pine = new THREE.Group();
  const y = groundHeightAt(x, z);
  pine.position.set(x, y, z);

  const mobile = options.mobileQuality ?? false;

  // Lower trunk + slightly angled upper trunk for natural Scots pine silhouette
  const lowerH = height * 0.58;
  const upperH = height * 0.44;
  const lowerTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.62, baseRadius, lowerH, mobile ? 7 : 9),
    mats.pineBarkMat
  );
  lowerTrunk.position.y = lowerH / 2 - 0.2;
  lowerTrunk.castShadow = true;
  lowerTrunk.receiveShadow = true;
  pine.add(lowerTrunk);

  const leanX = (rng() - 0.5) * 0.07;
  const leanZ = (rng() - 0.5) * 0.07;
  const upperTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.22, baseRadius * 0.62, upperH, mobile ? 7 : 9),
    mats.pineBarkMat
  );
  upperTrunk.position.set(Math.sin(leanX) * upperH * 0.4, lowerH + upperH * 0.45 - 0.2, Math.sin(leanZ) * upperH * 0.4);
  upperTrunk.rotation.set(leanZ, 0, -leanX);
  upperTrunk.castShadow = true;
  upperTrunk.receiveShadow = true;
  pine.add(upperTrunk);

  // Root flares
  const rootGeo = new THREE.CylinderGeometry(baseRadius * 0.24, baseRadius * 0.52, baseRadius * 2.5, 5);
  for (let r = 0; r < 4; r++) {
    const ang = (r / 4) * Math.PI * 2 + rng() * 0.5;
    const root = new THREE.Mesh(rootGeo, mats.pineBarkMat);
    root.position.set(Math.cos(ang) * baseRadius * 0.72, 0.14, Math.sin(ang) * baseRadius * 0.72);
    root.rotation.order = 'YXZ';
    root.rotation.y = -ang + Math.PI / 2;
    root.rotation.x = 0.98;
    root.castShadow = true;
    pine.add(root);
  }

  const pineCrownMat = options.goldenCrown
    ? new THREE.MeshStandardMaterial({
        map: mats.pineBoughMat.map,
        color: new THREE.Color('#b8ac6e'),
        alphaTest: 0.34,
        side: THREE.DoubleSide,
        roughness: 0.83,
      })
    : mats.pineBoughMat;

  // High gnarled pine limbs + volumetric needle fan clusters
  const limbCount = mobile ? 5 : 7;
  const clusterGeo = new THREE.PlaneGeometry(height * 0.22, height * 0.22);

  for (let l = 0; l < limbCount; l++) {
    const frac = l / (limbCount - 1);
    const limbY = height * (0.58 + frac * 0.34);
    const yaw = (l / limbCount) * Math.PI * 2.4 + rng() * 0.5;
    const limbLen = height * (0.22 - frac * 0.08);

    const limb = new THREE.Mesh(
      new THREE.CylinderGeometry(baseRadius * 0.14, baseRadius * 0.28, limbLen, 5),
      mats.pineBarkMat
    );
    const tipX = Math.sin(yaw) * limbLen * 0.72;
    const tipZ = Math.cos(yaw) * limbLen * 0.72;
    const tipY = limbY + limbLen * 0.25;
    limb.position.set(tipX * 0.5, limbY + limbLen * 0.12, tipZ * 0.5);
    limb.rotation.order = 'YXZ';
    limb.rotation.y = yaw;
    limb.rotation.x = Math.PI / 2 - 0.35;
    limb.castShadow = true;
    pine.add(limb);

    // 3 intersecting pine needle cards per branch tip for full 3D foliage depth
    for (let c = 0; c < 3; c++) {
      const card = new THREE.Mesh(clusterGeo, pineCrownMat);
      card.position.set(
        tipX + (rng() - 0.5) * 0.7,
        tipY + (rng() - 0.3) * 0.55,
        tipZ + (rng() - 0.5) * 0.7
      );
      card.rotation.set(
        Math.PI / 2 + (rng() - 0.5) * 0.75,
        yaw + (c * Math.PI) / 3,
        (rng() - 0.5) * 0.55
      );
      card.castShadow = true;
      card.receiveShadow = true;
      pine.add(card);
    }
  }

  // Broad umbrella pine crown cap at apex
  for (let c = 0; c < 4; c++) {
    const cap = new THREE.Mesh(clusterGeo, pineCrownMat);
    cap.position.set((rng() - 0.5) * 0.9, height * 0.94, (rng() - 0.5) * 0.9);
    cap.rotation.set(Math.PI / 2 + (rng() - 0.5) * 0.5, (c * Math.PI) / 4, 0);
    cap.castShadow = true;
    pine.add(cap);
  }

  return pine;
}

function buildDeciduousTree(
  x: number,
  z: number,
  height: number,
  mats: PolissyaMaterialLibrary,
  rng: () => number,
  warmTint: boolean,
  mobileQuality: boolean
): THREE.Group {
  const tree = new THREE.Group();
  const y = groundHeightAt(x, z);
  tree.position.set(x, y, z);

  const trunkR = height * 0.032;
  const trunkH = height * 0.48;

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.15, trunkH, 8),
    mats.deciduousBarkMat
  );
  trunk.position.y = trunkH / 2 - 0.2;
  trunk.rotation.z = (rng() - 0.5) * 0.08;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const rootGeo = new THREE.CylinderGeometry(trunkR * 0.25, trunkR * 0.6, trunkR * 3.0, 5);
  for (let r = 0; r < 4; r++) {
    const ang = (r / 4) * Math.PI * 2 + rng() * 0.4;
    const root = new THREE.Mesh(rootGeo, mats.deciduousBarkMat);
    root.position.set(Math.cos(ang) * trunkR * 0.9, 0.14, Math.sin(ang) * trunkR * 0.9);
    root.rotation.order = 'YXZ';
    root.rotation.y = -ang + Math.PI / 2;
    root.rotation.x = 1.0;
    tree.add(root);
  }

  const leafMat = warmTint
    ? new THREE.MeshStandardMaterial({
        map: mats.leafClusterMat.map,
        color: new THREE.Color('#aab468'),
        alphaTest: 0.34,
        side: THREE.DoubleSide,
        roughness: 0.76,
      })
    : mats.leafClusterMat;

  // Multi-angled volumetric leaf clusters for rich game-ready leaf detail
  const cardGeo = new THREE.PlaneGeometry(height * 0.35, height * 0.35);
  const limbCount = mobileQuality ? 4 : 5;
  for (let l = 0; l < limbCount; l++) {
    const yaw = (l / limbCount) * Math.PI * 2 + rng() * 0.6;
    const limbLen = height * 0.36;
    const limb = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.24, trunkR * 0.52, limbLen, 6),
      mats.deciduousBarkMat
    );
    const tipX = Math.sin(yaw) * limbLen * 0.58;
    const tipY = trunkH + limbLen * 0.65;
    const tipZ = Math.cos(yaw) * limbLen * 0.58;
    limb.position.set(tipX * 0.5, trunkH + limbLen * 0.32, tipZ * 0.5);
    limb.rotation.order = 'YXZ';
    limb.rotation.y = yaw;
    limb.rotation.x = 0.62;
    limb.castShadow = true;
    tree.add(limb);

    const clustersPerLimb = mobileQuality ? 3 : 4;
    for (let c = 0; c < clustersPerLimb; c++) {
      const cluster = new THREE.Mesh(cardGeo, leafMat);
      cluster.position.set(
        tipX + (rng() - 0.5) * height * 0.16,
        tipY + (rng() - 0.3) * height * 0.16,
        tipZ + (rng() - 0.5) * height * 0.16
      );
      cluster.rotation.set(
        (rng() - 0.5) * 1.1,
        yaw + (c * Math.PI) / clustersPerLimb,
        (rng() - 0.5) * 0.7
      );
      cluster.castShadow = true;
      cluster.receiveShadow = true;
      tree.add(cluster);
    }
  }

  for (let c = 0; c < 4; c++) {
    const topC = new THREE.Mesh(cardGeo, leafMat);
    topC.position.set((rng() - 0.5) * 1.0, height * 0.86, (rng() - 0.5) * 1.0);
    topC.rotation.set((rng() - 0.5) * 0.7, (c * Math.PI) / 4, 0);
    topC.castShadow = true;
    tree.add(topC);
  }

  return tree;
}

export function buildTreesGroups(
  mats: PolissyaMaterialLibrary,
  mobileQuality: boolean
): { conifers: THREE.Group; deciduous: THREE.Group } {
  const conifers = new THREE.Group();
  conifers.name = 'Trees_Conifers';
  const deciduous = new THREE.Group();
  deciduous.name = 'Trees_Deciduous';

  const rng = createRng(6061);

  // 1. Hero Spruces matching the original reference photograph
  const spruceSpecs: Array<{
    x: number;
    z: number;
    h: number;
    r: number;
    bare?: number;
    golden?: boolean;
  }> = [
    { x: 12.8, z: -9.5, h: 24.5, r: 0.48, bare: 0.18 },
    { x: 7.4, z: -14.5, h: 25.0, r: 0.5, bare: 0.2 },
    { x: 14.5, z: -1.5, h: 21.0, r: 0.42, bare: 0.22 },
    { x: 15.0, z: 4.5, h: 19.5, r: 0.38, bare: 0.16 },
    { x: 12.6, z: 9.8, h: 17.5, r: 0.35, bare: 0.14 },
    { x: -10.8, z: -6.2, h: 23.5, r: 0.46, bare: 0.18 },
    { x: -13.6, z: -1.8, h: 21.5, r: 0.42, bare: 0.16 },
    { x: -11.5, z: -12.5, h: 24.0, r: 0.48, bare: 0.22 },
    { x: -7.2, z: -15.0, h: 24.5, r: 0.46, bare: 0.24 },
    { x: -12.2, z: 8.6, h: 18.5, r: 0.38, bare: 0.12 },
    { x: -14.5, z: 13.5, h: 19.5, r: 0.4, bare: 0.14 },
    { x: -1.2, z: -16.8, h: 22.5, r: 0.44, bare: 0.2 },
    { x: -9.8, z: -20.5, h: 23.5, r: 0.46, bare: 0.22 },
    { x: 4.8, z: -20.5, h: 23.5, r: 0.45, bare: 0.22 },
    { x: -1.0, z: -24.5, h: 24.0, r: 0.46, bare: 0.24 },
    { x: -9.2, z: -27.5, h: 24.0, r: 0.48, bare: 0.24 },
    { x: 8.5, z: 19.5, h: 17.5, r: 0.36, bare: 0.12 },
    { x: -12.8, z: 21.0, h: 18.0, r: 0.36, bare: 0.14 },
  ];

  // 2. Abundant Scots Pines (Сосна звичайна) across clearing edges & expanded woods!
  const pineSpecs: Array<{ x: number; z: number; h: number; r: number; golden?: boolean }> = [
    // Iconic golden sunlit pine on upper-right of the church clearing
    { x: 9.2, z: -5.5, h: 23.0, r: 0.4, golden: true },
    { x: 14.2, z: 14.5, h: 19.5, r: 0.36, golden: true },
    { x: 11.8, z: 22.5, h: 20.5, r: 0.38 },
    { x: -9.2, z: 24.5, h: 18.5, r: 0.35 },
    { x: 11.2, z: -18.5, h: 22.5, r: 0.42 },
    { x: -14.5, z: -17.5, h: 21.5, r: 0.4 },
    // Extended Polissya pine forest ring (22–52m radius)
    { x: 19.5, z: -11.0, h: 21.0, r: 0.39, golden: true },
    { x: 23.0, z: -3.5, h: 22.5, r: 0.41 },
    { x: 22.0, z: 11.0, h: 20.0, r: 0.37 },
    { x: 18.5, z: 19.5, h: 21.5, r: 0.38, golden: true },
    { x: -20.0, z: -9.0, h: 22.0, r: 0.41 },
    { x: -21.5, z: 4.5, h: 20.5, r: 0.38 },
    { x: -19.5, z: 16.5, h: 21.0, r: 0.39 },
    { x: -16.0, z: 27.5, h: 19.5, r: 0.36 },
    { x: 8.0, z: 29.0, h: 20.0, r: 0.37, golden: true },
    { x: -8.5, z: 33.0, h: 21.0, r: 0.38 },
    { x: 15.5, z: -26.0, h: 23.0, r: 0.42 },
    { x: -17.5, z: -26.5, h: 22.0, r: 0.41 },
    { x: 4.0, z: -31.0, h: 23.5, r: 0.43, golden: true },
  ];

  // Procedural dense forest filling every open woodland gap (15m–58m) while keeping clearing, trails, stream, and 7 graves open
  const existingCoords: Array<[number, number]> = [
    ...spruceSpecs.map((s) => [s.x, s.z] as [number, number]),
    ...pineSpecs.map((p) => [p.x, p.z] as [number, number]),
  ];
  const decSpecs: Array<{ x: number; z: number; h: number; warm: boolean }> = [
    { x: -12.2, z: 3.2, h: 13.5, warm: false },
    { x: -14.8, z: 7.2, h: 14.5, warm: false },
    { x: -15.5, z: -6.5, h: 14.0, warm: true },
    { x: 2.8, z: -18.2, h: 16.5, warm: true },
    { x: 16.5, z: -7.0, h: 15.0, warm: true },
    { x: 12.2, z: 16.5, h: 13.0, warm: true },
    { x: -5.2, z: 23.8, h: 12.5, warm: false },
    { x: -23.0, z: 14.0, h: 14.5, warm: true },
    { x: 24.5, z: 4.5, h: 15.0, warm: false },
    { x: -13.0, z: -34.0, h: 15.5, warm: true },
    { x: 9.0, z: -29.0, h: 14.0, warm: false },
    { x: 18.0, z: 28.0, h: 13.5, warm: true },
  ];
  for (const d of decSpecs) {
    existingCoords.push([d.x, d.z]);
  }

  const fillAttempts = mobileQuality ? 110 : 210;
  for (let i = 0; i < fillAttempts; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 15.5 + Math.pow(rng(), 0.72) * 43.0;
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad;
    // Preserve trails, stream, church/graveyard clearing, camp, and hut
    if (trailFactorAt(tx, tz) > 0.2 || streamFactorAt(tx, tz) > 0.2) continue;
    if (Math.hypot(tx, tz + 1) < 13.5) continue;
    if (tx > -4.8 && tx < 5.6 && tz > -14.5 && tz < -4.5) continue;
    if (Math.hypot(tx - 8.5, tz - 3.5) < 6.5) continue;
    if (Math.hypot(tx + 6.4, tz - 17.2) < 5.2) continue;

    // Keep natural spacing between trunks
    let tooClose = false;
    for (const [ex, ez] of existingCoords) {
      if (Math.hypot(tx - ex, tz - ez) < 4.4) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    existingCoords.push([tx, tz]);

    const kindRoll = rng();
    if (kindRoll < 0.56) {
      pineSpecs.push({
        x: tx,
        z: tz,
        h: 17.5 + rng() * 8.5,
        r: 0.33 + rng() * 0.13,
        golden: rng() > 0.58,
      });
    } else if (kindRoll < 0.82) {
      spruceSpecs.push({
        x: tx,
        z: tz,
        h: 17.0 + rng() * 8.0,
        r: 0.34 + rng() * 0.13,
        bare: 0.15 + rng() * 0.12,
        golden: rng() > 0.76,
      });
    } else {
      decSpecs.push({
        x: tx,
        z: tz,
        h: 11.5 + rng() * 5.0,
        warm: rng() > 0.45,
      });
    }
  }

  spruceSpecs.forEach((spec, idx) => {
    const t = buildSpruceTree(spec.x, spec.z, spec.h, spec.r, mats, rng, {
      bareLowerRatio: spec.bare,
      goldenCrown: spec.golden,
      mobileQuality,
    });
    t.name = `Spruce_${idx + 1}`;
    conifers.add(t);
  });

  pineSpecs.forEach((spec, idx) => {
    const p = buildScotsPineTree(spec.x, spec.z, spec.h, spec.r, mats, rng, {
      goldenCrown: spec.golden,
      mobileQuality,
    });
    p.name = `Pine_${idx + 1}`;
    conifers.add(p);
  });

  decSpecs.forEach((spec, idx) => {
    const dt = buildDeciduousTree(spec.x, spec.z, spec.h, mats, rng, spec.warm, mobileQuality);
    dt.name = `Deciduous_${idx + 1}`;
    deciduous.add(dt);
  });

  return { conifers, deciduous };
}

export function buildInstancedFoliageGroup(
  mats: PolissyaMaterialLibrary,
  mobileQuality: boolean
): { group: THREE.Group; motes: THREE.Points } {
  const group = new THREE.Group();
  group.name = 'Foliage_Instanced';
  const rng = createRng(9901);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // 1. Lush, vibrant Polissya grass tufts across expanded zone (-46m..+46m)
  const grassCount = mobileQuality ? 3400 : 7600;
  const grassGeo = createCrossedGrassGeometry();
  const grassMesh = new THREE.InstancedMesh(grassGeo, mats.grassBladeMat, grassCount);
  grassMesh.name = 'Instanced_Grass';
  grassMesh.receiveShadow = true;

  let placedGrass = 0;
  let attempts = 0;
  while (placedGrass < grassCount && attempts < grassCount * 6) {
    attempts++;
    const x = (rng() - 0.5) * 92;
    const z = (rng() - 0.5) * 94 + 1;
    if (trailFactorAt(x, z) > 0.28) continue;
    if (streamFactorAt(x, z) > 0.2) continue;
    if (Math.hypot(x, z + 1.0) < 4.1) continue;
    if (Math.hypot(x + 6.4, z - 17.2) < 1.7) continue;

    const y = groundHeightAt(x, z);
    dummy.position.set(x, y - 0.02, z);
    dummy.rotation.set((rng() - 0.5) * 0.22, rng() * Math.PI * 2, (rng() - 0.5) * 0.22);
    const sc = 0.82 + rng() * 0.85;
    dummy.scale.set(sc, sc * (0.85 + rng() * 0.55), sc);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(placedGrass, dummy.matrix);

    const shade = 0.78 + rng() * 0.36;
    const warmVar = rng();
    color.setRGB(
      (0.86 + warmVar * 0.14) * shade,
      (0.94 + warmVar * 0.06) * shade,
      (0.76 - warmVar * 0.06) * shade
    );
    grassMesh.setColorAt(placedGrass, color);
    placedGrass++;
  }
  grassMesh.count = placedGrass;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  group.add(grassMesh);

  // 2. Forest ferns (clustered around hut, 7 graves, fallen trees, boulders, pine woods)
  const fernCount = mobileQuality ? 400 : 900;
  const fernGeo = new THREE.PlaneGeometry(0.98, 1.04);
  fernGeo.translate(0, 0.44, 0);
  const fernMesh = new THREE.InstancedMesh(fernGeo, mats.fernMat, fernCount);
  fernMesh.name = 'Instanced_Ferns';
  fernMesh.castShadow = true;
  fernMesh.receiveShadow = true;

  let placedFerns = 0;
  for (let i = 0; i < fernCount; i++) {
    const clusterRoll = rng();
    let fx: number, fz: number;
    if (clusterRoll < 0.14) {
      fx = -6.4 + (rng() - 0.5) * 7.0;
      fz = 17.2 + (rng() - 0.5) * 7.0;
    } else if (clusterRoll < 0.26) {
      fx = 0.4 + (rng() - 0.5) * 9.5;
      fz = -9.6 + (rng() - 0.5) * 7.5;
    } else {
      const ang = rng() * Math.PI * 2;
      const rad = 7.5 + rng() * 38.0;
      fx = Math.cos(ang) * rad;
      fz = Math.sin(ang) * rad;
    }
    if (trailFactorAt(fx, fz) > 0.34 || Math.hypot(fx, fz + 1) < 4.4) continue;

    const fy = groundHeightAt(fx, fz);
    dummy.position.set(fx, fy - 0.03, fz);
    dummy.rotation.set(0.36 + rng() * 0.36, rng() * Math.PI * 2, 0);
    const sc = 0.8 + rng() * 0.78;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    fernMesh.setMatrixAt(placedFerns, dummy.matrix);

    const tint = 0.78 + rng() * 0.34;
    color.setRGB(tint * 0.9, tint * 0.96, tint * 0.8);
    fernMesh.setColorAt(placedFerns, color);
    placedFerns++;
  }
  fernMesh.count = placedFerns;
  fernMesh.instanceMatrix.needsUpdate = true;
  if (fernMesh.instanceColor) fernMesh.instanceColor.needsUpdate = true;
  fernMesh.computeBoundingSphere();
  group.add(fernMesh);

  // 3. Detailed Undergrowth Bushes & Shrubs
  const bushCount = mobileQuality ? 240 : 520;
  const bushGeo = createCrossedGrassGeometry();
  bushGeo.scale(2.7, 2.35, 2.7);
  const bushMesh = new THREE.InstancedMesh(bushGeo, mats.leafClusterMat, bushCount);
  bushMesh.name = 'Instanced_Bushes';
  bushMesh.castShadow = true;
  bushMesh.receiveShadow = true;

  let placedBushes = 0;
  for (let i = 0; i < bushCount; i++) {
    const r = rng();
    let bx: number, bz: number;
    if (r < 0.14) {
      const ang = rng() * Math.PI * 2;
      bx = Math.cos(ang) * (4.3 + rng() * 2.0);
      bz = -1.0 + Math.sin(ang) * (4.3 + rng() * 2.0);
    } else if (r < 0.3) {
      bx = -5.5 + (rng() - 0.5) * 10.0;
      bz = 12.5 + (rng() - 0.5) * 10.5;
    } else {
      const ang = rng() * Math.PI * 2;
      const rad = 8.5 + rng() * 39.0;
      bx = Math.cos(ang) * rad;
      bz = Math.sin(ang) * rad;
    }
    if (trailFactorAt(bx, bz) > 0.25 || Math.hypot(bx, bz + 1) < 3.9) continue;

    const by = groundHeightAt(bx, bz);
    dummy.position.set(bx, by - 0.05, bz);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const sc = 0.8 + rng() * 0.9;
    dummy.scale.set(sc, sc * (0.82 + rng() * 0.48), sc);
    dummy.updateMatrix();
    bushMesh.setMatrixAt(placedBushes, dummy.matrix);

    const s = 0.78 + rng() * 0.34;
    color.setRGB(s * 0.92, s * 0.98, s * 0.82);
    bushMesh.setColorAt(placedBushes, color);
    placedBushes++;
  }
  bushMesh.count = placedBushes;
  bushMesh.instanceMatrix.needsUpdate = true;
  if (bushMesh.instanceColor) bushMesh.instanceColor.needsUpdate = true;
  bushMesh.computeBoundingSphere();
  group.add(bushMesh);

  // 4. Scattered Fallen Leaves & Forest Floor Litter (Опале листя)
  const litterCount = mobileQuality ? 650 : 1500;
  const litterGeo = new THREE.PlaneGeometry(0.95, 0.95);
  litterGeo.rotateX(-Math.PI / 2);
  const litterMesh = new THREE.InstancedMesh(litterGeo, mats.leafLitterMat, litterCount);
  litterMesh.name = 'Instanced_FallenLeaves';
  litterMesh.receiveShadow = true;

  let placedLitter = 0;
  for (let i = 0; i < litterCount; i++) {
    const lx = (rng() - 0.5) * 84;
    const lz = (rng() - 0.5) * 86 + 1;
    if (streamFactorAt(lx, lz) > 0.22 || Math.hypot(lx, lz + 1) < 4.0) continue;

    const ly = groundHeightAt(lx, lz);
    dummy.position.set(lx, ly + 0.02, lz);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const sc = 0.65 + rng() * 0.95;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    litterMesh.setMatrixAt(placedLitter, dummy.matrix);
    const tint = 0.8 + rng() * 0.35;
    color.setRGB(tint * 1.05, tint * 0.96, tint * 0.85);
    litterMesh.setColorAt(placedLitter, color);
    placedLitter++;
  }
  litterMesh.count = placedLitter;
  litterMesh.instanceMatrix.needsUpdate = true;
  if (litterMesh.instanceColor) litterMesh.instanceColor.needsUpdate = true;
  litterMesh.computeBoundingSphere();
  group.add(litterMesh);

  // 5. Vibrant Meadow Wildflowers (daisies, goldenrod, cornflowers, woodland poppies)
  const flowerCount = mobileQuality ? 320 : 720;
  const flowerGeo = new THREE.OctahedronGeometry(0.068, 0);
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, mats.wildflowerMat, flowerCount);
  flowerMesh.name = 'Instanced_Wildflowers';

  const palette = [
    new THREE.Color('#ece5d3'),
    new THREE.Color('#d2b552'),
    new THREE.Color('#b686c2'),
    new THREE.Color('#6589bf'),
    new THREE.Color('#c46d52'),
  ];
  let placedFlowers = 0;
  for (let i = 0; i < flowerCount; i++) {
    const fx = (rng() - 0.5) * 72;
    const fz = (rng() - 0.5) * 76 + 1;
    const tf = trailFactorAt(fx, fz);
    if (tf > 0.52 || streamFactorAt(fx, fz) > 0.25 || Math.hypot(fx, fz + 1) < 4.2) continue;

    const fy = groundHeightAt(fx, fz);
    dummy.position.set(fx, fy + 0.14 + rng() * 0.1, fz);
    dummy.rotation.set(rng() * 2, rng() * 2, rng() * 2);
    dummy.scale.setScalar(0.82 + rng() * 0.78);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(placedFlowers, dummy.matrix);
    flowerMesh.setColorAt(placedFlowers, palette[Math.floor(rng() * palette.length)]);
    placedFlowers++;
  }
  flowerMesh.count = placedFlowers;
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  flowerMesh.computeBoundingSphere();
  group.add(flowerMesh);

  // 6. Drifting sunlit forest pollen motes
  const moteCount = mobileQuality ? 160 : 320;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rng() - 0.5) * 62;
    motePos[i * 3 + 1] = 0.8 + rng() * 13;
    motePos[i * 3 + 2] = (rng() - 0.5) * 64;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: mats.moteTexture,
    size: 0.26,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.name = 'Atmosphere_SunMotes';

  return { group, motes };
}
