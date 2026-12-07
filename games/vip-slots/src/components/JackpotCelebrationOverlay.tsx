import React, { useEffect, useRef, useState } from 'react';
import { Crown, Diamond, Gem, Sparkles, Trophy } from 'lucide-react';
import { JACKPOT_CONFIG, type JackpotTier, type JackpotWinEvent } from '../engines/jackpotEngine';
import { soundEngine } from '../audio/soundEngine';

interface JackpotCelebrationOverlayProps {
  winEvent: JackpotWinEvent | null;
  onCollect: () => void;
}

const TIER_VISUAL_THEME: Record<
  JackpotTier,
  {
    glow: string;
    border: string;
    bg: string;
    iconBg: string;
    coinColors: string[];
    titleClass: string;
  }
> = {
  mini: {
    glow: 'shadow-[0_0_105px_rgba(16,185,129,0.55)]',
    border: 'border-emerald-400',
    bg: 'from-[#072116] via-[#06130d] to-[#040906]',
    iconBg: 'from-emerald-300 to-emerald-600',
    coinColors: ['#34d399', '#fbbf24', '#6ee7b7'],
    titleClass: 'text-emerald-300',
  },
  minor: {
    glow: 'shadow-[0_0_110px_rgba(56,189,248,0.6)]',
    border: 'border-sky-400',
    bg: 'from-[#081b2c] via-[#07111c] to-[#04080d]',
    iconBg: 'from-cyan-300 to-blue-600',
    coinColors: ['#38bdf8', '#fbbf24', '#a5f3fc'],
    titleClass: 'text-sky-300',
  },
  major: {
    glow: 'shadow-[0_0_120px_rgba(217,70,239,0.6)]',
    border: 'border-fuchsia-400',
    bg: 'from-[#230b2c] via-[#130718] to-[#08040b]',
    iconBg: 'from-fuchsia-300 to-purple-600',
    coinColors: ['#e879f9', '#fbbf24', '#f0abfc'],
    titleClass: 'text-fuchsia-300',
  },
  grand: {
    glow: 'shadow-[0_0_140px_rgba(251,191,36,0.72)]',
    border: 'border-amber-300',
    bg: 'from-[#291906] via-[#150d04] to-[#080603]',
    iconBg: 'from-yellow-200 via-amber-400 to-orange-600',
    coinColors: ['#fde047', '#f59e0b', '#fef9c3'],
    titleClass: 'vip-gold-text',
  },
};

export const JackpotCelebrationOverlay: React.FC<JackpotCelebrationOverlayProps> = ({
  winEvent,
  onCollect,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [displayAmount, setDisplayAmount] = useState(0);

  useEffect(() => {
    if (!winEvent) return;
    setDisplayAmount(0);
    const start = performance.now();
    const duration = 1600;
    let animId = 0;
    let lastTick = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayAmount(winEvent.amount * eased);
      if (now - lastTick > 95 && t < 0.95) {
        lastTick = now;
        soundEngine.playWinRollupTick(t);
      }
      if (t < 1) animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [winEvent]);

  useEffect(() => {
    if (!winEvent) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = TIER_VISUAL_THEME[winEvent.tier];
    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const coins = Array.from({ length: 120 }, () => ({
      x: w * 0.5 + (Math.random() - 0.5) * w * 0.6,
      y: -30 - Math.random() * h * 0.45,
      vx: (Math.random() - 0.5) * 6.5,
      vy: 3.2 + Math.random() * 6.8,
      r: 7 + Math.random() * 11,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      color: palette.coinColors[Math.floor(Math.random() * palette.coinColors.length)],
    }));

    const sparks = Array.from({ length: 36 }, (_, idx) => {
      const a = (idx / 36) * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5;
      return {
        x: w * 0.5,
        y: h * 0.48,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 3,
        color: palette.coinColors[idx % palette.coinColors.length],
        life: Math.random() * 60,
      };
    });

    const loop = (now: number) => {
      const t = now / 1000;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Rotating volumetric sunbeams behind modal
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(t * 0.25);
      for (let r = 0; r < 12; r++) {
        ctx.rotate((Math.PI * 2) / 12);
        const rayGrad = ctx.createLinearGradient(0, 0, Math.max(w, h) * 0.55, 0);
        rayGrad.addColorStop(0, `${palette.coinColors[0]}26`);
        rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.max(w, h) * 0.55, -36);
        ctx.lineTo(Math.max(w, h) * 0.55, 36);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Radial starburst sparks
      for (const s of sparks) {
        s.x += s.vx;
        s.y += s.vy;
        s.life += 1;
        if (s.life > 85) {
          s.x = w * 0.5;
          s.y = h * 0.48;
          s.life = 0;
        }
        ctx.globalAlpha = Math.max(0, 1 - s.life / 85);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 3D tumbling coins
      for (const c of coins) {
        c.x += c.vx;
        c.y += c.vy;
        c.rot += c.vRot;
        if (c.y > h + 30) {
          c.y = -20;
          c.x = Math.random() * w;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(Math.cos(c.rot * 2) * 0.65 + 0.35, 1);
        ctx.fillStyle = c.color;
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [winEvent]);

  if (!winEvent) return null;

  const cfg = JACKPOT_CONFIG[winEvent.tier];
  const theme = TIER_VISUAL_THEME[winEvent.tier];
  const gameTitle = winEvent.gameId === 'aztec_gold' ? 'Aztec Gold' : 'Crazy Monkey';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/86 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Виграш ${cfg.labelUk}`}
    >
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      <div
        className={`relative z-10 w-full max-w-lg rounded-3xl border-2 ${theme.border} bg-gradient-to-b ${theme.bg} p-6 sm:p-8 text-center ${theme.glow}`}
      >
        <div
          className={`mx-auto mb-3 flex h-18 w-18 items-center justify-center rounded-2xl border-2 border-white/60 bg-gradient-to-br ${theme.iconBg} text-stone-950 shadow-2xl`}
        >
          {winEvent.tier === 'grand' ? (
            <Crown className="h-10 w-10" />
          ) : winEvent.tier === 'major' ? (
            <Gem className="h-10 w-10" />
          ) : winEvent.tier === 'minor' ? (
            <Diamond className="h-9 w-9" />
          ) : (
            <Trophy className="h-9 w-9" />
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-extrabold tracking-widest text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>ВЛАСНИЙ VIP JACKPOT «ДИКОГО ПОЛІССЯ»</span>
        </div>

        <h2 className={`font-display mt-3 text-3xl sm:text-4xl font-black ${theme.titleClass}`}>
          {cfg.labelUk}!
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-stone-300">
          Зірвано у слоті <strong>{gameTitle}</strong> при ставці{' '}
          <span className="font-mono-num text-amber-200">{winEvent.stake} крд</span>
        </p>

        <div className="my-5 rounded-2xl border border-amber-400/45 bg-black/80 py-4 px-4 shadow-inner">
          <div className="text-[11px] uppercase tracking-widest text-stone-400">
            Нараховано на баланс
          </div>
          <div className="mt-1 font-mono-num text-4xl sm:text-5xl font-black text-amber-300 drop-shadow-[0_0_20px_rgba(251,191,36,0.68)]">
            +
            {displayAmount.toLocaleString('uk-UA', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            крд
          </div>
        </div>

        <p className="text-xs text-stone-300 leading-relaxed">
          Після виплати пул рівня <strong className={cfg.badgeTextClass}>{cfg.shortLabel}</strong>{' '}
          автоматично перезапущено зі стартового фонду{' '}
          <span className="font-mono-num text-stone-100 font-bold">{winEvent.newPoolSeed} крд</span>.
        </p>

        <button
          type="button"
          onClick={onCollect}
          className="vip-shimmer-btn mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 px-6 text-base font-black text-stone-950 shadow-[0_0_30px_rgba(245,158,11,0.55)] hover:brightness-110 transition cursor-pointer"
        >
          <Trophy className="h-5 w-5" />
          <span>Забрати Jackpot та продовжити</span>
        </button>
      </div>
    </div>
  );
};
