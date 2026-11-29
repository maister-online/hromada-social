import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

const ADMIN_UID = 'hopzl7sDg6RIIXXZw8hXIoyxbX93';
type LayoutEntry = { x: number; y: number; sx: number; sy: number; text?: string };
type LayoutConfig = Record<string, LayoutEntry>;

function selectorFor(element: HTMLElement): string {
  if (element.id) return '#' + CSS.escape(element.id);
  const parts: string[] = [];
  let node: HTMLElement | null = element;
  while (node && node !== document.body && parts.length < 9) {
    const tag = node.tagName.toLowerCase();
    const parent = node.parentElement;
    if (!parent) break;
    const siblings = Array.from(parent.children).filter((child) => child.tagName === node!.tagName);
    const index = siblings.indexOf(node) + 1;
    const stableClasses = Array.from(node.classList).slice(0, 3).map((name) => "." + CSS.escape(name)).join("");
    parts.unshift(`${tag}${stableClasses}:nth-of-type(${index})`);
    node = parent;
  }
  return 'body > ' + parts.join(' > ');
}

function normalizeLayout(value: unknown): LayoutConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const normalized: LayoutConfig = {};
  for (const [selector, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const numberOr = (candidate: unknown, fallback: number, min: number, max: number) =>
      typeof candidate === 'number' && Number.isFinite(candidate)
        ? Math.max(min, Math.min(max, candidate)) : fallback;
    normalized[selector] = {
      x: numberOr(item.x, 0, -2000, 2000),
      y: numberOr(item.y, 0, -2000, 2000),
      sx: numberOr(item.sx, 1, 0.5, 1.8),
      sy: numberOr(item.sy, 1, 0.5, 1.8),
      ...(typeof item.text === 'string' ? { text: item.text.slice(0, 300) } : {}),
    };
  }
  return normalized;
}

function applyConfig(config: LayoutConfig) {
  for (const [selector, entry] of Object.entries(config)) {
    let element: HTMLElement | null = null;
    try { element = document.querySelector<HTMLElement>(selector); } catch { continue; }
    if (!element || element.closest('[data-admin-editor]')) continue;
    element.style.translate = `${entry.x}px ${entry.y}px`;
    element.style.scale = `${entry.sx} ${entry.sy}`;
    if (typeof entry.text === 'string' && element.children.length === 0) {
      if (element.textContent !== entry.text) element.textContent = entry.text;
    }
  }
}

export function AdminLayoutEditor({ uid }: { uid: string }) {
  const isAdmin = uid === ADMIN_UID;
  const [enabled, setEnabled] = useState(false);
  const [config, setConfig] = useState<LayoutConfig>({});
  const [selected, setSelected] = useState<HTMLElement | null>(null);
  const [draftText, setDraftText] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const dragRef = useRef<{ startX: number; startY: number; x: number; y: number } | null>(null);
  const selector = selected ? selectorFor(selected) : '';

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(db, 'gameConfig', 'uiLayout'), (snapshot) => {
      const next = normalizeLayout(snapshot.exists() ? snapshot.data().layout : null);
      setConfig(next);
      applyConfig(next);
    }, (error) => setMessage('Не вдалося завантажити спільний макет: ' + error.message));
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    applyConfig(config);
    const observer = new MutationObserver(() => applyConfig(config));
    observer.observe(document.body, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [config, uid]);

  useEffect(() => {
    if (!enabled || !isAdmin) return;
    const blockGamePointer = (event: WindowEventMap['pointerdown']) => {
      const target = event.target as HTMLElement | null;
      if (target && !target.closest('[data-admin-editor]')) event.stopImmediatePropagation();
    };
    const selectElement = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.closest('[data-admin-editor]')) return;
      const element = target;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setSelected(element);
      setDraftText(element.children.length === 0 ? element.textContent ?? '' : '');
    };
    document.addEventListener('pointerdown', blockGamePointer, true);
    document.addEventListener('click', selectElement, true);
    return () => {
      document.removeEventListener('pointerdown', blockGamePointer, true);
      document.removeEventListener('click', selectElement, true);
    };
  }, [enabled, isAdmin]);

  useEffect(() => {
    if (!selected) return;
    selected.style.outline = '2px solid #fbbf24';
    selected.style.outlineOffset = '2px';
    return () => {
      selected.style.outline = '';
      selected.style.outlineOffset = '';
    };
  }, [selected, config]);

  const updateEntry = useCallback((patch: Partial<LayoutEntry>) => {
    if (!selected) return;
    const key = selectorFor(selected);
    setConfig((current) => ({
      ...current,
      [key]: { x: 0, y: 0, sx: 1, sy: 1, ...current[key], ...patch },
    }));
  }, [selected]);

  const save = async () => {
    if (!isAdmin) return;
    setSaving(true);
    setMessage('');
    try {
      await setDoc(doc(db, 'gameConfig', 'uiLayout'), {
        layout: config, updatedAt: serverTimestamp(), updatedBy: auth.currentUser?.uid ?? '',
      });
      setMessage('Основний макет збережено для всіх акаунтів');
    } catch (error) {
      setMessage('Помилка збереження: ' + (error as Error).message);
    } finally { setSaving(false); }
  };

  const beginDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!selected) return;
    event.preventDefault();
    const entry = config[selector] ?? { x: 0, y: 0, sx: 1, sy: 1 };
    dragRef.current = { startX: event.clientX, startY: event.clientY, x: entry.x, y: entry.y };
    const move = (moveEvent: WindowEventMap['pointermove']) => {
      if (!dragRef.current) return;
      updateEntry({ x: dragRef.current.x + moveEvent.clientX - dragRef.current.startX, y: dragRef.current.y + moveEvent.clientY - dragRef.current.startY });
    };
    const up = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  if (!isAdmin) return null;
  const entry = selected ? config[selector] ?? { x: 0, y: 0, sx: 1, sy: 1 } : null;

  return <div data-admin-editor className="fixed left-2 top-2 z-[9999] max-w-[min(94vw,360px)] text-white">
    <button type="button" onClick={() => { setEnabled((value) => !value); setSelected(null); }} className="rounded-xl border border-amber-300/50 bg-[#101a13]/95 px-3 py-2 text-xs font-black shadow-xl">
      {enabled ? 'ЗАВЕРШИТИ РЕДАГУВАННЯ' : '⚙ РЕДАКТОР УСІХ ВІКОН'}
    </button>
    {enabled && <div className="mt-2 space-y-2 rounded-xl border border-amber-300/40 bg-[#07100c]/95 p-3 text-xs shadow-2xl backdrop-blur">
      <p className="font-bold text-amber-200">Режим адміністратора: натисни на будь-яке вікно або напис</p>
      {selected && entry && <>
        <div className="flex gap-2">
          <button type="button" onPointerDown={beginDrag} className="flex-1 touch-none rounded-lg bg-emerald-800 px-3 py-2 font-bold">↕ Перетягнути</button>
          <button type="button" disabled={!selected.parentElement || selected.parentElement === document.body} onClick={() => { const parent = selected.parentElement; if (parent && parent !== document.body) { setSelected(parent); setDraftText(parent.children.length === 0 ? parent.textContent ?? '' : ''); } }} className="rounded-lg bg-sky-900 px-3 py-2 disabled:opacity-40">Батьківське вікно</button>
          <button type="button" onClick={() => { selected.style.outline = ''; setSelected(null); }} className="rounded-lg bg-white/10 px-3 py-2">Зняти вибір</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">Зсув X: {Math.round(entry.x)} px
            <input className="mt-1 w-full rounded-lg border border-white/15 bg-black/50 px-2 py-2 text-white" type="number" min="-2000" max="2000" step="1" value={Math.round(entry.x)} onChange={(e) => updateEntry({ x: Math.max(-2000, Math.min(2000, Number(e.target.value) || 0)) })} />
          </label>
          <label className="block">Зсув Y: {Math.round(entry.y)} px
            <input className="mt-1 w-full rounded-lg border border-white/15 bg-black/50 px-2 py-2 text-white" type="number" min="-2000" max="2000" step="1" value={Math.round(entry.y)} onChange={(e) => updateEntry({ y: Math.max(-2000, Math.min(2000, Number(e.target.value) || 0)) })} />
          </label>
        </div>
        <label className="block">Розмір по ширині: {Math.round(entry.sx * 100)}%
          <input className="w-full accent-amber-400" type="range" min="50" max="180" value={Math.round(entry.sx * 100)} onChange={(e) => updateEntry({ sx: Number(e.target.value) / 100 })} />
        </label>
        <label className="block">Розмір по висоті: {Math.round(entry.sy * 100)}%
          <input className="w-full accent-amber-400" type="range" min="50" max="180" value={Math.round(entry.sy * 100)} onChange={(e) => updateEntry({ sy: Number(e.target.value) / 100 })} />
        </label>
        {selected.children.length === 0 && <>
          <label className="block">Редагувати напис
            <input className="mt-1 w-full rounded-lg border border-white/15 bg-black/50 px-2 py-2 text-white" value={draftText} onChange={(e) => setDraftText(e.target.value)} />
          </label>
          <button type="button" onClick={() => updateEntry({ text: draftText })} className="w-full rounded-lg bg-emerald-800 px-3 py-2 font-bold">Застосувати напис</button>
        </>}
        <button type="button" onClick={() => { if (!selected) return; setConfig((current) => { const next = { ...current }; const key = selectorFor(selected); const old = next[key] ?? { x: 0, y: 0, sx: 1, sy: 1 }; next[key] = { ...old, x: 0, y: 0, sx: 1, sy: 1 }; delete next[key].text; return next; }); }} className="w-full rounded-lg bg-white/10 px-3 py-2">Скинути це вікно</button>
      </>}
      <button type="button" disabled={saving} onClick={save} className="w-full rounded-lg bg-amber-500 px-3 py-2 font-black text-black disabled:opacity-50">{saving ? 'ЗБЕРЕЖЕННЯ…' : 'ЗБЕРЕГТИ ЯК ОСНОВУ ДЛЯ ВСІХ'}</button>
      {message && <p className="break-words text-emerald-200">{message}</p>}
      <p className="text-[10px] leading-relaxed text-white/55">Під час редагування натискання по грі перехоплюються. Вимкни редактор, щоб знову грати.</p>
    </div>}
  </div>;
}
