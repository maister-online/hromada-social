import { useEffect, useRef, useState } from 'react';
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
      typeof candidate === 'number' && Number.isFinite(candidate) ? Math.max(min, Math.min(max, candidate)) : fallback;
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
    if (typeof entry.text === 'string' && element.children.length === 0 && element.textContent !== entry.text) {
      element.textContent = entry.text;
    }
  }
}

export function AdminLayoutEditor({ uid }: { uid: string }) {
  const isAdmin = uid === ADMIN_UID;
  const [enabled, setEnabled] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [config, setConfig] = useState<LayoutConfig>({});
  const [selected, setSelected] = useState<HTMLElement | null>(null);
  const [draftText, setDraftText] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const configRef = useRef(config);
  configRef.current = config;
  const selector = selected ? selectorFor(selected) : '';
  const entry = selected ? config[selector] ?? { x: 0, y: 0, sx: 1, sy: 1 } : null;

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(db, 'gameConfig', 'uiLayout'), (snapshot) => {
      const next = normalizeLayout(snapshot.exists() ? snapshot.data().layout : null);
      setConfig(next);
      applyConfig(next);
    }, (error) => setMessage('Не вдалося завантажити макет: ' + error.message));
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
    let cleanupDrag: (() => void) | null = null;
    const selectAndDrag = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.closest('[data-admin-editor]')) return;
      if (target === document.body || target.id === 'root') return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      cleanupDrag?.();
      const element = target;
      const key = selectorFor(element);
      const initial = configRef.current[key] ?? { x: 0, y: 0, sx: 1, sy: 1 };
      setSelected(element);
      setDraftText(element.children.length === 0 ? element.textContent ?? '' : '');
      setPanelOpen(true);
      const startX = event.clientX;
      const startY = event.clientY;
      const oldTouchAction = element.style.touchAction;
      element.style.touchAction = 'none';
      const move = (moveEvent: PointerEvent) => {
        if (moveEvent.pointerId !== event.pointerId) return;
        moveEvent.preventDefault();
        const x = Math.max(-2000, Math.min(2000, initial.x + moveEvent.clientX - startX));
        const y = Math.max(-2000, Math.min(2000, initial.y + moveEvent.clientY - startY));
        setConfig((previous) => ({
          ...previous,
          [key]: {
            x, y,
            sx: previous[key]?.sx ?? initial.sx,
            sy: previous[key]?.sy ?? initial.sy,
            ...(previous[key]?.text !== undefined ? { text: previous[key].text } : {}),
          },
        }));
      };
      const up = (upEvent: PointerEvent) => {
        if (upEvent.pointerId === event.pointerId) cleanupDrag?.();
      };
      cleanupDrag = () => {
        window.removeEventListener('pointermove', move, true);
        window.removeEventListener('pointerup', up, true);
        window.removeEventListener('pointercancel', up, true);
        element.style.touchAction = oldTouchAction;
        cleanupDrag = null;
      };
      window.addEventListener('pointermove', move, { capture: true, passive: false });
      window.addEventListener('pointerup', up, true);
      window.addEventListener('pointercancel', up, true);
    };
    document.addEventListener('pointerdown', selectAndDrag, true);
    return () => {
      document.removeEventListener('pointerdown', selectAndDrag, true);
      cleanupDrag?.();
    };
  }, [enabled, isAdmin]);

  useEffect(() => {
    if (!selected) return;
    const oldOutline = selected.style.outline;
    const oldOffset = selected.style.outlineOffset;
    selected.style.outline = '2px dashed #fbbf24';
    selected.style.outlineOffset = '2px';
    return () => {
      selected.style.outline = oldOutline;
      selected.style.outlineOffset = oldOffset;
    };
  }, [selected]);

  const updateEntry = (patch: Partial<LayoutEntry>) => {
    if (!selected) return;
    const key = selectorFor(selected);
    setConfig((current) => ({
      ...current,
      [key]: { x: 0, y: 0, sx: 1, sy: 1, ...current[key], ...patch },
    }));
  };

  const save = async () => {
    setSaving(true);
    setMessage('');
    try {
      await setDoc(doc(db, 'gameConfig', 'uiLayout'), {
        layout: config, updatedAt: serverTimestamp(), updatedBy: auth.currentUser?.uid ?? '',
      });
      setMessage('Макет збережено для всіх гравців');
    } catch (error) {
      setMessage('Помилка збереження: ' + (error as Error).message);
    } finally { setSaving(false); }
  };

  if (!isAdmin) return null;
  return <div data-admin-editor className="fixed bottom-2 right-2 z-[9999] w-[min(290px,calc(100vw-16px))] text-white" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
    <div className="flex items-center justify-end gap-2">
      {enabled && <span className="rounded-lg border border-amber-300/40 bg-black/80 px-2 py-1 text-[10px] font-bold text-amber-200">РЕЖИМ РЕДАГУВАННЯ</span>}
      <button type="button" onClick={() => { setPanelOpen((open) => !open); if (panelOpen) setSelected(null); }} className="rounded-xl border border-amber-300/60 bg-[#17130f]/95 px-3 py-2 text-xs font-black shadow-xl">
        {panelOpen ? 'ЗГОРНУТИ ▲' : '⚙ МАКЕТ'}
      </button>
    </div>
    {panelOpen && <div className="mt-2 max-h-[42dvh] space-y-2 overflow-y-auto overscroll-contain rounded-xl border border-amber-300/45 bg-[#100d09]/95 p-3 text-xs shadow-2xl backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <strong className="text-amber-200">Налаштування інтерфейсу</strong>
        <button type="button" onClick={() => { setEnabled((value) => !value); setSelected(null); }} className={`rounded-lg px-2 py-1.5 font-black ${enabled ? 'bg-red-900' : 'bg-emerald-800'}`}>
          {enabled ? 'ЗАВЕРШИТИ' : 'УВІМКНУТИ'}
        </button>
      </div>
      <p className="leading-snug text-white/70">{enabled ? 'Перетягуй пальцем саме вікно або кнопку. Елемент одразу рухатиметься за пальцем.' : 'Увімкни режим, щоб переміщувати елементи безпосередньо на екрані.'}</p>
      {enabled && selected && entry && <>
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-amber-100">Вибрано: {selected.tagName.toLowerCase()}{selected.id ? ` #${selected.id}` : ''}</span>
          <button type="button" onClick={() => setSelected(null)} className="shrink-0 rounded-md bg-white/10 px-2 py-1">Зняти</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label>X, px
            <input className="mt-1 w-full rounded-lg border border-white/20 bg-black/60 px-2 py-2 text-white" type="number" value={Math.round(entry.x)} onChange={(e) => updateEntry({ x: Math.max(-2000, Math.min(2000, Number(e.target.value) || 0)) })} />
          </label>
          <label>Y, px
            <input className="mt-1 w-full rounded-lg border border-white/20 bg-black/60 px-2 py-2 text-white" type="number" value={Math.round(entry.y)} onChange={(e) => updateEntry({ y: Math.max(-2000, Math.min(2000, Number(e.target.value) || 0)) })} />
          </label>
        </div>
        <label className="block">Ширина: {Math.round(entry.sx * 100)}%
          <input className="w-full accent-amber-400" type="range" min="50" max="180" value={Math.round(entry.sx * 100)} onChange={(e) => updateEntry({ sx: Number(e.target.value) / 100 })} />
        </label>
        <label className="block">Висота: {Math.round(entry.sy * 100)}%
          <input className="w-full accent-amber-400" type="range" min="50" max="180" value={Math.round(entry.sy * 100)} onChange={(e) => updateEntry({ sy: Number(e.target.value) / 100 })} />
        </label>
        {selected.children.length === 0 && <>
          <label className="block">Текст
            <input className="mt-1 w-full rounded-lg border border-white/20 bg-black/60 px-2 py-2 text-white" value={draftText} onChange={(e) => setDraftText(e.target.value)} />
          </label>
          <button type="button" onClick={() => updateEntry({ text: draftText })} className="w-full rounded-lg bg-emerald-800 px-3 py-2 font-bold">Застосувати текст</button>
        </>}
        <button type="button" onClick={() => setConfig((current) => { const next = { ...current }; delete next[selector]; return next; })} className="w-full rounded-lg bg-white/10 px-3 py-2">Скинути позицію та розмір</button>
      </>}
      <button type="button" disabled={saving} onClick={save} className="w-full rounded-lg bg-amber-500 px-3 py-2 font-black text-black disabled:opacity-50">{saving ? 'ЗБЕРЕЖЕННЯ…' : 'ЗБЕРЕГТИ ДЛЯ ВСІХ ГРАВЦІВ'}</button>
      {message && <p className="break-words text-emerald-200">{message}</p>}
    </div>}
  </div>;
}
