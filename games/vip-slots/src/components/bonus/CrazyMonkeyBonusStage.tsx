import React, { useEffect, useRef, useState } from 'react';
import { Shield, Sparkles, Trophy } from 'lucide-react';
import { MONKEY_LINE_PRESETS, type RopeOutcomeType } from '../../engines/crazyMonkeyEngine';
import type { MonkeyBonusSceneState } from '../CrazyMonkeyGame';
import { soundEngine } from '../../audio/soundEngine';

interface CrazyMonkeyBonusStageProps {
  bonusScene: MonkeyBonusSceneState;
  isSandboxMode: boolean;
  onExitSandbox?: () => void;
  onPullRope: (ropeIdx: number) => void;
  onPickSuperTablet: (tabletIdx: 0 | 1) => void;
  onFinishBonus: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'spark' | 'leaf' | 'coin' | 'dust' | 'star';
}

interface FloatingLabel {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface RicochetBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  kind: 'helmet' | RopeOutcomeType;
  life: number;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function preloadImage(src: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = src;
  return img;
}

function drawShadedCoconut(ctx: CanvasRenderingContext2D, r: number): void {
  const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.12, 0, 0, r);
  grad.addColorStop(0, '#9e5c2b');
  grad.addColorStop(0.55, '#592e11');
  grad.addColorStop(1, '#261004');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#180902';
  ctx.stroke();

  // Fibrous ridges & 3 signature coconut eyes
  ctx.strokeStyle = 'rgba(40,16,5,0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-r * 0.1, r * 0.15, r * 0.58, 0.3, 1.8);
  ctx.stroke();

  ctx.fillStyle = '#1a0a03';
  const eyes: Array<[number, number]> = [
    [-r * 0.24, -r * 0.22],
    [r * 0.12, -r * 0.28],
    [-r * 0.04, -r * 0.03],
  ];
  for (const [ex, ey] of eyes) {
    ctx.beginPath();
    ctx.ellipse(ex, ey, r * 0.12, r * 0.15, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Specular rim
  ctx.fillStyle = 'rgba(255,222,180,0.22)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.26, r * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShadedBrick(ctx: CanvasRenderingContext2D, size: number): void {
  const w = size * 1.35;
  const h = size * 0.72;
  const d = size * 0.34;

  // Top face
  const topGrad = ctx.createLinearGradient(-w / 2, -h / 2 - d, w / 2, -h / 2);
  topGrad.addColorStop(0, '#f87171');
  topGrad.addColorStop(1, '#dc2626');
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.48, -h * 0.3);
  ctx.lineTo(w * 0.32, -h * 0.3);
  ctx.lineTo(w * 0.52, -h * 0.3 - d);
  ctx.lineTo(-w * 0.28, -h * 0.3 - d);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Front face
  const frontGrad = ctx.createLinearGradient(-w / 2, -h * 0.3, w / 2, h * 0.55);
  frontGrad.addColorStop(0, '#dc2626');
  frontGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = frontGrad;
  ctx.fillRect(-w * 0.48, -h * 0.3, w * 0.8, h * 0.82);
  ctx.strokeRect(-w * 0.48, -h * 0.3, w * 0.8, h * 0.82);

  // Right bevel face
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(w * 0.32, -h * 0.3);
  ctx.lineTo(w * 0.52, -h * 0.3 - d);
  ctx.lineTo(w * 0.52, h * 0.52 - d);
  ctx.lineTo(w * 0.32, h * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brick holes on top
  ctx.fillStyle = '#450a0a';
  for (const hx of [-w * 0.06, w * 0.16]) {
    ctx.beginPath();
    ctx.ellipse(hx, -h * 0.3 - d * 0.5, size * 0.1, size * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAnvilFallback(ctx: CanvasRenderingContext2D, r: number): void {
  const grad = ctx.createLinearGradient(-r, -r * 0.6, r, r * 0.7);
  grad.addColorStop(0, '#cbd5e1');
  grad.addColorStop(0.5, '#64748b');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.95, -r * 0.32);
  ctx.lineTo(r * 0.85, -r * 0.32);
  ctx.lineTo(r * 0.55, r * 0.05);
  ctx.lineTo(r * 0.4, r * 0.35);
  ctx.lineTo(r * 0.75, r * 0.65);
  ctx.lineTo(-r * 0.65, r * 0.65);
  ctx.lineTo(-r * 0.35, r * 0.32);
  ctx.lineTo(-r * 0.45, -r * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawHardHat(ctx: CanvasRenderingContext2D, radius: number): void {
  const dome = ctx.createRadialGradient(-radius * 0.3, -radius * 0.65, radius * 0.1, 0, -radius * 0.25, radius * 1.1);
  dome.addColorStop(0, '#fef08a');
  dome.addColorStop(0.55, '#facc15');
  dome.addColorStop(1, '#b45309');
  ctx.fillStyle = dome;
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center ridge
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.roundRect(-radius * 0.16, -radius * 1.04, radius * 0.32, radius * 0.78, 4);
  ctx.fill();
  ctx.stroke();

  // Front brim
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.roundRect(-radius * 1.15, -radius * 0.12, radius * 2.3, radius * 0.24, 5);
  ctx.fill();
  ctx.stroke();
}

function drawArticulatedMonkey(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale: number;
    time: number;
    mood: MonkeyBonusSceneState['monkeyMood'];
    hasHelmet: boolean;
    facingDir: number;
  }
): void {
  const { x, y, scale, time, mood, hasHelmet, facingDir } = opts;

  const isWalking = mood === 'moving';
  const isJumping = mood === 'jumping';
  const isHappy = mood === 'happy';
  const isBonked = mood === 'bonked';
  const isShielded = mood === 'shielded';

  const walkCycle = isWalking ? Math.sin(time * 22) : 0;
  const breathe = Math.sin(time * 4.5) * 2.2;
  const happyJump = isHappy ? Math.abs(Math.sin(time * 12)) * 12 : 0;
  const bodyTilt = isBonked ? 0.14 : isWalking ? walkCycle * 0.08 * facingDir : 0;

  ctx.save();
  ctx.translate(x, y - happyJump);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.save();
  ctx.translate(0, 56 + happyJump);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 0, isJumping ? 28 : 38, isJumping ? 8 : 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.rotate(bodyTilt);
  ctx.translate(0, breathe);

  // Expressive curled tail
  ctx.save();
  const tailWag = Math.sin(time * (isHappy ? 12 : 4)) * 0.22;
  ctx.rotate(tailWag);
  ctx.strokeStyle = '#5c2808';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 30);
  ctx.bezierCurveTo(56, 28, 62, -14, 38, -22);
  ctx.stroke();
  ctx.strokeStyle = '#9a4a12';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Legs
  const leftLegY = isWalking ? Math.max(0, walkCycle) * -8 : isJumping ? -10 : 0;
  const rightLegY = isWalking ? Math.max(0, -walkCycle) * -8 : isJumping ? -10 : 0;
  for (const [lx, ly] of [
    [-16, 44 + leftLegY],
    [16, 44 + rightLegY],
  ] as Array<[number, number]>) {
    ctx.strokeStyle = '#7c360b';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx * 0.7, 26);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.fillStyle = '#f6c385';
    ctx.strokeStyle = '#3d1904';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(lx + (lx < 0 ? -3 : 3), ly + 5, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Torso with warm shaded fur gradient
  const furGrad = ctx.createRadialGradient(-8, 6, 4, 0, 14, 34);
  furGrad.addColorStop(0, '#b85c1b');
  furGrad.addColorStop(0.65, '#85390c');
  furGrad.addColorStop(1, '#4a1d04');
  ctx.fillStyle = furGrad;
  ctx.strokeStyle = '#331202';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 14, 25, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Belly patch
  const bellyGrad = ctx.createRadialGradient(-3, 12, 2, 0, 16, 22);
  bellyGrad.addColorStop(0, '#fde68a');
  bellyGrad.addColorStop(1, '#e7a960');
  ctx.fillStyle = bellyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 17, 15, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Articulated arms
  const raiseUp = isJumping || isHappy;
  const armAngleL = raiseUp ? -2.35 + Math.sin(time * 14) * 0.2 : isShielded ? -1.4 : 0.45 + walkCycle * 0.4;
  const armAngleR = raiseUp ? -0.8 - Math.sin(time * 14) * 0.2 : isShielded ? -1.75 : -0.45 - walkCycle * 0.4;

  for (const [sx, ang] of [
    [-21, armAngleL],
    [21, armAngleR],
  ] as Array<[number, number]>) {
    ctx.save();
    ctx.translate(sx, 2);
    ctx.rotate(ang);
    ctx.strokeStyle = '#7c360b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 26);
    ctx.stroke();
    ctx.fillStyle = '#f6c385';
    ctx.strokeStyle = '#3d1904';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 28, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Ears
  for (const ex of [-29, 29]) {
    ctx.fillStyle = '#85390c';
    ctx.strokeStyle = '#331202';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(ex, -28, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f6c385';
    ctx.beginPath();
    ctx.arc(ex, -28, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  const headGrad = ctx.createRadialGradient(-7, -34, 4, 0, -26, 30);
  headGrad.addColorStop(0, '#c0611d');
  headGrad.addColorStop(0.65, '#85390c');
  headGrad.addColorStop(1, '#4a1d04');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = '#331202';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -27, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair tuft
  ctx.fillStyle = '#7c360b';
  ctx.beginPath();
  ctx.moveTo(-7, -53);
  ctx.lineTo(-2, -62);
  ctx.lineTo(3, -53);
  ctx.lineTo(9, -60);
  ctx.lineTo(10, -51);
  ctx.closePath();
  ctx.fill();

  // Face mask + snout
  ctx.fillStyle = '#f8cb92';
  ctx.beginPath();
  ctx.ellipse(-9, -32, 9.5, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -32, 9.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -18, 21, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244,63,94,0.28)';
  ctx.beginPath();
  ctx.ellipse(-15, -21, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(15, -21, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (blinking or X when bonked)
  const blink = !isBonked && !isJumping && Math.sin(time * 2.1) > 0.96;
  if (isBonked) {
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const ex of [-9, 9]) {
      ctx.beginPath();
      ctx.moveTo(ex - 4, -36);
      ctx.lineTo(ex + 4, -29);
      ctx.moveTo(ex + 4, -36);
      ctx.lineTo(ex - 4, -29);
      ctx.stroke();
    }
  } else if (blink) {
    ctx.strokeStyle = '#291509';
    ctx.lineWidth = 2.4;
    for (const ex of [-9, 9]) {
      ctx.beginPath();
      ctx.moveTo(ex - 5, -32);
      ctx.lineTo(ex + 5, -32);
      ctx.stroke();
    }
  } else {
    for (const ex of [-9, 9]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -32, 5.2, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(ex + facingDir * 1.1, -32, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 1, -33.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Nostrils
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.arc(-4, -23, 2, 0, Math.PI * 2);
  ctx.arc(4, -23, 2, 0, Math.PI * 2);
  ctx.fill();

  // Mouth (classic Crazy Monkey wide toothy grin / happy open laugh / bonked O)
  if (isBonked) {
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(0, -13, 5.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isHappy) {
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#3d1904';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -17);
    ctx.quadraticCurveTo(0, -13, 14, -17);
    ctx.quadraticCurveTo(0, -1, -14, -17);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-10, -16, 20, 4);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#3d1904';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, -16);
    ctx.quadraticCurveTo(0, -6, 13, -16);
    ctx.quadraticCurveTo(0, -12, -13, -16);
    ctx.fill();
    ctx.stroke();
  }

  // Construction Hard Hat on head
  if (hasHelmet) {
    ctx.save();
    ctx.translate(0, -45);
    drawHardHat(ctx, 27);
    ctx.restore();
  }

  // Orbiting 3D golden stars when bonked
  if (isBonked) {
    for (let i = 0; i < 3; i++) {
      const a = time * 5.2 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 26;
      const sy = -62 + Math.sin(a) * 7;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const rad = p % 2 === 0 ? 6.5 : 2.8;
        const pa = (p * Math.PI) / 5;
        if (p === 0) ctx.moveTo(Math.cos(pa) * rad, Math.sin(pa) * rad);
        else ctx.lineTo(Math.cos(pa) * rad, Math.sin(pa) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

export const CrazyMonkeyBonusStage: React.FC<CrazyMonkeyBonusStageProps> = ({
  bonusScene,
  isSandboxMode,
  onExitSandbox,
  onPullRope,
  onPickSuperTablet,
  onFinishBonus,
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const superCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredRopeIdx, setHoveredRopeIdx] = useState<number | null>(null);
  const [rollupAmount, setRollupAmount] = useState(0);

  // Refs synced for 60fps Canvas loop without re-subscribing RAF
  const sceneRef = useRef(bonusScene);
  sceneRef.current = bonusScene;
  const hoverRef = useRef<number | null>(null);
  hoverRef.current = hoveredRopeIdx;

  const imagesRef = useRef<{
    bg: HTMLImageElement | null;
    bananas: HTMLImageElement | null;
    anvil: HTMLImageElement | null;
    shrineBg: HTMLImageElement | null;
    mascot: HTMLImageElement | null;
  }>({
    bg: null,
    bananas: null,
    anvil: null,
    shrineBg: null,
    mascot: null,
  });

  useEffect(() => {
    imagesRef.current = {
      bg: preloadImage(`${import.meta.env.BASE_URL}src/assets/images/cm_ropes_jungle_stage_1796626842168.jpg`),
      bananas: preloadImage(`${import.meta.env.BASE_URL}src/assets/images/symbols/cm_bananas.png`),
      anvil: preloadImage(`${import.meta.env.BASE_URL}src/assets/images/symbols/cm_anvil.png`),
      shrineBg: preloadImage(`${import.meta.env.BASE_URL}src/assets/images/jungle_monkey_bg_1796620079826.jpg`),
      mascot: preloadImage(`${import.meta.env.BASE_URL}src/assets/images/symbols/cm_mascot.png`),
    };
  }, []);

  // Mutable animation simulation state for Stage 1 (5 ropes)
  const simRef = useRef({
    monkeyX: 0.5,
    monkeyYOffset: 0,
    facingDir: 1,
    ropeStretch: [0, 0, 0, 0, 0],
    ropeVelocity: [0, 0, 0, 0, 0],
    dropY: -40,
    dropVy: 0,
    dropRot: 0,
    dropActiveKey: '',
    lastResolvedKey: '',
    shakeMag: 0,
    flashAlpha: 0,
    flashColor: '#facc15',
    particles: [] as Particle[],
    labels: [] as FloatingLabel[],
    ricochets: [] as RicochetBody[],
  });

  // Trigger physics events on state changes
  useEffect(() => {
    const sim = simRef.current;
    if (bonusScene.stage !== 'ropes') return;

    const dropKey = bonusScene.fallingItem
      ? `${bonusScene.fallingItem.ropeIdx}-${bonusScene.fallingItem.dropped}`
      : '';
    if (bonusScene.fallingItem?.dropped && sim.dropActiveKey !== dropKey) {
      sim.dropActiveKey = dropKey;
      sim.dropY = -34;
      sim.dropVy = 85;
      sim.dropRot = 0;
      // Snap rope elastic recoil when released
      sim.ropeVelocity[bonusScene.fallingItem.ropeIdx] = -140;
    }

    const resolvedCount = bonusScene.pulled.filter(Boolean).length;
    const resolvedKey = `${resolvedCount}-${bonusScene.monkeyMood}-${bonusScene.helmetIntact}-${bonusScene.stage1Mult}`;
    if (
      sim.lastResolvedKey !== resolvedKey &&
      (bonusScene.monkeyMood === 'happy' ||
        bonusScene.monkeyMood === 'shielded' ||
        bonusScene.monkeyMood === 'bonked')
    ) {
      sim.lastResolvedKey = resolvedKey;
      const rx = 0.14 + bonusScene.monkeyPosIdx * 0.18;

      if (bonusScene.monkeyMood === 'happy') {
        // Banana burst & floating +xN label
        const lastIdx = bonusScene.monkeyPosIdx;
        const mult = bonusScene.ropes[lastIdx]?.multiplier ?? 5;
        for (let i = 0; i < 24; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 70 + Math.random() * 190;
          sim.particles.push({
            x: rx,
            y: 0.72,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 90,
            size: 4 + Math.random() * 6,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 9,
            life: 0,
            maxLife: 0.8 + Math.random() * 0.45,
            color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#facc15' : '#4ade80',
            kind: i % 4 === 0 ? 'leaf' : 'spark',
          });
        }
        sim.labels.push({
          x: rx,
          y: 0.56,
          vy: -58,
          text: `+×${mult}`,
          color: '#fde047',
          life: 0,
          maxLife: 1.35,
        });
      } else if (bonusScene.monkeyMood === 'shielded') {
        // Metallic helmet sparks + helmet & hazard flying off!
        sim.shakeMag = 7;
        sim.flashAlpha = 0.32;
        sim.flashColor = '#fde047';
        const hazardType = bonusScene.ropes[bonusScene.monkeyPosIdx]?.type ?? 'anvil';
        for (let i = 0; i < 26; i++) {
          const ang = -Math.PI + Math.random() * Math.PI;
          const spd = 120 + Math.random() * 240;
          sim.particles.push({
            x: rx,
            y: 0.62,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            size: 3 + Math.random() * 4.5,
            rot: 0,
            vRot: 0,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.3,
            color: i % 2 === 0 ? '#fef08a' : '#38bdf8',
            kind: 'spark',
          });
        }
        sim.ricochets.push(
          {
            x: rx,
            y: 0.62,
            vx: rx < 0.5 ? 210 : -210,
            vy: -240,
            rot: 0,
            vRot: 11,
            kind: hazardType,
            life: 0,
          },
          {
            x: rx,
            y: 0.58,
            vx: rx < 0.5 ? -160 : 160,
            vy: -290,
            rot: 0,
            vRot: -14,
            kind: 'helmet',
            life: 0,
          }
        );
        sim.labels.push({
          x: rx,
          y: 0.5,
          vy: -42,
          text: 'КАСКА ВРЯТУВАЛА!',
          color: '#7dd3fc',
          life: 0,
          maxLife: 1.35,
        });
      } else if (bonusScene.monkeyMood === 'bonked') {
        sim.shakeMag = 12;
        sim.flashAlpha = 0.36;
        sim.flashColor = '#fb7185';
        for (let i = 0; i < 20; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 60 + Math.random() * 140;
          sim.particles.push({
            x: rx,
            y: 0.68,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 30,
            size: 6 + Math.random() * 9,
            rot: Math.random() * 6,
            vRot: (Math.random() - 0.5) * 6,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.3,
            color: 'rgba(255,255,255,0.65)',
            kind: 'dust',
          });
        }
      }
    }
  }, [
    bonusScene.stage,
    bonusScene.fallingItem,
    bonusScene.pulled,
    bonusScene.monkeyMood,
    bonusScene.helmetIntact,
    bonusScene.monkeyPosIdx,
    bonusScene.stage1Mult,
    bonusScene.ropes,
  ]);

  // 60fps Canvas Loop for Stage 1 (5 Hanging Jungle Ropes)
  useEffect(() => {
    if (bonusScene.stage !== 'ropes') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(320, Math.round(rect.width * dpr));
      const nextH = Math.max(220, Math.round(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;
      const scene = sceneRef.current;
      const sim = simRef.current;

      resize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Update camera shake
      let shakeX = 0;
      let shakeY = 0;
      if (sim.shakeMag > 0.2 && !prefersReducedMotion) {
        shakeX = (Math.random() - 0.5) * sim.shakeMag * 2;
        shakeY = (Math.random() - 0.5) * sim.shakeMag * 1.4;
        sim.shakeMag *= Math.pow(0.02, dt);
      } else {
        sim.shakeMag = 0;
      }
      ctx.translate(shakeX, shakeY);

      // 1. Panoramic Rainforest Clearing Backdrop
      const bgImg = imagesRef.current.bg;
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const scaleBg = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
        const bw = bgImg.naturalWidth * scaleBg;
        const bh = bgImg.naturalHeight * scaleBg;
        ctx.drawImage(bgImg, (w - bw) / 2, (h - bh) / 2, bw, bh);
      } else {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, '#063d12');
        skyGrad.addColorStop(1, '#14532d');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);
      }

      // Subtle vignette & sunbeam shimmer
      const vig = ctx.createLinearGradient(0, 0, 0, h);
      vig.addColorStop(0, 'rgba(2,22,8,0.42)');
      vig.addColorStop(0.28, 'rgba(0,0,0,0)');
      vig.addColorStop(0.8, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(2,20,8,0.48)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Update monkey horizontal & vertical physics
      const targetX = 0.14 + scene.monkeyPosIdx * 0.18;
      const dx = targetX - sim.monkeyX;
      if (Math.abs(dx) > 0.002) {
        sim.facingDir = dx > 0 ? 1 : -1;
        sim.monkeyX += dx * Math.min(1, dt * 11);
      } else {
        sim.monkeyX = targetX;
      }

      const targetYOffset = scene.monkeyMood === 'jumping' ? -Math.min(54, h * 0.15) : 0;
      sim.monkeyYOffset += (targetYOffset - sim.monkeyYOffset) * Math.min(1, dt * 14);

      // 2. Five Physically Swaying Jungle Ropes (x = 14%, 32%, 50%, 68%, 86%)
      const ropeAnchorY = h * 0.04;
      const ropeLenBase = h * 0.44;
      const monkeyFloorY = h * 0.78;

      for (let idx = 0; idx < 5; idx++) {
        const rx = w * (0.14 + idx * 0.18);
        const isPulled = scene.pulled[idx];
        const isActiveHere = scene.activeRopeIdx === idx;
        const isHovered = hoverRef.current === idx && !isPulled && scene.activeRopeIdx === null;

        // Spring pull stretch
        const targetStretch =
          isActiveHere && (scene.monkeyMood === 'jumping' || scene.monkeyMood === 'moving')
            ? 34
            : isHovered
            ? 9
            : 0;
        const force = (targetStretch - sim.ropeStretch[idx]) * 180;
        sim.ropeVelocity[idx] = (sim.ropeVelocity[idx] + force * dt) * Math.exp(-8 * dt);
        sim.ropeStretch[idx] += sim.ropeVelocity[idx] * dt;

        if (!isPulled) {
          const swayPhase = t * 2.1 + idx * 1.15;
          const swayAmp = prefersReducedMotion ? 0 : isActiveHere ? 15 : isHovered ? 9 : 6;
          const ropeLen = ropeLenBase + sim.ropeStretch[idx];
          const endX = rx + Math.sin(swayPhase) * swayAmp;
          const endY = ropeAnchorY + ropeLen;
          const ctrlX = rx + Math.sin(swayPhase - 0.6) * swayAmp * 0.7;
          const ctrlY = ropeAnchorY + ropeLen * 0.55;

          // Glow aura if hovered or ready
          if (isHovered || (scene.activeRopeIdx === null && idx === 2)) {
            ctx.save();
            ctx.strokeStyle = isHovered ? 'rgba(253,224,71,0.5)' : 'rgba(250,204,21,0.16)';
            ctx.lineWidth = isHovered ? 18 : 12;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(rx, ropeAnchorY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
            ctx.stroke();
            ctx.restore();
          }

          // Drop shadow of rope
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(rx + 4, ropeAnchorY + 2);
          ctx.quadraticCurveTo(ctrlX + 4, ctrlY + 2, endX + 4, endY + 2);
          ctx.stroke();

          // Braided hemp/vine core
          const ropeGrad = ctx.createLinearGradient(rx - 5, ropeAnchorY, rx + 5, ropeAnchorY);
          ropeGrad.addColorStop(0, '#78350f');
          ropeGrad.addColorStop(0.45, '#d97706');
          ropeGrad.addColorStop(0.75, '#f59e0b');
          ropeGrad.addColorStop(1, '#451a03');
          ctx.strokeStyle = ropeGrad;
          ctx.lineWidth = 8.5;
          ctx.beginPath();
          ctx.moveTo(rx, ropeAnchorY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
          ctx.stroke();

          // Diagonal vine twist notches along the rope
          ctx.strokeStyle = 'rgba(69,26,3,0.7)';
          ctx.lineWidth = 2;
          for (let s = 0.14; s <= 0.88; s += 0.12) {
            const mt = 1 - s;
            const px = mt * mt * rx + 2 * mt * s * ctrlX + s * s * endX;
            const py = mt * mt * ropeAnchorY + 2 * mt * s * ctrlY + s * s * endY;
            ctx.beginPath();
            ctx.moveTo(px - 4, py - 3);
            ctx.lineTo(px + 4, py + 3);
            ctx.stroke();
          }

          // Leaf cluster at top knot
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.ellipse(rx - 7, ropeAnchorY + 4, 8, 4, -0.5, 0, Math.PI * 2);
          ctx.ellipse(rx + 7, ropeAnchorY + 4, 8, 4, 0.5, 0, Math.PI * 2);
          ctx.fill();

          // Bottom knot + Line Badge Plaque (`1`, `3`, `5`, `7`, `9`)
          ctx.fillStyle = '#92400e';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = isHovered ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.arc(endX, endY, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          const tagY = endY + 22;
          const tagW = Math.min(54, w * 0.12);
          ctx.fillStyle = isHovered ? '#facc15' : 'rgba(12, 10, 9, 0.86)';
          ctx.strokeStyle = isHovered ? '#ffffff' : '#f59e0b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(endX - tagW / 2, tagY - 12, tagW, 24, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isHovered ? '#1c1917' : '#fde68a';
          ctx.font = `900 ${Math.max(11, Math.round(w * 0.017))}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${MONKEY_LINE_PRESETS[idx]}`, endX, tagY);
        } else {
          // Resolved rope outcome plaque hanging cleanly in the canopy gap
          const outcome = scene.ropes[idx];
          const cardY = h * 0.24;
          const badgeR = Math.min(30, w * 0.055);
          ctx.save();
          ctx.fillStyle =
            outcome.type === 'bananas' ? 'rgba(10, 42, 18, 0.86)' : 'rgba(69, 10, 10, 0.86)';
          ctx.strokeStyle = outcome.type === 'bananas' ? '#facc15' : '#f87171';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(rx - badgeR, cardY - badgeR, badgeR * 2, badgeR * 2, 12);
          ctx.fill();
          ctx.stroke();

          ctx.translate(rx, cardY);
          if (outcome.type === 'bananas') {
            const bImg = imagesRef.current.bananas;
            if (bImg && bImg.complete && bImg.naturalWidth > 0) {
              ctx.drawImage(bImg, -badgeR * 0.72, -badgeR * 0.72, badgeR * 1.44, badgeR * 1.44);
            }
          } else if (outcome.type === 'anvil') {
            const aImg = imagesRef.current.anvil;
            if (aImg && aImg.complete && aImg.naturalWidth > 0) {
              ctx.drawImage(aImg, -badgeR * 0.7, -badgeR * 0.7, badgeR * 1.4, badgeR * 1.4);
            } else {
              drawAnvilFallback(ctx, badgeR * 0.6);
            }
          } else if (outcome.type === 'brick') {
            drawShadedBrick(ctx, badgeR * 0.78);
          } else {
            drawShadedCoconut(ctx, badgeR * 0.62);
          }
          ctx.restore();

          ctx.fillStyle = outcome.type === 'bananas' ? '#fde047' : '#fca5a5';
          ctx.font = `900 ${Math.max(11, Math.round(w * 0.017))}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(
            outcome.type === 'bananas' ? `+×${outcome.multiplier}` : outcome.labelUk,
            rx,
            cardY + badgeR + 15
          );
        }
      }

      // 3. Draw Crazy Monkey (articulated rig + hard hat)
      const monkeyCanvasX = w * sim.monkeyX;
      const monkeyCanvasY = monkeyFloorY + sim.monkeyYOffset;
      const monkeyScale = Math.max(0.72, Math.min(1.18, h / 340));

      const mascotImage = imagesRef.current.mascot;
      if (mascotImage?.complete && mascotImage.naturalWidth > 0) {
        // Use the exact same mascot artwork as the Super Bonus screen.
        // Small motion is applied to the whole sprite so the character remains visually consistent.
        const isPullingRope = scene.activeRopeIdx !== null && (scene.monkeyMood === 'moving' || scene.monkeyMood === 'jumping');
        const pullCycle = isPullingRope && !prefersReducedMotion ? Math.sin(t * 18) : 0;
        const mascotBob =
          scene.monkeyMood === 'happy' ? Math.abs(Math.sin(t * 12)) * 5 :
          scene.monkeyMood === 'jumping' ? -Math.abs(Math.sin(t * 14)) * 8 :
          isPullingRope ? Math.abs(pullCycle) * 5 :
          Math.sin(t * 4.5) * 1.8;
        ctx.save();
        ctx.translate(monkeyCanvasX + (isPullingRope ? pullCycle * 3 : 0), monkeyCanvasY + mascotBob);
        ctx.rotate(scene.monkeyMood === 'bonked' ? 0.08 : isPullingRope ? pullCycle * 0.055 : 0);
        ctx.scale(isPullingRope ? 1 + Math.abs(pullCycle) * 0.018 : 1, isPullingRope ? 1 - Math.abs(pullCycle) * 0.012 : 1);
        const mascotWidth = 142 * monkeyScale;
        const mascotHeight = 154 * monkeyScale;
        ctx.drawImage(
          mascotImage,
          -mascotWidth / 2,
          -mascotHeight,
          mascotWidth,
          mascotHeight
        );
        if (scene.helmetIntact) {
          ctx.save();
          ctx.translate(0, -mascotHeight * 0.88);
          drawHardHat(ctx, 23 * monkeyScale);
          ctx.restore();
        }
        // A tug produces a visible body recoil while the selected vine snaps and swings.
        if (isPullingRope) {
          // Two articulated forearms reach up and grip the selected vine.
          // The feet remain planted on monkeyFloorY while the torso leans back
          // and the hands pull down in a visible, rhythmic tug.
          const tug = Math.sin(t * 18);
          const shoulderY = -mascotHeight * 0.62;
          const handY = -mascotHeight * (0.91 + Math.max(0, tug) * 0.025);
          const handSpread = 12 + Math.abs(tug) * 2;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const side of [-1, 1]) {
            ctx.strokeStyle = '#4b1f0b';
            ctx.lineWidth = 13 * monkeyScale;
            ctx.beginPath();
            ctx.moveTo(side * 30 * monkeyScale, shoulderY);
            ctx.quadraticCurveTo(
              side * 35 * monkeyScale,
              shoulderY - 13 * monkeyScale,
              side * handSpread * monkeyScale,
              handY
            );
            ctx.stroke();
            ctx.strokeStyle = '#a9571c';
            ctx.lineWidth = 8 * monkeyScale;
            ctx.beginPath();
            ctx.moveTo(side * 30 * monkeyScale, shoulderY);
            ctx.quadraticCurveTo(
              side * 35 * monkeyScale,
              shoulderY - 13 * monkeyScale,
              side * handSpread * monkeyScale,
              handY
            );
            ctx.stroke();
            ctx.fillStyle = '#e8ad72';
            ctx.strokeStyle = '#4b1f0b';
            ctx.lineWidth = 2 * monkeyScale;
            ctx.beginPath();
            ctx.ellipse(side * handSpread * monkeyScale, handY, 7 * monkeyScale, 9 * monkeyScale, side * -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          // Bright contact glint makes the grip point readable against the vine.
          ctx.strokeStyle = `rgba(255,214,102,${0.18 + Math.abs(tug) * 0.25})`;
          ctx.lineWidth = 4 * monkeyScale;
          ctx.beginPath();
          ctx.arc(0, -mascotHeight * 0.72, 42 * monkeyScale, Math.PI * 1.08, Math.PI * 1.92);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } 
      // Never replace the game mascot with a procedural Canvas drawing.
      // The bonus scene uses the repository's dedicated transparent mascot artwork;
      // the animation is applied to that sprite above. If the asset is still loading,
      // leave this frame clear rather than showing a different, mismatched character.

      // 4. Falling Item Physics (gravity acceleration + angular spin + canopy shadow)
      if (scene.fallingItem && scene.fallingItem.dropped) {
        const dropX = w * (0.14 + scene.fallingItem.ropeIdx * 0.18);
        const impactY = monkeyCanvasY - 46 * monkeyScale;
        sim.dropVy += 1850 * dt;
        sim.dropY = Math.min(impactY, sim.dropY + sim.dropVy * dt);
        sim.dropRot += (scene.fallingItem.type === 'bananas' ? 2.5 : 8.5) * dt;

        // Ground shadow growing as object drops
        const prog = Math.max(0, Math.min(1, sim.dropY / Math.max(1, impactY)));
        ctx.fillStyle = `rgba(0,0,0,${0.18 + prog * 0.35})`;
        ctx.beginPath();
        ctx.ellipse(dropX, monkeyFloorY + 56 * monkeyScale, 12 + prog * 18, 5 + prog * 4, 0, 0, Math.PI * 2);
        ctx.fill();

        const itemR = Math.min(30, w * 0.055);
        ctx.save();
        ctx.translate(dropX, sim.dropY);
        ctx.rotate(sim.dropRot);
        if (scene.fallingItem.type === 'bananas') {
          const bImg = imagesRef.current.bananas;
          if (bImg && bImg.complete && bImg.naturalWidth > 0) {
            ctx.drawImage(bImg, -itemR, -itemR, itemR * 2, itemR * 2);
          }
        } else if (scene.fallingItem.type === 'anvil') {
          const aImg = imagesRef.current.anvil;
          if (aImg && aImg.complete && aImg.naturalWidth > 0) {
            ctx.drawImage(aImg, -itemR, -itemR, itemR * 2, itemR * 2);
          } else {
            drawAnvilFallback(ctx, itemR * 0.9);
          }
        } else if (scene.fallingItem.type === 'brick') {
          drawShadedBrick(ctx, itemR * 1.15);
        } else {
          drawShadedCoconut(ctx, itemR * 0.88);
        }
        ctx.restore();
      }

      // 5. Ricocheting helmet & bounced obstacles
      sim.ricochets = sim.ricochets.filter((body) => body.life < 1.2);
      for (const body of sim.ricochets) {
        body.life += dt;
        const px = body.x * w + body.vx * body.life;
        const py = body.y * h + body.vy * body.life + 0.5 * 980 * body.life * body.life;
        body.rot += body.vRot * dt;

        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - body.life / 1.2);
        ctx.translate(px, py);
        ctx.rotate(body.rot);
        if (body.kind === 'helmet') {
          drawHardHat(ctx, 22);
        } else if (body.kind === 'anvil') {
          const aImg = imagesRef.current.anvil;
          if (aImg && aImg.complete && aImg.naturalWidth > 0) ctx.drawImage(aImg, -22, -22, 44, 44);
          else drawAnvilFallback(ctx, 20);
        } else if (body.kind === 'brick') {
          drawShadedBrick(ctx, 24);
        } else {
          drawShadedCoconut(ctx, 20);
        }
        ctx.restore();
      }

      // 6. Impact sparks, tropical leaf bursts & dust
      sim.particles = sim.particles.filter((p) => p.life < p.maxLife);
      for (const p of sim.particles) {
        p.life += dt;
        p.vy += (p.kind === 'dust' ? -20 : 420) * dt;
        const px = p.x * w + p.vx * p.life;
        const py = p.y * h + p.vy * p.life;
        p.rot += p.vRot * dt;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.kind === 'leaf') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. Floating multiplier / shield labels
      sim.labels = sim.labels.filter((l) => l.life < l.maxLife);
      for (const lbl of sim.labels) {
        lbl.life += dt;
        const lx = lbl.x * w;
        const ly = lbl.y * h + lbl.vy * lbl.life;
        const alpha = Math.max(0, 1 - Math.pow(lbl.life / lbl.maxLife, 2));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${Math.max(15, Math.round(w * 0.028))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(lbl.text, lx, ly);
        ctx.fillStyle = lbl.color;
        ctx.fillText(lbl.text, lx, ly);
        ctx.restore();
      }

      // Impact screen flash
      if (sim.flashAlpha > 0.01) {
        ctx.fillStyle = sim.flashColor;
        ctx.globalAlpha = sim.flashAlpha;
        ctx.fillRect(0, 0, w, h);
        sim.flashAlpha *= Math.pow(0.015, dt);
      }

      ctx.restore();
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [bonusScene.stage, prefersReducedMotion]);

  // Ambient firefly & tablet burst Canvas for Stage 2 (Super Bonus) & Stage 3 (Summary coins)
  useEffect(() => {
    if (bonusScene.stage !== 'super_tablets' && bonusScene.stage !== 'summary') return;
    const canvas = superCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const w = (canvas.width = 960);
    const h = (canvas.height = 520);

    const motes = Array.from({ length: 42 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 28,
      vy:
        bonusScene.stage === 'summary'
          ? 70 + Math.random() * 110
          : -16 - Math.random() * 26,
      r: bonusScene.stage === 'summary' ? 6 + Math.random() * 7 : 2 + Math.random() * 3.5,
      rot: Math.random() * Math.PI * 2,
      phase: Math.random() * Math.PI * 2,
    }));

    const loop = (now: number) => {
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        if (!prefersReducedMotion) {
          m.x += m.vx * 0.016;
          m.y += m.vy * 0.016;
          m.rot += 0.07;
        }
        if (m.y < -20) {
          m.y = h + 20;
          m.x = Math.random() * w;
        } else if (m.y > h + 20) {
          m.y = -20;
          m.x = Math.random() * w;
        }
        if (m.x < -20) m.x = w + 20;
        if (m.x > w + 20) m.x = -20;

        if (bonusScene.stage === 'summary') {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.scale(Math.cos(m.rot) * 0.65 + 0.35, 1);
          ctx.fillStyle = '#fbbf24';
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          const glow = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.8 + m.phase));
          ctx.fillStyle = `rgba(253, 224, 71, ${glow})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [bonusScene.stage, prefersReducedMotion]);

  // Smooth Summary Rollup Counter
  const targetTotalWin = bonusScene.accumulatedMult * bonusScene.totalBet;
  useEffect(() => {
    if (bonusScene.stage !== 'summary') return;
    setRollupAmount(0);
    if (targetTotalWin <= 0 || prefersReducedMotion) {
      setRollupAmount(targetTotalWin);
      return;
    }
    const start = performance.now();
    const duration = 1250;
    let animId = 0;
    let lastTick = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setRollupAmount(targetTotalWin * eased);
      if (now - lastTick > 95 && t < 0.96) {
        lastTick = now;
        soundEngine.playWinRollupTick(t);
      }
      if (t < 1) animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [bonusScene.stage, targetTotalWin, prefersReducedMotion]);

  // Pointer hit-testing on Stage 1 Canvas
  const findRopeUnderPointer = (e: React.MouseEvent<HTMLCanvasElement>): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    if (ny > 0.68) return null;

    let closest: number | null = null;
    let bestDist = 0.085;
    for (let i = 0; i < 5; i++) {
      if (bonusScene.pulled[i]) continue;
      const rx = 0.14 + i * 0.18;
      const d = Math.abs(nx - rx);
      if (d < bestDist) {
        bestDist = d;
        closest = i;
      }
    }
    return closest;
  };

  const handleTriggerRope = (idx: number) => {
    if (bonusScene.pulled[idx] || bonusScene.activeRopeIdx !== null) return;
    soundEngine.playRopePull(idx);
    onPullRope(idx);
  };

  return (
    <>
      <style>{`@keyframes tabletFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}@keyframes tabletReveal{0%{transform:perspective(700px) rotateY(90deg) scale(.86);filter:brightness(1.8)}65%{transform:perspective(700px) rotateY(-8deg) scale(1.04)}100%{transform:perspective(700px) rotateY(0) scale(1);filter:brightness(1)}}@keyframes monkeyRopeIdle{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-5px) rotate(1deg)}}`}</style>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Бонусна гра Crazy Monkey"
    >
      <div className="relative flex w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-4 border-amber-500 bg-[#092812] shadow-[0_0_110px_rgba(16,185,129,0.45)] my-auto">
        {/* TOP HEADER SCOREBOARD */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-500/45 bg-black/85 px-4 sm:px-6 py-3">
          <div>
            {isSandboxMode && (
              <div className="mb-1 text-[11px] font-bold text-emerald-300">
                ТЕСТОВИЙ РЕЖИМ (ПІСОЧНИЦЯ) · РЕАЛЬНИЙ ГАМАНЕЦЬ НЕ ВИКОРИСТОВУЄТЬСЯ
              </div>
            )}
            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-yellow-300">
              {bonusScene.stage === 'super_tablets'
                ? 'СУПЕРБОНУС — ОБЕРІТЬ ТАЄМНУ ТАБЛИЧКУ «?»'
                : bonusScene.stage === 'summary'
                ? 'ПІДСУМОК БОНУСУ ДЖУНГЛІВ'
                : 'БОНУС ДЖУНГЛІВ — 5 МОТУЗОК'}
            </h2>
            <p className="text-xs sm:text-sm text-amber-200">{bonusScene.statusText}</p>
          </div>

          <div className="flex items-center gap-2.5">
            {bonusScene.helmetIntact && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/25 border border-amber-400 px-2.5 py-1 text-xs font-bold text-amber-300">
                <Shield className="h-3.5 w-3.5" /> Каска активна
              </span>
            )}
            <div
              className={`rounded-xl border-2 px-3.5 py-1.5 text-right font-mono-num ${
                isSandboxMode
                  ? 'border-amber-400 bg-white text-stone-950 shadow-[0_0_18px_rgba(255,255,255,0.45)]'
                  : 'border-amber-400 bg-black/85'
              }`}
            >
              <div className={`text-[10px] font-bold ${isSandboxMode ? 'text-stone-600' : 'text-stone-400'}`}>
                БОНУСНИЙ ВИГРАШ
              </div>
              <div className={`text-base sm:text-lg font-black ${isSandboxMode ? 'text-stone-950' : 'text-amber-300'}`}>
                {(bonusScene.accumulatedMult * bonusScene.totalBet).toLocaleString('uk-UA')} крд
              </div>
            </div>
            {isSandboxMode && onExitSandbox && (
              <button
                type="button"
                onClick={onExitSandbox}
                className="min-h-[40px] rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-stone-100 hover:bg-white/20 cursor-pointer"
              >
                Вийти з демо
              </button>
            )}
          </div>
        </div>

        {/* ==================== STAGE 1: PHYSICS 5-ROPE CANVAS ==================== */}
        {bonusScene.stage === 'ropes' && (
          <div className="relative z-10 flex flex-col">
            <div className="relative w-full aspect-[16/9] max-h-[460px] bg-[#072610]">
              <canvas
                ref={canvasRef}
                onMouseMove={(e) => setHoveredRopeIdx(findRopeUnderPointer(e))}
                onMouseLeave={() => setHoveredRopeIdx(null)}
                onClick={(e) => {
                  const idx = findRopeUnderPointer(e);
                  if (idx !== null) handleTriggerRope(idx);
                }}
                className={`h-full w-full block ${
                  hoveredRopeIdx !== null && bonusScene.activeRopeIdx === null
                    ? 'cursor-pointer'
                    : 'cursor-default'
                }`}
              />
            </div>

            {/* Physical 1 / 3 / 5 / 7 / 9 LINE Selector Deck */}
            <div className="border-t-2 border-amber-500/40 bg-gradient-to-b from-[#2f343c] to-[#1a1d22] px-3 py-3 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs text-amber-200 font-bold mr-1 hidden sm:inline">
                Тягніть мотузку кліком або кнопкою:
              </span>
              {MONKEY_LINE_PRESETS.map((num, idx) => {
                const used = bonusScene.pulled[idx];
                const isSelected = bonusScene.activeRopeIdx === idx;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={used || bonusScene.activeRopeIdx !== null}
                    onClick={() => handleTriggerRope(idx)}
                    className={`min-h-[46px] min-w-[74px] rounded-lg border-2 px-3.5 text-xs font-black shadow-md transition active:translate-y-0.5 cursor-pointer disabled:cursor-not-allowed ${
                      used
                        ? 'border-stone-600 bg-stone-800 text-stone-500 opacity-45'
                        : isSelected
                        ? 'border-yellow-200 bg-amber-400 text-stone-950 ring-2 ring-yellow-300'
                        : 'border-amber-300 bg-gradient-to-b from-stone-100 to-stone-300 text-stone-950 hover:from-yellow-300 hover:to-amber-400'
                    }`}
                  >
                    {num} LINE
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== STAGE 2: AUTHENTIC IGROSOFT SUPER BONUS (?) TABLETS ==================== */}
        {bonusScene.stage === 'super_tablets' && bonusScene.tablets && (
          <div className="relative z-10 overflow-hidden py-6 sm:py-8 px-4 sm:px-8 flex flex-col items-center justify-center gap-5 bg-[#071f0e]">
            <img
              src={`${import.meta.env.BASE_URL}src/assets/images/jungle_monkey_bg_1796620079826.jpg`}
              alt=""
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/75" />
            <canvas
              ref={superCanvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            <div className="relative z-10 rounded-xl border border-amber-400/55 bg-black/80 px-5 py-2.5 text-center text-xs sm:text-sm text-amber-100 shadow-lg">
              ЗБЕРЕЖЕНИЙ ВИГРАШ З МОТУЗОК:{' '}
              <strong className="font-mono-num text-emerald-300">
                ×{bonusScene.stage1Mult} ({(bonusScene.stage1Mult * bonusScene.totalBet).toLocaleString('uk-UA')} крд)
              </strong>{' '}
              — цей виграш гарантовано збережено!
            </div>

            <div className="relative z-10 grid w-full max-w-4xl grid-cols-1 sm:grid-cols-[minmax(0,1fr)_220px] items-center gap-5 sm:gap-8">
              <div className="relative flex min-h-[300px] sm:min-h-[390px] items-end justify-center overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-b from-emerald-950/35 to-black/35 px-4 pt-5">
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-amber-950/45 to-transparent" />
                <img
                  src={`${import.meta.env.BASE_URL}src/assets/images/symbols/cm_mascot.png`}
                  alt="Crazy Monkey"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className={`relative z-10 h-[260px] sm:h-[340px] w-auto max-w-full object-contain origin-bottom animate-[monkeyRopeIdle_1.15s_ease-in-out_infinite] ${
                    bonusScene.monkeyMood === 'happy' ? 'scale-110 -translate-y-3' :
                    bonusScene.monkeyMood === 'bonked' ? 'rotate-6 grayscale-[25%]' : ''
                  }`}
                />
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-amber-300/40 bg-black/75 px-4 py-1 text-[10px] font-black tracking-[0.22em] text-amber-200">
                  CRAZY MONKEY · SUPER BONUS
                </div>
              </div>
              <div className="flex flex-col gap-4 sm:gap-5">
                {([0, 1] as const).map((tabletIdx) => {
                  const tablet = bonusScene.tablets!.tablets[tabletIdx];
                  const anyPicked = bonusScene.pickedTabletIdx !== null;
                  const isPicked = bonusScene.pickedTabletIdx === tabletIdx;
                  const isTreasure = tablet.outcome === 'treasure';
                  const artSrc = anyPicked
                    ? isTreasure
                      ? `${import.meta.env.BASE_URL}src/assets/images/cm_treasure_diamond_chest_1796626843602.jpg`
                      : `${import.meta.env.BASE_URL}src/assets/images/cm_skull_curse_clean_1796626843020.jpg`
                    : `${import.meta.env.BASE_URL}src/assets/images/symbols/cm_mystery_tablet.jpg`;
                  const keyLabel = tabletIdx === 0 ? '3 LINE · ЛІВА' : '7 LINE · ПРАВА';
                  return (
                    <button
                      key={tabletIdx}
                      type="button"
                      disabled={anyPicked}
                      onClick={() => onPickSuperTablet(tabletIdx)}
                      aria-label={`Відкрити ${tabletIdx === 0 ? 'ліву' : 'праву'} табличку`}
                      className={`group relative flex min-h-[150px] sm:min-h-[178px] w-full items-center gap-3 rounded-xl border-2 p-3 text-left transition-all duration-500 [perspective:900px] ${
                        anyPicked
                          ? isTreasure
                            ? 'border-amber-300 bg-gradient-to-r from-amber-500/35 to-black/90 shadow-[0_0_34px_rgba(251,191,36,0.4)]'
                            : 'border-rose-500/80 bg-gradient-to-r from-rose-950/80 to-black/90'
                          : 'border-amber-400/80 bg-gradient-to-r from-amber-950/90 to-black/90 hover:-translate-x-1 hover:border-yellow-200 hover:shadow-[0_0_30px_rgba(251,191,36,0.4)] cursor-pointer animate-[tabletFloat_2.4s_ease-in-out_infinite]'
                      } ${isPicked ? 'ring-4 ring-yellow-300 scale-[1.03]' : anyPicked ? 'opacity-90' : ''}`}
                      style={{ animationDelay: `${tabletIdx * 260}ms` }}
                    >
                      <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-lg border-2 border-amber-300/70 bg-black shadow-xl">
                        <img
                          key={anyPicked ? `opened-${tabletIdx}` : `closed-${tabletIdx}`}
                          src={artSrc}
                          alt={anyPicked ? (isTreasure ? 'Скарб' : 'Череп') : 'Закрита кам’яна табличка'}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className={`h-full w-full object-cover ${anyPicked ? 'animate-[tabletReveal_650ms_cubic-bezier(.2,.8,.2,1)_both]' : 'transition-transform duration-500 group-hover:scale-110'}`}
                        />
                        {!anyPicked && <span className="absolute inset-0 grid place-items-center bg-black/15 text-5xl font-black text-amber-100 drop-shadow-[0_3px_8px_#000]">?</span>}
                        {anyPicked && isPicked && <span className="absolute inset-0 border-4 border-yellow-300/80 shadow-[inset_0_0_28px_rgba(250,204,21,.65)]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-black tracking-[0.18em] text-amber-300">{keyLabel}</div>
                        <div className="mt-1 font-display text-sm sm:text-base font-extrabold leading-tight text-amber-100">
                          {anyPicked
                            ? isTreasure ? `СКАРБ +×${tablet.multiplier}` : 'ЧЕРЕП · ×0'
                            : 'ВІДКРИТИ ТАБЛИЧКУ'}
                        </div>
                        <div className="mt-2 text-[10px] text-stone-300">
                          {anyPicked
                            ? isTreasure ? `Додано ${(tablet.multiplier * bonusScene.totalBet).toLocaleString('uk-UA')} крд` : 'Суперприз не знайдено'
                            : 'Натисніть, щоб перевернути'}
                        </div>
                      </div>
                      <span className="text-2xl text-amber-300">{anyPicked ? (isTreasure ? '★' : '×') : '›'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== STAGE 3: ANIMATED VICTORY & ROLL-UP SUMMARY ==================== */}
        {bonusScene.stage === 'summary' && (
          <div className="relative z-10 overflow-hidden py-8 sm:py-10 px-6 text-center space-y-5 bg-[#08130c]">
            <img
              src={`${import.meta.env.BASE_URL}src/assets/images/jungle_monkey_bg_1796620079826.jpg`}
              alt=""
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="pointer-events-none absolute inset-0 bg-black/65" />
            <canvas
              ref={superCanvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            <div className="relative z-10 space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-300 to-orange-500 text-stone-950 shadow-[0_0_32px_rgba(251,191,36,0.55)]">
                <Trophy className="h-9 w-9" />
              </div>

              <h3 className="font-display text-2xl sm:text-4xl font-black text-yellow-300 drop-shadow">
                БОНУС ДЖУНГЛІВ ЗАВЕРШЕНО!
              </h3>

              <div
                className={`mx-auto max-w-md rounded-2xl border-2 p-4 text-xs sm:text-sm space-y-2 font-mono-num ${
                  isSandboxMode
                    ? 'border-amber-400 bg-white text-stone-950 shadow-xl'
                    : 'border-amber-400/35 bg-black/75 text-stone-200'
                }`}
              >
                <div className="flex justify-between">
                  <span className="font-sans">Етап 1 (5 Мотузок):</span>
                  <span className={`font-bold ${isSandboxMode ? 'text-emerald-700' : 'text-emerald-300'}`}>
                    ×{bonusScene.stage1Mult} ({(bonusScene.stage1Mult * bonusScene.totalBet).toLocaleString('uk-UA')} крд)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans">Етап 2 (Супербонус «?»):</span>
                  <span
                    className={
                      bonusScene.superMult > 0
                        ? isSandboxMode
                          ? 'text-amber-700 font-bold'
                          : 'text-amber-300 font-bold'
                        : 'text-stone-500'
                    }
                  >
                    ×{bonusScene.superMult} ({(bonusScene.superMult * bonusScene.totalBet).toLocaleString('uk-UA')} крд)
                  </span>
                </div>
              </div>

              <div
                className={`inline-block rounded-2xl px-7 py-3 font-mono-num text-3xl sm:text-5xl font-black ${
                  isSandboxMode
                    ? 'border-2 border-amber-400 bg-white text-stone-950 shadow-[0_0_28px_rgba(255,255,255,0.55)]'
                    : 'border border-amber-400/50 bg-black/75 text-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.45)]'
                }`}
              >
                +{rollupAmount.toLocaleString('uk-UA', { maximumFractionDigits: 2 })} крд
              </div>

              <div>
                <button
                  type="button"
                  onClick={onFinishBonus}
                  className="vip-shimmer-btn mt-1 inline-flex min-h-[52px] items-center justify-center rounded-xl bg-gradient-to-r from-emerald-400 to-amber-400 px-9 text-sm sm:text-base font-black text-stone-950 shadow-xl cursor-pointer hover:brightness-110 transition"
                >
                  Забрати виграш та повернутися
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
};
