import React from 'react';
import { ArrowLeft, Box, Compass } from 'lucide-react';

interface ForgottenChapel2DViewProps {
  onEnter3D: () => void;
  onBack: () => void;
}

export const ForgottenChapel2DView: React.FC<ForgottenChapel2DViewProps> = ({ onEnter3D, onBack }) => (
  <main className="chapel-exploration-screen fixed inset-0 z-[120] flex min-h-[100dvh] flex-col overflow-hidden bg-[#0c0a08] text-stone-100">
    <div className="relative min-h-0 flex-1 overflow-hidden bg-gradient-to-b from-[#182820] via-[#26372a] to-[#111b15]">
      <svg viewBox="0 0 900 620" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Двовимірний краєвид старої каплиці серед поліського лісу" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="chapel-sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#182b27"/><stop offset="1" stopColor="#71806a"/></linearGradient>
          <linearGradient id="chapel-ground" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#46543a"/><stop offset="1" stopColor="#17241a"/></linearGradient>
        </defs>
        <rect width="900" height="620" fill="url(#chapel-sky)"/>
        <circle cx="690" cy="125" r="54" fill="#d6c99a" opacity=".38"/>
        <path d="M0 310 Q130 220 260 300 T520 285 T900 270 V620 H0Z" fill="#263d2b"/>
        <path d="M0 380 Q180 300 350 370 T700 345 T900 360 V620 H0Z" fill="url(#chapel-ground)"/>
        <g fill="#14251c">
          <path d="M35 380 95 105 155 380Z"/><path d="M110 390 190 65 270 390Z"/><path d="M690 380 760 70 830 380Z"/><path d="M770 390 850 110 930 390Z"/>
        </g>
        <g fill="#314b35">
          <path d="M-15 350 45 155 105 350Z"/><path d="M210 360 270 125 330 360Z"/><path d="M600 355 655 145 710 355Z"/>
        </g>
        <g transform="translate(355 250)">
          <path d="M-18 95 105 5 228 95Z" fill="#302d25"/>
          <rect x="0" y="90" width="210" height="170" fill="#77715a"/>
          <path d="M-12 90 105 18 222 90" fill="none" stroke="#a49a78" strokeWidth="10"/>
          <rect x="84" y="165" width="42" height="95" rx="18" fill="#29271f"/>
          <rect x="28" y="125" width="36" height="42" fill="#343a31"/>
          <rect x="146" y="125" width="36" height="42" fill="#343a31"/>
          <path d="M105 5 V-42 M87 -25 H123" stroke="#c3b58b" strokeWidth="7" strokeLinecap="round"/>
          <path d="M-2 255 H212" stroke="#292e22" strokeWidth="10"/>
        </g>
        <g fill="#777b62" stroke="#c0b99a" strokeWidth="3">
          <path d="M245 455 Q245 420 270 420 Q295 420 295 455 V495 H245Z"/>
          <path d="M620 448 Q620 412 645 412 Q670 412 670 448 V490 H620Z"/>
          <path d="M705 480 Q705 450 725 450 Q745 450 745 480 V510 H705Z"/>
        </g>
        <g stroke="#b3a987" strokeWidth="4" opacity=".85"><path d="M270 420 V395 M258 407 H282"/><path d="M645 412 V387 M633 399 H657"/></g>
        <path d="M0 530 Q170 485 330 535 T650 525 T900 510 V620 H0Z" fill="#18271b" opacity=".75"/>
        <g fill="#91a06d" opacity=".6"><circle cx="120" cy="510" r="4"/><circle cx="180" cy="560" r="3"/><circle cx="760" cy="540" r="4"/><circle cx="820" cy="495" r="3"/><circle cx="330" cy="580" r="3"/></g>
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20"/>
      <button type="button" onClick={onBack} className="chapel-back-button btn-tactile absolute left-3 top-[max(14px,env(safe-area-inset-top))] z-10 inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-bold backdrop-blur">
        <ArrowLeft className="h-4 w-4"/> До карти
      </button>
      <div className="chapel-info-panel absolute inset-x-0 bottom-0 z-10 mx-auto w-full max-w-3xl px-4 pb-[max(22px,env(safe-area-inset-bottom))] pt-16">
        <p className="chapel-kicker text-[10px] font-black tracking-[.24em]">ПОЛІССЯ · ЗАБУТА МІСЦИНА</p>
        <h1 className="chapel-title mt-2 text-3xl font-black tracking-tight drop-shadow-lg">Забута каплиця</h1>
        <p className="dp-explanatory-copy chapel-description mt-2 max-w-xl text-sm leading-relaxed">Стара каплиця серед лісу. Досліджуй руїни й цвинтар, шукай приховані реліквії та сліди минулого.</p>
        <button type="button" onClick={onEnter3D} className="chapel-enter-button btn-tactile mt-5 flex min-h-14 w-full items-center justify-center gap-3 rounded-lg border px-5 text-base font-black shadow-[0_8px_30px_rgba(0,0,0,.45)] active:scale-[.99]">
          <Box className="h-6 w-6"/><span>Увійти в режим 3D</span><Compass className="h-5 w-5"/>
        </button>
      </div>
    </div>
  </main>
);
