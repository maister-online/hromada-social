import React, { useEffect, useRef, useState } from 'react';
import mysticLocationsMap from '../../Placing_mystic_locations_on_map_43be5d85_2K.jpg';

type Zone = { id: number; name: string; x: number; y: number; w: number; h: number };
type DragState = { id: number; mode: 'move' | 'resize'; startX: number; startY: number; original: Zone };

const STORAGE_KEY = 'ihoreva_pushcha_map_zones_v1';
const DEFAULT_ZONES: Zone[] = [
  { id: 1, name: 'Старий дуб', x: 5, y: 8, w: 25, h: 19 },
  { id: 2, name: 'Княжий курган', x: 37, y: 6, w: 25, h: 19 },
  { id: 3, name: 'Чорне болото', x: 69, y: 8, w: 25, h: 19 },
  { id: 4, name: 'Забута каплиця', x: 5, y: 39, w: 25, h: 19 },
  { id: 5, name: 'Дерево шепоту', x: 37, y: 39, w: 25, h: 19 },
  { id: 6, name: 'Підземний бункер', x: 69, y: 39, w: 25, h: 19 },
  { id: 7, name: 'Зниклий хутір', x: 5, y: 72, w: 25, h: 19 },
  { id: 8, name: 'Чорне озеро', x: 37, y: 72, w: 25, h: 19 },
  { id: 9, name: 'Криниця бажань', x: 69, y: 72, w: 25, h: 19 },
];

function loadZones(): Zone[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_ZONES;
    const parsed = JSON.parse(saved) as Zone[];
    if (!Array.isArray(parsed) || parsed.length !== 9) return DEFAULT_ZONES;
    return parsed.map((zone, index) => ({
      ...DEFAULT_ZONES[index],
      ...zone,
      id: index + 1,
      name: typeof zone.name === 'string' ? zone.name : DEFAULT_ZONES[index].name,
    }));
  } catch {
    return DEFAULT_ZONES;
  }
}

export const MysticLocationsMap: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [zones, setZones] = useState<Zone[]>(loadZones);
  const [editing, setEditing] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(1);
  const [draftName, setDraftName] = useState('');
  const imageFrameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(zones)); } catch { /* storage unavailable */ }
  }, [zones]);

  const selected = zones.find((zone) => zone.id === selectedId) ?? null;

  useEffect(() => {
    setDraftName(selected?.name ?? '');
  }, [selectedId, selected?.name]);

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>, zone: Zone, mode: 'move' | 'resize') => {
    if (!editing || !imageFrameRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = imageFrameRef.current.getBoundingClientRect();
    dragRef.current = {
      id: zone.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      original: { ...zone },
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    (dragRef.current as DragState & { frameWidth?: number; frameHeight?: number }).frameWidth = rect.width;
    (dragRef.current as DragState & { frameWidth?: number; frameHeight?: number }).frameHeight = rect.height;
  };

  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current as (DragState & { frameWidth?: number; frameHeight?: number }) | null;
    if (!drag || !drag.frameWidth || !drag.frameHeight) return;
    const dx = ((event.clientX - drag.startX) / drag.frameWidth) * 100;
    const dy = ((event.clientY - drag.startY) / drag.frameHeight) * 100;
    setZones((current) => current.map((zone) => {
      if (zone.id !== drag.id) return zone;
      if (drag.mode === 'move') {
        return {
          ...zone,
          x: Math.max(0, Math.min(100 - zone.w, drag.original.x + dx)),
          y: Math.max(0, Math.min(100 - zone.h, drag.original.y + dy)),
        };
      }
      return {
        ...zone,
        w: Math.max(8, Math.min(100 - zone.x, drag.original.w + dx)),
        h: Math.max(8, Math.min(100 - zone.y, drag.original.h + dy)),
      };
    }));
  };

  const endDrag = () => { dragRef.current = null; };

  const updateName = () => {
    if (!selected) return;
    setZones((current) => current.map((zone) => zone.id === selected.id ? { ...zone, name: draftName.trim() || `Місце ${zone.id}` } : zone));
  };

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#080d0b] select-none">
      <div className="absolute inset-0 flex items-center justify-center p-1">
        <div ref={imageFrameRef} className="relative inline-block max-h-full max-w-full">
          <img
            src={mysticLocationsMap}
            alt="Карта Ігоревої пущі"
            className="block max-h-[100dvh] max-w-[100vw] h-auto w-auto object-contain"
            draggable={false}
          />
          {zones.map((zone) => (
            <div
              key={zone.id}
              onPointerDown={(event) => beginDrag(event, zone, 'move')}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onClick={() => setSelectedId(zone.id)}
              className={`absolute flex items-center justify-center border-2 rounded-md text-center overflow-visible touch-none ${selectedId === zone.id ? 'border-amber-300 bg-amber-400/20 ring-2 ring-amber-300/40' : 'border-emerald-300/80 bg-emerald-950/25'} ${editing ? 'cursor-move' : 'cursor-pointer'}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
            >
              <span className="pointer-events-none rounded bg-black/70 px-1.5 py-1 text-[10px] sm:text-xs font-bold leading-tight text-white shadow-lg">
                {zone.id}. {zone.name}
              </span>
              {editing && selectedId === zone.id && (
                <div
                  onPointerDown={(event) => beginDrag(event, zone, 'resize')}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full border-2 border-white bg-amber-400 shadow-lg touch-none cursor-nwse-resize"
                  aria-label="Змінити розмір зони"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-gradient-to-b from-black/90 to-transparent px-3 pb-8 pt-[max(.75rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-300">Дике Полісся</div>
          <h1 className="mt-1 text-base font-bold text-white drop-shadow-lg">Ігорева пуща · Сновидовичі</h1>
          <p className="text-[11px] text-white/75">{editing ? 'Перетягуй зони та змінюй їхній розмір' : 'Обери одне з дев’яти таємничих місць'}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => setEditing((value) => !value)} className="rounded-xl border border-amber-300/60 bg-amber-500/90 px-3 py-2 text-xs font-bold text-black shadow-lg">
            {editing ? 'Готово' : 'Редагувати'}
          </button>
          <button type="button" onClick={onBack} className="rounded-xl border border-white/25 bg-black/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur">
            Назад
          </button>
        </div>
      </div>

      {editing && selected && (
        <div className="absolute inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-30 rounded-2xl border border-white/20 bg-[#07110eeF] p-3 shadow-2xl backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-300">ЗОНА {selected.id} · НАЛАШТУВАННЯ</span>
            <span className="text-[10px] text-white/60">Тягни прямокутник або куток</span>
          </div>
          <label className="mb-1 block text-[10px] text-white/65">Назва місця</label>
          <div className="flex gap-2">
            <input
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              onBlur={updateName}
              onKeyDown={(event) => { if (event.key === 'Enter') updateName(); }}
              className="min-w-0 flex-1 rounded-lg border border-white/20 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-amber-300"
              placeholder="Введи назву місця"
            />
            <button type="button" onClick={updateName} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Зберегти</button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="text-[10px] text-white/60">Ширина {Math.round(selected.w)}% · Висота {Math.round(selected.h)}%</div>
            <button type="button" onClick={() => setZones(DEFAULT_ZONES)} className="text-[10px] font-semibold text-rose-300 underline">Скинути всі зони</button>
          </div>
        </div>
      )}
    </div>
  );
};
