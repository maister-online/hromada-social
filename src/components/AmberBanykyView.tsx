import React from 'react';

interface AmberBanykyViewProps {
  onBack: () => void;
}

const AMBER_BANYKY_IMAGE = `${import.meta.env.BASE_URL}assets/${encodeURIComponent('Вид_зверху_90_градусів_1e997aa4_2K.jpg')}`;

export const AmberBanykyView: React.FC<AmberBanykyViewProps> = ({ onBack }) => (
  <main className="fixed inset-0 z-[90] h-[100dvh] w-screen overflow-hidden bg-[#090b08] text-white">
    <img
      src={AMBER_BANYKY_IMAGE}
      alt="Бурштинові баньки — піщаний кар’єр серед поліського соснового лісу, вигляд згори"
      className="absolute inset-0 h-full w-full object-cover object-center"
      draggable={false}
    />
    <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/45" />
    <header className="absolute left-0 right-0 top-0 z-10 flex items-start justify-between gap-3 p-4 pt-[max(16px,env(safe-area-inset-top))]">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-200/90">Дике Полісся · Видобуток бурштину</p>
        <h1 className="mt-1 text-xl font-black tracking-wide text-white drop-shadow-lg sm:text-2xl">Буршинові баньки</h1>
      </div>
      <button type="button" onClick={onBack} className="min-h-11 shrink-0 rounded-xl border border-white/30 bg-black/65 px-4 text-sm font-bold text-white shadow-xl backdrop-blur-md">
        ← На карту
      </button>
    </header>
  </main>
);

export default AmberBanykyView;
