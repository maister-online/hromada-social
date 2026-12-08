import React, { useState } from 'react';
import { Copy, Download, Eye, Grid, Layers, Check } from 'lucide-react';
import {
  BackdropMode,
  FONT_PAIRINGS,
  FontPairingId,
  FrameStyleVariant,
  SPECIMENS,
} from './types/design';
import { getFontSpec } from './components/FairytaleUI';
import { buildFigmaVectorKitSvg, downloadSvgFile } from './utils/figmaExport';
import { Specimen01DesignSystem } from './components/specimens/Specimen01DesignSystem';
import { Specimen02MainMenu } from './components/specimens/Specimen02MainMenu';
import { Specimen03Inventory } from './components/specimens/Specimen03Inventory';
import { Specimen04ItemDetails } from './components/specimens/Specimen04ItemDetails';
import { Specimen05Profile } from './components/specimens/Specimen05Profile';
import { Specimen06JournalQuests } from './components/specimens/Specimen06JournalQuests';
import { Specimen07FishingHUD } from './components/specimens/Specimen07FishingHUD';
import { Specimen08MetalDetectorHUD } from './components/specimens/Specimen08MetalDetectorHUD';
import { Specimen09Chat } from './components/specimens/Specimen09Chat';
import { Specimen10Shop } from './components/specimens/Specimen10Shop';
import { Specimen11ModalsToasts } from './components/specimens/Specimen11ModalsToasts';
import { Specimen12GamingClub } from './components/specimens/Specimen12GamingClub';

export default function App() {
  const [activeSpecimenId, setActiveSpecimenId] = useState<string>('design-system');
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [variant, setVariant] = useState<FrameStyleVariant>('oak');
  const [fontPairing, setFontPairing] = useState<FontPairingId>('kurale-nunito');
  const [backdropMode, setBackdropMode] = useState<BackdropMode>('scene');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeMeta =
    SPECIMENS.find((s) => s.id === activeSpecimenId) ?? SPECIMENS[0];
  const fontSpec = getFontSpec(fontPairing);

  const handleCopyFigmaSvg = async (id: string, title: string) => {
    const svg = buildFigmaVectorKitSvg(id, title, variant, fontSpec);
    try {
      await navigator.clipboard.writeText(svg);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2400);
    } catch {
      downloadSvgFile(`dyke-polissya-${id}.svg`, svg);
    }
  };

  const handleDownloadSvg = (id: string, title: string) => {
    const svg = buildFigmaVectorKitSvg(id, title, variant, fontSpec);
    downloadSvgFile(`dyke-polissya-${id}.svg`, svg);
  };

  const renderSpecimen = (id: string) => {
    switch (id) {
      case 'design-system':
        return (
          <Specimen01DesignSystem
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
            onSelectVariant={setVariant}
            onSelectFont={setFontPairing}
          />
        );
      case 'main-menu':
        return (
          <Specimen02MainMenu
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'inventory':
        return (
          <Specimen03Inventory
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'item-details':
        return (
          <Specimen04ItemDetails
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'profile':
        return (
          <Specimen05Profile
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'journal':
        return (
          <Specimen06JournalQuests
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'fishing':
        return (
          <Specimen07FishingHUD
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'metal-detector':
        return (
          <Specimen08MetalDetectorHUD
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'chat':
        return (
          <Specimen09Chat
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'shop':
        return (
          <Specimen10Shop
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'modals':
        return (
          <Specimen11ModalsToasts
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      case 'club':
        return (
          <Specimen12GamingClub
            variant={variant}
            fontPairing={fontPairing}
            backdropMode={backdropMode}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col bg-[#1B1814] text-[#F4EAD8]"
      style={{
        ['--font-display' as string]: fontSpec.displayFamily,
        ['--font-body' as string]: fontSpec.bodyFamily,
      }}
    >
      {/* Clean 3-Zone Studio Header */}
      <header className="sticky top-0 z-40 bg-[#1B1814]/95 backdrop-blur-md border-b border-[#CCA046]/25 px-4 sm:px-6 py-3">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
          <div className="font-fairy-display text-lg sm:text-xl text-[#F6EBD8] whitespace-nowrap shrink-0">
            Дике Полісся
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#C8BCA6]">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 ${
                viewMode === 'single'
                  ? 'text-[#E4BD67] border-b border-[#E4BD67]'
                  : 'hover:text-[#F6EBD8]'
              }`}
            >
              Окремі зразки (12)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 ${
                viewMode === 'all'
                  ? 'text-[#E4BD67] border-b border-[#E4BD67]'
                  : 'hover:text-[#F6EBD8]'
              }`}
            >
              Усі фрейми на полотні
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('single');
                setActiveSpecimenId('design-system');
              }}
              className="whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F6EBD8]"
            >
              Шрифти і палітра
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('single');
                setActiveSpecimenId('inventory');
              }}
              className="whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F6EBD8]"
            >
              Інвентар (15)
            </button>
          </nav>

          <button
            type="button"
            onClick={() => handleCopyFigmaSvg(activeMeta.id, activeMeta.title)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'linear-gradient(180deg, #6B8B46 0%, #486435 100%)',
              border: '1.5px solid #D9B15A',
              color: '#FDF4E3',
            }}
          >
            {copiedId === activeMeta.id ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Скопійовано SVG для Figma</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Копіювати SVG у Figma</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Studio Control Bar (Style Variants, Fonts, Transparency Check, Mobile Mode Switch) */}
      <div className="bg-[#231E18] border-b border-[#CCA046]/20 px-4 sm:px-6 py-2.5">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Style & Font Switchers */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#16130F] border border-[#CCA046]/25">
              <button
                type="button"
                onClick={() => setVariant('oak')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  variant === 'oak'
                    ? 'bg-[#265341] text-[#F9EEDB] border border-[#E4BD62]/70'
                    : 'text-[#B5A892] hover:text-[#F6EBD8]'
                }`}
              >
                Столітня Карта
              </button>
              <button
                type="button"
                onClick={() => setVariant('bronze')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  variant === 'bronze'
                    ? 'bg-[#7E1D1D] text-[#F9EEDB] border border-[#E4BD62]/70'
                    : 'text-[#B5A892] hover:text-[#F6EBD8]'
                }`}
              >
                Імперська Сталь
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D1015] border border-[#E8C366]/25">
              {FONT_PAIRINGS.map((pair) => (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => setFontPairing(pair.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    fontPairing === pair.id
                      ? 'bg-[#262E3B] text-[#F9EEDB] border border-[#E8C366]/60'
                      : 'text-[#B5A892] hover:text-[#F6EBD8]'
                  }`}
                >
                  {pair.displayLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Transparency Verification & View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D1015] border border-[#E8C366]/25">
              <button
                type="button"
                onClick={() => setBackdropMode('scene')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  backdropMode === 'scene'
                    ? 'bg-[#265341] text-[#F9EEDB]'
                    : 'text-[#B5A892]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Векторна сцена</span>
              </button>
              <button
                type="button"
                onClick={() => setBackdropMode('checkerboard')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  backdropMode === 'checkerboard'
                    ? 'bg-[#7E1D1D] text-[#F9EEDB]'
                    : 'text-[#B5A892]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Сітка прозорості</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'single' ? 'all' : 'single')}
              className="md:hidden px-3 py-2 rounded-xl bg-[#2F271E] border border-[#CCA046]/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Grid className="w-3.5 h-3.5 text-[#E4BD67]" />
              <span>{viewMode === 'single' ? 'Усі 12' : 'Один'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {viewMode === 'single' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Specimen Navigator */}
            <aside className="lg:col-span-3 space-y-1.5">
              <div className="text-xs font-bold text-[#C8BCA6] px-2 pb-1">
                12 графічних зразків
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
                {SPECIMENS.map((spec) => {
                  const active = spec.id === activeSpecimenId;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => setActiveSpecimenId(spec.id)}
                      className={`text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#32281E] border border-[#CCA046] text-[#F9EEDB] shadow-md'
                          : 'bg-[#231E18]/70 border border-transparent text-[#B8AB96] hover:bg-[#2B241D] hover:text-[#F4EAD8]'
                      }`}
                    >
                      <span
                        className={`text-xs font-extrabold tabular-nums shrink-0 ${
                          active ? 'text-[#E4BD67]' : 'text-[#8E5B34]'
                        }`}
                      >
                        {spec.number}
                      </span>
                      <span className="text-xs font-bold truncate">
                        {spec.shortTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Active Artboard Stage */}
            <main className="lg:col-span-9">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#CCA046]/20">
                <div>
                  <div className="text-xs font-bold text-[#E4BD67] tabular-nums">
                    Зразок {activeMeta.number} із 12 · {fontSpec.name}
                  </div>
                  <h1 className="font-fairy-display text-2xl sm:text-3xl text-[#F9EEDB] mt-0.5">
                    {activeMeta.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#C8BCA6] mt-0.5">
                    {activeMeta.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadSvg(activeMeta.id, activeMeta.title)
                    }
                    className="px-3 py-2 rounded-xl bg-[#2A241E] border border-[#CCA046]/45 text-xs font-bold text-[#F6EBD8] hover:border-[#E4BD67] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#E4BD67]" />
                    <span>Завантажити .svg</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-center">
                {renderSpecimen(activeMeta.id)}
              </div>
            </main>
          </div>
        ) : (
          /* All 12 Artboards Figma Canvas Overview */
          <div className="space-y-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#CCA046]/20">
              <div>
                <h1 className="font-fairy-display text-2xl sm:text-3xl text-[#F9EEDB]">
                  Усі 12 графічних зразків інтерфейсу «Дике Полісся»
                </h1>
                <p className="text-xs sm:text-sm text-[#C8BCA6] mt-0.5">
                  Єдина казкова дизайн-система зі справжньою прозорістю, адаптована під вертикальні мобільні екрани.
                </p>
              </div>
            </div>

            {SPECIMENS.map((spec) => (
              <section
                key={spec.id}
                className="rounded-3xl p-5 sm:p-6 bg-[#231E18]/80 border border-[#CCA046]/25"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#CCA046]/15">
                  <div>
                    <span className="text-xs font-extrabold text-[#E4BD67] tabular-nums">
                      {spec.number}.
                    </span>{' '}
                    <span className="font-fairy-display text-xl text-[#F9EEDB]">
                      {spec.title}
                    </span>
                    <p className="text-xs text-[#C8BCA6] mt-0.5">{spec.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyFigmaSvg(spec.id, spec.title)}
                      className="px-3 py-1.5 rounded-lg bg-[#2E261E] border border-[#CCA046]/45 text-xs font-bold text-[#F6EBD8] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#E4BD67]" />
                      <span>
                        {copiedId === spec.id ? 'Скопійовано!' : 'SVG у Figma'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSvg(spec.id, spec.title)}
                      className="px-3 py-1.5 rounded-lg bg-[#2E261E] border border-[#CCA046]/45 text-xs font-bold text-[#F6EBD8] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#E4BD67]" />
                      <span>.svg</span>
                    </button>
                  </div>
                </div>
                <div className="flex justify-center">{renderSpecimen(spec.id)}</div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
