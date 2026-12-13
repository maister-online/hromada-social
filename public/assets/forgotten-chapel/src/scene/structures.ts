import * as THREE from 'three';
import { createRng } from './noise';
import { groundHeightAt } from './terrain';
import type { PolissyaMaterialLibrary } from './textures';

function makeGableRoofSegment(
  width: number,
  length: number,
  ridgeHeight: number,
  overhang: number,
  wallMat: THREE.Material,
  leftRoofMat: THREE.Material,
  rightRoofMat: THREE.Material
): THREE.Group {
  const seg = new THREE.Group();
  const halfW = width / 2;

  // Triangular gable ends (front & back)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfW, 0);
  gableShape.lineTo(halfW, 0);
  gableShape.lineTo(0, ridgeHeight);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: length,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -length / 2);
  const gableMesh = new THREE.Mesh(gableGeo, wallMat);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  seg.add(gableMesh);

  // Two pitched roof slopes with eaves overhang
  const slopeRun = halfW + overhang;
  const slopeRise = (ridgeHeight / halfW) * slopeRun;
  const slopeLen = Math.hypot(slopeRun, slopeRise);
  const slopeAngle = Math.atan2(ridgeHeight, halfW);
  const roofDepth = length + overhang * 1.8;

  const panelGeo = new THREE.BoxGeometry(slopeLen, 0.14, roofDepth);

  const leftSlope = new THREE.Mesh(panelGeo, leftRoofMat);
  leftSlope.position.set(-slopeRun / 2, ridgeHeight - slopeRise / 2 + 0.06, 0);
  leftSlope.rotation.z = slopeAngle;
  leftSlope.castShadow = true;
  leftSlope.receiveShadow = true;
  seg.add(leftSlope);

  const rightSlope = new THREE.Mesh(panelGeo, rightRoofMat);
  rightSlope.position.set(slopeRun / 2, ridgeHeight - slopeRise / 2 + 0.06, 0);
  rightSlope.rotation.z = -slopeAngle;
  rightSlope.castShadow = true;
  rightSlope.receiveShadow = true;
  seg.add(rightSlope);

  // Ridge beam cap + decorative gable bargeboards & exposed rafter tails
  const ridgeGeo = new THREE.BoxGeometry(0.22, 0.22, roofDepth + 0.12);
  const ridgeMesh = new THREE.Mesh(ridgeGeo, wallMat);
  ridgeMesh.position.set(0, ridgeHeight + 0.06, 0);
  ridgeMesh.castShadow = true;
  seg.add(ridgeMesh);

  const bargeLen = slopeLen + 0.06;
  const bargeGeo = new THREE.BoxGeometry(bargeLen, 0.16, 0.09);
  for (const endZ of [-roofDepth / 2 + 0.04, roofDepth / 2 - 0.04]) {
    const bL = new THREE.Mesh(bargeGeo, wallMat);
    bL.position.set(-slopeRun / 2, ridgeHeight - slopeRise / 2 + 0.03, endZ);
    bL.rotation.z = slopeAngle;
    bL.castShadow = true;
    const bR = new THREE.Mesh(bargeGeo, wallMat);
    bR.position.set(slopeRun / 2, ridgeHeight - slopeRise / 2 + 0.03, endZ);
    bR.rotation.z = -slopeAngle;
    bR.castShadow = true;
    seg.add(bL, bR);
  }

  // Exposed rafter tails along eaves
  const rafterCount = Math.max(3, Math.round(roofDepth / 1.1));
  const rafterGeo = new THREE.BoxGeometry(0.24, 0.1, 0.09);
  for (let i = 0; i < rafterCount; i++) {
    const rz = -roofDepth * 0.44 + (i / (rafterCount - 1)) * (roofDepth * 0.88);
    for (const side of [-1, 1]) {
      const raf = new THREE.Mesh(rafterGeo, wallMat);
      raf.position.set(side * (slopeRun - 0.08), ridgeHeight - slopeRise - 0.02, rz);
      raf.rotation.z = -side * slopeAngle;
      raf.castShadow = true;
      seg.add(raf);
    }
  }

  return seg;
}

export function buildChurchGroup(mats: PolissyaMaterialLibrary): THREE.Group {
  const church = new THREE.Group();
  church.name = 'Church_Main';

  const baseX = 0.0;
  const baseZ = -1.0;
  const baseY = groundHeightAt(baseX, baseZ);
  church.position.set(baseX, baseY, baseZ);
  // Rotate so front porch (+Z local) faces down-right toward the sunlit clearing & trail
  church.rotation.y = 0.56;

  // 1. Stone & timber foundation plinth embedded into the knoll
  const plinthGroup = new THREE.Group();
  plinthGroup.name = 'Church_Foundation';
  const mainPlinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 6.8), mats.stoneRockMat);
  mainPlinth.position.set(0, -0.15, 0.1);
  mainPlinth.castShadow = true;
  mainPlinth.receiveShadow = true;
  plinthGroup.add(mainPlinth);

  const transeptPlinth = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.85, 4.1), mats.stoneRockMat);
  transeptPlinth.position.set(0, -0.15, -0.2);
  transeptPlinth.castShadow = true;
  transeptPlinth.receiveShadow = true;
  plinthGroup.add(transeptPlinth);
  church.add(plinthGroup);

  // 2. Main Cruciform Timber Body
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Church_TimberBody';

  // Main Nave
  const naveWallH = 4.15;
  const naveBox = new THREE.Mesh(new THREE.BoxGeometry(4.9, naveWallH, 6.2), mats.weatheredWoodMat);
  naveBox.position.set(0, naveWallH / 2 + 0.22, -0.2);
  naveBox.castShadow = true;
  naveBox.receiveShadow = true;
  bodyGroup.add(naveBox);

  // Side Transept Wings (left & right wings)
  const wingWallH = 3.95;
  const wingBox = new THREE.Mesh(new THREE.BoxGeometry(7.8, wingWallH, 3.8), mats.weatheredWoodMat);
  wingBox.position.set(0, wingWallH / 2 + 0.22, -0.2);
  wingBox.castShadow = true;
  wingBox.receiveShadow = true;
  bodyGroup.add(wingBox);

  // Front Porch / Narthex (+Z local)
  const porchW = 3.85;
  const porchH = 3.55;
  const porchD = 2.65;
  const porchBox = new THREE.Mesh(
    new THREE.BoxGeometry(porchW, porchH, porchD),
    mats.weatheredWoodMat
  );
  porchBox.position.set(0, porchH / 2 + 0.22, 3.7);
  porchBox.castShadow = true;
  porchBox.receiveShadow = true;
  bodyGroup.add(porchBox);

  // Corner vertical trim posts
  const postGeo = new THREE.BoxGeometry(0.22, naveWallH + 0.1, 0.22);
  const corners: [number, number][] = [
    [-2.45, 2.85],
    [2.45, 2.85],
    [-3.9, 1.7],
    [-3.9, -2.1],
    [3.9, 1.7],
    [3.9, -2.1],
  ];
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(postGeo, mats.sunlitWoodMat);
    post.position.set(cx, naveWallH / 2 + 0.2, cz);
    post.castShadow = true;
    bodyGroup.add(post);
  }

  // Horizontal timber belt rails (карнизні пояси) & porch cladding trim
  const naveBelt = new THREE.Mesh(new THREE.BoxGeometry(5.06, 0.14, 6.34), mats.sunlitWoodMat);
  naveBelt.position.set(0, 0.34, -0.2);
  const naveEaveTrim = new THREE.Mesh(new THREE.BoxGeometry(5.04, 0.16, 6.32), mats.sunlitWoodMat);
  naveEaveTrim.position.set(0, naveWallH + 0.16, -0.2);
  const wingBelt = new THREE.Mesh(new THREE.BoxGeometry(7.96, 0.14, 3.94), mats.sunlitWoodMat);
  wingBelt.position.set(0, 0.34, -0.2);
  const porchBelt = new THREE.Mesh(
    new THREE.BoxGeometry(porchW + 0.14, 0.14, porchD + 0.12),
    mats.sunlitWoodMat
  );
  porchBelt.position.set(0, 0.34, 3.7);
  bodyGroup.add(naveBelt, naveEaveTrim, wingBelt, porchBelt);

  // Small attic gable vent window above front porch
  const atticFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.12), mats.sunlitWoodMat);
  atticFrame.position.set(0, 4.46, 5.02);
  const atticHole = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.14), mats.darkWoodMat);
  atticHole.position.set(0, 4.46, 5.03);
  const atticBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.16), mats.sunlitWoodMat);
  atticBar.position.set(0, 4.46, 5.04);
  bodyGroup.add(atticFrame, atticHole, atticBar);
  church.add(bodyGroup);

  // 3. Recessed Doorway, Plank Double Door with Forged Hinges, Handrails & Entry Steps
  const entranceGroup = new THREE.Group();
  entranceGroup.name = 'Church_Entrance';

  const doorOpening = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.45, 0.24), mats.darkWoodMat);
  doorOpening.position.set(0, 1.48, 4.94);
  entranceGroup.add(doorOpening);

  // Left & slightly ajar right wooden plank door leaves with forged iron hinges & ring pull
  const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.34, 0.08), mats.weatheredWoodMat);
  leafL.position.set(-0.34, 1.46, 4.96);
  leafL.castShadow = true;
  entranceGroup.add(leafL);

  const leafRGroup = new THREE.Group();
  leafRGroup.position.set(0.67, 1.46, 4.96);
  leafRGroup.rotation.y = 0.24; // Slightly ajar inviting peek into dark sanctuary
  const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.34, 0.08), mats.weatheredWoodMat);
  leafR.position.x = -0.33;
  leafR.castShadow = true;
  leafRGroup.add(leafR);

  // Iron strap hinges & ring handle on door leaves
  for (const hy of [-0.72, 0.72]) {
    const hingeL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.025), mats.rustIronMat);
    hingeL.position.set(-0.42, 1.46 + hy, 5.01);
    entranceGroup.add(hingeL);

    const hingeR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.025), mats.rustIronMat);
    hingeR.position.set(-0.23, hy, 0.05);
    leafRGroup.add(hingeR);
  }
  const doorRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12), mats.rustIronMat);
  doorRing.position.set(-0.56, -0.08, 0.06);
  leafRGroup.add(doorRing);
  entranceGroup.add(leafRGroup);

  const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.55, 0.22), mats.sunlitWoodMat);
  frameLeft.position.set(-0.75, 1.5, 5.02);
  const frameRight = frameLeft.clone();
  frameRight.position.x = 0.75;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.26), mats.sunlitWoodMat);
  lintel.position.set(0, 2.82, 5.04);
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.34), mats.weatheredWoodMat);
  threshold.position.set(0, 0.28, 5.04);
  // Small triangular door pediment
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-0.98, 0);
  pedShape.lineTo(0.98, 0);
  pedShape.lineTo(0, 0.56);
  pedShape.closePath();
  const pedMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(pedShape, { depth: 0.22, bevelEnabled: false }),
    mats.sunlitWoodMat
  );
  pedMesh.position.set(0, 2.9, 4.94);
  entranceGroup.add(frameLeft, frameRight, lintel, threshold, pedMesh);

  // 4 stepped wooden stairs leading down to the dirt clearing
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.16, 0.34),
      mats.sunlitWoodMat
    );
    step.position.set(0, 0.24 - s * 0.15, 5.18 + s * 0.29);
    step.castShadow = true;
    step.receiveShadow = true;
    entranceGroup.add(step);
  }
  // Stair stringers + wooden handrails with posts
  for (const sx of [-0.98, 0.98]) {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.25, 1.25), mats.weatheredWoodMat);
    stringer.position.set(sx, 0.04, 5.55);
    stringer.rotation.x = 0.44;
    stringer.castShadow = true;
    entranceGroup.add(stringer);

    const railPostTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 0.1), mats.sunlitWoodMat);
    railPostTop.position.set(sx, 0.72, 5.14);
    railPostTop.castShadow = true;
    const railPostBot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.88, 0.1), mats.sunlitWoodMat);
    railPostBot.position.set(sx, 0.22, 6.08);
    railPostBot.castShadow = true;
    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 1.12), mats.sunlitWoodMat);
    handrail.position.set(sx, 0.92, 5.6);
    handrail.rotation.x = 0.44;
    handrail.castShadow = true;
    entranceGroup.add(railPostTop, railPostBot, handrail);
  }
  church.add(entranceGroup);

  // 4. Side Windows with Timber Casings, Cross Mullions & Forged Security Bars
  const windowsGroup = new THREE.Group();
  windowsGroup.name = 'Church_Windows';
  for (const side of [-1, 1]) {
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 1.05), mats.darkWoodMat);
    winPane.position.set(side * 3.88, 2.15, -0.2);
    windowsGroup.add(winPane);

    const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 1.32), mats.sunlitWoodMat);
    winSill.position.set(side * 3.93, 1.32, -0.2);
    const winTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 1.32), mats.sunlitWoodMat);
    winTop.position.set(side * 3.93, 2.98, -0.2);
    windowsGroup.add(winSill, winTop);

    // Side casings
    for (const jz of [-0.76, 0.36]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.65, 0.12), mats.sunlitWoodMat);
      jamb.position.set(side * 3.92, 2.15, jz);
      windowsGroup.add(jamb);
    }

    // Wooden cross-mullion + forged vertical iron window bars
    const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.54, 0.07), mats.sunlitWoodMat);
    vMullion.position.set(side * 3.94, 2.15, -0.2);
    const hMullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.04), mats.sunlitWoodMat);
    hMullion.position.set(side * 3.94, 2.25, -0.2);
    windowsGroup.add(vMullion, hMullion);

    for (const bz of [-0.46, 0.06]) {
      const ironBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 1.52, 6),
        mats.rustIronMat
      );
      ironBar.position.set(side * 3.92, 2.15, bz);
      windowsGroup.add(ironBar);
    }
  }
  church.add(windowsGroup);

  // 5. Intersecting Steep Gabled Roofs
  const roofsGroup = new THREE.Group();
  roofsGroup.name = 'Church_Roofs';

  // Main Nave roof (runs Z)
  const naveRoof = makeGableRoofSegment(
    4.9,
    6.2,
    2.55,
    0.48,
    mats.weatheredWoodMat,
    mats.shingleRoofMat,
    mats.shingleRoofMat
  );
  naveRoof.position.set(0, naveWallH + 0.22, -0.2);
  roofsGroup.add(naveRoof);

  // Transept cross-roof (runs X)
  const wingRoof = makeGableRoofSegment(
    3.8,
    7.8,
    2.1,
    0.45,
    mats.weatheredWoodMat,
    mats.shingleRoofMat,
    mats.shingleRoofMat
  );
  wingRoof.rotation.y = Math.PI / 2;
  wingRoof.position.set(0, wingWallH + 0.22, -0.2);
  roofsGroup.add(wingRoof);

  // Front Porch roof — right slope uses sunlit golden shingle texture matching the photo!
  const porchRoof = makeGableRoofSegment(
    porchW,
    porchD + 0.4,
    2.05,
    0.42,
    mats.sunlitWoodMat,
    mats.shingleRoofMat,
    mats.sunlitShingleMat
  );
  porchRoof.position.set(0, porchH + 0.22, 3.62);
  roofsGroup.add(porchRoof);
  church.add(roofsGroup);

  // 6. Central Octagonal Wooden Drum (Барабан)
  const drumGroup = new THREE.Group();
  drumGroup.name = 'Church_OctagonalDrum';
  const drumBaseY = 6.25;

  const drumPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.62, 1.75, 0.48, 8),
    mats.shingleRoofMat
  );
  drumPlinth.position.set(0, drumBaseY, -0.2);
  drumPlinth.rotation.y = Math.PI / 8;
  drumPlinth.castShadow = true;
  drumGroup.add(drumPlinth);

  const drumBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.48, 2.15, 8),
    mats.weatheredWoodMat
  );
  drumBody.position.set(0, drumBaseY + 1.28, -0.2);
  drumBody.rotation.y = Math.PI / 8;
  drumBody.castShadow = true;
  drumBody.receiveShadow = true;
  drumGroup.add(drumBody);

  // Cornice collar below the dome
  const cornice = new THREE.Mesh(
    new THREE.CylinderGeometry(1.58, 1.44, 0.28, 8),
    mats.sunlitWoodMat
  );
  cornice.position.set(0, drumBaseY + 2.42, -0.2);
  cornice.rotation.y = Math.PI / 8;
  cornice.castShadow = true;
  drumGroup.add(cornice);

  // 8 recessed drum windows with casings & louver slats + vertical corner trim ribs
  const drumWinGeo = new THREE.BoxGeometry(0.46, 1.15, 0.14);
  const drumSillGeo = new THREE.BoxGeometry(0.58, 0.08, 0.18);
  const slatGeo = new THREE.BoxGeometry(0.42, 0.04, 0.16);
  const ribGeo = new THREE.BoxGeometry(0.1, 2.18, 0.1);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const win = new THREE.Mesh(drumWinGeo, mats.darkWoodMat);
    win.position.set(Math.sin(angle) * 1.38, drumBaseY + 1.32, -0.2 + Math.cos(angle) * 1.38);
    win.rotation.y = angle;
    drumGroup.add(win);

    const sill = new THREE.Mesh(drumSillGeo, mats.sunlitWoodMat);
    sill.position.set(Math.sin(angle) * 1.4, drumBaseY + 0.72, -0.2 + Math.cos(angle) * 1.4);
    sill.rotation.y = angle;
    drumGroup.add(sill);

    for (const ly of [-0.3, 0.0, 0.3]) {
      const slat = new THREE.Mesh(slatGeo, mats.weatheredWoodMat);
      slat.position.set(
        Math.sin(angle) * 1.4,
        drumBaseY + 1.32 + ly,
        -0.2 + Math.cos(angle) * 1.4
      );
      slat.rotation.order = 'YXZ';
      slat.rotation.y = angle;
      slat.rotation.x = 0.45;
      drumGroup.add(slat);
    }

    const ribAng = angle + Math.PI / 8;
    const rib = new THREE.Mesh(ribGeo, mats.sunlitWoodMat);
    rib.position.set(Math.sin(ribAng) * 1.48, drumBaseY + 1.28, -0.2 + Math.cos(ribAng) * 1.48);
    rib.rotation.y = ribAng;
    drumGroup.add(rib);
  }
  church.add(drumGroup);

  // 7. Sculpted Onion Dome & Forged Cross (Купол і Хрест)
  const domeGroup = new THREE.Group();
  domeGroup.name = 'Church_OnionDome';
  const domeBaseY = drumBaseY + 2.55;

  const lathePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.18, 0.0),
    new THREE.Vector2(1.48, 0.35),
    new THREE.Vector2(1.66, 0.85),
    new THREE.Vector2(1.54, 1.38),
    new THREE.Vector2(1.16, 1.88),
    new THREE.Vector2(0.66, 2.34),
    new THREE.Vector2(0.28, 2.75),
    new THREE.Vector2(0.11, 3.12),
    new THREE.Vector2(0.0, 3.24),
  ];
  const domeGeo = new THREE.LatheGeometry(lathePts, 24);
  const domeMesh = new THREE.Mesh(domeGeo, mats.copperDomeMat);
  domeMesh.position.set(0, domeBaseY, -0.2);
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  domeGroup.add(domeMesh);

  // Copper base collar ring & spire sleeve
  const domeCollar = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.06, 8, 24),
    mats.copperDomeMat
  );
  domeCollar.rotation.x = Math.PI / 2;
  domeCollar.position.set(0, domeBaseY + 0.04, -0.2);
  domeGroup.add(domeCollar);

  // Small orb finial + traditional cross with diagonal wrought-iron stays
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), mats.copperDomeMat);
  orb.position.set(0, domeBaseY + 3.28, -0.2);
  domeGroup.add(orb);

  const crossGroup = new THREE.Group();
  crossGroup.name = 'Church_Cross';
  crossGroup.position.set(0, domeBaseY + 3.4, -0.2);

  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), mats.sunlitWoodMat);
  vBar.position.y = 0.56;
  const hBarMain = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.08), mats.sunlitWoodMat);
  hBarMain.position.y = 0.82;
  const hBarTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.07), mats.sunlitWoodMat);
  hBarTop.position.y = 1.04;
  // Forged iron scroll braces between cross & orb
  for (const side of [-1, 1]) {
    const stay = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6),
      mats.rustIronMat
    );
    stay.position.set(side * 0.16, 0.68, 0);
    stay.rotation.z = side * 0.65;
    crossGroup.add(stay);
  }
  vBar.castShadow = true;
  hBarMain.castShadow = true;
  crossGroup.add(vBar, hBarMain, hBarTop);
  domeGroup.add(crossGroup);
  church.add(domeGroup);

  // 8. 3D Lush Moss & Ivy Overgrowth clinging to roof ridges, eaves, porch corners & foundation
  const mossGroup = new THREE.Group();
  mossGroup.name = 'Church_MossAndIvy';
  const rng = createRng(7007);
  const blobGeo = new THREE.DodecahedronGeometry(0.55, 1);

  const mossAnchorZones: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; count: number }> = [
    // Left roof heavy moss carpet
    { x: -1.45, y: 5.5, z: -0.4, sx: 1.5, sy: 0.9, sz: 3.1, count: 22 },
    // Front roof valley ivy cascade (draping down over the porch & left nave corner)
    { x: -1.7, y: 4.5, z: 2.3, sx: 1.2, sy: 1.8, sz: 1.2, count: 18 },
    // Front porch left slope & gable overhang moss
    { x: -0.95, y: 4.65, z: 3.7, sx: 1.05, sy: 0.8, sz: 1.4, count: 14 },
    // Right nave / back roof moss
    { x: 1.55, y: 5.4, z: -1.2, sx: 1.4, sy: 0.8, sz: 2.2, count: 16 },
    // Base shrubs & ivy hugging the porch & walls
    { x: -2.05, y: 0.72, z: 3.9, sx: 1.1, sy: 0.75, sz: 1.4, count: 12 },
    { x: 2.0, y: 0.78, z: 3.55, sx: 1.05, sy: 0.85, sz: 1.15, count: 11 },
    { x: -3.9, y: 0.65, z: 0.8, sx: 0.95, sy: 0.65, sz: 1.8, count: 10 },
  ];

  for (const zone of mossAnchorZones) {
    for (let i = 0; i < zone.count; i++) {
      const m = new THREE.Mesh(blobGeo, mats.mossClusterMat);
      m.position.set(
        zone.x + (rng() - 0.5) * zone.sx * 1.4,
        zone.y + (rng() - 0.5) * zone.sy * 1.1,
        zone.z + (rng() - 0.5) * zone.sz * 1.4
      );
      const s = 0.55 + rng() * 0.85;
      m.scale.set(s * (0.9 + rng() * 0.4), s * (0.55 + rng() * 0.45), s * (0.9 + rng() * 0.4));
      m.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      m.castShadow = true;
      m.receiveShadow = true;
      mossGroup.add(m);
    }
  }
  church.add(mossGroup);

  // Soft grounded contact shadow plane under the church
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), mats.contactShadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.03, 0.4);
  church.add(shadowPlane);

  return church;
}

export function buildRuinedHutGroup(mats: PolissyaMaterialLibrary): THREE.Group {
  const hut = new THREE.Group();
  hut.name = 'Hut_Ruined';

  const hx = -6.4;
  const hz = 17.2;
  const hy = groundHeightAt(hx, hz);
  hut.position.set(hx, hy, hz);
  hut.rotation.y = 0.62;

  // Stone foundation embedded in hillside
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.6, 2.35), mats.stoneRockMat);
  base.position.y = -0.08;
  base.receiveShadow = true;
  hut.add(base);

  // Weathered timber shack walls (slightly tilted with age)
  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.55, 2.1), mats.weatheredWoodMat);
  walls.position.y = 0.85;
  walls.rotation.z = 0.03;
  walls.castShadow = true;
  walls.receiveShadow = true;
  hut.add(walls);

  // Dark broken doorway opening on front-right side with crooked frame & hanging plank door
  const doorway = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.1, 0.16), mats.darkWoodMat);
  doorway.position.set(0.25, 0.72, 1.02);
  hut.add(doorway);

  const hutFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.16, 0.16), mats.sunlitWoodMat);
  hutFrameL.position.set(-0.14, 0.74, 1.04);
  const hutFrameR = hutFrameL.clone();
  hutFrameR.position.x = 0.64;
  const hutLintel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 0.18), mats.sunlitWoodMat);
  hutLintel.position.set(0.25, 1.32, 1.05);
  const brokenDoor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.02, 0.05), mats.weatheredWoodMat);
  brokenDoor.position.set(0.02, 0.72, 1.16);
  brokenDoor.rotation.y = 0.42;
  brokenDoor.rotation.z = -0.05;
  brokenDoor.castShadow = true;
  const hutStep = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.36), mats.stoneRockMat);
  hutStep.position.set(0.25, 0.1, 1.24);
  hut.add(hutFrameL, hutFrameR, hutLintel, brokenDoor, hutStep);

  // Small boarded side window on right hut wall
  const hutWinDark = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.56), mats.darkWoodMat);
  hutWinDark.position.set(1.24, 0.92, -0.1);
  const hutWinSill = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.68), mats.sunlitWoodMat);
  hutWinSill.position.set(1.26, 0.65, -0.1);
  const hutWinBoard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.72), mats.weatheredWoodMat);
  hutWinBoard.position.set(1.29, 0.92, -0.1);
  hutWinBoard.rotation.x = 0.28;
  hut.add(hutWinDark, hutWinSill, hutWinBoard);

  // Split firewood billets stacked against right hut wall
  const billetGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.52, 6);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3 - row; col++) {
      const billet = new THREE.Mesh(billetGeo, mats.sunlitWoodMat);
      billet.rotation.z = Math.PI / 2;
      billet.position.set(1.48, 0.24 + row * 0.11, -0.58 + col * 0.14 + row * 0.07);
      billet.castShadow = true;
      hut.add(billet);
    }
  }

  // Steep moss-draped pitched roof
  const roof = makeGableRoofSegment(
    2.65,
    2.35,
    1.15,
    0.26,
    mats.weatheredWoodMat,
    mats.shingleRoofMat,
    mats.sunlitShingleMat
  );
  roof.position.set(0, 1.62, 0);
  roof.rotation.z = 0.03;
  hut.add(roof);

  // Moss cushions over the hut roof
  const rng = createRng(8201);
  const mossGeo = new THREE.DodecahedronGeometry(0.32, 0);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(mossGeo, mats.mossClusterMat);
    m.position.set((rng() - 0.5) * 2.1, 2.05 + rng() * 0.65, (rng() - 0.5) * 2.1);
    const sc = 0.65 + rng() * 0.85;
    m.scale.set(sc * 1.2, sc * 0.55, sc);
    m.rotation.set(rng() * 2, rng() * 2, rng() * 2);
    m.castShadow = true;
    hut.add(m);
  }

  return hut;
}

export function buildGraveyardGroup(mats: PolissyaMaterialLibrary): THREE.Group {
  const yard = new THREE.Group();
  yard.name = 'Church_Graveyard';

  const rng = createRng(7717);

  // 7 old Polissya graves arranged in two rustic rows directly behind the church apse
  const graveSpecs: Array<{
    x: number;
    z: number;
    ry: number;
    isStone: boolean;
    tiltX: number;
    tiltZ: number;
    height: number;
    hasFence?: boolean;
    hasLantern?: boolean;
  }> = [
    {
      x: -2.8,
      z: -7.4,
      ry: 0.42,
      isStone: false,
      tiltX: 0.04,
      tiltZ: -0.06,
      height: 1.32,
      hasFence: true,
    },
    {
      x: -0.6,
      z: -8.3,
      ry: 0.52,
      isStone: true,
      tiltX: -0.03,
      tiltZ: 0.04,
      height: 1.15,
      hasLantern: true,
    },
    { x: 1.7, z: -9.1, ry: 0.48, isStone: false, tiltX: 0.06, tiltZ: 0.05, height: 1.38 },
    { x: 3.6, z: -8.1, ry: 0.36, isStone: false, tiltX: -0.04, tiltZ: -0.05, height: 1.24 },
    {
      x: -2.2,
      z: -10.8,
      ry: 0.55,
      isStone: true,
      tiltX: 0.05,
      tiltZ: -0.04,
      height: 1.18,
      hasFence: true,
    },
    {
      x: 0.4,
      z: -11.7,
      ry: 0.45,
      isStone: false,
      tiltX: -0.05,
      tiltZ: 0.08,
      height: 1.42,
      hasLantern: true,
    },
    { x: 2.9, z: -11.2, ry: 0.38, isStone: true, tiltX: 0.03, tiltZ: -0.06, height: 1.12 },
  ];

  const moundGeo = new THREE.SphereGeometry(0.65, 12, 8);
  const stoneGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const mossGeo = new THREE.DodecahedronGeometry(0.22, 0);

  graveSpecs.forEach((gs, idx) => {
    const grave = new THREE.Group();
    grave.name = `Grave_${idx + 1}`;
    const gy = groundHeightAt(gs.x, gs.z);
    grave.position.set(gs.x, gy, gs.z);
    grave.rotation.y = gs.ry;

    // 1. Earthen burial mound covered in turf & moss
    const mound = new THREE.Mesh(moundGeo, mats.mossClusterMat);
    mound.scale.set(0.78, 0.34, 1.35);
    mound.position.set(0, 0.06, 0.2);
    mound.castShadow = true;
    mound.receiveShadow = true;
    grave.add(mound);

    // 2. Edging fieldstones around mound
    for (let s = 0; s < 5; s++) {
      const stone = new THREE.Mesh(stoneGeo, mats.stoneRockMat);
      const ang = (s / 5) * Math.PI * 2 + rng() * 0.5;
      stone.position.set(Math.cos(ang) * 0.48, 0.05, 0.2 + Math.sin(ang) * 0.78);
      stone.scale.set(0.8 + rng() * 0.5, 0.5 + rng() * 0.3, 0.8 + rng() * 0.5);
      stone.rotation.set(rng() * 2, rng() * 2, rng() * 2);
      stone.castShadow = true;
      grave.add(stone);
    }

    // 3. Weathered Polissya Cross (Wooden with slanted cap or carved mossy stone with plinth & plaque)
    const cross = new THREE.Group();
    cross.position.set(0, 0.02, -0.58);
    cross.rotation.set(gs.tiltX, (rng() - 0.5) * 0.14, gs.tiltZ);

    const mat = gs.isStone ? mats.graveStoneMat : mats.weatheredWoodMat;
    const thick = gs.isStone ? 0.14 : 0.095;

    if (gs.isStone) {
      // Stepped carved granite plinth + small memorial plaque
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.34), mats.graveStoneMat);
      plinth.position.y = 0.08;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      cross.add(plinth);

      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.03), mats.rustIronMat);
      plaque.position.set(0, gs.height * 0.48, thick * 0.52);
      cross.add(plaque);
    }

    const post = new THREE.Mesh(new THREE.BoxGeometry(thick, gs.height, thick), mat);
    post.position.y = gs.height / 2 + (gs.isStone ? 0.12 : 0);
    post.castShadow = true;
    post.receiveShadow = true;
    cross.add(post);

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(gs.height * 0.48, thick * 0.92, thick * 0.9),
      mat
    );
    bar.position.y = gs.height * 0.72 + (gs.isStone ? 0.1 : 0);
    bar.castShadow = true;
    cross.add(bar);

    if (!gs.isStone) {
      const lowerBar = new THREE.Mesh(
        new THREE.BoxGeometry(gs.height * 0.26, thick * 0.68, thick * 0.72),
        mats.weatheredWoodMat
      );
      lowerBar.position.y = gs.height * 0.34;
      lowerBar.rotation.z = -0.22;
      cross.add(lowerBar);

      // Forged iron bolt cap at crossbar intersection
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.12), mats.rustIronMat);
      bolt.position.y = gs.height * 0.72;
      cross.add(bolt);

      const roofL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.16), mats.shingleRoofMat);
      roofL.position.set(-0.12, gs.height + 0.04, 0);
      roofL.rotation.z = 0.45;
      const roofR = roofL.clone();
      roofR.position.x = 0.12;
      roofR.rotation.z = -0.45;
      cross.add(roofL, roofR);
    }

    // Small moss clump at the foot of the cross
    const moss = new THREE.Mesh(mossGeo, mats.mossClusterMat);
    moss.position.set(0.06, 0.08, 0.05);
    moss.scale.set(1.1, 0.55, 0.9);
    cross.add(moss);
    grave.add(cross);

    // Optional weathered low fence around older graves (огорожа)
    if (gs.hasFence) {
      const fMat = gs.isStone ? mats.rustIronMat : mats.weatheredWoodMat;
      const postH = 0.38;
      const fx = 0.62;
      const fzMin = -0.78;
      const fzMax = 1.08;
      for (const px of [-fx, fx]) {
        for (const pz of [fzMin, fzMax]) {
          const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, postH, 6), fMat);
          fp.position.set(px, postH / 2, pz);
          fp.castShadow = true;
          grave.add(fp);
        }
        const sideRail = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.035, fzMax - fzMin),
          fMat
        );
        sideRail.position.set(px, postH * 0.72, (fzMin + fzMax) / 2);
        grave.add(sideRail);
      }
      for (const pz of [fzMin, fzMax]) {
        const endRail = new THREE.Mesh(new THREE.BoxGeometry(fx * 2, 0.035, 0.03), fMat);
        endRail.position.set(0, postH * 0.72, pz);
        grave.add(endRail);
      }
    }

    // Optional forged vigil candle lantern (лампадка)
    if (gs.hasLantern) {
      const lantern = new THREE.Group();
      lantern.position.set(0.28, 0.12, -0.34);
      const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.04, 6), mats.rustIronMat);
      const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.12, 6), mats.amberGlassMat);
      lGlass.position.y = 0.08;
      const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.07, 6), mats.rustIronMat);
      lCap.position.y = 0.175;
      lantern.add(lBase, lGlass, lCap);
      grave.add(lantern);
    }

    yard.add(grave);
  });

  return yard;
}
