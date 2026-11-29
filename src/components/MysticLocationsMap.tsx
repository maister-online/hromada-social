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
  const [editingIds, setEditingIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncMessage, setSyncMessage] = useState('Завантаження спільної карти…');
  const [currentUid, setCurrentUid] = useState('');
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

  useEffect(() => {
    if (!isAdmin || loading) return;
    const timer = window.setTimeout(async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      try {
        const token = await getIdToken(currentUser, true);
        const response = await fetch(`${FIRESTORE_URL}?updateMask.fieldPaths=zonesJson`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ fields: { zonesJson: { stringValue: JSON.stringify(zones) } } }),
        });
        if (!response.ok) throw new Error(`Firestore: ${response.status}`);
        setSyncMessage('Зміни збережено для всіх гравців');
      } catch (error) {
        setSyncMessage(error instanceof Error ? error.message : 'Помилка збереження');
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [zones, isAdmin, loading]);

  const beginTransform = (event: React.PointerEvent<HTMLElement>, zone: Zone, mode: 'move' | 'resize') => {
    if (!editingIds.includes(zone.id) || !isAdmin || !mapRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const captureTarget = event.currentTarget;
    if (mode === 'resize') captureTarget.parentElement?.setPointerCapture(event.pointerId);
    else captureTarget.setPointerCapture(event.pointerId);
    transformRef.current = { id: zone.id, mode, pointerX: event.clientX, pointerY: event.clientY, zone: { ...zone } };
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


  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#080d0b] select-none">
      <div className="absolute inset-0 flex items-center justify-center p-1">
        <div ref={mapRef} className="relative inline-block max-h-full max-w-full">
          <img src={mysticLocationsMap} alt="Карта Ігоревої пущі" className="block max-h-[100dvh] max-w-[100vw] h-auto w-auto object-contain" draggable={false} />
          {zones.map((zone) => {
            const isEditing = isAdmin && editingIds.includes(zone.id);
            return (
              <div key={zone.id}
                onPointerDown={(event) => beginTransform(event, zone, 'move')}
                onPointerMove={moveOrResize}
                onPointerUp={finishTransform}
                onPointerCancel={finishTransform}
                className={`absolute flex items-center justify-center border-2 rounded-md text-center overflow-visible touch-none ${isEditing ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_0_2px_rgba(251,191,36,.2)] cursor-move' : 'border-emerald-300/80 bg-emerald-950/25'}`}
                style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}>
                {isEditing ? (
                  <input aria-label={`Назва локації ${zone.id}`} value={zone.name}
                    onChange={(event) => setZones((current) => current.map((item) => item.id === zone.id ? { ...item, name: event.target.value } : item))}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => event.stopPropagation()}
                    className="w-[88%] min-w-0 rounded bg-black/80 px-1 py-1 text-center text-[10px] sm:text-xs font-bold text-white outline-none ring-1 ring-amber-300/70" />
                ) : (
                  <span className="pointer-events-none rounded bg-black/70 px-1.5 py-1 text-[10px] sm:text-xs font-bold leading-tight text-white shadow-lg">{zone.id}. {zone.name}</span>
                )}
                {isAdmin && !isEditing && (
                  <button type="button" aria-label={`Редагувати локацію ${zone.id}`}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => { event.stopPropagation(); setEditingIds((current) => [...current, zone.id]); }}
                    className="absolute -right-2 -top-2 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-white bg-emerald-700 text-[13px] font-bold text-white shadow-lg">✎</button>
                )}
                {isEditing && (
                  <>
                    <button type="button" aria-label="Закрити редагування цього вікна"
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => { event.stopPropagation(); setEditingIds((current) => current.filter((id) => id !== zone.id)); }}
                      className="absolute -right-2 -top-2 z-30 flex h-6 w-6 items-center justify-center rounded-full border border-white bg-red-600 text-sm font-black text-white shadow-lg">×</button>
                    <button type="button" aria-label="Змінити розмір пальцем"
                      onPointerDown={(event) => beginTransform(event, zone, 'resize')}
                      onPointerMove={moveOrResize} onPointerUp={finishTransform} onPointerCancel={finishTransform}
                      onClick={(event) => event.stopPropagation()}
                      className="absolute -bottom-2 -right-2 z-20 flex h-7 w-7 items-center justify-center rounded-md border-2 border-white bg-amber-400 text-[15px] font-black leading-none text-black shadow-lg cursor-nwse-resize">↘</button>
                  </>
                )}
              </div>
            );
          })}

        </div>
      </div>

      <button type="button" onClick={onBack}
        className="absolute bottom-3 left-3 z-30 rounded-lg border border-white/25 bg-black/80 px-3 py-2 text-xs font-semibold text-white shadow-lg"
        style={{ paddingBottom: 'max(.5rem, env(safe-area-inset-bottom))' }}>Назад</button>

    </div>
  );
};
