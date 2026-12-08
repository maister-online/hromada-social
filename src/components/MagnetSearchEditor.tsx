import React, { useEffect, useRef, useState } from 'react';
import { ZONE_3_MAGNET_BLOCKED_ZONES, ZONE_3_MAGNET_CASTING_ZONES } from '../game/magnetNoWalkZones';
import { ZONE_8_MAGNET_CASTING_ZONES, ZONE_8_MAGNET_SEARCH_ZONES } from '../game/zone8MagnetZones';

type Point = { x: number; y: number };
type Polygon = { id: string; points: Point[] };
type ZoneKind = 'casting' | 'search';
type SavedData = { version: 1 | 2 | 3 | 4; locationId: string; castingZones: Polygon[]; searchZones: Polygon[] };

const storageKey = (locationId: string) => `magnet-zones-v4-${locationId}`;

export const MagnetSearchEditor: React.FC<{ locationId: string; locationName: string }> = ({ locationId, locationName }) => {
  const [kind, setKind] = useState<ZoneKind>('casting');
  const [castingZones, setCastingZones] = useState<Polygon[]>([]);
  const [searchZones, setSearchZones] = useState<Polygon[]>([]);
  const [draft, setDraft] = useState<Point[]>([]);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [status, setStatus] = useState('Малюй контур пальцем або мишкою.');
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const drawing = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(locationId));
      const parsed = raw ? JSON.parse(raw) as SavedData : null;
      const valid = (items: unknown): Polygon[] => Array.isArray(items) ? items.filter((p: any) =>
        p && typeof p.id === 'string' && Array.isArray(p.points) && p.points.length >= 3 &&
        p.points.every((v: any) => Number.isFinite(v.x) && Number.isFinite(v.y) && v.x >= 0 && v.x <= 100 && v.y >= 0 && v.y <= 100)
      ) : [];
      if (parsed && parsed.version === 4 && parsed.locationId === locationId) {
        setCastingZones(valid(parsed.castingZones));
        setSearchZones(valid(parsed.searchZones));
      } else {
        setCastingZones(locationId === 'zone-3' ? ZONE_3_MAGNET_CASTING_ZONES : locationId === 'zone-8' ? ZONE_8_MAGNET_CASTING_ZONES : []);
        setSearchZones(locationId === 'zone-3' ? ZONE_3_MAGNET_BLOCKED_ZONES : locationId === 'zone-8' ? ZONE_8_MAGNET_SEARCH_ZONES : []);
      }
    } catch {
      setCastingZones([]);
      setSearchZones([]);
      setStatus('Не вдалося прочитати збережені зони. Можна створити їх заново.');
    }
    setDraft([]);
    setDirty(false);
  }, [locationId]);

  const active = kind === 'casting' ? castingZones : searchZones;
  const setActive = kind === 'casting' ? setCastingZones : setSearchZones;

  const pointFromEvent = (event: React.PointerEvent<SVGSVGElement>): Point | null => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return { x: Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100)), y: Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100)) };
  };

  const onDown = (event: React.PointerEvent<SVGSVGElement>) => {
    event.preventDefault(); event.stopPropagation();
    const p = pointFromEvent(event); if (!p) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true; setDraft([p]); setCursor(p);
  };
  const onMove = (event: React.PointerEvent<SVGSVGElement>) => {
    event.stopPropagation();
    const p = pointFromEvent(event); if (!p) return;
    setCursor(p);
    if (!drawing.current) return;
    setDraft(current => {
      const last = current[current.length - 1];
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < 0.7) return current;
      return [...current, p];
    });
  };
  const onUp = (event: React.PointerEvent<SVGSVGElement>) => {
    event.preventDefault(); event.stopPropagation();
    if (!drawing.current) return;
    drawing.current = false;
    if (draft.length >= 3) {
      setActive(current => [...current, { id: `magnet-${kind}-${Date.now()}`, points: draft }]);
      setDirty(true);
      setStatus(kind === 'casting' ? 'Додано зону закидання.' : 'Додано зону пошуку знахідок.');
    } else setStatus('Контур надто малий: потрібно щонайменше 3 точки.');
    setDraft([]);
  };

  const save = () => {
    const data: SavedData = { version: 4, locationId, castingZones, searchZones };
    try {
      localStorage.setItem(storageKey(locationId), JSON.stringify(data));
      setDirty(false); setStatus(`Збережено: ${castingZones.length} зон закидання, ${searchZones.length} зон пошуку.`);
      window.dispatchEvent(new CustomEvent('magnet-zones-updated', { detail: { locationId } }));
    } catch { setStatus('Не вдалося зберегти дані у пам’яті браузера. Експортуй JSON.'); }
  };
  const exportJson = () => {
    const data: SavedData = { version: 4, locationId, castingZones, searchZones };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = `magnet-zones-${locationId}.json`; link.click(); URL.revokeObjectURL(url);
    setStatus('JSON експортовано.');
  };
  const importJson = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as SavedData;
      if ((parsed.version !== 1 && parsed.version !== 2 && parsed.version !== 3 && parsed.version !== 4) || parsed.locationId !== locationId) throw new Error('Цей файл належить іншій локації.');
      const valid = (items: unknown): Polygon[] => Array.isArray(items) ? items.filter((p: any) =>
        p && typeof p.id === 'string' && Array.isArray(p.points) && p.points.length >= 3 &&
        p.points.every((v: any) => Number.isFinite(v.x) && Number.isFinite(v.y) && v.x >= 0 && v.x <= 100 && v.y >= 0 && v.y <= 100)
      ) : [];
      setCastingZones(valid(parsed.castingZones)); setSearchZones(valid(parsed.searchZones));
      setDraft([]); setDirty(true); setStatus('JSON завантажено. Натисни «ЗБЕРЕГТИ».');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Помилка імпорту JSON.'); }
  };

  return <>
    <svg className="absolute inset-0 z-[12] h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none"
      style={{ touchAction: 'none', cursor: 'crosshair' }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      {castingZones.map(zone => <polygon key={zone.id} points={zone.points.map(p => `${p.x},${p.y}`).join(' ')} fill="rgba(34,197,94,.10)" stroke="#4ade80" strokeWidth=".38" vectorEffect="non-scaling-stroke" />)}
      {searchZones.map(zone => <polygon key={zone.id} points={zone.points.map(p => `${p.x},${p.y}`).join(' ')} fill="rgba(56,189,248,.10)" stroke="#38bdf8" strokeWidth=".38" vectorEffect="non-scaling-stroke" />)}
      {draft.length > 0 && <g>
        <polyline points={draft.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#050807" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        <polyline points={draft.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#fff" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
        {draft.map((p,i) => <circle key={i} cx={p.x} cy={p.y} r=".55" fill="#fff" stroke="#111" strokeWidth=".2" vectorEffect="non-scaling-stroke" />)}
      </g>}
      {cursor && <g transform={`translate(${cursor.x} ${cursor.y})`} pointerEvents="none">
        <circle r="2.1" fill="rgba(255,255,255,.16)" stroke="#050505" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        <circle r="1.25" fill="none" stroke="#fff" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
        <circle r=".32" fill="#facc15" stroke="#111" strokeWidth=".3" vectorEffect="non-scaling-stroke" />
      </g>}
    </svg>
    <div className={`absolute left-2 top-[76px] z-50 ${panelOpen ? 'w-[min(94vw,390px)]' : 'w-11'}`} onPointerDown={e => e.stopPropagation()}>
      {panelOpen ? <div className="magnet-search-editor-panel rounded-xl border border-amber-200/40 bg-[#090f0c]/95 p-3 text-white shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-2"><b className="text-xs text-amber-100">МАГНІТНИЙ ПОШУК · {locationName.toUpperCase()}</b>
          <button type="button" onClick={() => setPanelOpen(false)} className="h-9 w-9 rounded-lg border border-white/20">⌃</button></div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { setKind('casting'); setDraft([]); }} className={`rounded-lg border px-2 py-2 text-[10px] font-black ${kind === 'casting' ? 'border-green-300 bg-green-400/20 text-green-100' : 'border-white/20 bg-white/5'}`}>ЗОНИ ЗАКИДАННЯ ({castingZones.length})</button>
          <button type="button" onClick={() => { setKind('search'); setDraft([]); }} className={`rounded-lg border px-2 py-2 text-[10px] font-black ${kind === 'search' ? 'border-sky-300 bg-sky-400/20 text-sky-100' : 'border-white/20 bg-white/5'}`}>ЗОНИ ЗНАХІДОК ({searchZones.length})</button>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-300">{kind === 'casting' ? 'Малюй території, з яких гравець може закидати магніт.' : 'Малюй території водойми/дна, де магніт може знаходити металеві предмети.'} Контур малюється пальцем або мишкою.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={save} className="rounded-lg border border-emerald-300/40 bg-emerald-400/15 px-3 py-2 text-[10px] font-bold text-emerald-100">ЗБЕРЕГТИ</button>
          <button type="button" onClick={exportJson} className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-2 text-[10px] font-bold text-amber-100">ЕКСПОРТ JSON</button>
          <button type="button" onClick={() => { setActive(current => current.slice(0,-1)); setDirty(true); }} className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-[10px] font-bold">СКАСУВАТИ ОСТАННЮ</button>
          <button type="button" onClick={() => { setActive([]); setDraft([]); setDirty(true); }} className="rounded-lg border border-rose-300/40 bg-rose-400/10 px-3 py-2 text-[10px] font-bold text-rose-100">ОЧИСТИТИ ЦЕЙ ТИП</button>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg border border-sky-300/40 bg-sky-400/10 px-3 py-2 text-[10px] font-bold text-sky-100">ІМПОРТ JSON</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={e => { void importJson(e.target.files?.[0]); e.currentTarget.value = ''; }} />
        </div>
        <div className="mt-2 text-[10px] text-slate-300">{status}{dirty ? ' · Є незбережені зміни' : ''}</div>
        <div className="mt-1 text-[9px] text-slate-500">Дані зберігаються окремо для кожної локації в цьому браузері. Експортуй JSON для передачі координат.</div>
      </div> : <button type="button" onClick={() => setPanelOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200/50 bg-[#090f0c]/95 text-amber-100 shadow-xl">⌄</button>}
    </div>
  </>;
};
