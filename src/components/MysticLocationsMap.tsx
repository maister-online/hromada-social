import React, { useEffect, useRef, useState } from 'react';
import mysticLocationsMap from '../../Placing_mystic_locations_on_map_43be5d85_2K.jpg';

type Zone = { id: number; name: string; x: number; y: number; w: number; h: number };
type DragState = { id: number; mode: 'move' | 'resize'; startX: number; startY: number; original: Zone; frameWidth: number; frameHeight: number };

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
  const [draftName, setDraftName] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncMessage, setSyncMessage] = useState('Завантаження спільної карти…');
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState('nazar01111111@gmail.com');
  const [password, setPassword] = useState('');
  const [adminToken, setAdminToken] = useState('');
  const [saving, setSaving] = useState(false);
  const [authError, setAuthError] = useState('');
  const imageFrameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const isAdmin = Boolean(adminToken);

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

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthError('');
    try {
      const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, returnSecureToken: true }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || 'Не вдалося увійти');
      if (result.localId !== ADMIN_UID) throw new Error('Цей акаунт не має прав адміністратора карти');
      setAdminToken(result.idToken);
      setPassword('');
      setLoginOpen(false);
      setSyncMessage('Вхід адміністратора виконано');
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Помилка входу');
    }
  };

  const saveSharedMap = async () => {
    if (!adminToken || !isAdmin) return;
    setSaving(true);
    setSyncMessage('Збереження спільної карти…');
    try {
      const response = await fetch(`${FIRESTORE_URL}?updateMask.fieldPaths=zonesJson`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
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

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>, zone: Zone, mode: 'move' | 'resize') => {
    if (!editing || !imageFrameRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = imageFrameRef.current.getBoundingClientRect();
    dragRef.current = { id: zone.id, mode, startX: event.clientX, startY: event.clientY, original: { ...zone }, frameWidth: rect.width, frameHeight: rect.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = ((event.clientX - drag.startX) / drag.frameWidth) * 100;
    const dy = ((event.clientY - drag.startY) / drag.frameHeight) * 100;
    setZones((current) => current.map((zone) => {
      if (zone.id !== drag.id) return zone;
      if (drag.mode === 'move') {
        return { ...zone, x: Math.max(0, Math.min(100 - zone.w, drag.original.x + dx)), y: Math.max(0, Math.min(100 - zone.h, drag.original.y + dy)) };
      }
      return { ...zone, w: Math.max(8, Math.min(100 - zone.x, drag.original.w + dx)), h: Math.max(8, Math.min(100 - zone.y, drag.original.h + dy)) };
    }));
  };

  const endDrag = () => { dragRef.current = null; };
  const updateName = () => {
    if (!selected || !isAdmin) return;
    setZones((current) => current.map((zone) => zone.id === selected.id ? { ...zone, name: draftName.trim() || `Місце ${zone.id}` } : zone));
  };

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#080d0b] select-none">
      <div className="absolute inset-0 flex items-center justify-center p-1">
        <div ref={imageFrameRef} className="relative inline-block max-h-full max-w-full">
          <img src={mysticLocationsMap} alt="Карта Ігоревої пущі" className="block max-h-[100dvh] max-w-[100vw] h-auto w-auto object-contain" draggable={false} />
          {zones.map((zone) => (
            <div key={zone.id} onPointerDown={(event) => beginDrag(event, zone, 'move')} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onClick={() => setSelectedId(zone.id)}
              className={`absolute flex items-center justify-center border-2 rounded-md text-center overflow-visible touch-none ${selectedId === zone.id ? 'border-amber-300 bg-amber-400/20 ring-2 ring-amber-300/40' : 'border-emerald-300/80 bg-emerald-950/25'} ${editing ? 'cursor-move' : 'cursor-pointer'}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}>
              <span className="pointer-events-none rounded bg-black/70 px-1.5 py-1 text-[10px] sm:text-xs font-bold leading-tight text-white shadow-lg">{zone.id}. {zone.name}</span>
              {editing && selectedId === zone.id && <div onPointerDown={(event) => beginDrag(event, zone, 'resize')} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full border-2 border-white bg-amber-400 shadow-lg touch-none cursor-nwse-resize" aria-label="Змінити розмір зони" />}
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-gradient-to-b from-black/90 to-transparent px-3 pb-8 pt-[max(.75rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-300">Дике Полісся</div>
          <h1 className="mt-1 text-base font-bold text-white drop-shadow-lg">Ігорева пуща · Сновидовичі</h1>
          <p className="text-[11px] text-white/75">{editing ? 'Перетягуй зони та змінюй їхній розмір' : 'Обери одне з дев’яти таємничих місць'}</p>
          <p className="mt-1 text-[10px] text-emerald-200/80">{loading ? 'Синхронізація…' : syncMessage}</p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          {isAdmin ? (
            <>
              <button type="button" onClick={() => setEditing((value) => !value)} className="rounded-xl border border-amber-300/60 bg-amber-500/90 px-3 py-2 text-xs font-bold text-black shadow-lg">{editing ? 'Готово' : 'Редагувати'}</button>
              <button type="button" onClick={saveSharedMap} disabled={saving} className="rounded-xl border border-emerald-300/60 bg-emerald-700 px-3 py-2 text-xs font-bold text-white shadow-lg">{saving ? 'Збереження…' : 'Зберегти для всіх'}</button>
            </>
          ) : (
            <button type="button" onClick={() => setLoginOpen((value) => !value)} className="rounded-xl border border-amber-300/60 bg-amber-500/90 px-3 py-2 text-xs font-bold text-black shadow-lg">Вхід адміна</button>
          )}
          <button type="button" onClick={onBack} className="rounded-xl border border-white/25 bg-black/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur">Назад</button>
        </div>
      </div>

      {loginOpen && !isAdmin && (
        <form onSubmit={signIn} className="absolute right-3 top-24 z-40 w-[min(340px,calc(100vw-24px))] rounded-2xl border border-amber-300/40 bg-[#07110eF5] p-4 shadow-2xl backdrop-blur">
          <div className="mb-3 text-sm font-bold text-white">Вхід адміністратора карти</div>
          <label className="mb-1 block text-[10px] text-white/65">Email</label>
          <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mb-2 w-full rounded-lg border border-white/20 bg-black/50 px-3 py-2 text-sm text-white outline-none" required />
          <label className="mb-1 block text-[10px] text-white/65">Пароль Firebase</label>
          <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-white/20 bg-black/50 px-3 py-2 text-sm text-white outline-none" required />
          {authError && <p className="mt-2 text-xs text-rose-300">{authError}</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={() => setLoginOpen(false)} className="rounded-lg bg-white/10 px-3 py-2 text-xs text-white">Скасувати</button>
            <button type="submit" className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-black">Увійти</button>
          </div>
        </form>
      )}

      {editing && selected && isAdmin && (
        <div className="absolute inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-30 rounded-2xl border border-white/20 bg-[#07110eeF] p-3 shadow-2xl backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-300">ЗОНА {selected.id} · НАЛАШТУВАННЯ</span>
            <span className="text-[10px] text-white/60">Тягни прямокутник або куток</span>
          </div>
          <label className="mb-1 block text-[10px] text-white/65">Назва місця</label>
          <div className="flex gap-2">
            <input value={draftName} onChange={(event) => setDraftName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') updateName(); }} className="min-w-0 flex-1 rounded-lg border border-white/20 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-amber-300" placeholder="Введи назву місця" />
            <button type="button" onClick={updateName} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Застосувати</button>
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
