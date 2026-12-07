import React, { useEffect, useRef } from 'react';
import jungleBackdrop from '@/src/assets/images/monkey_jungle_hd_1796651889094.jpg';
import chuteBeamTex from '@/src/assets/images/monkey_bamboo_chute_hd_1796651892324.jpg';
import {
  RopeOutcomeKind,
  RopeSlotState,
  SuperBoxOption,
  isHazardOutcome,
} from '../config/monkeyPrizes';

export type MonkeyAnimPhase =
  | 'idle'
  | 'approaching'
  | 'grabbing'
  | 'pulling'
  | 'yanking'
  | 'dropping'
  | 'react_win'
  | 'react_helmet_save'
  | 'react_bonk'
  | 'super_stage_wait'
  | 'super_stage_open'
  | 'super_victory';

export interface ActiveActionState {
  phase: MonkeyAnimPhase;
  targetRopeIndex: number | null;
  phaseStartMs: number;
  outcome: RopeOutcomeKind | null;
  lastWinCredits: number;
  superBoxSide: 'left' | 'right' | null;
  superPrizeWon: boolean;
}

interface MonkeyCanvasStageProps {
  ropes: RopeSlotState[];
  hasHelmet: boolean;
  action: ActiveActionState;
  superBoxes: [SuperBoxOption, SuperBoxOption] | null;
  onSelectRope: (index: number) => void;
  onSelectSuperBox: (side: 'left' | 'right') => void;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

/**
 * 60fps HiDPI Canvas Stage for Crazy Monkey:
 * - Monkey catches & eats falling Bananas
 * - Falling Coconut / Brick / Anvil cracks & removes the Safety Helmet (or bonks Monkey if unprotected)
 * - Smooth articulated limbs, rope catenary physics, rotating pulleys, and Stage 2 totems
 */
export const MonkeyCanvasStage: React.FC<MonkeyCanvasStageProps> = ({
  ropes,
  hasHelmet,
  action,
  superBoxes,
  onSelectRope,
  onSelectSuperBox,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const beamImgRef = useRef<HTMLImageElement | null>(null);
  const hoverIndexRef = useRef<number | null>(null);
  const hoverBoxRef = useRef<'left' | 'right' | null>(null);
  const pointerXNormRef = useRef<number>(0.5);
  const monkeyXNormRef = useRef<number>(0.5);
  const particlesRef = useRef<SparkParticle[]>([]);
  const lastSpawnKeyRef = useRef<string>('');

  const stateRef = useRef({ ropes, hasHelmet, action, superBoxes });
  stateRef.current = { ropes, hasHelmet, action, superBoxes };

  useEffect(() => {
    const bg = new Image();
    bg.src = jungleBackdrop;
    bg.onload = () => {
      bgImgRef.current = bg;
    };
    const beam = new Image();
    beam.src = chuteBeamTex;
    beam.onload = () => {
      beamImgRef.current = beam;
    };
  }, []);

  useEffect(() => {
    const spawnKey = `${action.phase}-${action.phaseStartMs}`;
    if (lastSpawnKeyRef.current === spawnKey) return;

    if (
      action.phase === 'react_win' ||
      action.phase === 'super_victory' ||
      action.phase === 'react_helmet_save' ||
      action.phase === 'react_bonk'
    ) {
      lastSpawnKeyRef.current = spawnKey;
      const targetX =
        action.phase === 'super_victory'
          ? action.superBoxSide === 'left'
            ? 0.28
            : 0.72
          : action.targetRopeIndex !== null
            ? 0.16 + action.targetRopeIndex * 0.17
            : 0.5;
      const count = action.phase === 'super_victory' ? 54 : 30;
      const colors =
        action.phase === 'react_bonk'
          ? ['#ef4444', '#fde047', '#ffffff']
          : action.phase === 'react_helmet_save'
            ? ['#fde047', '#fb923c', '#ffffff'] // shattered helmet gold sparks!
            : ['#fef08a', '#facc15', '#4ade80', '#fbbf24'];

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 1.6 + Math.random() * 4.8;
        particlesRef.current.push({
          x: targetX,
          y: 0.64,
          vx: Math.cos(angle) * speed * 0.0028,
          vy: Math.sin(angle) * speed * 0.004 - 0.0032,
          life: 0,
          maxLife: 44 + Math.random() * 28,
          color: colors[i % colors.length],
          size: 3 + Math.random() * 4.2,
        });
      }
    }
  }, [action]);

  useEffect(() => {
    let rafId = 0;

    const renderFrame = (nowMs: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const { ropes: curRopes, hasHelmet: curHelmet, action: curAct, superBoxes: curBoxes } =
        stateRef.current;

      // 1. Jungle Backdrop
      if (bgImgRef.current) {
        const img = bgImgRef.current;
        const scale = Math.max(w / img.width, h / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#14532d');
        grad.addColorStop(1, '#052e16');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const sunGlow = ctx.createRadialGradient(w * 0.5, h * 0.16, 20, w * 0.5, h * 0.48, w * 0.65);
      sunGlow.addColorStop(0, 'rgba(254, 240, 138, 0.16)');
      sunGlow.addColorStop(1, 'rgba(6, 24, 12, 0.36)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, h);

      const groundY = h * 0.855;
      const beamHeight = Math.max(48, h * 0.115);
      const ropeAnchorsX = [0.16, 0.33, 0.5, 0.67, 0.84].map((n) => n * w);
      const isStage2 =
        curAct.phase === 'super_stage_wait' ||
        curAct.phase === 'super_stage_open' ||
        curAct.phase === 'super_victory';

      // Smooth monkey walk
      let targetMonkeyNorm = 0.5;
      if (isStage2) {
        targetMonkeyNorm =
          curAct.superBoxSide === 'left' ? 0.36 : curAct.superBoxSide === 'right' ? 0.64 : 0.5;
      } else if (curAct.targetRopeIndex !== null && curAct.phase !== 'idle') {
        targetMonkeyNorm = [0.16, 0.33, 0.5, 0.67, 0.84][curAct.targetRopeIndex] ?? 0.5;
      }
      const dx = targetMonkeyNorm - monkeyXNormRef.current;
      const isWalking = Math.abs(dx) > 0.008;
      monkeyXNormRef.current += dx * 0.14;
      const monkeyX = monkeyXNormRef.current * w;
      const phaseElapsed = Math.max(0, nowMs - curAct.phaseStartMs);

      // 2. Overhead Bamboo & Mahogany Chute Beam
      ctx.save();
      if (beamImgRef.current) {
        ctx.drawImage(beamImgRef.current, 0, 0, w, beamHeight);
        ctx.fillStyle = 'rgba(18, 10, 4, 0.32)';
        ctx.fillRect(0, 0, w, beamHeight);
      } else {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(0, 0, w, beamHeight);
      }
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(0, beamHeight - 5, w, 5);
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, w, beamHeight);
      ctx.restore();

      // 3. Draw 5 Hanging Braided Ropes & Chute Trapdoors (Stage 1)
      if (!isStage2) {
        curRopes.forEach((rope, idx) => {
          const rx = ropeAnchorsX[idx];
          const isTarget = curAct.targetRopeIndex === idx;
          const isHovered = hoverIndexRef.current === idx && !rope.pulled && curAct.phase === 'idle';
          const trapOpen =
            isTarget &&
            (curAct.phase === 'yanking' ||
              curAct.phase === 'dropping' ||
              curAct.phase === 'react_win' ||
              curAct.phase === 'react_bonk' ||
              curAct.phase === 'react_helmet_save');

          const chuteW = Math.min(78, w * 0.115);
          ctx.save();
          const chuteGrad = ctx.createLinearGradient(rx - chuteW / 2, 0, rx + chuteW / 2, beamHeight);
          chuteGrad.addColorStop(0, isHovered ? '#d97706' : '#78350f');
          chuteGrad.addColorStop(1, '#291507');
          ctx.fillStyle = rope.pulled ? '#292524' : chuteGrad;
          ctx.strokeStyle = isHovered ? '#fef08a' : '#f59e0b';
          ctx.lineWidth = isHovered ? 2.8 : 1.6;
          ctx.beginPath();
          ctx.roundRect(rx - chuteW / 2, 5, chuteW, beamHeight - 12, 7);
          ctx.fill();
          ctx.stroke();

          // Rotating brass pulley sheave
          const wheelAngle =
            isTarget && (curAct.phase === 'pulling' || curAct.phase === 'yanking')
              ? nowMs * 0.016
              : 0;
          ctx.save();
          ctx.translate(rx, beamHeight - 11);
          ctx.rotate(wheelAngle);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(6, 0);
          ctx.moveTo(0, -6);
          ctx.lineTo(0, 6);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = rope.pulled ? '#78716c' : '#fef08a';
          ctx.font = `800 ${Math.max(11, Math.round(w * 0.015))}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`#${idx + 1}`, rx, 18);

          if (trapOpen) {
            ctx.fillStyle = '#0c0a09';
            ctx.fillRect(rx - chuteW * 0.36, beamHeight - 8, chuteW * 0.72, 9);
          }
          ctx.restore();

          // Rope kinematics
          const ropeBaseLen = groundY - beamHeight - h * 0.255;
          let pullOffset = 0;
          let swayX = Math.sin(nowMs * 0.0022 + idx * 1.25) * 5.5;

          if (rope.pulled && !isTarget) {
            drawBraidedRope3D(
              ctx,
              rx,
              beamHeight,
              rx + swayX * 0.45,
              beamHeight + ropeBaseLen * 0.34,
              false,
              false
            );
            return;
          }

          if (isTarget) {
            if (curAct.phase === 'pulling') {
              const p = Math.min(1, phaseElapsed / 520);
              pullOffset = p * 28;
              swayX = Math.sin(nowMs * 0.05) * 2.5;
            } else if (curAct.phase === 'yanking') {
              const p = Math.min(1, phaseElapsed / 220);
              pullOffset = 28 + p * 34;
              swayX = 0;
            } else if (curAct.phase === 'dropping') {
              const p = Math.min(1, phaseElapsed / 520);
              pullOffset = 62 * Math.exp(-p * 5) * Math.cos(p * 14);
              swayX = Math.sin(p * 12) * 8 * (1 - p);
            } else if (curAct.phase === 'grabbing') {
              swayX = 0;
            }
          } else if (isHovered) {
            swayX = Math.sin(nowMs * 0.01) * 8;
          }

          const endY = beamHeight + ropeBaseLen + pullOffset;
          drawBraidedRope3D(
            ctx,
            rx,
            beamHeight,
            rx + swayX,
            endY,
            isHovered,
            isTarget && curAct.phase === 'pulling'
          );

          // Falling Item: Bananas drop into Monkey's hands to be eaten; Coconut/Anvil/Brick drops onto Monkey's head/helmet!
          if (
            isTarget &&
            curAct.outcome &&
            (curAct.phase === 'dropping' ||
              curAct.phase === 'react_helmet_save' ||
              curAct.phase === 'react_bonk')
          ) {
            const dropProgress =
              curAct.phase === 'dropping' ? Math.min(1, phaseElapsed / 520) : 1;
            const startDropY = beamHeight + 10;
            const targetImpactY =
              curAct.outcome === 'bananas' ? groundY - h * 0.18 : groundY - h * 0.27;
            const curItemY =
              startDropY + (targetImpactY - startDropY) * (dropProgress * dropProgress);

            const bounceOffset =
              curAct.phase === 'react_helmet_save'
                ? Math.sin(Math.min(1, phaseElapsed / 420) * Math.PI) * -54
                : 0;
            const bounceX =
              curAct.phase === 'react_helmet_save'
                ? Math.min(1, phaseElapsed / 420) * 72
                : 0;

            drawDetailedFallingItem(
              ctx,
              curAct.outcome,
              rx + bounceX,
              curItemY + bounceOffset,
              w,
              dropProgress
            );
          }
        });
      }

      // 4. Stage 2 Carved Jungle Mystery Totem Chests
      if (isStage2 && curBoxes) {
        curBoxes.forEach((box) => {
          const bx = box.side === 'left' ? w * 0.24 : w * 0.76;
          const by = groundY - Math.min(144, h * 0.26);
          const bw = Math.min(142, w * 0.19);
          const bh = Math.min(134, h * 0.25);
          const isHov = hoverBoxRef.current === box.side && !box.opened;

          drawMysteryTotemBox(ctx, bx, by, bw, bh, groundY, box, isHov);
        });
      }

      // 5. Animated Monkey (catches & eats bananas on react_win!)
      const monkeyScale = Math.max(0.72, Math.min(1.28, Math.min(w / 740, h / 450)));
      let jumpY = 0;
      if (curAct.phase === 'react_win' || curAct.phase === 'super_victory') {
        jumpY = -Math.abs(Math.sin(nowMs * 0.012)) * 18;
      }

      drawRemasteredMonkey(ctx, {
        x: monkeyX,
        y: groundY + jumpY,
        groundY,
        scale: monkeyScale,
        nowMs,
        phase: curAct.phase,
        phaseElapsed,
        isWalking,
        hasHelmet: curHelmet,
        lookTargetX:
          curAct.targetRopeIndex !== null
            ? ropeAnchorsX[curAct.targetRopeIndex]
            : pointerXNormRef.current * w,
        holdingBanana: curAct.phase === 'react_win' && curAct.outcome === 'bananas',
      });

      // 6. Sparkle & Impact Particles
      const nextParticles: SparkParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += 1;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.00024;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        nextParticles.push(p);
      }
      particlesRef.current = nextParticles;

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasPointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    pointerXNormRef.current = nx;

    if (action.phase === 'super_stage_wait' && superBoxes) {
      hoverBoxRef.current = nx < 0.42 ? 'left' : nx > 0.58 ? 'right' : null;
      hoverIndexRef.current = null;
      return;
    }

    hoverBoxRef.current = null;
    if (action.phase !== 'idle' || ny > 0.86) {
      hoverIndexRef.current = null;
      return;
    }

    const ropeNorms = [0.16, 0.33, 0.5, 0.67, 0.84];
    let bestIdx: number | null = null;
    let bestDist = 0.085;
    ropeNorms.forEach((rn, idx) => {
      const dist = Math.abs(nx - rn);
      if (dist < bestDist && !ropes[idx]?.pulled) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    hoverIndexRef.current = bestIdx;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;

    if (action.phase === 'super_stage_wait' && superBoxes) {
      if (nx < 0.45) onSelectSuperBox('left');
      else if (nx > 0.55) onSelectSuperBox('right');
      return;
    }

    if (action.phase !== 'idle') return;
    const ropeNorms = [0.16, 0.33, 0.5, 0.67, 0.84];
    let bestIdx: number | null = null;
    let bestDist = 0.095;
    ropeNorms.forEach((rn, idx) => {
      const dist = Math.abs(nx - rn);
      if (dist < bestDist && !ropes[idx]?.pulled) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    if (bestIdx !== null) {
      onSelectRope(bestIdx);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={handleCanvasPointerMove}
      onMouseLeave={() => {
        hoverIndexRef.current = null;
        hoverBoxRef.current = null;
      }}
      onClick={handleCanvasClick}
      className="w-full h-full block cursor-pointer touch-manipulation"
      aria-label="Ігрова сцена Мавпа та п'ять шнурів"
    />
  );
};

function drawBraidedRope3D(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  isHovered: boolean,
  isTaut: boolean
) {
  ctx.save();
  const midX = isTaut ? (x1 + x2) / 2 : (x1 + x2) / 2 + (x2 - x1) * 0.25;
  const midY = (y1 + y2) / 2;

  ctx.strokeStyle = 'rgba(0,0,0,0.48)';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1 + 4, y1);
  ctx.quadraticCurveTo(midX + 4, midY, x2 + 4, y2);
  ctx.stroke();

  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = isHovered ? 12 : 10;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  ctx.strokeStyle = isHovered ? '#fef08a' : '#d97706';
  ctx.lineWidth = isHovered ? 8.5 : 7;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  ctx.strokeStyle = isHovered ? '#ffffff' : '#fbbf24';
  ctx.lineWidth = 2.8;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  const knotGrad = ctx.createRadialGradient(x2 - 2, y2 - 2, 1, x2, y2, 10);
  knotGrad.addColorStop(0, isHovered ? '#fef9c3' : '#fbbf24');
  knotGrad.addColorStop(1, '#78350f');
  ctx.fillStyle = knotGrad;
  ctx.strokeStyle = '#291507';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x2, y2, isHovered ? 10.5 : 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDetailedFallingItem(
  ctx: CanvasRenderingContext2D,
  outcome: RopeOutcomeKind,
  x: number,
  y: number,
  stageW: number,
  progress: number
) {
  const r = Math.max(18, Math.min(30, stageW * 0.032));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(isHazardOutcome(outcome) ? progress * 0.25 : progress * Math.PI * 0.45);

  if (outcome === 'anvil') {
    const ironGrad = ctx.createLinearGradient(-r, -r * 0.6, r, r * 0.8);
    ironGrad.addColorStop(0, '#64748b');
    ironGrad.addColorStop(0.45, '#334155');
    ironGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = ironGrad;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 1.15, -r * 0.55);
    ctx.lineTo(r * 0.95, -r * 0.55);
    ctx.lineTo(r * 1.38, -r * 0.15);
    ctx.lineTo(r * 0.62, r * 0.16);
    ctx.lineTo(r * 0.92, r * 0.78);
    ctx.lineTo(-r * 0.92, r * 0.78);
    ctx.lineTo(-r * 0.58, r * 0.16);
    ctx.lineTo(-r * 1.15, -r * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-r * 0.82, -r * 0.45, r * 1.5, 4);
  } else if (outcome === 'brick') {
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-r * 1.05, -r * 0.52, r * 2.1, r * 1.04, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-r * 0.96, -r * 0.44, r * 1.92, r * 0.3);
    ctx.fillStyle = '#450a0a';
    [-0.55, 0, 0.55].forEach((ox) => {
      ctx.beginPath();
      ctx.ellipse(ox * r, 0, r * 0.16, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (outcome === 'coconut') {
    // Heavy fibrous Tropical Coconut Hazard!
    const cGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, r * 0.85);
    cGrad.addColorStop(0, '#b45309');
    cGrad.addColorStop(0.55, '#78350f');
    cGrad.addColorStop(1, '#291507');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = '#1c0f06';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Coconut fibers & 3 pores
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, 0.4, 1.8);
    ctx.stroke();

    ctx.fillStyle = '#1c0f06';
    ctx.beginPath();
    ctx.arc(-5, -6, 3, 0, Math.PI * 2);
    ctx.arc(5, -5, 3, 0, Math.PI * 2);
    ctx.arc(0, 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Golden Banana Bunch
    drawBananaBunch(ctx, 0, 0, r);
  }
  ctx.restore();
}

function drawBananaBunch(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#713f12';
  ctx.strokeStyle = '#291507';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-5, -r * 1.1, 10, 12, 3);
  ctx.fill();
  ctx.stroke();

  [-0.42, -0.2, 0, 0.2, 0.42].forEach((ang, i) => {
    ctx.save();
    ctx.rotate(ang);
    const bGrad = ctx.createLinearGradient(-4, -r, 6, r);
    bGrad.addColorStop(0, '#fef08a');
    bGrad.addColorStop(0.6, '#facc15');
    bGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse((i - 2) * 3.5, 4, r * 0.26, r * 0.86, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

function drawMysteryTotemBox(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  groundY: number,
  box: SuperBoxOption,
  isHov: boolean
) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(bx, groundY + 4, bw * 0.54, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  const boxGrad = ctx.createLinearGradient(bx - bw / 2, by, bx + bw / 2, by + bh);
  boxGrad.addColorStop(0, isHov ? '#d97706' : '#92400e');
  boxGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = boxGrad;
  ctx.strokeStyle = isHov ? '#fef08a' : '#f59e0b';
  ctx.lineWidth = isHov ? 4 : 2.8;
  ctx.beginPath();
  ctx.roundRect(bx - bw / 2, by, bw, bh, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  [
    [bx - bw / 2 + 8, by + 8],
    [bx + bw / 2 - 8, by + 8],
    [bx - bw / 2 + 8, by + bh - 8],
    [bx + bw / 2 - 8, by + bh - 8],
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  if (!box.opened) {
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.font = `800 ${Math.round(bh * 0.54)}px "Cinzel", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('?', bx, by + bh * 0.52);
    ctx.fillText('?', bx, by + bh * 0.52);
  } else if (box.hasSuperPrize) {
    const idolGrad = ctx.createRadialGradient(bx - 5, by + bh * 0.36, 4, bx, by + bh * 0.44, bw * 0.3);
    idolGrad.addColorStop(0, '#fef9c3');
    idolGrad.addColorStop(0.55, '#facc15');
    idolGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = idolGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by + bh * 0.42, bw * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = `800 ${Math.round(bw * 0.14)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('СУПЕР ПРИЗ!', bx, by + bh * 0.84);
  } else {
    ctx.fillStyle = '#d6d3d1';
    ctx.font = `700 ${Math.round(bw * 0.14)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('ПОРОЖНЬО', bx, by + bh * 0.52);
  }
  ctx.restore();
}

interface MonkeyDrawParams {
  x: number;
  y: number;
  groundY: number;
  scale: number;
  nowMs: number;
  phase: MonkeyAnimPhase;
  phaseElapsed: number;
  isWalking: boolean;
  hasHelmet: boolean;
  lookTargetX: number;
  holdingBanana: boolean;
}

function drawRemasteredMonkey(ctx: CanvasRenderingContext2D, p: MonkeyDrawParams) {
  const {
    x,
    y,
    groundY,
    scale,
    nowMs,
    phase,
    phaseElapsed,
    isWalking,
    hasHelmet,
    lookTargetX,
    holdingBanana,
  } = p;

  ctx.save();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, 42 * scale, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const breathe = Math.sin(nowMs * 0.0052) * 2.2;
  const walkCycle = isWalking ? Math.sin(nowMs * 0.026) : 0;
  const isPulling = phase === 'pulling';
  const isYanking = phase === 'yanking';
  const isGrabbing = phase === 'grabbing';
  const isBonked = phase === 'react_bonk';
  const isHelmetHit = phase === 'react_helmet_save';
  const isHappy = phase === 'react_win' || phase === 'super_victory';

  const crouchY = isPulling ? 12 : isYanking ? 20 : isBonked ? 22 : 0;
  const bodyLean = isPulling ? -0.15 : isYanking ? -0.24 : isBonked ? 0.18 : 0;

  // Tail
  const tailWag = Math.sin(nowMs * 0.0068) * 14;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#291205';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-16, -26 + crouchY);
  ctx.bezierCurveTo(-56, -22 + crouchY, -70, -72 + tailWag, -44, -86 + tailWag * 0.55);
  ctx.stroke();

  ctx.strokeStyle = '#7c431f';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-16, -26 + crouchY);
  ctx.bezierCurveTo(-56, -22 + crouchY, -70, -72 + tailWag, -44, -86 + tailWag * 0.55);
  ctx.stroke();

  ctx.save();
  ctx.translate(0, crouchY);
  ctx.rotate(bodyLean);

  // Legs
  [-16, 16].forEach((lx, idx) => {
    const lyOffset = idx === 0 ? walkCycle * 9 : -walkCycle * 9;
    const kneeX = lx * 1.15;
    const kneeY = -15 + lyOffset * 0.4;

    ctx.strokeStyle = '#291205';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(lx * 0.75, -26);
    ctx.quadraticCurveTo(kneeX, kneeY, lx, -6 + lyOffset);
    ctx.stroke();

    ctx.strokeStyle = '#7c431f';
    ctx.lineWidth = 10.5;
    ctx.beginPath();
    ctx.moveTo(lx * 0.75, -26);
    ctx.quadraticCurveTo(kneeX, kneeY, lx, -6 + lyOffset);
    ctx.stroke();

    const footX = lx + (idx === 0 ? -5 : 5);
    const footY = -4 + lyOffset;
    ctx.fillStyle = '#f3c68f';
    ctx.strokeStyle = '#291205';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(footX, footY, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Torso
  const torsoGrad = ctx.createRadialGradient(-6, -54, 4, 0, -48, 34);
  torsoGrad.addColorStop(0, '#9a582d');
  torsoGrad.addColorStop(0.55, '#6b3a1a');
  torsoGrad.addColorStop(1, '#3b1d0a');
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = '#291205';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, -49 + breathe * 0.5, 27, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const bellyGrad = ctx.createRadialGradient(-3, -48, 2, 0, -46, 22);
  bellyGrad.addColorStop(0, '#fde2b8');
  bellyGrad.addColorStop(1, '#dba162');
  ctx.fillStyle = bellyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -46 + breathe * 0.5, 17, 23, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms (right hand holds caught banana bunch to mouth when eating!)
  const reachUp = isGrabbing || isPulling || isYanking;
  [-1, 1].forEach((side) => {
    const shX = side * 22;
    const shY = -67 + breathe * 0.5;
    let handX = side * 34;
    let handY = -34 + walkCycle * 11 * side;

    if (reachUp) {
      handX = side * 7;
      handY = isYanking ? -104 : isPulling ? -116 : -125;
    } else if (holdingBanana && side === 1) {
      handX = 16;
      handY = -74 + Math.sin(nowMs * 0.025) * 5;
    } else if (isHappy) {
      handX = side * 34;
      handY = -108 + Math.sin(nowMs * 0.022 + side) * 7;
    } else if (isBonked || isHelmetHit) {
      handX = side * 25;
      handY = -94;
    }

    const ctrlX = (shX + handX) / 2 + side * 10;
    const ctrlY = (shY + handY) / 2 + 8;

    ctx.strokeStyle = '#291205';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, handX, handY);
    ctx.stroke();

    ctx.strokeStyle = '#7c431f';
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, handX, handY);
    ctx.stroke();

    ctx.fillStyle = '#f3c68f';
    ctx.strokeStyle = '#291205';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(handX, handY, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (holdingBanana && side === 1) {
      drawBananaBunch(ctx, handX + 5, handY - 12, 16);
    }
  });

  // Head
  const headY = -97 + breathe;
  const headShakeX = isHelmetHit ? Math.sin(phaseElapsed * 0.065) * 7 : 0;

  ctx.save();
  ctx.translate(headShakeX, headY);

  [-30, 30].forEach((ex) => {
    ctx.fillStyle = '#6b3a1a';
    ctx.strokeStyle = '#291205';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ex, -2, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f3c68f';
    ctx.beginPath();
    ctx.arc(ex, -2, 7.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const headGrad = ctx.createRadialGradient(-6, -12, 4, 0, -4, 30);
  headGrad.addColorStop(0, '#9a582d');
  headGrad.addColorStop(0.65, '#6b3a1a');
  headGrad.addColorStop(1, '#3b1d0a');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = '#291205';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, -3, 28, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#6b3a1a';
  ctx.strokeStyle = '#291205';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-9, -27);
  ctx.lineTo(-4, -39);
  ctx.lineTo(1, -30);
  ctx.lineTo(7, -38);
  ctx.lineTo(10, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const faceGrad = ctx.createLinearGradient(0, -18, 0, 22);
  faceGrad.addColorStop(0, '#fde2b8');
  faceGrad.addColorStop(1, '#e6ac6d');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(-10, -7, 11.5, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(10, -7, 11.5, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 8, 21, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  const isBlinking = !isBonked && Math.sin(nowMs * 0.0029) > 0.96;
  const lookOffset = Math.max(-3.8, Math.min(3.8, ((lookTargetX - x) / 135) * 3.8));

  [-9.5, 9.5].forEach((eyeX, eIdx) => {
    const side = eIdx === 0 ? -1 : 1;
    ctx.strokeStyle = '#291205';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (isPulling || isYanking) {
      ctx.moveTo(eyeX - 6, -18 - side * 2);
      ctx.lineTo(eyeX + 6, -18 + side * 2);
    } else {
      ctx.arc(eyeX, -15, 7, Math.PI + 0.35, -0.35);
    }
    ctx.stroke();

    if (isBonked) {
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(eyeX - 4.5, -11);
      ctx.lineTo(eyeX + 4.5, -2);
      ctx.moveTo(eyeX + 4.5, -11);
      ctx.lineTo(eyeX - 4.5, -2);
      ctx.stroke();
    } else if (isBlinking) {
      ctx.strokeStyle = '#291205';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(eyeX - 6, -7);
      ctx.lineTo(eyeX + 6, -7);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#291205';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(eyeX, -7, 8, isPulling ? 6.2 : 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(eyeX + lookOffset, -7, 4.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(eyeX + lookOffset, -7, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eyeX + lookOffset - 1.5, -9, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.fillStyle = '#3b1d0a';
  ctx.beginPath();
  ctx.ellipse(-4, 3, 2, 1.4, -0.2, 0, Math.PI * 2);
  ctx.ellipse(4, 3, 2, 1.4, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3b1d0a';
  ctx.lineWidth = 2.4;
  if (isBonked || isHelmetHit) {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, 13, 6.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (isPulling || isYanking) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-11, 8, 22, 8, 4);
    ctx.fill();
    ctx.stroke();
  } else if (isHappy) {
    // Happy chewing mouth while eating bananas!
    const chewOpen = Math.abs(Math.sin(nowMs * 0.02)) * 10 + 4;
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, 11, 10, chewOpen * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 7, 11, 0.18, Math.PI - 0.18);
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#3b1d0a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(6, 16, 4.2, 3.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Yellow Safety Hard Hat — shatters & flies off when hit by Coconut / Brick / Anvil!
  if (hasHelmet || isHelmetHit) {
    ctx.save();
    if (isHelmetHit) {
      const arcP = Math.min(1, phaseElapsed / 520);
      ctx.translate(-arcP * 48, -arcP * 42);
      ctx.rotate(-arcP * 1.8);
      ctx.globalAlpha = Math.max(0, 1 - arcP * 0.65);
    }
    const helmGrad = ctx.createRadialGradient(-8, -28, 4, 0, -18, 28);
    helmGrad.addColorStop(0, '#fef9c3');
    helmGrad.addColorStop(0.45, '#facc15');
    helmGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -19, 27, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-4, -46, 8, 24, 3);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-32, -21, 64, 7, 3.5);
    ctx.fill();
    ctx.stroke();

    // Crack line on helmet when hit!
    if (isHelmetHit) {
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-4, -42);
      ctx.lineTo(2, -32);
      ctx.lineTo(-5, -24);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (isBonked) {
    for (let s = 0; s < 4; s++) {
      const ang = nowMs * 0.0085 + (s * Math.PI * 2) / 4;
      const sx = Math.cos(ang) * 28;
      const sy = -38 + Math.sin(ang) * 8;
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore(); // head
  ctx.restore(); // body
  ctx.restore(); // main
}
