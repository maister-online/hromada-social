import * as THREE from 'three';
import { createRng } from './noise';
import { groundHeightAt } from './terrain';
import type { PolissyaMaterialLibrary } from './textures';

function buildBarrel(mats: PolissyaMaterialLibrary): THREE.Group {
  const barrel = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.29, 0.22),
    new THREE.Vector2(0.31, 0.42),
    new THREE.Vector2(0.29, 0.62),
    new THREE.Vector2(0.24, 0.84),
    new THREE.Vector2(0.0, 0.84),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 16), mats.weatheredWoodMat);
  body.castShadow = true;
  body.receiveShadow = true;
  barrel.add(body);

  // Recessed top lid plank disk + oak chime lip
  const topLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.215, 0.025, 14),
    mats.sunlitWoodMat
  );
  topLid.position.y = 0.815;
  barrel.add(topLid);

  // Four riveted iron hoops (matching coopered oak casks)
  const hoopSpecs: Array<[number, number]> = [
    [0.09, 0.256],
    [0.25, 0.292],
    [0.59, 0.292],
    [0.75, 0.256],
  ];
  for (const [hy, hr] of hoopSpecs) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(hr, 0.013, 6, 18),
      mats.rustIronMat
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    barrel.add(hoop);
  }

  // Wooden bung cork plug on barrel belly
  const bung = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.026, 0.04, 8),
    mats.sunlitWoodMat
  );
  bung.rotation.z = Math.PI / 2;
  bung.position.set(0.305, 0.42, 0);
  barrel.add(bung);

  return barrel;
}

function buildCrate(mats: PolissyaMaterialLibrary, scale = 1): THREE.Group {
  const crate = new THREE.Group();
  const s = 0.62 * scale;
  const h = s * 0.82;
  const box = new THREE.Mesh(new THREE.BoxGeometry(s, h, s), mats.sunlitWoodMat);
  box.position.y = h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  crate.add(box);

  // Top & bottom frame battens
  const frameGeo = new THREE.BoxGeometry(s * 1.05, 0.065 * scale, s * 1.05);
  for (const fy of [0.045 * scale, h - 0.045 * scale]) {
    const rim = new THREE.Mesh(frameGeo, mats.weatheredWoodMat);
    rim.position.y = fy;
    crate.add(rim);
  }

  // Corner vertical battens + iron corner brackets
  const cornerPostGeo = new THREE.BoxGeometry(0.06 * scale, h * 0.96, 0.06 * scale);
  const bracketGeo = new THREE.BoxGeometry(0.072 * scale, 0.06 * scale, 0.072 * scale);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cp = new THREE.Mesh(cornerPostGeo, mats.weatheredWoodMat);
      cp.position.set(sx * (s * 0.48), h / 2, sz * (s * 0.48));
      crate.add(cp);

      const br = new THREE.Mesh(bracketGeo, mats.rustIronMat);
      br.position.set(sx * (s * 0.49), h - 0.04 * scale, sz * (s * 0.49));
      crate.add(br);
    }
  }

  // Diagonal Z-brace slats on front & back faces
  const diagLen = Math.hypot(s * 0.84, h * 0.78);
  const diagAngle = Math.atan2(h * 0.78, s * 0.84);
  const diagGeo = new THREE.BoxGeometry(diagLen, 0.055 * scale, 0.03 * scale);
  for (const sz of [-s * 0.505, s * 0.505]) {
    const brace = new THREE.Mesh(diagGeo, mats.weatheredWoodMat);
    brace.position.set(0, h / 2, sz);
    brace.rotation.z = diagAngle;
    crate.add(brace);
  }

  return crate;
}

function buildSpokedWheel(mats: PolissyaMaterialLibrary, radius: number): THREE.Group {
  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.042, 8, 22),
    mats.weatheredWoodMat
  );
  rim.rotation.y = Math.PI / 2;
  rim.castShadow = true;
  wheel.add(rim);

  // Forged iron outer tire rim band
  const ironTire = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.038, 0.013, 6, 22),
    mats.rustIronMat
  );
  ironTire.rotation.y = Math.PI / 2;
  wheel.add(ironTire);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.088, 0.17, 12),
    mats.weatheredWoodMat
  );
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);

  const hubBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.094, 0.094, 0.04, 12),
    mats.rustIronMat
  );
  hubBand.rotation.z = Math.PI / 2;
  hubBand.position.x = 0.06;
  wheel.add(hubBand);

  // 10 radiating wooden spokes
  const spokeGeo = new THREE.CylinderGeometry(0.016, 0.022, radius * 1.92, 6);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, mats.sunlitWoodMat);
    spoke.rotation.x = (i * Math.PI) / 5;
    spoke.castShadow = true;
    wheel.add(spoke);
  }
  return wheel;
}

export function buildCartAndBarrelsGroup(mats: PolissyaMaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Props_Cart_Barrels';

  // Wooden farm cart on the right side of the church clearing
  const cx = 8.6;
  const cz = 2.0;
  const cy = groundHeightAt(cx, cz);
  const cart = new THREE.Group();
  cart.name = 'Wooden_Cart';
  cart.position.set(cx, cy, cz);
  cart.rotation.y = -0.65;

  // Bed + flared side ladder-rails (полудрабки) + seat board
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.09, 2.05), mats.weatheredWoodMat);
  bed.position.y = 0.56;
  bed.rotation.x = 0.08;
  bed.castShadow = true;
  bed.receiveShadow = true;
  cart.add(bed);

  for (const sx of [-0.56, 0.56]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 2.02), mats.weatheredWoodMat);
    side.position.set(sx, 0.78, 0);
    side.rotation.z = sx < 0 ? 0.14 : -0.14;
    side.rotation.x = 0.08;
    side.castShadow = true;
    cart.add(side);

    // Top side rail + 4 vertical side stakes (люшні)
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.04), mats.sunlitWoodMat);
    topRail.position.set(sx * 1.07, 1.03, 0);
    topRail.rotation.x = 0.08;
    topRail.castShadow = true;
    cart.add(topRail);

    for (const sz of [-0.82, -0.28, 0.28, 0.82]) {
      const stake = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.045), mats.sunlitWoodMat);
      stake.position.set(sx * 1.04, 0.82 - sz * 0.08, sz);
      stake.rotation.z = sx < 0 ? 0.14 : -0.14;
      cart.add(stake);
    }
  }
  const backBoard = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.38, 0.07), mats.weatheredWoodMat);
  backBoard.position.set(0, 0.85, -0.98);
  backBoard.rotation.x = 0.08;
  cart.add(backBoard);

  const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.055, 0.24), mats.sunlitWoodMat);
  seatPlank.position.set(0, 0.96, 0.68);
  seatPlank.castShadow = true;
  cart.add(seatPlank);

  // Cart cargo: tied burlap grain sack, coiled hemp rope, and iron-hooped wooden bucket
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.ropeBurlapMat);
  sack.scale.set(1.0, 0.72, 1.38);
  sack.position.set(-0.18, 0.78, -0.35);
  sack.rotation.y = 0.24;
  sack.castShadow = true;
  cart.add(sack);

  const ropeCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.036, 7, 16),
    mats.ropeBurlapMat
  );
  ropeCoil.rotation.x = Math.PI / 2 + 0.08;
  ropeCoil.position.set(0.24, 0.65, 0.18);
  cart.add(ropeCoil);

  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.11, 0.25, 10),
    mats.weatheredWoodMat
  );
  bucket.position.set(0.22, 0.75, -0.58);
  bucket.castShadow = true;
  const bucketRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.138, 0.01, 6, 12),
    mats.rustIronMat
  );
  bucketRim.rotation.x = Math.PI / 2;
  bucketRim.position.set(0.22, 0.85, -0.58);
  cart.add(bucket, bucketRim);

  // Axle + linchpins + 2 wheels
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.62, 8), mats.rustIronMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 0.48, -0.1);
  cart.add(axle);

  for (const wx of [-0.72, 0.72]) {
    const w = buildSpokedWheel(mats, 0.48);
    w.position.set(wx, 0.48, -0.1);
    cart.add(w);

    const linchpin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.025), mats.ironMetalMat);
    linchpin.position.set(wx + (wx > 0 ? 0.11 : -0.11), 0.48, -0.1);
    cart.add(linchpin);
  }

  // Resting shafts (голоблі) with forged hitch rings pointing onto clearing grass
  for (const sx of [-0.42, 0.42]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.55, 6), mats.sunlitWoodMat);
    shaft.rotation.x = Math.PI / 2 + 0.3;
    shaft.position.set(sx, 0.28, 1.48);
    shaft.castShadow = true;
    cart.add(shaft);

    const hitchRing = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 10), mats.rustIronMat);
    hitchRing.position.set(sx, 0.08, 2.18);
    cart.add(hitchRing);
  }
  group.add(cart);

  // Barrels clustered near the cart & church corner
  const barrelPositions: Array<{ x: number; z: number; tipped?: boolean; ry?: number }> = [
    { x: 6.7, z: 2.3 },
    { x: 6.8, z: 3.7, tipped: true, ry: 0.8 },
    { x: 9.7, z: 3.6 },
    { x: 10.6, z: 2.8 },
  ];
  for (const bp of barrelPositions) {
    const b = buildBarrel(mats);
    const by = groundHeightAt(bp.x, bp.z);
    if (bp.tipped) {
      b.position.set(bp.x, by + 0.28, bp.z);
      b.rotation.set(Math.PI / 2, bp.ry ?? 0, 0);
    } else {
      b.position.set(bp.x, by, bp.z);
    }
    group.add(b);
  }

  // Crates near cart & behind lower-left fence
  const cratePositions: Array<{ x: number; z: number; ry: number; s: number }> = [
    { x: 10.4, z: 3.9, ry: 0.35, s: 1.0 },
    { x: 11.1, z: 3.3, ry: -0.25, s: 0.85 },
    { x: -4.9, z: 9.2, ry: 0.5, s: 0.95 },
    { x: -5.6, z: 9.7, ry: 0.2, s: 0.85 },
  ];
  for (const cp of cratePositions) {
    const c = buildCrate(mats, cp.s);
    c.position.set(cp.x, groundHeightAt(cp.x, cp.z), cp.z);
    c.rotation.y = cp.ry;
    group.add(c);
  }

  return group;
}

function buildSingleCampfire(
  x: number,
  z: number,
  mats: PolissyaMaterialLibrary,
  seed: number,
  withKettleAndBench: boolean
): THREE.Group {
  const rng = createRng(seed);
  const fire = new THREE.Group();
  const y = groundHeightAt(x, z);
  fire.position.set(x, y, z);

  // Ash & ember bed
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.08, 12), mats.ashEmberMat);
  ash.position.y = 0.03;
  ash.receiveShadow = true;
  fire.add(ash);

  // Ring of 12 river stones
  const stoneGeo = new THREE.DodecahedronGeometry(0.18, 0);
  const count = 12;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.2;
    const rad = 0.66 + (rng() - 0.5) * 0.08;
    const stone = new THREE.Mesh(stoneGeo, mats.stoneRockMat);
    stone.position.set(Math.cos(angle) * rad, 0.09, Math.sin(angle) * rad);
    stone.scale.set(0.85 + rng() * 0.5, 0.55 + rng() * 0.35, 0.85 + rng() * 0.5);
    stone.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    stone.castShadow = true;
    stone.receiveShadow = true;
    fire.add(stone);
  }

  // Crossed charred firewood logs
  const logGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.92, 6);
  for (let i = 0; i < 5; i++) {
    const log = new THREE.Mesh(logGeo, mats.darkWoodMat);
    const ang = (i / 5) * Math.PI + (rng() - 0.5) * 0.3;
    log.position.set(Math.cos(ang) * 0.08, 0.14 + i * 0.015, Math.sin(ang) * 0.08);
    log.rotation.set(Math.PI / 2 - 0.24, ang, 0);
    log.castShadow = true;
    fire.add(log);
  }

  // Forked wooden stakes (рогачі) & crossbar
  const stakeGeo = new THREE.CylinderGeometry(0.025, 0.035, 1.05, 6);
  for (const sx of [-0.78, 0.78]) {
    const stake = new THREE.Mesh(stakeGeo, mats.weatheredWoodMat);
    stake.position.set(sx, 0.48, 0);
    stake.rotation.z = sx < 0 ? -0.1 : 0.1;
    stake.castShadow = true;
    fire.add(stake);
  }
  const crossbar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.026, 1.62, 6),
    mats.sunlitWoodMat
  );
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.y = 0.92;
  crossbar.castShadow = true;
  fire.add(crossbar);

  if (withKettleAndBench) {
    // Soot-blackened cast-iron kettle (казанок) hanging from iron hook
    const hook = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6),
      mats.ironMetalMat
    );
    hook.position.set(0, 0.79, 0);
    const pot = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      mats.ironMetalMat
    );
    pot.scale.set(1.0, 0.86, 1.0);
    pot.position.set(0, 0.54, 0);
    pot.castShadow = true;
    const potRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.014, 6, 14),
      mats.ironMetalMat
    );
    potRim.rotation.x = Math.PI / 2;
    potRim.position.set(0, 0.66, 0);
    const bail = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.008, 6, 12, Math.PI),
      mats.rustIronMat
    );
    bail.position.set(0, 0.66, 0);
    fire.add(hook, pot, potRim, bail);

    // Hewn wooden log bench resting on two notched chocks beside the campfire
    const benchGroup = new THREE.Group();
    benchGroup.position.set(0.15, 0.0, 1.48);
    benchGroup.rotation.y = -0.22;
    const seatLog = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.16, 1.65, 8),
      mats.weatheredWoodMat
    );
    seatLog.rotation.z = Math.PI / 2;
    seatLog.position.y = 0.34;
    seatLog.castShadow = true;
    seatLog.receiveShadow = true;
    benchGroup.add(seatLog);
    for (const bx of [-0.58, 0.58]) {
      const chock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.12, 0.36, 7),
        mats.spruceBarkMat
      );
      chock.rotation.x = Math.PI / 2;
      chock.position.set(bx, 0.13, 0);
      chock.castShadow = true;
      benchGroup.add(chock);
    }
    fire.add(benchGroup);
  }

  return fire;
}

export function buildCampfiresGroup(mats: PolissyaMaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Props_Campfires';

  // Campfire 1: Right clearing below cart/barrels (with kettle & log bench)
  const fire1 = buildSingleCampfire(8.3, 5.4, mats, 1011, true);
  fire1.name = 'Campfire_UpperRight';
  group.add(fire1);

  // Campfire 2: Lower clearing near trail fork
  const fire2 = buildSingleCampfire(2.3, 16.8, mats, 2022, false);
  fire2.name = 'Campfire_LowerClearing';
  group.add(fire2);

  return group;
}

function buildFenceSegment(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  postsCount: number,
  mats: PolissyaMaterialLibrary,
  seed: number
): THREE.Group {
  const rng = createRng(seed);
  const seg = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.06, 0.075, 1.15, 7);
  const capGeo = new THREE.ConeGeometry(0.064, 0.08, 7);

  const postCoords: THREE.Vector3[] = [];
  for (let i = 0; i < postsCount; i++) {
    const t = postsCount === 1 ? 0 : i / (postsCount - 1);
    const px = THREE.MathUtils.lerp(x1, x2, t) + (rng() - 0.5) * 0.08;
    const pz = THREE.MathUtils.lerp(z1, z2, t) + (rng() - 0.5) * 0.08;
    const py = groundHeightAt(px, pz);
    postCoords.push(new THREE.Vector3(px, py, pz));

    const postGrp = new THREE.Group();
    postGrp.position.set(px, py + 0.45, pz);
    postGrp.rotation.set((rng() - 0.5) * 0.16, rng() * Math.PI, (rng() - 0.5) * 0.16);

    const post = new THREE.Mesh(postGeo, mats.weatheredWoodMat);
    post.castShadow = true;
    post.receiveShadow = true;
    const cap = new THREE.Mesh(capGeo, mats.stumpTopMat);
    cap.position.y = 0.61;
    postGrp.add(post, cap);
    seg.add(postGrp);
  }

  // Horizontal split rails between posts with iron tie bands
  for (let i = 0; i < postCoords.length - 1; i++) {
    const a = postCoords[i];
    const b = postCoords[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);

    for (const railH of [0.35, 0.72]) {
      if (rng() < 0.16) continue; // broken missing rail
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.09, len + 0.08),
        mats.sunlitWoodMat
      );
      const midY = (a.y + b.y) / 2 + railH;
      rail.position.set((a.x + b.x) / 2, midY, (a.z + b.z) / 2);
      rail.rotation.y = yaw;
      rail.rotation.x = Math.atan2(b.y - a.y, len) + (rng() - 0.5) * 0.06;
      rail.castShadow = true;
      seg.add(rail);
    }
  }

  return seg;
}

export function buildFencesGroup(mats: PolissyaMaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Props_Fences';

  group.add(buildFenceSegment(-6.8, 9.5, -2.5, 11.4, 5, mats, 3101));
  group.add(buildFenceSegment(-1.9, 11.6, -1.2, 13.2, 3, mats, 3102));
  group.add(buildFenceSegment(7.5, 8.2, 10.6, 6.9, 4, mats, 3103));
  group.add(buildFenceSegment(4.6, -3.5, 7.6, -0.4, 4, mats, 3104));
  group.add(buildFenceSegment(4.3, 12.6, 4.7, 14.8, 3, mats, 3105));

  return group;
}

export function buildLogsAndRocksGroup(mats: PolissyaMaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Props_Logs_Rocks';
  const rng = createRng(4411);

  const fallenTrees: Array<{
    x: number;
    z: number;
    len: number;
    r: number;
    ry: number;
    pine?: boolean;
    uprooted?: boolean;
  }> = [
    { x: 4.5, z: 21.4, len: 4.9, r: 0.36, ry: 0.62, uprooted: true },
    { x: -6.4, z: 13.8, len: 3.6, r: 0.32, ry: -0.95, uprooted: false },
    { x: -11.2, z: -2.0, len: 4.4, r: 0.34, ry: 0.45, uprooted: true },
    { x: 1.2, z: 18.8, len: 2.1, r: 0.13, ry: -0.4, uprooted: false },
    { x: 14.2, z: 9.2, len: 5.8, r: 0.34, ry: -0.78, pine: true, uprooted: true },
    { x: -14.8, z: 9.8, len: 6.2, r: 0.35, ry: 1.15, uprooted: true },
    { x: 11.4, z: -14.2, len: 5.6, r: 0.33, ry: 0.52, pine: true, uprooted: true },
    { x: -12.8, z: -16.8, len: 6.0, r: 0.36, ry: -0.64, uprooted: true },
    { x: -7.2, z: -26.4, len: 5.4, r: 0.31, ry: 1.38, uprooted: true },
    { x: 5.4, z: -25.0, len: 5.9, r: 0.33, ry: -1.12, pine: true, uprooted: true },
    { x: 17.5, z: -3.2, len: 6.4, r: 0.37, ry: 0.25, pine: true, uprooted: true },
    { x: -17.5, z: 21.5, len: 5.2, r: 0.32, ry: 0.85, uprooted: true },
    { x: 9.6, z: 25.4, len: 5.6, r: 0.34, ry: -0.48, pine: true, uprooted: true },
    { x: -7.8, z: 29.8, len: 6.1, r: 0.35, ry: 0.92, pine: true, uprooted: true },
  ];

  const mossGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const fungusGeo = new THREE.CylinderGeometry(0.11, 0.04, 0.035, 8, 1, false, 0, Math.PI);
  for (const fl of fallenTrees) {
    const logGrp = new THREE.Group();
    const ly = groundHeightAt(fl.x, fl.z);
    logGrp.position.set(fl.x, ly + fl.r * 0.62, fl.z);
    logGrp.rotation.y = fl.ry;
    const barkMat = fl.pine ? mats.pineBarkMat : mats.spruceBarkMat;

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(fl.r * 0.72, fl.r, fl.len, 10),
      barkMat
    );
    trunk.rotation.x = Math.PI / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    logGrp.add(trunk);

    // Pale exposed splintered heartwood spikes at broken tip (+len/2)
    for (let sp = 0; sp < 4; sp++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(fl.r * 0.28, fl.r * 1.15, 5),
        mats.stumpTopMat
      );
      spike.rotation.x = Math.PI / 2 + (rng() - 0.5) * 0.22;
      spike.position.set(
        (rng() - 0.5) * fl.r * 0.5,
        (rng() - 0.5) * fl.r * 0.5,
        fl.len * 0.5 + fl.r * 0.32
      );
      logGrp.add(spike);
    }

    // Uprooted gnarled root flare at base (-len/2)
    if (fl.uprooted) {
      const rootCount = 5;
      for (let r = 0; r < rootCount; r++) {
        const ang = (r / rootCount) * Math.PI * 2 + rng() * 0.4;
        const rLen = fl.r * (2.4 + rng() * 1.4);
        const root = new THREE.Mesh(
          new THREE.CylinderGeometry(fl.r * 0.12, fl.r * 0.36, rLen, 5),
          barkMat
        );
        root.position.set(
          Math.cos(ang) * fl.r * 0.78,
          Math.sin(ang) * fl.r * 0.65,
          -fl.len * 0.48 - rLen * 0.22
        );
        root.rotation.set(Math.sin(ang) * 0.75 + 0.35, 0, -Math.cos(ang) * 0.75);
        root.castShadow = true;
        logGrp.add(root);
      }
    }

    // Broken side branch stubs along fallen trunk
    const stubCount = fl.len > 4.2 ? 4 : 2;
    for (let b = 0; b < stubCount; b++) {
      const bz = -fl.len * 0.1 + (b / stubCount) * (fl.len * 0.56);
      const sideAng = (b % 2 === 0 ? 1 : -1) * (0.7 + rng() * 0.5);
      const stubLen = fl.r * (2.0 + rng() * 2.2);
      const stub = new THREE.Mesh(
        new THREE.CylinderGeometry(fl.r * 0.1, fl.r * 0.24, stubLen, 5),
        barkMat
      );
      stub.position.set(Math.sin(sideAng) * stubLen * 0.4, fl.r * 0.45, bz);
      stub.rotation.set(0.35, sideAng * 0.5, -sideAng);
      stub.castShadow = true;
      logGrp.add(stub);
    }

    // Bracket / shelf fungi (трутовики) clinging to damp bark side
    const fungiCount = fl.len > 4.0 ? 4 : 2;
    for (let f = 0; f < fungiCount; f++) {
      const fSide = f % 2 === 0 ? 1 : -1;
      const shelf = new THREE.Mesh(fungusGeo, mats.fungusMat);
      shelf.position.set(fSide * fl.r * 0.84, (rng() - 0.2) * fl.r * 0.35, (rng() - 0.5) * fl.len * 0.65);
      shelf.rotation.y = fSide > 0 ? Math.PI / 2 : -Math.PI / 2;
      shelf.scale.setScalar(0.8 + rng() * 0.7);
      logGrp.add(shelf);
    }

    // Moss patches hugging the top of the fallen tree
    const mossCount = fl.len > 4.5 ? 8 : 5;
    for (let i = 0; i < mossCount; i++) {
      const mp = new THREE.Mesh(mossGeo, mats.mossClusterMat);
      mp.position.set((rng() - 0.5) * fl.r * 0.45, fl.r * 0.62, (rng() - 0.5) * fl.len * 0.8);
      mp.scale.set(fl.r * 0.75, fl.r * 0.34, fl.r * 1.05);
      logGrp.add(mp);
    }
    group.add(logGrp);
  }

  // Cut tree stumps with realistic concentric growth-ring tops, roots & wood chips
  const stumpPositions: Array<[number, number, number]> = [
    [1.3, 15.8, 0.24],
    [3.8, 16.5, 0.2],
    [-4.3, 8.8, 0.28],
    [6.6, 13.5, 0.26],
    [12.5, 11.4, 0.3],
    [-11.8, 18.5, 0.27],
    [7.2, -11.5, 0.29],
    [-8.8, -13.2, 0.26],
  ];
  stumpPositions.forEach(([sx, sz, sr], idx) => {
    const sy = groundHeightAt(sx, sz);
    const stumpGrp = new THREE.Group();
    stumpGrp.position.set(sx, sy, sz);

    const stump = new THREE.Mesh(
      new THREE.CylinderGeometry(sr * 0.86, sr * 1.16, 0.5, 10),
      mats.spruceBarkMat
    );
    stump.position.y = 0.18;
    stump.castShadow = true;
    stump.receiveShadow = true;
    stumpGrp.add(stump);

    // Concentric tree-ring heartwood top cap
    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(sr * 0.85, sr * 0.86, 0.03, 12),
      mats.stumpTopMat
    );
    topCap.position.y = 0.425;
    topCap.receiveShadow = true;
    stumpGrp.add(topCap);

    // 4 root buttresses + scattered wood chips
    for (let r = 0; r < 4; r++) {
      const ang = (r / 4) * Math.PI * 2 + rng() * 0.5;
      const root = new THREE.Mesh(
        new THREE.CylinderGeometry(sr * 0.14, sr * 0.32, sr * 1.3, 5),
        mats.spruceBarkMat
      );
      root.position.set(Math.cos(ang) * sr * 0.92, 0.06, Math.sin(ang) * sr * 0.92);
      root.rotation.order = 'YXZ';
      root.rotation.y = -ang + Math.PI / 2;
      root.rotation.x = 1.05;
      stumpGrp.add(root);
    }

    for (let c = 0; c < 4; c++) {
      const ang = rng() * Math.PI * 2;
      const d = sr * (1.2 + rng() * 0.9);
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.045), mats.stumpTopMat);
      chip.position.set(Math.cos(ang) * d, 0.02, Math.sin(ang) * d);
      chip.rotation.y = rng() * Math.PI;
      stumpGrp.add(chip);
    }

    // Embedded wood-splitting axe (сокира) on the first stump near the lower campfire
    if (idx === 0) {
      const axeGrp = new THREE.Group();
      axeGrp.position.set(0.02, 0.44, 0);
      axeGrp.rotation.set(0.28, 0.7, -0.22);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.13), mats.ironMetalMat);
      blade.position.y = 0.04;
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.022, 0.62, 6),
        mats.sunlitWoodMat
      );
      handle.position.set(0, 0.34, 0.04);
      handle.rotation.x = 0.12;
      axeGrp.add(blade, handle);
      stumpGrp.add(axeGrp);
    }

    group.add(stumpGrp);
  });

  // Mossy granite boulders + nested smaller cobbles & moss bases
  const boulders: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [
    { x: -11.4, z: 14.2, sx: 1.5, sy: 1.05, sz: 1.3 },
    { x: 6.1, z: 22.8, sx: 1.15, sy: 0.78, sz: 1.05 },
    { x: -6.8, z: 6.3, sx: 0.52, sy: 0.36, sz: 0.46 },
    { x: -5.9, z: 6.8, sx: 0.34, sy: 0.25, sz: 0.32 },
    { x: -4.2, z: 17.5, sx: 0.42, sy: 0.28, sz: 0.38 },
    { x: 6.6, z: 5.5, sx: 0.45, sy: 0.3, sz: 0.42 },
    { x: -9.5, z: -20.5, sx: 0.85, sy: 0.55, sz: 0.75 },
    { x: 14.5, z: -15.5, sx: 0.95, sy: 0.62, sz: 0.85 },
  ];
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  for (const b of boulders) {
    const by = groundHeightAt(b.x, b.z);
    const rock = new THREE.Mesh(rockGeo, mats.stoneRockMat);
    rock.position.set(b.x, by + b.sy * 0.38, b.z);
    rock.scale.set(b.sx, b.sy, b.sz);
    rock.rotation.set(rng() * 1.2, rng() * 3.1, rng() * 0.8);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);

    // 2 smaller satellite cobbles wedged at boulder base
    for (let k = 0; k < 2; k++) {
      const ang = rng() * Math.PI * 2;
      const cx = b.x + Math.cos(ang) * b.sx * 0.88;
      const cz = b.z + Math.sin(ang) * b.sz * 0.88;
      const cobble = new THREE.Mesh(rockGeo, mats.stoneRockMat);
      cobble.position.set(cx, groundHeightAt(cx, cz) + 0.08, cz);
      cobble.scale.set(b.sx * 0.24, b.sy * 0.22, b.sz * 0.24);
      cobble.rotation.set(rng() * 2, rng() * 2, rng() * 2);
      cobble.castShadow = true;
      group.add(cobble);
    }
  }

  return group;
}
