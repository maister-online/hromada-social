import React, { useEffect, useRef } from 'react';

interface ParticleAtmosphereProps {
  variant: 'lobby' | 'aztec' | 'monkey';
  intensity?: 'normal' | 'high';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: string;
}

export const ParticleAtmosphere: React.FC<ParticleAtmosphereProps> = ({
  variant,
  intensity = 'normal',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let animId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = intensity === 'high' ? 54 : 32;
    const colors =
      variant === 'aztec'
        ? ['#fde047', '#f59e0b', '#fb923c', '#34d399']
        : variant === 'monkey'
        ? ['#bef264', '#facc15', '#4ade80', '#fde047']
        : ['#fde68a', '#f59e0b', '#34d399'];

    const spawn = (randomY = false): Particle => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 10,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.3 + Math.random() * 0.8),
      size: 1.4 + Math.random() * 2.6,
      alpha: 0.25 + Math.random() * 0.65,
      life: Math.random() * 200,
      maxLife: 180 + Math.random() * 220,
      hue: colors[Math.floor(Math.random() * colors.length)],
    });

    const particles: Particle[] = Array.from({ length: count }, () => spawn(true));

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(p.life * 0.03) * 0.18;
        p.y += p.vy;
        p.life += 1;

        const fade = Math.sin((p.life / p.maxLife) * Math.PI);
        const a = Math.max(0, Math.min(1, fade)) * p.alpha;

        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.hue;
        ctx.shadowColor = p.hue;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (p.life >= p.maxLife || p.y < -12) {
          particles[i] = spawn(false);
        }
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [variant, intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};

interface TreasureWinOverlayProps {
  visible: boolean;
  amount: number;
  multiplier: number;
  titleUk?: string;
  onDismiss: () => void;
}

export const TreasureWinOverlay: React.FC<TreasureWinOverlayProps> = ({
  visible,
  amount,
  multiplier,
  titleUk,
  onDismiss,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);

    const coins = Array.from({ length: 68 }, () => ({
      x: w * 0.5 + (Math.random() - 0.5) * 160,
      y: h * 0.52,
      vx: (Math.random() - 0.5) * 13,
      vy: -6 - Math.random() * 12,
      r: 8 + Math.random() * 10,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      color: Math.random() < 0.8 ? '#fbbf24' : '#34d399',
    }));

    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      for (const c of coins) {
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.36;
        c.rot += c.vRot;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(Math.cos(c.rot * 2) * 0.65 + 0.35, 1);
        ctx.fillStyle = c.color;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);

    const timer = window.setTimeout(onDismiss, 3200);
    return () => {
      cancelAnimationFrame(animId);
      window.clearTimeout(timer);
    };
  }, [visible, onDismiss]);

  if (!visible) return null;

  const heading =
    titleUk ??
    (multiplier >= 40
      ? 'МЕГА СКАРБ!'
      : multiplier >= 15
      ? 'ВЕЛИКИЙ ВИГРАШ!'
      : 'ЧУДОВИЙ ВИГРАШ!');

  return (
    <div
      onClick={onDismiss}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm px-4"
      role="dialog"
      aria-label={heading}
    >
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className="relative z-10 max-w-md w-full rounded-3xl border border-amber-400/50 bg-gradient-to-b from-stone-900/95 via-amber-950/90 to-stone-950/95 p-7 text-center shadow-[0_0_80px_rgba(245,158,11,0.45)]">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-300/90 uppercase">
          Дике Полісся · VIP Нагорода
        </p>
        <h3 className="font-display mt-2 text-3xl sm:text-4xl font-extrabold vip-gold-text">
          {heading}
        </h3>
        <div className="mt-4 font-mono-num text-4xl sm:text-5xl font-bold text-amber-300 drop-shadow-[0_2px_16px_rgba(251,191,36,0.6)]">
          +{amount.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
        </div>
        <p className="mt-2 text-sm text-amber-100/80 font-mono-num">
          Множник ×{multiplier.toFixed(1)} від ставки
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 px-6 py-2.5 text-sm font-bold text-stone-950 shadow-lg hover:brightness-110 transition"
        >
          Забрати виграш
        </button>
      </div>
    </div>
  );
};
