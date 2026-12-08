import React, { useEffect, useRef, useState } from 'react';
import { Crown, Gem, Sparkles, Trophy } from 'lucide-react';
import {
  AZTEC_BONUS_DRUM_MULTIPLIERS,
  type PyramidTier,
} from '../../engines/aztecGoldEngine';
import type { AztecBonusStage } from '../AztecGoldGame';
import { soundEngine } from '../../audio/soundEngine';

interface AztecGoldBonusStageProps {
  bonusStage: Exclude<AztecBonusStage, { type: 'none' }>;
  isSandboxMode: boolean;
  onExitSandbox?: () => void;
  onCloseDrum: () => void;
  onPickPyramid: (optId: number) => void;
  onEnterDiamondChamber: () => void;
  onPickDiamondCell: (cellIdx: number) => void;
  onCloseFinishedBonus: () => void;
  onCollectPyramidWin: () => void;
  onCollectDiamondWin: () => void;
}

const PYRAMID_PALETTE_STYLE: Record<
  PyramidTier,
  {
    border: string;
    bg: string;
    badge: string;
    lit: string;
    mid: string;
    shadow: string;
    trim: string;
    glow: string;
  }
> = {
  wood: {
    border: 'border-amber-600/80',
    bg: 'bg-amber-950/80',
    badge: 'text-amber-300',
    lit: '#c27834',
    mid: '#854614',
    shadow: '#4a2306',
    trim: '#f59e0b',
    glow: 'rgba(217,119,6,0.2)',
  },
  stone: {
    border: 'border-stone-400/80',
    bg: 'bg-stone-800/85',
    badge: 'text-stone-200',
    lit: '#d6d3d1',
    mid: '#78716c',
    shadow: '#44403c',
    trim: '#e7e5e4',
    glow: 'rgba(214,211,209,0.2)',
  },
  bronze: {
    border: 'border-orange-400/85',
    bg: 'bg-orange-950/75',
    badge: 'text-orange-300',
    lit: '#fb923c',
    mid: '#c2410c',
    shadow: '#7c2d12',
    trim: '#fed7aa',
    glow: 'rgba(251,146,60,0.28)',
  },
  silver: {
    border: 'border-slate-300/90',
    bg: 'bg-slate-800/85',
    badge: 'text-slate-100',
    lit: '#f8fafc',
    mid: '#94a3b8',
    shadow: '#475569',
    trim: '#e2e8f0',
    glow: 'rgba(226,232,240,0.34)',
  },
  gold: {
    border: 'border-yellow-300',
    bg: 'bg-yellow-900/65',
    badge: 'text-yellow-300',
    lit: '#fef08a',
    mid: '#eab308',
    shadow: '#a16207',
    trim: '#fef9c3',
    glow: 'rgba(250,204,21,0.45)',
  },
  diamond: {
    border: 'border-cyan-300',
    bg: 'bg-cyan-950/85',
    badge: 'text-cyan-200',
    lit: '#a5f3fc',
    mid: '#06b6d4',
    shadow: '#0e7490',
    trim: '#ecfeff',
    glow: 'rgba(34,211,238,0.62)',
  },
};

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

/* ==================== 3D CANVAS STEPPED PYRAMID GRAPHIC ==================== */
const PyramidCanvasGraphic: React.FC<{
  tier: PyramidTier | 'hidden';
  hovered: boolean;
  compact?: boolean;
}> = ({ tier, hovered, compact = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Reuse the game's high-resolution stone artwork as a subtle material texture.
    const stoneTexture = new Image();
    stoneTexture.src = `${import.meta.env.BASE_URL}src/assets/images/aztec_stone_block_1796623199490.jpg`;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 190;
    const h = 112;
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const palette =
      tier === 'hidden'
        ? {
            lit: hovered ? '#facc15' : '#d97706',
            mid: hovered ? '#b45309' : '#92400e',
            shadow: '#451a03',
            trim: hovered ? '#fef08a' : '#f59e0b',
            glow: hovered ? 'rgba(250,204,21,0.45)' : 'rgba(245,158,11,0.18)',
          }
        : PYRAMID_PALETTE_STYLE[tier];

    const render = (now: number) => {
      const t = now / 1000;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Ambient radiant aura behind diamond / gold / hovered pyramid
      const pulse = reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 3.4);
      const rad = ctx.createRadialGradient(w / 2, h * 0.56, 8, w / 2, h * 0.56, 78 * pulse);
      rad.addColorStop(0, palette.glow);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);

      // Ground terrace base shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.91, 78, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // 5 Mesoamerican 3D Perspective Stepped Tiers (bottom -> top)
      const cx = w / 2;
      const tiers = 5;
      for (let i = 0; i < tiers; i++) {
        const yBottom = 97 - i * 14;
        const stepH = 14;
        const halfW = 72 - i * 11.5;
        const topInset = 4.5;

        // Left lit slope trapezoid
        const leftGrad = ctx.createLinearGradient(cx - halfW, yBottom - stepH, cx, yBottom);
        leftGrad.addColorStop(0, palette.lit);
        leftGrad.addColorStop(1, palette.mid);
        ctx.fillStyle = leftGrad;
        ctx.beginPath();
        ctx.moveTo(cx - halfW, yBottom);
        ctx.lineTo(cx, yBottom);
        ctx.lineTo(cx, yBottom - stepH);
        ctx.lineTo(cx - halfW + topInset, yBottom - stepH);
        ctx.closePath();
        ctx.fill();

        // Right shadowed slope trapezoid
        const rightGrad = ctx.createLinearGradient(cx, yBottom - stepH, cx + halfW, yBottom);
        rightGrad.addColorStop(0, palette.mid);
        rightGrad.addColorStop(1, palette.shadow);
        ctx.fillStyle = rightGrad;
        ctx.beginPath();
        ctx.moveTo(cx, yBottom);
        ctx.lineTo(cx + halfW, yBottom);
        ctx.lineTo(cx + halfW - topInset, yBottom - stepH);
        ctx.lineTo(cx, yBottom - stepH);
        ctx.closePath();
        ctx.fill();

        // Photographic stone grain over both lit and shadowed faces.
        // Keep it subtle so the selected tier's material color remains readable.
        if (stoneTexture.complete && stoneTexture.naturalWidth > 0) {
          const stonePattern = ctx.createPattern(stoneTexture, 'repeat');
          if (stonePattern) {
            ctx.save();
            ctx.globalAlpha = tier === 'diamond' ? 0.12 : 0.19;
            ctx.fillStyle = stonePattern;
            ctx.beginPath();
            ctx.moveTo(cx - halfW, yBottom);
            ctx.lineTo(cx, yBottom);
            ctx.lineTo(cx, yBottom - stepH);
            ctx.lineTo(cx - halfW + topInset, yBottom - stepH);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx, yBottom);
            ctx.lineTo(cx + halfW, yBottom);
            ctx.lineTo(cx + halfW - topInset, yBottom - stepH);
            ctx.lineTo(cx, yBottom - stepH);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }

        // Top ledge highlight
        ctx.strokeStyle = palette.trim;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(cx - halfW + topInset, yBottom - stepH);
        ctx.lineTo(cx + halfW - topInset, yBottom - stepH);
        ctx.stroke();

        // Material details (stone bricks / wood logs / diamond facets)
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 1;
        const blocks = 6 - i;
        for (let b = 1; b < blocks; b++) {
          const bx = cx - halfW + (b / blocks) * (halfW * 2);
          ctx.beginPath();
          ctx.moveTo(bx, yBottom - stepH + 1);
          ctx.lineTo(bx, yBottom - 1);
          ctx.stroke();
        }
      }

      // Apex Temple Shrine Crown
      ctx.fillStyle = palette.mid;
      ctx.strokeStyle = palette.trim;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.rect(cx - 14, 15, 28, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.lit;
      ctx.fillRect(cx - 17, 11, 34, 4);

      // Central Recessed Stairway climbing to apex
      const stairGrad = ctx.createLinearGradient(cx, 25, cx, 98);
      stairGrad.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
      stairGrad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
      ctx.fillStyle = stairGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 9, 27);
      ctx.lineTo(cx + 9, 27);
      ctx.lineTo(cx + 18, 97);
      ctx.lineTo(cx - 18, 97);
      ctx.closePath();
      ctx.fill();

      // Horizontal staircase steps
      ctx.strokeStyle = palette.trim;
      ctx.lineWidth = 1;
      for (let sy = 34; sy < 95; sy += 6) {
        const prog = (sy - 27) / 70;
        const sw = 9 + prog * 9;
        ctx.beginPath();
        ctx.moveTo(cx - sw, sy);
        ctx.lineTo(cx + sw, sy);
        ctx.stroke();
      }

      // Sanctuary Portal Doorway at base
      if (tier === 'hidden') {
        ctx.fillStyle = '#0c0a09';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(cx - 11, 68, 22, 29, [6, 6, 0, 0]);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = hovered ? '#fef08a' : '#facc15';
        ctx.font = '900 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', cx, 83);
      } else if (tier === 'diamond') {
        // Volumetric cyan portal glow & twinkling crystal glints
        const portalGrad = ctx.createRadialGradient(cx, 82, 2, cx, 82, 16);
        portalGrad.addColorStop(0, '#ecfeff');
        portalGrad.addColorStop(0.55, '#22d3ee');
        portalGrad.addColorStop(1, '#083344');
        ctx.fillStyle = portalGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 11, 68, 22, 29, [6, 6, 0, 0]);
        ctx.fill();

        if (!reduced) {
          for (let g = 0; g < 5; g++) {
            const gx = cx + Math.sin(t * 2.2 + g * 1.3) * 48;
            const gy = 25 + ((t * 18 + g * 17) % 62);
            const alpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 4 + g));
            ctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
            ctx.beginPath();
            ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Flanking Torch Braziers at Pyramid Base
      for (const side of [-1, 1]) {
        const tx = cx + side * 62;
        const ty = 88;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(tx - 2, ty, 4, 9);
        const flicker = reduced ? 1 : 0.8 + 0.35 * Math.sin(t * 14 + side * 2);
        const fGrad = ctx.createRadialGradient(tx, ty - 3, 1, tx, ty - 3, 7 * flicker);
        fGrad.addColorStop(0, '#fef9c3');
        fGrad.addColorStop(0.5, '#f97316');
        fGrad.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(tx, ty - 3, 7 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      if (!reduced && (hovered || tier === 'diamond' || tier === 'gold')) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);
    stoneTexture.onload = () => {
      if (reduced) render(performance.now());
      else animId = requestAnimationFrame(render);
    };
    return () => {
      cancelAnimationFrame(animId);
      stoneTexture.onload = null;
    };
  }, [tier, hovered, reduced]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: compact ? 58 : 190, height: compact ? 36 : 112 }}
      className="mx-auto block drop-shadow-[0_8px_14px_rgba(0,0,0,0.7)]"
    />
  );
};

/* ==================== ROTATING MECHANICAL BONUS DRUM WHEEL ==================== */
const AztecBonusDrumCanvas: React.FC<{
  spinning: boolean;
  settled: boolean;
  targetMultiplier: number;
}> = ({ spinning, settled, targetMultiplier }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const strip = AZTEC_BONUS_DRUM_MULTIPLIERS;
    const targetIdx = Math.max(0, (strip as readonly number[]).indexOf(targetMultiplier));
    let offset = 0;
    let lastTickSlot = -1;
    let animId = 0;
    const startTime = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 320;
    const h = 190;
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      if (spinning && !settled && !reduced) {
        offset = (elapsed * 9.5) % strip.length;
        const slot = Math.floor(offset);
        if (slot !== lastTickSlot) {
          lastTickSlot = slot;
          soundEngine.playDrumTick(slot);
        }
      } else {
        // Settle cleanly onto targetIdx
        offset = targetIdx;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Outer bronze cylinder frame
      const frameGrad = ctx.createLinearGradient(0, 0, w, h);
      frameGrad.addColorStop(0, '#78350f');
      frameGrad.addColorStop(0.5, '#f59e0b');
      frameGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = frameGrad;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(14, 10, w - 28, h - 20, 18);
      ctx.fill();
      ctx.stroke();

      // Inner drum window clip
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(26, 20, w - 52, h - 40, 12);
      ctx.clip();

      const winGrad = ctx.createLinearGradient(0, 20, 0, h - 20);
      winGrad.addColorStop(0, '#070b1a');
      winGrad.addColorStop(0.5, '#132252');
      winGrad.addColorStop(1, '#070b1a');
      ctx.fillStyle = winGrad;
      ctx.fillRect(26, 20, w - 52, h - 40);

      // Vertical cylindrical multiplier cells
      const cellH = 56;
      const centerY = h / 2;
      for (let d = -2; d <= 2; d++) {
        const rawIndex = Math.floor(offset) + d;
        const frac = offset - Math.floor(offset);
        const yPos = centerY + (d - frac) * cellH;
        const distFromCenter = Math.abs(yPos - centerY) / (h * 0.48);
        if (distFromCenter > 1.1) continue;

        const scaleY = Math.max(0.45, Math.cos(distFromCenter * 1.1));
        const val = strip[((rawIndex % strip.length) + strip.length) % strip.length];
        const isCenterWinner = settled && val === targetMultiplier && Math.abs(yPos - centerY) < 12;

        ctx.save();
        ctx.translate(w / 2, yPos);
        ctx.scale(1, scaleY);

        ctx.fillStyle = isCenterWinner ? '#facc15' : 'rgba(180, 83, 9, 0.35)';
        ctx.strokeStyle = isCenterWinner ? '#ffffff' : '#d97706';
        ctx.lineWidth = isCenterWinner ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.roundRect(-84, -22, 168, 44, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isCenterWinner ? '#1c1917' : '#fef08a';
        ctx.font = '900 28px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`×${val}`, 0, 1);
        ctx.restore();
      }

      // Top & bottom curved drum shadows
      const shadeTop = ctx.createLinearGradient(0, 20, 0, 62);
      shadeTop.addColorStop(0, 'rgba(0,0,0,0.88)');
      shadeTop.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shadeTop;
      ctx.fillRect(26, 20, w - 52, 44);

      const shadeBot = ctx.createLinearGradient(0, h - 62, 0, h - 20);
      shadeBot.addColorStop(0, 'rgba(0,0,0,0)');
      shadeBot.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = shadeBot;
      ctx.fillRect(26, h - 64, w - 52, 44);
      ctx.restore();

      // Brass center pointer arrows on left & right
      for (const dir of [-1, 1]) {
        const px = dir === -1 ? 18 : w - 18;
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, h / 2 - 10);
        ctx.lineTo(px + dir * -14, h / 2);
        ctx.lineTo(px, h / 2 + 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
      if (spinning && !settled && !reduced) {
        animId = requestAnimationFrame(tick);
      }
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [spinning, settled, targetMultiplier, reduced]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 320, height: 190 }}
      className="mx-auto block drop-shadow-[0_12px_28px_rgba(245,158,11,0.45)]"
    />
  );
};

/* ==================== MAIN AZTEC GOLD BONUS STAGE CONTROLLER ==================== */
export const AztecGoldBonusStage: React.FC<AztecGoldBonusStageProps> = ({
  bonusStage,
  isSandboxMode,
  onExitSandbox,
  onCloseDrum,
  onPickPyramid,
  onEnterDiamondChamber,
  onPickDiamondCell,
  onCloseFinishedBonus,
  onCollectPyramidWin,
  onCollectDiamondWin,
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [hoveredPyramid, setHoveredPyramid] = useState<number | null>(null);
  const [lightningRow, setLightningRow] = useState<number | null>(null);
  const [rollupWin, setRollupWin] = useState(0);
  const ambientCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevShamanRowsRef = useRef<boolean[]>([false, false, false, false, false]);

  // Trigger horizontal Shaman lightning sweep animation when a Shaman row activates
  useEffect(() => {
    if (bonusStage.type !== 'diamond') {
      prevShamanRowsRef.current = [false, false, false, false, false];
      setLightningRow(null);
      return;
    }
    bonusStage.shamanRows.forEach((active, lvl) => {
      if (active && !prevShamanRowsRef.current[lvl]) {
        setLightningRow(lvl);
        window.setTimeout(() => setLightningRow(null), 950);
      }
    });
    prevShamanRowsRef.current = [...bonusStage.shamanRows];
  }, [bonusStage]);

  // Animated roll-up when Pyramid or Diamond finishes
  const finalCredits =
    bonusStage.type === 'pyramid' && bonusStage.finished && !bonusStage.unlockedDiamond
      ? bonusStage.currentMultiplier * bonusStage.totalBet
      : bonusStage.type === 'diamond' && bonusStage.finished
      ? bonusStage.accumulatedMultiplier * bonusStage.totalBet
      : 0;

  useEffect(() => {
    if (finalCredits <= 0) {
      setRollupWin(0);
      return;
    }
    if (prefersReducedMotion) {
      setRollupWin(finalCredits);
      return;
    }
    setRollupWin(0);
    const start = performance.now();
    const duration = 1100;
    let animId = 0;
    let lastTick = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setRollupWin(finalCredits * eased);
      if (now - lastTick > 100 && t < 0.95) {
        lastTick = now;
        soundEngine.playWinRollupTick(t);
      }
      if (t < 1) animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [finalCredits, prefersReducedMotion]);

  // Ambient floating golden embers / falling coins in Courtyard & Diamond Chamber
  useEffect(() => {
    if (bonusStage.type !== 'pyramid' && bonusStage.type !== 'diamond') return;
    const canvas = ambientCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const w = (canvas.width = 960);
    const h = (canvas.height = 540);
    const isVictoryShower =
      (bonusStage.type === 'diamond' && bonusStage.finished) ||
      (bonusStage.type === 'pyramid' && bonusStage.finished && !bonusStage.unlockedDiamond);

    const motes = Array.from({ length: isVictoryShower ? 48 : 28 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 26,
      vy: isVictoryShower ? 85 + Math.random() * 110 : -14 - Math.random() * 24,
      r: isVictoryShower ? 6 + Math.random() * 6 : 2 + Math.random() * 2.5,
      rot: Math.random() * Math.PI * 2,
      color:
        bonusStage.type === 'diamond'
          ? Math.random() < 0.45
            ? '#22d3ee'
            : '#fbbf24'
          : '#fbbf24',
    }));

    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        if (!prefersReducedMotion) {
          m.x += m.vx * 0.016;
          m.y += m.vy * 0.016;
          m.rot += 0.08;
        }
        if (m.y < -15) {
          m.y = h + 15;
          m.x = Math.random() * w;
        } else if (m.y > h + 15) {
          m.y = -15;
          m.x = Math.random() * w;
        }

        if (isVictoryShower) {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.scale(Math.cos(m.rot) * 0.65 + 0.35, 1);
          ctx.fillStyle = m.color;
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = m.color;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [
    bonusStage.type,
    bonusStage.type === 'pyramid' ? bonusStage.finished : false,
    bonusStage.type === 'diamond' ? bonusStage.finished : false,
    prefersReducedMotion,
  ]);

  /* -------------------- STAGE 0: SCATTER BONUS DRUM -------------------- */
  if (bonusStage.type === 'drum') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Бонусний барабан Aztec Gold"
      >
        <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#1e150b] via-[#120d07] to-[#080604] p-6 text-center shadow-[0_0_95px_rgba(245,158,11,0.5)]">
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/aztec_temple_bg_1796620079871.jpg`}
            alt=""
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="relative z-10">
            {isSandboxMode && (
              <div className="mb-1 text-[11px] font-bold text-emerald-300">
                ТЕСТОВИЙ РЕЖИМ (ПІСОЧНИЦЯ)
              </div>
            )}
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold vip-gold-text">
              БОНУСНИЙ БАРАБАН ХРАМУ
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-amber-100/85">
              Виграно <strong>{bonusStage.freeSpinsAwarded} фріспінів</strong>! Барабан визначає множник для всіх виграшних комбінацій у цих безкоштовних обертаннях.
            </p>

            <div className="my-5">
              <AztecBonusDrumCanvas
                spinning={bonusStage.spinning}
                settled={bonusStage.settled}
                targetMultiplier={bonusStage.targetMultiplier}
              />
            </div>

            {bonusStage.settled ? (
              <div className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-950/55 px-4 py-3 text-sm text-emerald-100">
                Кожен виграш у фріспінах множитиметься на <strong className="text-2xl text-amber-300">×{bonusStage.targetMultiplier}</strong>. Це множник, а не окрема виплата.
              </div>
            ) : null}
            {bonusStage.settled ? (
              <button
                type="button"
                onClick={onCloseDrum}
                className="vip-shimmer-btn w-full min-h-[50px] rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 text-sm sm:text-base font-black text-stone-950 shadow-xl cursor-pointer hover:brightness-110 transition"
              >
                ПОЧАТИ {bonusStage.freeSpinsAwarded} ФРІСПІНІВ · ×{bonusStage.targetMultiplier}
              </button>
            ) : (
              <div className="text-xs sm:text-sm text-amber-300 font-bold tracking-wide animate-pulse">
                Обертання кам’яного барабана...
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- STAGE 1: PYRAMID BONUS -------------------- */
  if (bonusStage.type === 'pyramid') {
    const showPlainSummary = bonusStage.finished && !bonusStage.unlockedDiamond;
    const lastRevealedOption = bonusStage.options[bonusStage.revealedIds[bonusStage.revealedIds.length - 1]];
    const pyramidLevels: Array<{ tier: PyramidTier; label: string; multiplier: number }> = [
      { tier: 'diamond', label: 'DIAMOND BONUS', multiplier: 51 },
      { tier: 'gold', label: 'GOLD', multiplier: 25 },
      { tier: 'silver', label: 'SILVER', multiplier: 20 },
      { tier: 'bronze', label: 'BRONZE', multiplier: 15 },
      { tier: 'stone', label: 'STONE', multiplier: 12 },
      { tier: 'wood', label: 'WOOD', multiplier: 10 },
    ];

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-2.5 sm:p-5 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Бонус Золота Піраміда"
      >
        <div className="relative w-full max-w-5xl overflow-hidden rounded-3xl border-2 border-amber-500/80 bg-[#100b06] p-4 sm:p-7 shadow-[0_0_110px_rgba(245,158,11,0.42)] my-auto">
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/aztec_temple_bg_1796620079871.jpg`}
            alt=""
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/65 via-black/40 to-black/80" />
          <canvas
            ref={ambientCanvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/35 pb-3">
              <div>
                {isSandboxMode && (
                  <div className="mb-1 text-[11px] font-bold text-emerald-300">
                    ТЕСТОВИЙ РЕЖИМ (ПІСОЧНИЦЯ) · РЕАЛЬНИЙ ГАМАНЕЦЬ НЕ ВИКОРИСТОВУЄТЬСЯ
                  </div>
                )}
                <h2 className="font-display text-xl sm:text-3xl font-extrabold vip-gold-text">
                  БОНУС «ЗОЛОТА ПІРАМІДА»
                </h2>
                <p className="text-xs sm:text-sm text-stone-200 mt-1">
                  Є три спроби піднятися сходинками призів — від дерев’яної до золотої піраміди.{' '}
                  <strong className="text-cyan-300">Алмазна піраміда</strong> миттєво відкриває Супербонус!
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl border border-amber-400/50 bg-black/75 px-4 py-2 text-right">
                  <div className="text-[11px] text-stone-300">Залишилось спроб</div>
                  <div className="font-mono-num text-xl font-black text-amber-300">
                    {bonusStage.attemptsLeft}
                  </div>
                </div>
                {isSandboxMode && onExitSandbox && (
                  <button
                    type="button"
                    onClick={onExitSandbox}
                    className="min-h-[42px] rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-stone-100 hover:bg-white/20 cursor-pointer"
                  >
                    Вийти з демо
                  </button>
                )}
              </div>
            </div>

            <div className="my-4 grid grid-cols-[minmax(0,1fr)_128px] sm:grid-cols-[minmax(0,1fr)_190px] gap-3 sm:gap-5 items-stretch">
              <div className="flex min-h-[290px] flex-col items-center justify-center rounded-2xl border border-amber-400/35 bg-black/55 p-3 sm:p-5 text-center">
                <div className="mb-2 text-[11px] sm:text-sm font-black tracking-[0.2em] text-amber-200">
                  ПІРАМІДА ВИБОРУ
                </div>
                <PyramidCanvasGraphic
                  tier={lastRevealedOption?.tier ?? 'hidden'}
                  hovered={!lastRevealedOption && !bonusStage.finished}
                />
                {lastRevealedOption ? (
                  <div className="mt-2">
                    <div className={`text-sm sm:text-lg font-black ${PYRAMID_PALETTE_STYLE[lastRevealedOption.tier].badge}`}>
                      {lastRevealedOption.labelUk}
                    </div>
                    <div className="font-mono-num text-2xl sm:text-3xl font-black text-emerald-300">
                      ×{lastRevealedOption.multiplier}
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 text-xs sm:text-sm text-stone-300">
                    Зробіть спробу — результат визначається випадково
                  </div>
                )}
                {!bonusStage.finished && (
                  <button
                    type="button"
                    onClick={() => onPickPyramid(bonusStage.revealedIds.length)}
                    className="vip-shimmer-btn mt-4 min-h-[48px] w-full max-w-xs rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 px-4 text-sm sm:text-base font-black text-stone-950 shadow-xl cursor-pointer hover:brightness-110 transition"
                  >
                    ВІДКРИТИ ПІРАМІДУ · {bonusStage.revealedIds.length + 1}/3
                  </button>
                )}
              </div>

              <div className="flex flex-col justify-between gap-1.5 rounded-2xl border border-amber-400/35 bg-black/65 p-2 sm:p-3">
                <div className="mb-1 text-center text-[9px] sm:text-[11px] font-black tracking-wider text-amber-200">
                  РІВНІ ПРИЗІВ
                </div>
                {pyramidLevels.map((level) => {
                  const palette = PYRAMID_PALETTE_STYLE[level.tier];
                  const isActive = lastRevealedOption?.tier === level.tier;
                  return (
                    <div
                      key={level.tier}
                      className={`flex min-h-[39px] sm:min-h-[47px] items-center gap-1.5 rounded-lg border px-1.5 sm:px-2 transition-all ${isActive ? `${palette.border} ${palette.bg} shadow-[0_0_18px_rgba(250,204,21,0.3)]` : 'border-white/10 bg-black/35 opacity-80'}`}
                    >
                      <PyramidCanvasGraphic tier={level.tier} hovered={isActive} compact />
                      <div className="min-w-0 flex-1">
                        <div className={`truncate text-[8px] sm:text-[10px] font-black leading-tight ${palette.badge}`}>
                          {level.label}
                        </div>
                        <div className="font-mono-num text-[10px] sm:text-xs font-bold text-stone-100">
                          ×{level.multiplier}
                        </div>
                      </div>
                      {isActive && <Sparkles className="h-3.5 w-3.5 shrink-0 text-yellow-300" />}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-amber-400/20">
              <div
                className={`rounded-xl px-4 py-2 text-sm ${
                  isSandboxMode
                    ? 'border-2 border-amber-400 bg-white text-stone-950 shadow-[0_0_18px_rgba(255,255,255,0.45)]'
                    : 'border border-amber-400/35 bg-black/75 text-stone-200'
                }`}
              >
                Виграш пірамід:{' '}
                <strong
                  className={`font-mono-num text-lg font-black ${
                    isSandboxMode ? 'text-stone-950' : 'text-amber-300'
                  }`}
                >
                  ×{bonusStage.currentMultiplier}
                </strong>{' '}
                (
                {(showPlainSummary
                  ? rollupWin
                  : bonusStage.currentMultiplier * bonusStage.totalBet
                ).toLocaleString('uk-UA', { maximumFractionDigits: 2 })}{' '}
                крд)
              </div>

              {!bonusStage.finished && bonusStage.type === 'pyramid' && bonusStage.revealedIds.length > 0 && !bonusStage.unlockedDiamond && (
                <button
                  type="button"
                  onClick={onCollectPyramidWin}
                  className="min-h-[50px] rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-300 to-green-500 px-5 text-sm font-black text-stone-950 shadow-[0_0_24px_rgba(16,185,129,0.35)] cursor-pointer hover:brightness-110 transition"
                >
                  ЗАБРАТИ ВИГРАШ · {(bonusStage.currentMultiplier * bonusStage.totalBet).toLocaleString('uk-UA', { maximumFractionDigits: 2 })} крд
                </button>
              )}

              {bonusStage.finished &&
                (bonusStage.unlockedDiamond ? (
                  <button
                    type="button"
                    onClick={onEnterDiamondChamber}
                    className="vip-shimmer-btn inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 via-cyan-400 to-emerald-400 px-7 text-sm sm:text-base font-black text-stone-950 shadow-[0_0_32px_rgba(34,211,238,0.65)] cursor-pointer hover:brightness-110 transition"
                  >
                    <Gem className="h-5 w-5" />
                    <span>Увійти в Алмазну Кімнату!</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onCollectPyramidWin}
                    className="vip-shimmer-btn min-h-[50px] rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 px-7 text-sm sm:text-base font-black text-stone-950 shadow-xl cursor-pointer hover:brightness-110 transition"
                  >
                    Забрати скарб · {finalCredits.toLocaleString('uk-UA', { maximumFractionDigits: 2 })} крд
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- STAGE 2: 5×5 DIAMOND CHAMBER SUPER BONUS -------------------- */
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-md p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Алмазна Кімната Супербонусу"
    >
      <div
        className={`relative w-full max-w-4xl overflow-hidden rounded-3xl border-2 bg-[#061024] p-3.5 sm:p-6 shadow-[0_0_120px_rgba(34,211,238,0.42)] my-auto transition-transform ${
          bonusStage.endedByCobra ? 'border-rose-500' : 'border-cyan-400/80'
        }`}
      >
        <img
          src={`${import.meta.env.BASE_URL}src/assets/images/aztec_diamond_vault_bg_1796626844199.jpg`}
          alt=""
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040c21]/80 via-[#040c21]/45 to-[#040a18]/85" />
        <canvas
          ref={ambientCanvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        <div className="relative z-10">
          {/* Top Vault Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/30 pb-3">
            <div>
              {isSandboxMode && (
                <div className="mb-1 text-[11px] font-bold text-emerald-300">
                  ТЕСТОВИЙ РЕЖИМ (ПІСОЧНИЦЯ) · РЕАЛЬНИЙ ГАМАНЕЦЬ НЕ ВИКОРИСТОВУЄТЬСЯ
                </div>
              )}
              <div className="flex items-center gap-2">
                <Gem className="h-5 w-5 text-cyan-300 shrink-0" />
                <h2 className="font-display text-lg sm:text-2xl font-black text-cyan-200 drop-shadow">
                  АЛМАЗНА КІМНАТА СУПЕРБОНУСУ
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-amber-200 mt-0.5">{bonusStage.statusText}</p>
            </div>

            <div className="flex items-center gap-2.5">
              <div
                className={`rounded-xl border-2 px-3.5 py-1.5 text-right font-mono-num ${
                  isSandboxMode
                    ? 'border-amber-400 bg-white text-stone-950 shadow-[0_0_20px_rgba(255,255,255,0.5)]'
                    : 'border-amber-400/60 bg-black/80'
                }`}
              >
                <div className={`text-[10px] font-bold ${isSandboxMode ? 'text-stone-600' : 'text-stone-300'}`}>
                  СУМАРНИЙ СКАРБ (×{bonusStage.accumulatedMultiplier})
                </div>
                <div className={`text-lg sm:text-xl font-black ${isSandboxMode ? 'text-stone-950' : 'text-amber-300'}`}>
                  {(bonusStage.finished
                    ? rollupWin
                    : bonusStage.accumulatedMultiplier * bonusStage.totalBet
                  ).toLocaleString('uk-UA', { maximumFractionDigits: 2 })}{' '}
                  крд
                </div>
              </div>
              {isSandboxMode && onExitSandbox && (
                <button
                  type="button"
                  onClick={onExitSandbox}
                  className="min-h-[42px] rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-stone-100 hover:bg-white/20 cursor-pointer"
                >
                  Вийти з демо
                </button>
              )}
            </div>
          </div>

          {/* 5x5 Sanctuary Wall Matrix (climbed bottom Level 1 -> top Level 5) */}
          <div className="my-4 space-y-2 rounded-2xl border border-amber-400/30 bg-[#050d22]/75 p-2 sm:p-3 shadow-inner">
            {[4, 3, 2, 1, 0].map((lvl) => {
              const isActiveRow = !bonusStage.finished && bonusStage.level === lvl;
              const pickedIdx = bonusStage.pickedPerLevel[lvl];
              const isShamanRow = bonusStage.shamanRows?.[lvl] ?? false;
              const hasLightningSweep = lightningRow === lvl;

              return (
                <div
                  key={lvl}
                  className={`relative grid grid-cols-5 gap-1.5 sm:gap-2.5 rounded-xl p-1.5 transition-all duration-300 ${
                    isShamanRow
                      ? 'bg-cyan-500/20 ring-2 ring-cyan-300 shadow-[0_0_32px_rgba(34,211,238,0.48)]'
                      : isActiveRow
                      ? 'bg-amber-400/15 ring-2 ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.3)]'
                      : 'opacity-90'
                  }`}
                >
                  {hasLightningSweep && (
                    <div className="pointer-events-none absolute inset-0 z-20 rounded-xl bg-gradient-to-r from-cyan-400/40 via-amber-200/55 to-cyan-400/40 animate-pulse" />
                  )}

                  {bonusStage.rows[lvl].map((cell, cIdx) => {
                    const rowWasPlayed = pickedIdx !== null;
                    const wasPicked = pickedIdx === cIdx;
                    const isAwardedByShaman = isShamanRow && cell.type !== 'cobra';
                    const highlightCell = wasPicked || isAwardedByShaman;

                    return (
                      <button
                        key={cIdx}
                        type="button"
                        disabled={!isActiveRow}
                        onClick={() => onPickDiamondCell(cIdx)}
                        className={`relative flex h-16 sm:h-20 flex-col items-center justify-center overflow-hidden rounded-xl border-2 text-xs font-bold transition-all duration-300 ${
                          highlightCell
                            ? cell.type === 'cobra'
                              ? 'border-rose-500 bg-rose-950/90 text-rose-100 shadow-[0_0_26px_rgba(244,63,94,0.65)] scale-[1.03]'
                              : cell.type === 'shaman'
                              ? 'border-cyan-300 bg-teal-950/90 text-cyan-100 shadow-[0_0_28px_rgba(34,211,238,0.7)] scale-[1.03]'
                              : cell.type === 'dragon'
                              ? 'border-yellow-300 bg-amber-900/75 text-yellow-200 shadow-[0_0_30px_rgba(250,204,21,0.75)] scale-[1.03]'
                              : 'border-amber-300 bg-amber-900/50 text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.4)]'
                            : rowWasPlayed
                            ? 'border-white/10 bg-black/55 text-stone-400 opacity-65'
                            : isActiveRow
                            ? 'border-amber-300 bg-amber-950/80 hover:scale-[1.05] hover:border-cyan-300 hover:shadow-[0_0_20px_rgba(34,211,238,0.45)] cursor-pointer'
                            : 'border-stone-700/70 bg-stone-900/80 text-stone-500'
                        }`}
                      >
                        {!rowWasPlayed ? (
                          <>
                            <img
                              src={`${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_stone_block.jpg`}
                              alt={`Кам’яний блок рівень ${lvl + 1}`}
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className={`absolute inset-0 h-full w-full object-cover transition ${
                                isActiveRow ? 'opacity-95' : 'opacity-40 grayscale-[45%]'
                              }`}
                            />
                            <span
                              className={`relative z-10 rounded px-1.5 py-0.5 text-[10px] font-black shadow ${
                                isActiveRow
                                  ? 'bg-black/80 text-yellow-300 border border-amber-400/60'
                                  : 'bg-black/65 text-stone-300'
                              }`}
                            >
                              Рів. {lvl + 1}
                            </span>
                          </>
                        ) : cell.type === 'shaman' ? (
                          <div className="relative h-full w-full flex flex-col items-center justify-end p-1">
                            <img
                              src={`${import.meta.env.BASE_URL}src/assets/images/aztec_shaman_clean_1796626844875.jpg`}
                              alt="Шаман Ацтеків"
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                            <span className="relative z-10 rounded bg-black/85 border border-cyan-300/70 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-cyan-200">
                              +×{cell.multiplier}
                            </span>
                          </div>
                        ) : cell.type === 'dragon' ? (
                          <div className="relative h-full w-full flex flex-col items-center justify-end p-1">
                            <img
                              src={`${import.meta.env.BASE_URL}src/assets/images/symbols/aztec_dragon.jpg`}
                              alt="Золотий Дракон"
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className="absolute inset-0 h-full w-full object-contain bg-amber-950/90 p-1"
                            />
                            <span className="relative z-10 rounded bg-black/85 border border-yellow-300/75 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-yellow-200">
                              ×{cell.multiplier}
                            </span>
                          </div>
                        ) : cell.type === 'cobra' ? (
                          <div className="relative h-full w-full flex flex-col items-center justify-end p-1">
                            <img
                              src={`${import.meta.env.BASE_URL}src/assets/images/aztec_cobra_guardian_1796626845935.jpg`}
                              alt="Змія, що охороняє скарби"
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                            <span className="relative z-10 rounded bg-black/85 border border-rose-400/75 px-1.5 py-0.5 text-[10px] font-black text-rose-200">
                              ЗМІЯ
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-0.5">
                            {highlightCell ? (
                              <Crown className="h-5 w-5 text-amber-300 drop-shadow" />
                            ) : (
                              <Sparkles className="h-4 w-4 text-stone-400" />
                            )}
                            <span
                              className={`font-mono-num text-xs ${
                                highlightCell ? 'text-amber-200 font-black' : 'text-stone-400'
                              }`}
                            >
                              ×{cell.multiplier}
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Dedicated Victory / Completion Footer */}
          {bonusStage.finished && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-black/75 p-3.5 sm:p-4">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-7 w-7 text-amber-300 shrink-0" />
                <div>
                  <div className="text-sm sm:text-base font-extrabold text-amber-200">
                    {bonusStage.endedByCobra
                      ? 'Змія зупинила підйом! Усі знайдені скарби збережено.'
                      : 'Алмазна Кімната повністю підкорена!'}
                  </div>
                  <div className="text-xs text-stone-300">
                    База пірамід (×{bonusStage.baseMultiplier}) + Кімната (×
                    {bonusStage.accumulatedMultiplier - bonusStage.baseMultiplier}) ={' '}
                    <strong className="font-mono-num text-cyan-300">
                      ×{bonusStage.accumulatedMultiplier}
                    </strong>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onCollectDiamondWin}
                disabled={bonusStage.credited}
                className="vip-shimmer-btn min-h-[50px] rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 px-7 text-sm sm:text-base font-black text-stone-950 shadow-xl cursor-pointer hover:brightness-110 transition disabled:cursor-wait disabled:opacity-70"
              >
                {bonusStage.credited ? 'ЗАРАХОВУЄТЬСЯ…' : 'ЗАБРАТИ СКАРБ (+'}
                {rollupWin.toLocaleString('uk-UA', { maximumFractionDigits: 2 })} крд)}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
