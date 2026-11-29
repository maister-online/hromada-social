import React, { useEffect, useRef, useState } from 'react';
import { getIdToken, onAuthStateChanged } from 'firebase/auth';
import { auth } from '../online/firebase';
import mysticLocationsMap from '../../Placing_mystic_locations_on_map_43be5d85_2K.jpg';

type Zone = { id: number; name: string; x: number; y: number; w: number; h: number };
type Transform = { id: number; mode: 'move' | 'resize'; pointerX: number; pointerY: number; zone: Zone };

const FIREBASE_API_KEY = 'AIzaSyDFhw3i0Xa6_UeN7fjSMAHxS7kcfbQbuMo';
const FIREBASE_PROJECT_ID = 'rokitne--yahmyrov';
const ADMIN_UID = 'hopzl7sDg6RIIXXZw8hXIoyxbX93';
const FIRESTORE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/gameConfig/ihorevaPushchaMap`;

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

export const MysticLocationsMap: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [zones, setZones] = useState<Zone[]>(DEFAULT_ZONES);
  const [editing, setEditing] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(1);
  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncMessage, setSyncMessage] = useState('Завантаження спільної карти…');
  const [currentUid, setCurrentUid] = useState('');
  const [saving, setSaving] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const transformRef = useRef<Transform | null>(null);
  const isAdmin = currentUid === ADMIN_UID;

  useEffect(() => onAuthStateChanged(auth, (user) => {
    setCurrentUid(user?.uid ?? '');
    if (!user) setSyncMessage('Увійди в гру на стартовому екрані, щоб редагувати карту як адміністратор');
  }), []);

  useEffect(() => {
    let active = true;
    fetch(FIRESTORE_URL)
      .then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(`Firestore: ${response.status}`);
        return response.json();
      })
      .then((document) => {
        if (!active) return;
        const json = document?.fields?.zonesJson?.stringValue;
        if (json) {
          const parsed = JSON.parse(json) as Zone[];
          if (Array.isArray(parsed) && parsed.length === 9) {
            setZones(parsed.map((zone, index) => ({ ...DEFAULT_ZONES[index], ...zone, id: index + 1 })));
          }
        }
        setSyncMessage('Спільна карта завантажена');
      })
      .catch((error) => {
        if (active) setSyncMessage('Не вдалося підключитися до спільної карти');
        console.error(error);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selected = zones.find((zone) => zone.id === selectedId) ?? null;

  useEffect(() => {
    setDraftName(selected?.name ?? '');
  }, [selectedId, selected?.name]);

  const saveSharedMap = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isAdmin) return;
    setSaving(true);
    setSyncMessage('Збереження спільної карти…');
    try {
      const token = await getIdToken(currentUser, true);
      const response = await fetch(`${FIRESTORE_URL}?updateMask.fieldPaths=zonesJson`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fields: { zonesJson: { stringValue: JSON.stringify(zones) } } }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error?.error?.message || `Firestore: ${response.status}`);
      }
      setSyncMessage('Збережено для всіх гравців');
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : 'Помилка збереження');
    } finally {
      setSaving(false);
    }
  };

  const beginTransform = (event: React.PointerEvent<HTMLElement>, zone: Zone, mode: 'move' | 'resize') => {
    if (!editing || !isAdmin || !mapRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const captureTarget = event.currentTarget;
    if (mode === 'resize') captureTarget.parentElement?.setPointerCapture(event.pointerId);
    else captureTarget.setPointerCapture(event.pointerId);
    transformRef.current = { id: zone.id, mode, pointerX: event.clientX, pointerY: event.clientY, zone: { ...zone } };
    setSelectedId(zone.id);
  };

  const moveOrResize = (event: React.PointerEvent<HTMLElement>) => {
    const transform = transformRef.current;
    const rect = mapRef.current?.getBoundingClientRect();
    if (!transform || !rect) return;
    const dx = ((event.clientX - transform.pointerX) / rect.width) * 100;
    const dy = ((event.clientY - transform.pointerY) / rect.height) * 100;
    const original = transform.zone;
    setZones((current) => current.map((zone) => {
      if (zone.id !== transform.id) return zone;
      if (transform.mode === 'move') {
        return { ...zone, x: Math.max(0, Math.min(100 - original.w, original.x + dx)), y: Math.max(0, Math.min(100 - original.h, original.y + dy)) };
      }
      const w = Math.max(10, Math.min(100 - original.x, original.w + dx));
      const h = Math.max(8, Math.min(100 - original.y, original.h + dy));
      return { ...zone, w, h };
    }));
  };

  const finishTransform = () => { transformRef.current = null; };

  const updateName = () => {
    if (!selected || !isAdmin) return;
    setZones((current) => current.map((zone) => zone.id === selected.id ? { ...zone, name: draftName.trim() || `Місце ${zone.id}` } : zone));
    setNameDialogOpen(false);
  };

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#080d0b] select-none">
      <div className="absolute inset-0 flex items-center justify-center p-1">
        <div ref={mapRef} className="relative inline-block max-h-full max-w-full">
          <img src={mysticLocationsMap} alt="Карта Ігоревої пущі" className="block max-h-[100dvh] max-w-[100vw] h-auto w-auto object-contain" draggable={false} />
          {zones.map((zone) => (
            <div key={zone.id}
              onClick={() => { if (!editing) setSelectedId(zone.id); }}
              onPointerDown={(event) => beginTransform(event, zone, 'move')}
              onPointerMove={moveOrResize}
              onPointerUp={finishTransform}
              onPointerCancel={finishTransform}
              className={`absolute flex items-center justify-center border-2 rounded-md text-center overflow-visible touch-none ${selectedId === zone.id ? 'border-amber-300 bg-amber-400/20 ring-2 ring-amber-300/40' : 'border-emerald-300/80 bg-emerald-950/25'} ${editing && isAdmin ? 'cursor-move' : 'cursor-pointer'}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}>
              <span className="pointer-events-none rounded bg-black/70 px-1.5 py-1 text-[10px] sm:text-xs font-bold leading-tight text-white shadow-lg">{zone.id}. {zone.name}</span>
              {nameDialogOpen && isAdmin && selectedId === zone.id && (
                <div role="dialog" aria-label="Редагування назви локації"
                  className="absolute z-50 w-52 max-w-[calc(100vw-24px)] rounded-xl border border-amber-300/60 bg-[#101a16] p-2.5 shadow-2xl" style={{ left: zone.x > 60 ? 'auto' : 0, right: zone.x > 60 ? 0 : 'auto', top: zone.y > 60 ? 'auto' : 'calc(100% + 8px)', bottom: zone.y > 60 ? 'calc(100% + 8px)' : 'auto' }}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => event.stopPropagation()}>
                  <div className="mb-2 text-left text-[11px] font-bold text-white">Назва локації {zone.id}</div>
                  <input autoFocus value={draftName} onChange={(event) => setDraftName(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') updateName(); if (event.key === 'Escape') setNameDialogOpen(false); }}
                    className="w-full rounded-lg border border-white/20 bg-black/60 px-2 py-2 text-xs text-white outline-none focus:border-amber-300" />
                  <div className="mt-2 flex justify-end gap-1.5">
                    <button type="button" onClick={() => setNameDialogOpen(false)} className="rounded-lg bg-white/10 px-2 py-1.5 text-[10px] font-semibold text-white">Скасувати</button>
                    <button type="button" onClick={updateName} className="rounded-lg bg-emerald-700 px-2 py-1.5 text-[10px] font-bold text-white">Застосувати</button>
                  </div>
                </div>
              )}
              {editing && isAdmin && selectedId === zone.id && (
                <button type="button" aria-label="Змінити розмір локації"
                  onPointerDown={(event) => beginTransform(event, zone, 'resize')}
                  onPointerMove={moveOrResize} onPointerUp={finishTransform} onPointerCancel={finishTransform}
                  onClick={(event) => event.stopPropagation()}
                  className="absolute -bottom-2 -right-2 z-10 h-6 w-6 rounded-md border-2 border-white bg-amber-400 shadow-lg cursor-nwse-resize">
                  <span className="block text-[12px] font-black leading-none text-black">↘</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mystic-map-toolbar absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-gradient-to-b from-black/90 to-transparent px-3 pb-8 pt-[max(.75rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-300">Дике Полісся</div>
          <h1 className="mt-1 text-base font-bold text-white drop-shadow-lg">Ігорева пуща · Сновидовичі</h1>
          <p className="text-[11px] text-white/75">{editing ? 'Перетягуй вікна; потягни за кут ↘, щоб змінити розмір' : 'Обери одне з дев’яти таємничих місць'}</p>
          <p className="mt-1 text-[10px] text-emerald-200/80">{loading ? 'Синхронізація…' : syncMessage}</p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          {isAdmin ? (
            <>
              <button type="button" onClick={() => { setEditing((value) => !value); setNameDialogOpen(false); }} className="rounded-xl border border-amber-300/60 bg-amber-500/90 px-3 py-2 text-xs font-bold text-black shadow-lg">{editing ? 'Завершити макет' : 'Переміщати / розмір'}</button>
              <button type="button" onClick={() => { if (selected) { setDraftName(selected.name); setNameDialogOpen(true); } }} className="rounded-xl border border-white/25 bg-black/75 px-3 py-2 text-xs font-bold text-white shadow-lg" disabled={!selected}>Назва</button>
              <button type="button" onClick={saveSharedMap} disabled={saving} className="rounded-xl border border-emerald-300/60 bg-emerald-700 px-3 py-2 text-xs font-bold text-white shadow-lg">{saving ? 'Збереження…' : 'Зберегти для всіх'}</button>
            </>
          ) : (
            <span className="rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-[10px] font-semibold text-white/65">{currentUid ? 'Режим гравця' : 'Увійди на старті гри'}</span>
          )}
          <button type="button" onClick={onBack} className="rounded-xl border border-white/25 bg-black/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur">Назад</button>
        </div>
      </div>

    </div>
  );
};
