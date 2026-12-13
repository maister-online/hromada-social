import * as THREE from 'three';
import { groundHeightAt } from './terrain';

export interface ObstacleCollider {
  x: number;
  z: number;
  radius: number;
}

export const WORLD_COLLIDERS: ObstacleCollider[] = [
  { x: 0.0, z: -1.0, radius: 4.5 }, // Church main body
  { x: -6.4, z: 17.2, radius: 1.85 }, // Ruined hut
  { x: 8.6, z: 2.0, radius: 1.4 }, // Wooden cart
  { x: -11.4, z: 14.2, radius: 1.6 }, // Left boulder
  { x: 6.1, z: 22.8, radius: 1.3 }, // Right boulder
  { x: 4.5, z: 21.4, radius: 1.1 }, // Fallen log
  // 7 graves crosses behind church
  { x: -2.8, z: -7.4, radius: 0.55 },
  { x: -0.6, z: -8.3, radius: 0.55 },
  { x: 1.7, z: -9.1, radius: 0.55 },
  { x: 3.6, z: -8.1, radius: 0.55 },
  { x: -2.2, z: -10.8, radius: 0.55 },
  { x: 0.4, z: -11.7, radius: 0.55 },
  { x: 2.9, z: -11.2, radius: 0.55 },
  // Major nearby trunks
  { x: 9.2, z: -5.5, radius: 0.65 },
  { x: -10.8, z: -6.2, radius: 0.7 },
  { x: 12.8, z: -9.5, radius: 0.7 },
];

const _coilWorld = new THREE.Vector3();

export class ExplorerCharacterRig {
  public readonly root = new THREE.Group(); // World-space character group
  public readonly scanRing: THREE.Mesh;

  private readonly bodyPivot = new THREE.Group();
  private readonly torsoPivot = new THREE.Group();
  private readonly leftLegPivot = new THREE.Group();
  private readonly rightLegPivot = new THREE.Group();
  private readonly leftArmPivot = new THREE.Group();
  private readonly rightArmPivot = new THREE.Group();

  private readonly detectorHandGroup = new THREE.Group();
  private readonly shovelHandGroup = new THREE.Group();
  private readonly backpackShovel = new THREE.Group();
  private readonly coilTip = new THREE.Object3D();
  private readonly coilLedMat: THREE.MeshStandardMaterial;
  private readonly scanRingMat: THREE.MeshBasicMaterial;

  private lcdCanvas: HTMLCanvasElement;
  private lcdCtx: CanvasRenderingContext2D;
  private lcdTex: THREE.CanvasTexture;
  private lastLcdKey = '';

  private sweepPhase = 0;
  private walkPhase = 0;
  private digTimer = 0;
  private isDigging = false;

  constructor() {
    this.root.name = 'ExplorerCharacter_Rig';

    // Dynamic high-res LCD screen texture on detector control box
    this.lcdCanvas = document.createElement('canvas');
    this.lcdCanvas.width = 512;
    this.lcdCanvas.height = 320;
    this.lcdCtx = this.lcdCanvas.getContext('2d')!;
    this.lcdTex = new THREE.CanvasTexture(this.lcdCanvas);
    this.lcdTex.colorSpace = THREE.SRGBColorSpace;
    this.drawLcd(0, 0, false);

    this.coilLedMat = new THREE.MeshStandardMaterial({
      color: '#46d96e',
      emissive: new THREE.Color('#2bd95b'),
      emissiveIntensity: 1.15,
      roughness: 0.3,
    });

    this.buildCharacter();
    this.buildMetalDetector();
    this.buildHandShovel();

    // Ground scan indicator ring projected onto terrain beneath the coil
    this.scanRingMat = new THREE.MeshBasicMaterial({
      color: '#69d97e',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ringGeo = new THREE.RingGeometry(0.18, 0.24, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.scanRing = new THREE.Mesh(ringGeo, this.scanRingMat);
    this.scanRing.name = 'Detector_GroundScanRing';
  }

  private buildCharacter(): void {
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#465438', roughness: 0.86 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#3b372c', roughness: 0.9 });
    const bootMat = new THREE.MeshStandardMaterial({ color: '#241c15', roughness: 0.78 });
    const packMat = new THREE.MeshStandardMaterial({ color: '#5c4b34', roughness: 0.88 });
    const bedrollMat = new THREE.MeshStandardMaterial({ color: '#6e7356', roughness: 0.9 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#d4a682', roughness: 0.72 });
    const capMat = new THREE.MeshStandardMaterial({ color: '#323c29', roughness: 0.85 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: '#22211e', roughness: 0.8 });

    // Contact shadow disc under boots
    const shadowGeo = new THREE.CircleGeometry(0.42, 16);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadow = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ color: '#080c08', transparent: true, opacity: 0.4, depthWrite: false })
    );
    shadow.position.y = 0.03;
    this.root.add(shadow);

    this.root.add(this.bodyPivot);

    // Legs (hip height ~0.88m)
    const buildLeg = (pivot: THREE.Group, xOffset: number) => {
      pivot.position.set(xOffset, 0.88, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.32, 4, 8), pantsMat);
      thigh.position.y = -0.22;
      thigh.castShadow = true;
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.32, 4, 8), pantsMat);
      shin.position.y = -0.58;
      shin.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.26), bootMat);
      boot.position.set(0, -0.81, 0.04);
      boot.castShadow = true;
      pivot.add(thigh, shin, boot);
      this.bodyPivot.add(pivot);
    };
    buildLeg(this.leftLegPivot, -0.13);
    buildLeg(this.rightLegPivot, 0.13);

    // Torso & Backpack
    this.torsoPivot.position.set(0, 0.88, 0);
    this.bodyPivot.add(this.torsoPivot);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.36, 5, 10), jacketMat);
    torso.scale.set(1.08, 1.0, 0.78);
    torso.position.y = 0.31;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.torsoPivot.add(torso);

    // Utility belt
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.07, 12), bootMat);
    belt.scale.set(1.06, 1, 0.78);
    belt.position.y = 0.06;
    this.torsoPivot.add(belt);

    // Survival Backpack + Rolled Sleeping Mat
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.18), packMat);
    pack.position.set(0, 0.34, -0.19);
    pack.castShadow = true;
    this.torsoPivot.add(pack);

    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 10), bedrollMat);
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.58, -0.19);
    bedroll.castShadow = true;
    this.torsoPivot.add(bedroll);

    // Sapper shovel strapped to backpack when searching
    this.backpackShovel.position.set(-0.12, 0.32, -0.29);
    this.backpackShovel.rotation.z = 0.25;
    const bpHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.52, 6),
      new THREE.MeshStandardMaterial({ color: '#8a6943', roughness: 0.85 })
    );
    const bpBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.16, 0.014),
      new THREE.MeshStandardMaterial({ color: '#61676d', metalness: 0.75, roughness: 0.45 })
    );
    bpBlade.position.y = -0.3;
    this.backpackShovel.add(bpHandle, bpBlade);
    this.torsoPivot.add(this.backpackShovel);

    // Neck, Head & Field Cap
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 8), skinMat);
    neck.position.y = 0.62;
    this.torsoPivot.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), skinMat);
    head.position.set(0, 0.74, 0.01);
    head.castShadow = true;
    this.torsoPivot.add(head);

    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.122, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat
    );
    capDome.position.set(0, 0.75, 0.01);
    capDome.rotation.x = -0.12;
    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.11), capMat);
    capBrim.position.set(0, 0.77, 0.13);
    capBrim.rotation.x = 0.18;
    this.torsoPivot.add(capDome, capBrim);

    // Left Arm (free swinging counterweight)
    this.leftArmPivot.position.set(-0.24, 0.53, 0);
    const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.44, 4, 8), jacketMat);
    lArm.position.y = -0.25;
    lArm.castShadow = true;
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), gloveMat);
    lHand.position.y = -0.52;
    this.leftArmPivot.add(lArm, lHand);
    this.torsoPivot.add(this.leftArmPivot);

    // Right Arm (holds Metal Detector clearly visible in front!)
    this.rightArmPivot.position.set(0.24, 0.53, 0);
    const rUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 4, 8), jacketMat);
    rUpper.position.set(0, -0.14, 0.06);
    rUpper.rotation.x = -0.45;
    rUpper.castShadow = true;
    const rForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.24, 4, 8), jacketMat);
    rForearm.position.set(-0.02, -0.26, 0.25);
    rForearm.rotation.x = -1.18;
    rForearm.castShadow = true;
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), gloveMat);
    rHand.position.set(-0.02, -0.32, 0.4);
    this.rightArmPivot.add(rUpper, rForearm, rHand);
    this.torsoPivot.add(this.rightArmPivot);
  }

  private buildMetalDetector(): void {
    this.detectorHandGroup.name = 'MetalDetector_Model';
    this.detectorHandGroup.position.set(-0.02, -0.32, 0.4);
    const proUnit = buildProMetalDetectorAssembly(this.lcdTex, this.coilLedMat, this.coilTip);
    this.detectorHandGroup.add(proUnit);
    this.rightArmPivot.add(this.detectorHandGroup);
  }

  private buildHandShovel(): void {
    this.shovelHandGroup.name = 'HandShovel_Model';
    this.shovelHandGroup.position.set(-0.02, -0.32, 0.4);

    const woodMat = new THREE.MeshStandardMaterial({ color: '#8a6943', roughness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#61676d', roughness: 0.42, metalness: 0.8 });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.88, 8), woodMat);
    shaft.rotation.x = Math.PI / 2 + 0.5;
    shaft.position.set(0, -0.22, 0.34);
    shaft.castShadow = true;

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.11, 0);
    bladeShape.lineTo(0.11, 0);
    bladeShape.lineTo(0.095, -0.2);
    bladeShape.lineTo(0, -0.26);
    bladeShape.lineTo(-0.095, -0.2);
    bladeShape.closePath();

    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bladeShape, { depth: 0.014, bevelEnabled: false }),
      steelMat
    );
    blade.rotation.x = 0.5;
    blade.position.set(0, -0.45, 0.68);
    blade.castShadow = true;

    this.shovelHandGroup.add(shaft, blade);
    this.shovelHandGroup.visible = false;
    this.rightArmPivot.add(this.shovelHandGroup);
  }

  private drawLcd(signal: number, vdi: number, pinpoint: boolean): void {
    const sigRound = Math.round(signal * 20);
    const key = `${sigRound}_${vdi}_${pinpoint ? 1 : 0}`;
    if (key === this.lastLcdKey) return;
    this.lastLcdKey = key;
    drawProDetectorLcd(this.lcdCtx, signal, vdi, pinpoint);
    this.lcdTex.needsUpdate = true;
  }

  public triggerDig(): void {
    if (this.isDigging) return;
    this.isDigging = true;
    this.digTimer = 0;
    this.detectorHandGroup.visible = false;
    this.backpackShovel.visible = false;
    this.shovelHandGroup.visible = true;
  }

  public getCoilWorldPosition(out = _coilWorld): THREE.Vector3 {
    this.coilTip.getWorldPosition(out);
    return out;
  }

  public update(
    delta: number,
    posX: number,
    posZ: number,
    facingYaw: number,
    isMoving: boolean,
    isSprinting: boolean,
    signal: number,
    vdi: number,
    pinpoint: boolean,
    canDig: boolean
  ): { stepTrigger: boolean } {
    const groundY = groundHeightAt(posX, posZ);
    this.root.position.set(posX, groundY, posZ);
    this.root.rotation.y = facingYaw;

    const moveRate = isSprinting ? 1.55 : 1.0;
    let stepTrigger = false;

    if (this.isDigging) {
      this.digTimer += delta;
      const t = this.digTimer / 0.72;
      if (t >= 1) {
        this.isDigging = false;
        this.shovelHandGroup.visible = false;
        this.backpackShovel.visible = true;
        this.detectorHandGroup.visible = true;
        this.torsoPivot.rotation.x = 0;
      } else {
        const swing = Math.sin(t * Math.PI);
        this.torsoPivot.rotation.x = swing * 0.42;
        this.rightArmPivot.rotation.set(-swing * 0.85, 0, 0);
        this.leftArmPivot.rotation.set(-swing * 0.45, 0, 0);
      }
    } else {
      // Stride legs & arms
      if (isMoving) {
        const prevSin = Math.sin(this.walkPhase);
        this.walkPhase += delta * 9.5 * moveRate;
        const curSin = Math.sin(this.walkPhase);
        if ((prevSin < 0 && curSin >= 0) || (prevSin > 0 && curSin <= 0)) {
          stepTrigger = true;
        }
        const legAmp = isSprinting ? 0.62 : 0.42;
        this.leftLegPivot.rotation.x = curSin * legAmp;
        this.rightLegPivot.rotation.x = -curSin * legAmp;
        this.leftArmPivot.rotation.x = -curSin * (legAmp * 0.75);
        this.torsoPivot.rotation.x = isSprinting ? 0.14 : 0.05;
        this.bodyPivot.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.045;
      } else {
        this.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.leftLegPivot.rotation.x, 0, 10, delta);
        this.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.rightLegPivot.rotation.x, 0, 10, delta);
        this.leftArmPivot.rotation.x = THREE.MathUtils.damp(this.leftArmPivot.rotation.x, 0, 10, delta);
        this.torsoPivot.rotation.x = THREE.MathUtils.damp(this.torsoPivot.rotation.x, 0, 10, delta);
        this.bodyPivot.position.y = THREE.MathUtils.damp(this.bodyPivot.position.y, 0, 10, delta);
      }

      // Natural sweeping motion of the metal detector across the earth
      const sweepSpeed = pinpoint ? 0.65 : isMoving ? 3.2 * moveRate : 2.1;
      this.sweepPhase += delta * sweepSpeed;
      const sweepAmp = pinpoint ? 0.06 : 0.36;
      const sweepAngle = Math.sin(this.sweepPhase) * sweepAmp;
      this.rightArmPivot.rotation.set(0.08, sweepAngle, -0.06);
    }

    // Update coil LED & projected ground scan ring
    if (canDig) {
      this.coilLedMat.color.set('#ffd452');
      this.coilLedMat.emissive.set('#ffbb24');
      this.scanRingMat.color.set('#ffd452');
      this.scanRingMat.opacity = 0.78;
    } else if (signal > 0.16) {
      this.coilLedMat.color.set('#8cf075');
      this.coilLedMat.emissive.set('#59d941');
      this.scanRingMat.color.set('#8cf075');
      this.scanRingMat.opacity = 0.55;
    } else {
      this.coilLedMat.color.set('#46d96e');
      this.coilLedMat.emissive.set('#2bd95b');
      this.scanRingMat.color.set('#59b870');
      this.scanRingMat.opacity = 0.32;
    }

    this.root.updateMatrixWorld();
    this.getCoilWorldPosition(_coilWorld);
    this.scanRing.position.set(
      _coilWorld.x,
      groundHeightAt(_coilWorld.x, _coilWorld.z) + 0.04,
      _coilWorld.z
    );
    const pulseScale = canDig ? 1.15 + Math.sin(performance.now() * 0.008) * 0.12 : 1.0;
    this.scanRing.scale.setScalar(pulseScale);

    this.drawLcd(signal, vdi, pinpoint);
    return { stepTrigger };
  }

  public dispose(): void {
    this.lcdTex.dispose();
    this.coilLedMat.dispose();
    this.scanRingMat.dispose();
    this.scanRing.geometry.dispose();
  }
}

export function resolveCharacterMovement(
  curX: number,
  curZ: number,
  nextX: number,
  nextZ: number
): { x: number; z: number; y: number } {
  // Expanded open-world playable boundary (-48m to +48m)
  let rx = THREE.MathUtils.clamp(nextX, -48, 48);
  let rz = THREE.MathUtils.clamp(nextZ, -48, 48);

  const playerRadius = 0.5;
  for (const col of WORLD_COLLIDERS) {
    const dx = rx - col.x;
    const dz = rz - col.z;
    const minDist = col.radius + playerRadius;
    const dist = Math.hypot(dx, dz);
    if (dist < minDist && dist > 1e-5) {
      const push = (minDist - dist) / dist;
      rx += dx * push;
      rz += dz * push;
    }
  }

  if (!Number.isFinite(rx) || !Number.isFinite(rz)) {
    rx = curX;
    rz = curZ;
  }

  const y = groundHeightAt(rx, rz);
  return { x: rx, z: rz, y };
}

// Realistic Pro Metal Detector assembly (Double-D spoked coil, clevis ears & wingnut, cam-lock carbon/alloy shafts, sculpted control unit)
function drawProDetectorLcd(
  ctx: CanvasRenderingContext2D,
  signal: number,
  vdi: number,
  pinpoint: boolean
): void {
  // Backlit rugged field-display background
  ctx.fillStyle = '#13241a';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#3f6e50';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 308);

  // Top Target-ID discrimination scale (Fe | Foil | Cu/Br | Ag | Au)
  const segments = 15;
  const activeSeg = signal > 0.14 ? Math.min(segments - 1, Math.floor((vdi / 99) * segments)) : -1;
  for (let i = 0; i < segments; i++) {
    const sx = 24 + i * 31;
    const isIron = i < 5;
    const isGold = i >= 11;
    if (i === activeSeg) {
      ctx.fillStyle = isIron ? '#ff7d52' : isGold ? '#ffd659' : '#7cf08f';
      ctx.fillRect(sx, 22, 26, 26);
    } else {
      ctx.fillStyle = isIron ? '#3d2821' : '#213a2a';
      ctx.fillRect(sx, 28, 26, 14);
    }
  }

  // Mode header & battery icon
  ctx.fillStyle = pinpoint ? '#ffd659' : '#8fdba0';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(pinpoint ? 'PINPOINT' : 'MULTI-FREQ', 24, 82);

  // Battery bars top-right
  ctx.strokeStyle = '#75b586';
  ctx.lineWidth = 3;
  ctx.strokeRect(426, 62, 54, 22);
  ctx.fillStyle = '#75b586';
  ctx.fillRect(480, 68, 6, 10);
  ctx.fillRect(431, 66, 14, 14);
  ctx.fillRect(447, 66, 14, 14);
  ctx.fillRect(463, 66, 12, 14);

  // Large VDI number readout
  ctx.fillStyle = signal > 0.14 ? (vdi >= 75 ? '#ffd866' : vdi < 46 ? '#f08e67' : '#9cf5ad') : '#557d63';
  ctx.font = 'bold 124px monospace';
  ctx.fillText(signal > 0.14 ? String(vdi).padStart(2, '0') : '--', 24, 210);

  // Right-side depth scale (5-30 cm)
  ctx.fillStyle = '#7fa68a';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('ГЛИБ.', 382, 122);
  const depthLevel = signal > 0.14 ? Math.max(1, Math.min(4, Math.round((1 - signal) * 4) + 1)) : 0;
  for (let d = 0; d < 4; d++) {
    ctx.fillStyle = d < depthLevel ? '#a6e8b3' : '#203628';
    ctx.fillRect(382, 134 + d * 24, 96, 16);
  }

  // Bottom Signal Strength Bargraph
  const bars = 16;
  const filled = Math.round(signal * bars);
  for (let i = 0; i < bars; i++) {
    ctx.fillStyle = i < filled ? (i >= 12 ? '#ffd659' : '#7ae890') : '#1f3627';
    ctx.fillRect(24 + i * 29, 250, 22, 42);
  }
}

function buildProMetalDetectorAssembly(
  lcdTex: THREE.CanvasTexture,
  statusLedMat: THREE.MeshStandardMaterial,
  coilTip: THREE.Object3D
): THREE.Group {
  const grp = new THREE.Group();

  const carbonMat = new THREE.MeshStandardMaterial({ color: '#1b1f23', roughness: 0.42, metalness: 0.35 });
  const housingMat = new THREE.MeshStandardMaterial({ color: '#24292e', roughness: 0.48, metalness: 0.22 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#141618', roughness: 0.88, metalness: 0.04 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: '#9ba6b0', roughness: 0.25, metalness: 0.88 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#d49b2a', roughness: 0.38, metalness: 0.55 });
  const triggerMat = new THREE.MeshStandardMaterial({ color: '#c44b2b', roughness: 0.45, metalness: 0.2 });
  const coilBodyMat = new THREE.MeshStandardMaterial({ color: '#191c1f', roughness: 0.56, metalness: 0.18 });
  const lcdMat = new THREE.MeshStandardMaterial({
    map: lcdTex,
    emissiveMap: lcdTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.78,
    roughness: 0.18,
  });

  // 1. Ergonomic Rubberized Pistol Grip + Pinpoint Trigger
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.027, 0.145, 10), rubberMat);
  grip.rotation.x = 0.24;
  grip.castShadow = true;
  grp.add(grip);

  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.026, 0.024), triggerMat);
  trigger.position.set(0, 0.032, 0.028);
  grp.add(trigger);

  // Rear forearm support bar + U-shaped armrest cuff + foam liner
  const rearStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.3, 8), carbonMat);
  rearStem.rotation.x = Math.PI / 2 - 0.34;
  rearStem.position.set(0, 0.045, -0.14);
  grp.add(rearStem);

  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 7, 14, Math.PI * 1.15), housingMat);
  cuff.position.set(0, 0.09, -0.26);
  cuff.rotation.z = -Math.PI * 0.075;
  grp.add(cuff);

  // 2. Sculpted Control Pod ("Голова" металошукача) with beveled screen bezel, buttons & speaker grille
  const pod = new THREE.Group();
  pod.position.set(0, 0.105, 0.045);
  pod.rotation.x = -0.46;

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.102, 0.048), rubberMat);
  bezel.castShadow = true;
  pod.add(bezel);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.092, 0.056), housingMat);
  pod.add(chassis);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.102, 0.064), lcdMat);
  screen.position.set(0, 0.008, -0.0295);
  screen.rotation.y = Math.PI;
  pod.add(screen);

  // Tactile buttons below LCD + status LED
  for (let b = -2; b <= 2; b++) {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0055, 0.0055, 0.008, 8),
      b === 0 ? triggerMat : accentMat
    );
    btn.rotation.x = Math.PI / 2;
    btn.position.set(b * 0.019, -0.032, -0.029);
    pod.add(btn);
  }
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), statusLedMat);
  led.position.set(0.046, 0.038, -0.029);
  pod.add(led);

  // Knurled 5-pin coil connector plug at back of pod
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 8), alloyMat);
  plug.rotation.x = Math.PI / 2;
  plug.position.set(0, -0.02, 0.036);
  pod.add(plug);
  grp.add(pod);

  // 3. Telescopic Upper Carbon & Lower Alloy Shafts + Cam-Lock Clamps
  const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.62, 10), carbonMat);
  upperShaft.rotation.x = Math.PI / 2 + 0.56;
  upperShaft.position.set(0, -0.13, 0.27);
  upperShaft.castShadow = true;
  grp.add(upperShaft);

  // Cam-lock collar with latch lever
  const lockCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.055, 10), rubberMat);
  lockCollar.rotation.x = Math.PI / 2 + 0.56;
  lockCollar.position.set(0, -0.3, 0.52);
  grp.add(lockCollar);

  const lockLever = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.04, 0.018), triggerMat);
  lockLever.position.set(0.022, -0.29, 0.51);
  grp.add(lockLever);

  const lowerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.62, 10), alloyMat);
  lowerShaft.rotation.x = Math.PI / 2 + 0.56;
  lowerShaft.position.set(0, -0.47, 0.77);
  lowerShaft.castShadow = true;
  grp.add(lowerShaft);

  // Helical waterproof cable tightly coiled along shaft
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const ang = t * Math.PI * 12;
    pts.push(
      new THREE.Vector3(
        Math.cos(ang) * 0.022,
        -0.05 - t * 0.58 + Math.sin(ang) * 0.012,
        0.14 + t * 0.87
      )
    );
  }
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.0045, 5, false),
    rubberMat
  );
  grp.add(cable);

  // 4. Authentic 11" Double-D (DD) Open-Frame Search Coil + Clevis Ears + Tightening Bolt
  const coilPivot = new THREE.Group();
  coilPivot.position.set(0, -0.66, 1.04);

  // Clevis mounting ears & knurled wingnut bolt
  for (const ex of [-0.018, 0.018]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.038, 0.044), coilBodyMat);
    ear.position.set(ex, 0.024, -0.02);
    coilPivot.add(ear);
  }
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 8), alloyMat);
  bolt.rotation.z = Math.PI / 2;
  bolt.position.set(0, 0.032, -0.02);
  coilPivot.add(bolt);

  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.019, 8, 28), coilBodyMat);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.scale.set(0.92, 1.18, 1);
  outerRim.castShadow = true;
  coilPivot.add(outerRim);

  // Subtle gold/amber Pro brand trim stripe on top of rim
  const trimStripe = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.0055, 6, 28), accentMat);
  trimStripe.rotation.x = Math.PI / 2;
  trimStripe.scale.set(0.92, 1.18, 1);
  trimStripe.position.y = 0.016;
  coilPivot.add(trimStripe);

  // Characteristic interlocking Double-D internal structural ribs
  const dLeft = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.01, 6, 18, Math.PI), coilBodyMat);
  dLeft.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  dLeft.position.set(-0.028, 0.002, 0);
  dLeft.scale.set(1.55, 0.85, 1);
  coilPivot.add(dLeft);

  const dRight = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.01, 6, 18, Math.PI), coilBodyMat);
  dRight.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
  dRight.position.set(0.028, 0.002, 0);
  dRight.scale.set(1.55, 0.85, 1);
  coilPivot.add(dRight);

  const centerSpine = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.42), coilBodyMat);
  coilPivot.add(centerSpine);

  const cableStrain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.04, 6), statusLedMat);
  cableStrain.position.set(0.02, 0.026, -0.09);
  cableStrain.rotation.x = 0.5;
  coilPivot.add(cableStrain);

  coilPivot.add(coilTip);
  grp.add(coilPivot);
  return grp;
}

// Dedicated First-Person ("Своїми очима") ViewModel attached to the camera
// Frames the hand, detailed control pod + Target-ID LCD, telescopic carbon/alloy shaft, and 11" Double-D Coil clearly in view
export class FirstPersonViewRig {
  public readonly root = new THREE.Group();
  private readonly sweepPivot = new THREE.Group();
  private readonly detectorGroup = new THREE.Group();
  private readonly shovelGroup = new THREE.Group();
  private readonly coilTip = new THREE.Object3D();
  private readonly coilLedMat: THREE.MeshStandardMaterial;

  private lcdCanvas: HTMLCanvasElement;
  private lcdCtx: CanvasRenderingContext2D;
  private lcdTex: THREE.CanvasTexture;
  private lastLcdKey = '';

  private sweepPhase = 0;
  private bobPhase = 0;
  private digTimer = 0;
  private isDigging = false;

  constructor() {
    this.root.name = 'FirstPerson_Detector_View';
    this.root.add(this.sweepPivot);

    this.lcdCanvas = document.createElement('canvas');
    this.lcdCanvas.width = 512;
    this.lcdCanvas.height = 320;
    this.lcdCtx = this.lcdCanvas.getContext('2d')!;
    this.lcdTex = new THREE.CanvasTexture(this.lcdCanvas);
    this.lcdTex.colorSpace = THREE.SRGBColorSpace;
    this.drawLcd(0, 0, false);

    this.coilLedMat = new THREE.MeshStandardMaterial({
      color: '#46d96e',
      emissive: new THREE.Color('#2bd95b'),
      emissiveIntensity: 1.25,
      roughness: 0.28,
    });

    this.buildDetectorViewModel();
    this.buildShovelViewModel();
  }

  private buildDetectorViewModel(): void {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: '#465438', roughness: 0.86 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: '#22211e', roughness: 0.8 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: '#1b1f23', roughness: 0.4, metalness: 0.35 });
    const housingMat = new THREE.MeshStandardMaterial({ color: '#24292e', roughness: 0.48, metalness: 0.22 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: '#141618', roughness: 0.88, metalness: 0.04 });
    const alloyMat = new THREE.MeshStandardMaterial({ color: '#9ba6b0', roughness: 0.24, metalness: 0.88 });
    const accentMat = new THREE.MeshStandardMaterial({ color: '#d49b2a', roughness: 0.36, metalness: 0.58 });
    const triggerMat = new THREE.MeshStandardMaterial({ color: '#c44b2b', roughness: 0.45, metalness: 0.2 });
    const coilBodyMat = new THREE.MeshStandardMaterial({ color: '#191c1f', roughness: 0.54, metalness: 0.18 });
    const lcdMat = new THREE.MeshStandardMaterial({
      map: this.lcdTex,
      emissiveMap: this.lcdTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.82,
      roughness: 0.18,
    });

    // Forearm & gloved hand gripping handle
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.28, 5, 10), sleeveMat);
    forearm.position.set(0.32, -0.39, -0.22);
    forearm.rotation.set(1.2, 0.0, 0.34);
    this.detectorGroup.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.047, 10, 8), gloveMat);
    hand.position.set(0.23, -0.3, -0.41);
    hand.scale.set(0.92, 0.9, 1.15);
    this.detectorGroup.add(hand);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.13, 10), rubberMat);
    grip.position.set(0.23, -0.32, -0.41);
    grip.rotation.x = 0.26;
    this.detectorGroup.add(grip);

    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.024, 0.022), triggerMat);
    trigger.position.set(0.225, -0.295, -0.445);
    this.detectorGroup.add(trigger);

    // Sculpted Control Pod ("Голова") with rubber bumper, speaker slots, buttons & 512x320 backlit LCD
    const boxPivot = new THREE.Group();
    boxPivot.position.set(0.21, -0.205, -0.47);
    boxPivot.rotation.set(-0.34, -0.28, 0.06);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.098, 0.046), rubberMat);
    boxPivot.add(bumper);

    const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.088, 0.054), housingMat);
    boxPivot.add(ctrlBox);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.096, 0.06), lcdMat);
    screen.position.set(0, 0.008, 0.0285);
    boxPivot.add(screen);

    for (let b = -2; b <= 2; b++) {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.005, 0.007, 8),
        b === 0 ? triggerMat : accentMat
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(b * 0.018, -0.029, 0.028);
      boxPivot.add(btn);
    }
    const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 6, 6), this.coilLedMat);
    statusLed.position.set(0.042, 0.034, 0.0285);
    boxPivot.add(statusLed);

    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.03, 8), alloyMat);
    plug.rotation.x = Math.PI / 2;
    plug.position.set(0, -0.018, -0.034);
    boxPivot.add(plug);

    this.detectorGroup.add(boxPivot);

    // Pro Telescopic Shaft from grip (0.215, -0.28, -0.46) down-forward to 11" DD Coil (0.02, -0.46, -1.24)
    const startPt = new THREE.Vector3(0.215, -0.28, -0.46);
    const endPt = new THREE.Vector3(0.02, -0.46, -1.24);
    const shaftVec = new THREE.Vector3().subVectors(endPt, startPt);
    const shaftLen = shaftVec.length();

    const shaftGroup = new THREE.Group();
    shaftGroup.position.copy(startPt);
    shaftGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), shaftVec.clone().normalize());

    const upperShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.017, shaftLen * 0.5, 10),
      carbonMat
    );
    upperShaft.position.y = shaftLen * 0.25;
    shaftGroup.add(upperShaft);

    const lockCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.023, 0.023, 0.048, 10),
      rubberMat
    );
    lockCollar.position.y = shaftLen * 0.5;
    shaftGroup.add(lockCollar);

    const lockLever = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.038, 0.016), triggerMat);
    lockLever.position.set(0.022, shaftLen * 0.5, 0);
    shaftGroup.add(lockLever);

    const lowerShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.013, shaftLen * 0.5, 10),
      alloyMat
    );
    lowerShaft.position.y = shaftLen * 0.75;
    shaftGroup.add(lowerShaft);

    // Helical cable spiraling neatly down shaft
    const cablePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const a = t * Math.PI * 12;
      cablePts.push(new THREE.Vector3(Math.cos(a) * 0.02, t * shaftLen * 0.95, Math.sin(a) * 0.02));
    }
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 28, 0.004, 5, false),
      rubberMat
    );
    shaftGroup.add(cable);
    this.detectorGroup.add(shaftGroup);

    // Authentic 11" Double-D (DD) Open-Webbed Search Coil clearly visible at (0.02, -0.46, -1.24)
    const coilPivot = new THREE.Group();
    coilPivot.position.copy(endPt);
    coilPivot.rotation.set(0.26, 0.14, 0.04);

    // Clevis mounting ears & wingnut bolt
    for (const ex of [-0.016, 0.016]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.034, 0.04), coilBodyMat);
      ear.position.set(ex, 0.022, 0.02);
      coilPivot.add(ear);
    }
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.055, 8), alloyMat);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0, 0.03, 0.02);
    coilPivot.add(bolt);

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.019, 8, 28), coilBodyMat);
    outerRim.rotation.x = Math.PI / 2;
    outerRim.scale.set(0.92, 1.18, 1);
    coilPivot.add(outerRim);

    const trimStripe = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.0055, 6, 28), accentMat);
    trimStripe.rotation.x = Math.PI / 2;
    trimStripe.scale.set(0.92, 1.18, 1);
    trimStripe.position.y = 0.016;
    coilPivot.add(trimStripe);

    // Interlocking Double-D internal structural D-spokes
    const dLeft = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.0095, 6, 18, Math.PI), coilBodyMat);
    dLeft.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    dLeft.position.set(-0.026, 0.002, 0);
    dLeft.scale.set(1.55, 0.85, 1);
    coilPivot.add(dLeft);

    const dRight = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.0095, 6, 18, Math.PI), coilBodyMat);
    dRight.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
    dRight.position.set(0.026, 0.002, 0);
    dRight.scale.set(1.55, 0.85, 1);
    coilPivot.add(dRight);

    const centerRib = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.02, 0.4), coilBodyMat);
    coilPivot.add(centerRib);

    const strainLed = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.035, 6), this.coilLedMat);
    strainLed.position.set(0.02, 0.024, 0.085);
    strainLed.rotation.x = -0.5;
    coilPivot.add(strainLed);

    coilPivot.add(this.coilTip);
    this.detectorGroup.add(coilPivot);
    this.sweepPivot.add(this.detectorGroup);
  }

  private buildShovelViewModel(): void {
    const woodMat = new THREE.MeshStandardMaterial({ color: '#8a6943', roughness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#757d84', roughness: 0.36, metalness: 0.85 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: '#22211e', roughness: 0.8 });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.78, 8), woodMat);
    shaft.rotation.x = Math.PI / 2 - 0.38;
    shaft.position.set(0.08, -0.26, -0.64);
    this.shovelGroup.add(shaft);

    const gripHand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), gloveMat);
    gripHand.position.set(0.12, -0.2, -0.44);
    this.shovelGroup.add(gripHand);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.1, 0);
    bladeShape.lineTo(0.1, 0);
    bladeShape.lineTo(0.085, -0.18);
    bladeShape.lineTo(0, -0.24);
    bladeShape.lineTo(-0.085, -0.18);
    bladeShape.closePath();

    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bladeShape, { depth: 0.012, bevelEnabled: false }),
      steelMat
    );
    blade.position.set(0.05, -0.4, -0.98);
    blade.rotation.x = -0.35;
    this.shovelGroup.add(blade);

    this.shovelGroup.visible = false;
    this.sweepPivot.add(this.shovelGroup);
  }

  private drawLcd(signal: number, vdi: number, pinpoint: boolean): void {
    const sigRound = Math.round(signal * 20);
    const key = `${sigRound}_${vdi}_${pinpoint ? 1 : 0}`;
    if (key === this.lastLcdKey) return;
    this.lastLcdKey = key;
    drawProDetectorLcd(this.lcdCtx, signal, vdi, pinpoint);
    this.lcdTex.needsUpdate = true;
  }

  public triggerDig(): void {
    if (this.isDigging) return;
    this.isDigging = true;
    this.digTimer = 0;
    this.detectorGroup.visible = false;
    this.shovelGroup.visible = true;
  }

  public getCoilWorldPosition(out = _coilWorld): THREE.Vector3 {
    this.coilTip.getWorldPosition(out);
    return out;
  }

  public update(
    delta: number,
    isMoving: boolean,
    isSprinting: boolean,
    signal: number,
    vdi: number,
    pinpoint: boolean,
    canDig: boolean
  ): { stepTrigger: boolean } {
    let stepTrigger = false;
    const rate = isSprinting ? 1.55 : 1.0;

    if (this.isDigging) {
      this.digTimer += delta;
      const t = this.digTimer / 0.72;
      if (t >= 1) {
        this.isDigging = false;
        this.shovelGroup.visible = false;
        this.detectorGroup.visible = true;
        this.sweepPivot.position.set(0, 0, 0);
        this.sweepPivot.rotation.set(0, 0, 0);
      } else {
        const thrust = Math.sin(t * Math.PI);
        this.sweepPivot.position.set(0, -thrust * 0.16, -thrust * 0.24);
        this.sweepPivot.rotation.set(-thrust * 0.45, 0, 0);
      }
    } else {
      if (isMoving) {
        const prev = Math.sin(this.bobPhase);
        this.bobPhase += delta * 9.5 * rate;
        const cur = Math.sin(this.bobPhase);
        if ((prev < 0 && cur >= 0) || (prev > 0 && cur <= 0)) {
          stepTrigger = true;
        }
        this.sweepPivot.position.y = Math.abs(Math.cos(this.bobPhase)) * 0.018;
      } else {
        this.sweepPivot.position.y = THREE.MathUtils.damp(this.sweepPivot.position.y, 0, 10, delta);
      }

      const sweepSpeed = pinpoint ? 0.6 : isMoving ? 2.8 * rate : 1.7;
      this.sweepPhase += delta * sweepSpeed;
      const amp = pinpoint ? 0.04 : 0.22;
      const ang = Math.sin(this.sweepPhase) * amp;
      this.sweepPivot.rotation.set(0, ang, -ang * 0.15);
      this.sweepPivot.position.x = -ang * 0.14;
    }

    if (canDig) {
      this.coilLedMat.color.set('#ffd452');
      this.coilLedMat.emissive.set('#ffbb24');
    } else if (signal > 0.16) {
      this.coilLedMat.color.set('#8cf075');
      this.coilLedMat.emissive.set('#59d941');
    } else {
      this.coilLedMat.color.set('#46d96e');
      this.coilLedMat.emissive.set('#2bd95b');
    }

    this.drawLcd(signal, vdi, pinpoint);
    return { stepTrigger };
  }

  public dispose(): void {
    this.lcdTex.dispose();
    this.coilLedMat.dispose();
  }
}
