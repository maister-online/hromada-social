import { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Monitor,
  Navigation,
  Pickaxe,
  RotateCcw,
  Smartphone,
  Sun,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type {
  AppPlayMode,
  CameraPresetId,
  DetectorHudState,
  DiscoveredRelicInfo,
  GamePerspective,
  LightingPresetId,
} from './PolissyaViewport';
import type { SceneStats } from '../scene/exporter';
import { POLISSYA_RELICS } from '../scene/relics';
import { TouchJoystick } from './TouchJoystick';

interface ControlOverlayProps {
  playMode: AppPlayMode;
  perspective: GamePerspective;
  activeCamera: CameraPresetId;
  activeLighting: LightingPresetId;
  mobileQuality: boolean;
  stats: SceneStats | null;
  hiddenLayers: Record<string, boolean>;
  exportingKey: string | null;
  detector: DetectorHudState;
  foundIds: string[];
  totalScore: number;
  lastFound: DiscoveredRelicInfo | null;
  emptyDigNotice: number;
  muted: boolean;
  pinpoint: boolean;
  sprinting: boolean;
  onChangeMode: (mode: AppPlayMode) => void;
  onTogglePerspective: () => void;
  onSelectCamera: (id: CameraPresetId) => void;
  onSelectLighting: (id: LightingPresetId) => void;
  onToggleQuality: (mobile: boolean) => void;
  onToggleLayer: (key: string) => void;
  onExport: (partKey: string | 'ALL', binary: boolean) => void;
  onJoystickChange: (dx: number, dz: number) => void;
  onToggleSprint: () => void;
  onTogglePinpoint: () => void;
  onToggleMute: () => void;
  onDig: () => void;
  onDismissLastFound: () => void;
  onResetGame: () => void;
}

const CAMERA_LABELS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'photo', label: 'Ракурс фото' },
  { id: 'church', label: 'Церква' },
  { id: 'graveyard', label: '7 могилок' },
  { id: 'camp', label: 'Табір і віз' },
  { id: 'hut', label: 'Хатинка' },
  { id: 'stream', label: 'Струмок' },
];

const LIGHTING_LABELS: Array<{ id: LightingPresetId; label: string }> = [
  { id: 'golden', label: 'Золоте сонце' },
  { id: 'morning', label: 'Ранковий туман' },
  { id: 'overcast', label: 'Похмуро' },
];

const COMPASS_DIRS = ['Пн', 'ПнСх', 'Сх', 'ПдСх', 'Пд', 'ПдЗх', 'Зх', 'ПнЗх'];

function formatCardinal(deg: number): string {
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return COMPASS_DIRS[idx];
}

function relativeBearing(camDeg: number, targetDeg: number): number {
  let diff = ((targetDeg - camDeg + 540) % 360) - 180;
  return diff;
}

const REFERENCE_IMAGE_URL = '/assets/aistudio/___________________________dcdfee70_2K_92ec5642.jpg';

export function ControlOverlay({
  playMode,
  perspective,
  activeCamera,
  activeLighting,
  mobileQuality,
  stats,
  hiddenLayers,
  exportingKey,
  detector,
  foundIds,
  totalScore,
  lastFound,
  emptyDigNotice,
  muted,
  pinpoint,
  sprinting,
  onChangeMode,
  onTogglePerspective,
  onSelectCamera,
  onSelectLighting,
  onToggleQuality,
  onToggleLayer,
  onExport,
  onJoystickChange,
  onToggleSprint,
  onTogglePinpoint,
  onToggleMute,
  onDig,
  onDismissLastFound,
  onResetGame,
}: ControlOverlayProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showObjectsDrawer, setShowObjectsDrawer] = useState(false);
  const [showPhotoRef, setShowPhotoRef] = useState(false);
  const [showJournal, setShowJournal] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setDockCollapsed((v) => !v);
      } else if (e.code === 'KeyV' && !e.ctrlKey && !e.metaKey && !e.altKey && playMode === 'game') {
        onTogglePerspective();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playMode, onTogglePerspective]);

  const signalPct = Math.round(detector.signal * 100);
  const allFound = foundIds.length >= POLISSYA_RELICS.length;
  const relBear =
    detector.nearestBearingDeg !== null
      ? relativeBearing(detector.camHeadingDeg, detector.nearestBearingDeg)
      : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 sm:gap-4 flex-wrap">
        {/* Top-Left Title & Score */}
        <div className="pointer-events-auto bg-[#111713]/92 border border-white/10 rounded-xl px-3.5 py-2">
          <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-[#f4f1e6] leading-none">
            Дике Полісся
          </h1>
          <div className="mt-1 flex items-center gap-2 text-[11px] sm:text-xs text-[#b7c2b2]">
            <span className="font-mono-num text-[#e6c271] font-medium">
              {foundIds.length} / {POLISSYA_RELICS.length} знахідок
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{totalScore} балів</span>
            {playMode === 'inspect' && stats && (
              <>
                <span aria-hidden="true">·</span>
                <span className="hidden sm:inline font-mono-num">
                  {stats.worldWidthMeters} × {stats.worldDepthMeters} м
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Center Compass & Live Metal Detector HUD (Game Mode) */}
        {playMode === 'game' && (
          <div className="pointer-events-auto bg-[#111713]/92 border border-white/12 rounded-xl px-3.5 py-2 min-w-[220px] sm:min-w-[280px] order-3 sm:order-2 w-full sm:w-auto">
            {/* Compass & Field Direction Row */}
            <div className="flex items-center justify-between gap-3 text-[11px] text-[#9fb09a] pb-1 border-b border-white/10">
              <div className="flex items-center gap-1.5 font-mono-num">
                <Compass className="w-3.5 h-3.5 text-[#c59b49]" />
                <span className="text-[#eef2ea] font-semibold">
                  {formatCardinal(detector.camHeadingDeg)}
                </span>
                <span>{Math.round(detector.camHeadingDeg)}°</span>
              </div>
              {relBear !== null && detector.nearestSignalMeters !== null ? (
                <div className="flex items-center gap-1 text-[#e6c271] font-mono-num">
                  <Navigation
                    className="w-3 h-3 transition-transform duration-100"
                    style={{ transform: `rotate(${relBear}deg)` }}
                  />
                  <span>Сигнал ~{detector.nearestSignalMeters.toFixed(1)} м</span>
                </div>
              ) : (
                <span className="text-[#788774]">Шукайте у лісі й біля могилок</span>
              )}
            </div>

            {/* VDI & Signal Strength */}
            <div className="mt-1.5 flex items-center justify-between gap-3 text-xs">
              <span className="text-[#a8b5a2] font-medium">
                {detector.signal > 0.14
                  ? detector.metal ?? 'Сигнал'
                  : 'Скануйте котушкою ґрунт'}
              </span>
              <span
                className={`font-mono-num font-bold text-sm ${
                  detector.signal <= 0.14
                    ? 'text-[#6c7b68]'
                    : detector.vdi >= 75
                      ? 'text-[#f2c963]'
                      : detector.vdi >= 45
                        ? 'text-[#7fd990]'
                        : 'text-[#d9855f]'
                }`}
              >
                VDI {detector.signal > 0.14 ? String(detector.vdi).padStart(2, '0') : '--'}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full bg-[#1b261e] rounded-sm overflow-hidden flex gap-0.5">
              <div
                className={`h-full transition-all duration-75 ${
                  detector.canDig
                    ? 'bg-[#f2c963]'
                    : detector.signal > 0.45
                      ? 'bg-[#7fd990]'
                      : 'bg-[#5c9466]'
                }`}
                style={{ width: `${signalPct}%` }}
              />
            </div>
            {detector.canDig && (
              <div className="mt-1 text-[11px] font-semibold text-[#f2c963]">
                Сильний сигнал під котушкою — натисніть «Копати»!
              </div>
            )}
          </div>
        )}

        {/* Top-Right Controls: Mode Switcher, Camera Perspective, Sound, Journal, Photo/Export */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 order-2 sm:order-3">
          <div className="flex items-center bg-[#111713]/92 border border-white/10 rounded-lg p-1">
            <button
              type="button"
              onClick={() => {
                setShowObjectsDrawer(false);
                onChangeMode('game');
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap min-h-[34px] ${
                playMode === 'game'
                  ? 'bg-[#c59b49] text-[#111713]'
                  : 'text-[#cad3c5] hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Гра</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('inspect')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap min-h-[34px] ${
                playMode === 'inspect'
                  ? 'bg-[#c59b49] text-[#111713]'
                  : 'text-[#cad3c5] hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Огляд 3D</span>
            </button>
          </div>

          {playMode === 'game' && (
            <button
              type="button"
              onClick={onTogglePerspective}
              className="flex items-center gap-1.5 px-2.5 h-[42px] rounded-lg bg-[#111713]/92 border border-white/10 text-[#e4eadf] hover:bg-[#1b241d] text-xs font-medium transition-colors whitespace-nowrap"
              title="Перемкнути камеру: 3-тє / 1-ше лице (V)"
              aria-label="Перемкнути вид камери"
            >
              <User className="w-4 h-4 text-[#c59b49]" />
              <span className="hidden sm:inline">
                {perspective === 'third' ? '3-тє лице' : '1-ше лице'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center w-[42px] h-[42px] rounded-lg bg-[#111713]/92 border border-white/10 text-[#e4eadf] hover:bg-[#1b241d] transition-colors"
            title={muted ? 'Увімкнути звук' : 'Вимкнути звук'}
            aria-label={muted ? 'Увімкнути звук' : 'Вимкнути звук'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#d17f6b]" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowJournal(true)}
            className="flex items-center gap-1.5 px-3 h-[42px] rounded-lg bg-[#111713]/92 border border-white/10 text-[#f2ece0] hover:bg-[#1b241d] text-xs font-medium transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#c59b49]" />
            <span className="hidden sm:inline">Знахідки</span>
          </button>

          {playMode === 'inspect' && (
            <>
              <button
                type="button"
                onClick={() => setShowPhotoRef((v) => !v)}
                className={`flex items-center gap-1.5 px-3 h-[42px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  showPhotoRef
                    ? 'bg-[#c59b49] text-[#111713] border-[#c59b49]'
                    : 'bg-[#111713]/92 text-[#e8ece4] border-white/10 hover:bg-[#1a241d]'
                }`}
              >
                <ImageIcon className="w-4 h-4" />
                <span className="hidden md:inline">Оригінал</span>
              </button>

              <button
                type="button"
                onClick={() => setShowObjectsDrawer((v) => !v)}
                className={`flex items-center gap-1.5 px-3 h-[42px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  showObjectsDrawer
                    ? 'bg-[#c59b49] text-[#111713] border-[#c59b49]'
                    : 'bg-[#111713]/92 text-[#e8ece4] border-white/10 hover:bg-[#1a241d]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span className="hidden sm:inline">GLB / Об’єкти</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* NEW RELIC DISCOVERY TOAST */}
      {lastFound && (
        <div className="pointer-events-auto self-center mt-2 bg-[#121a14]/95 border border-[#c59b49]/60 rounded-xl px-4 py-3 max-w-md w-full shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#f2c963]">
                {allFound ? 'Усі скарби Полісся знайдено!' : 'Нова знахідка розкопана'}
              </div>
              <h2 className="font-display text-xl font-bold text-[#f7f4eb] mt-0.5">
                {lastFound.name}
              </h2>
              <div className="text-xs text-[#b7c2b2] mt-0.5 flex items-center gap-2 flex-wrap">
                <span>{lastFound.era}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">VDI {lastFound.vdi}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{lastFound.depthCm} см</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#f2c963] font-mono-num">+{lastFound.valuePts} балів</span>
              </div>
              <p className="text-xs text-[#d6ded1] mt-1.5 leading-relaxed">
                {lastFound.description}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissLastFound}
              className="p-1.5 text-[#a8b5a2] hover:text-white rounded-lg shrink-0"
              aria-label="Закрити сповіщення"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* EMPTY DIG NOTICE */}
      {!lastFound && emptyDigNotice > 0 && playMode === 'game' && (
        <div className="self-center mt-2 bg-[#111713]/90 border border-white/10 rounded-lg px-3.5 py-1.5 text-xs text-[#cdd6c8]">
          Тут порожньо — наведіть котушку точніше на пік сигналу
        </div>
      )}

      {/* INSPECT MODE: PHOTO REFERENCE & OBJECTS DRAWER */}
      {playMode === 'inspect' && showPhotoRef && (
        <div className="pointer-events-auto self-start mt-2 bg-[#111713]/95 border border-white/15 rounded-xl p-2.5 w-[210px] sm:w-[250px] shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[#d8dfd3]">Оригінал фото</span>
            <button
              type="button"
              onClick={() => setShowPhotoRef(false)}
              className="p-1 text-[#a5b0a0] hover:text-white rounded"
              aria-label="Закрити фото"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-hidden rounded-lg border border-white/10 bg-[#1a221c]">
            <img
              src={REFERENCE_IMAGE_URL}
              alt="Оригінальне фото локації Дике Полісся"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-[42vh] object-cover block"
            />
          </div>
        </div>
      )}

      {playMode === 'inspect' && showObjectsDrawer && (
        <div className="pointer-events-auto self-end mt-2 mb-auto bg-[#111713]/95 border border-white/15 rounded-xl p-4 w-full max-w-[360px] max-h-[60vh] flex flex-col shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-semibold text-[#f4f1e6]">Розділені об’єкти та GLB</h2>
              <p className="text-xs text-[#9ca898] mt-0.5 font-mono-num">
                {stats
                  ? `${stats.totalMeshes} мешів · ${stats.totalTriangles.toLocaleString('uk-UA')} трик.`
                  : 'Масштаб у метрах'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowObjectsDrawer(false)}
              className="p-1.5 text-[#a5b0a0] hover:text-white rounded-lg"
              aria-label="Закрити панель"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 py-3 border-b border-white/10">
            <button
              type="button"
              disabled={exportingKey !== null}
              onClick={() => onExport('ALL', true)}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#c59b49] hover:bg-[#d5ab59] text-[#111713] text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingKey === 'ALL_GLB' ? 'Експорт...' : 'Сцена .GLB'}</span>
            </button>
            <button
              type="button"
              disabled={exportingKey !== null}
              onClick={() => onExport('ALL', false)}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1c261f] hover:bg-[#27352b] text-[#eef2ea] border border-white/10 text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingKey === 'ALL_GLTF' ? 'Експорт...' : 'Сцена .GLTF'}</span>
            </button>
          </div>

          <div className="overflow-y-auto pt-2 space-y-1.5 pr-1">
            {stats?.parts.map((part) => {
              const isHidden = !!hiddenLayers[part.key];
              const isExporting = exportingKey === part.key;
              return (
                <div
                  key={part.key}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#17201a] border border-white/5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#edf1e9] truncate">{part.label}</div>
                    <div className="text-[11px] text-[#8f9c8a] font-mono-num">
                      {part.triangles.toLocaleString('uk-UA')} трик.
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleLayer(part.key)}
                      className="p-1.5 rounded-md text-[#b7c2b2] hover:text-white hover:bg-white/10"
                      aria-label={isHidden ? `Показати ${part.label}` : `Приховати ${part.label}`}
                    >
                      {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      disabled={exportingKey !== null}
                      onClick={() => onExport(part.key, true)}
                      className="px-2 py-1 rounded-md bg-[#233027] hover:bg-[#2f4034] text-[11px] font-medium text-[#e4eadf] border border-white/10 disabled:opacity-50"
                    >
                      {isExporting ? '...' : '.GLB'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BOTTOM CONTROLS */}
      {playMode === 'game' ? (
        <div className="mt-auto flex items-end justify-between gap-4 pb-1">
          {/* Left Thumb Zone: Analog Touch Joystick */}
          <div className="flex flex-col items-start gap-1.5">
            <TouchJoystick onChange={onJoystickChange} />
            <span className="hidden sm:inline text-[11px] text-[#9eb09a] bg-[#111713]/75 px-2 py-0.5 rounded">
              WASD — рух · Миша/екран — камера · V — вид · E — копати
            </span>
          </div>

          {/* Right Thumb Zone: Dig, Pinpoint, Sprint */}
          <div className="pointer-events-auto flex items-end gap-2.5">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onToggleSprint}
                className={`flex flex-col items-center justify-center w-[54px] h-[54px] rounded-xl border transition-colors ${
                  sprinting
                    ? 'bg-[#c59b49] text-[#111713] border-[#e8cc8c]'
                    : 'bg-[#111713]/88 text-[#dce4d7] border-white/15 hover:bg-[#1b241d]'
                }`}
                aria-label="Прискорення"
              >
                <Zap className="w-4 h-4" />
                <span className="text-[10px] font-medium mt-0.5">Біг</span>
              </button>

              <button
                type="button"
                onClick={onTogglePinpoint}
                className={`flex flex-col items-center justify-center w-[54px] h-[54px] rounded-xl border transition-colors ${
                  pinpoint
                    ? 'bg-[#5c9466] text-[#0c140e] border-[#8fd19a]'
                    : 'bg-[#111713]/88 text-[#dce4d7] border-white/15 hover:bg-[#1b241d]'
                }`}
                aria-label="Режим пінпойнт"
              >
                <Crosshair className="w-4 h-4" />
                <span className="text-[10px] font-medium mt-0.5">Пінпойнт</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onDig}
              className={`flex flex-col items-center justify-center w-[76px] h-[76px] rounded-2xl border-2 transition-all active:scale-95 shadow-2xl ${
                detector.canDig
                  ? 'bg-[#c59b49] text-[#111713] border-[#fff0c4]'
                  : 'bg-[#17221a]/92 text-[#eef2ea] border-white/20 hover:bg-[#213025]'
              }`}
              aria-label="Копати лопатою"
            >
              <Pickaxe className="w-6 h-6" />
              <span className="text-xs font-bold mt-1">Копати</span>
            </button>
          </div>
        </div>
      ) : (
        /* INSPECT 3D MODE COLLAPSIBLE BOTTOM DOCK */
        <div className="mt-auto flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#111713]/90 border border-b-0 border-white/10 text-[11px] font-medium text-[#c5cfc0] hover:text-white"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Панель огляду</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Сховати панель</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto w-full max-w-[960px] bg-[#111713]/92 border border-white/12 rounded-xl px-3 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5 sm:pb-0">
                <Camera className="w-3.5 h-3.5 text-[#c59b49] shrink-0 mr-0.5" />
                {CAMERA_LABELS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onSelectCamera(cam.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                      activeCamera === cam.id
                        ? 'bg-[#c59b49] text-[#111713]'
                        : 'bg-[#1a241d] text-[#d8e0d4] hover:bg-[#243228]'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1 bg-[#18211b] p-1 rounded-lg border border-white/5">
                  <Sun className="w-3.5 h-3.5 text-[#c59b49] mx-1 shrink-0" />
                  {LIGHTING_LABELS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onSelectLighting(l.id)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        activeLighting === l.id
                          ? 'bg-[#2c3b30] text-white'
                          : 'text-[#a8b3a3] hover:text-white'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-[#18211b] p-1 rounded-lg border border-white/5">
                  <button
                    type="button"
                    onClick={() => onToggleQuality(false)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      !mobileQuality ? 'bg-[#2c3b30] text-white' : 'text-[#a8b3a3] hover:text-white'
                    }`}
                  >
                    <Monitor className="w-3 h-3" />
                    <span>ПК</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleQuality(true)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      mobileQuality ? 'bg-[#2c3b30] text-white' : 'text-[#a8b3a3] hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>Android</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={exportingKey !== null}
                  onClick={() => onExport('ALL', true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c59b49] hover:bg-[#d5ab59] text-[#111713] text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap min-h-[34px]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{exportingKey ? 'Експорт...' : 'Експорт GLB'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* FIELD JOURNAL MODAL (All 20 Polissya Finds) */}
      {showJournal && (
        <div className="pointer-events-auto fixed inset-0 z-30 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#111713] border border-white/15 rounded-2xl w-full max-w-2xl max-h-[84vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f4f1e6]">
                  Щоденник шукача скарбів
                </h2>
                <p className="text-xs text-[#a5b2a0] mt-0.5 font-mono-num">
                  Знайдено {foundIds.length} із {POLISSYA_RELICS.length} · Загальна цінність: {totalScore} балів
                </p>
              </div>
              <div className="flex items-center gap-2">
                {foundIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetGame();
                      setShowJournal(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d2720] hover:bg-[#28362c] text-xs font-medium text-[#d8e0d4] border border-white/10"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Почати знову</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowJournal(false)}
                  className="p-2 rounded-lg text-[#a5b2a0] hover:text-white hover:bg-white/10"
                  aria-label="Закрити журнал"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {POLISSYA_RELICS.map((r) => {
                const isFound = foundIds.includes(r.id);
                return (
                  <div
                    key={r.id}
                    className={`rounded-xl p-3.5 border ${
                      isFound
                        ? 'bg-[#17221a] border-[#c59b49]/35'
                        : 'bg-[#141b16] border-white/5 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#f4f1e6]">
                        {isFound ? r.name : 'Невідомий сигнал у ґрунті'}
                      </h3>
                      <span className="text-xs font-mono-num text-[#c59b49] shrink-0">
                        VDI {r.vdi}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-[#98a694]">
                      <span>{isFound ? r.era : r.metal}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {isFound ? `+${r.valuePts} балів` : `~${r.depthCm} см`}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#c7d1c2] leading-relaxed">
                      {isFound
                        ? r.description
                        : 'Обстежуйте стежки, галявину, 7 могилок за церквою, берег струмка та сосновий ліс.'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
