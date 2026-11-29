import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

const ADMIN_UID = 'hopzl7sDg6RIIXXZw8hXIoyxbX93';
type LayoutEntry = { x: number; y: number; sx: number; sy: number };
type LayoutConfig = Record<string, LayoutEntry>;
type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

function selectorFor(element: HTMLElement): string {
  if (element.id) return '#' + CSS.escape(element.id);
  const parts: string[] = [];
  let node: HTMLElement | null = element;
  while (node && node !== document.body && parts.length < 10) {
    const parent: HTMLElement | null = node.parentElement;
    if (!parent) break;
    const siblings = Array.from(parent.children).filter((child) => child.tagName === node!.tagName);
    const index = siblings.indexOf(node) + 1;
    const classes = Array.from(node.classList).filter((name) => !name.startsWith('hover:') && !name.startsWith('focus:')).slice(0, 3).map((name) => '.' + CSS.escape(name)).join('');
    parts.unshift(node.tagName.toLowerCase() + classes + ':nth-of-type(' + index + ')');
    node = parent;
  }
  return 'body > ' + parts.join(' > ');
}

function findWindowRoot(target: HTMLElement): HTMLElement {
  let node: HTMLElement | null = target;
  let fallback: HTMLElement = target;
  for (let depth = 0; node && node !== document.body && node.id !== 'root' && depth < 12; depth++, node = node.parentElement) {
    if (node.closest('[data-admin-editor]')) break;
    const rect = node.getBoundingClientRect();
    if (rect.width >= 150 && rect.height >= 75 && rect.width < window.innerWidth * 1.05 && rect.height < window.innerHeight * 1.05) {
      fallback = node;
      const style = getComputedStyle(node);
      const hasSurface = (style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent') ||
        style.backgroundImage !== 'none' || style.boxShadow !== 'none' ||
        (parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none') ||
        (parseFloat(style.borderRadius) > 8);
      if (hasSurface && (style.position === 'fixed' || style.position === 'absolute' || style.overflow !== 'visible' || parseFloat(style.borderRadius) > 8)) return node;
    }
  }
  return fallback;
}

function normalizeLayout(value: unknown): LayoutConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: LayoutConfig = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const num = (v: unknown, fallback: number, min: number, max: number) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
    result[key] = { x: num(item.x, 0, -2000, 2000), y: num(item.y, 0, -2000, 2000), sx: num(item.sx, 1, 0.55, 1.6), sy: num(item.sy, 1, 0.55, 1.6) };
  }
  return result;
}

function applyConfig(config: LayoutConfig) {
  for (const [key, entry] of Object.entries(config)) {
    let element: HTMLElement | null = null;
    try { element = document.querySelector<HTMLElement>(key); } catch { continue; }
    if (!element || element.closest('[data-admin-editor]')) continue;
    element.style.translate = entry.x + 'px ' + entry.y + 'px';
    element.style.scale = entry.sx + ' ' + entry.sy;
    element.style.transformOrigin = 'center center';
  }
}

export function AdminLayoutEditor({ uid }: { uid: string }) {
  const isAdmin = uid === ADMIN_UID;
  const [enabled, setEnabled] = useState(false);
  const [selected, setSelected] = useState<HTMLElement | null>(null);
  const [config, setConfig] = useState<LayoutConfig>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const configRef = useRef(config);
  const selectedRef = useRef<HTMLElement | null>(null);
  configRef.current = config;
  selectedRef.current = selected;

  const key = selected ? selectorFor(selected) : '';
  const entry = selected ? (config[key] ?? { x: 0, y: 0, sx: 1, sy: 1 }) : null;

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(db, 'gameConfig', 'uiLayout'), (snapshot) => {
      const next = normalizeLayout(snapshot.exists() ? snapshot.data().layout : null);
      setConfig(next);
      applyConfig(next);
    }, (error) => setMessage('Помилка завантаження: ' + error.message));
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    applyConfig(config);
    const observer = new MutationObserver(() => applyConfig(configRef.current));
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [config, uid]);

  const patchSelected = (patch: Partial<LayoutEntry>) => {
    const element = selectedRef.current;
    if (!element) return;
    const selector = selectorFor(element);
    setConfig((old) => ({ ...old, [selector]: { x: 0, y: 0, sx: 1, sy: 1, ...old[selector], ...patch } }));
  };

  useEffect(() => {
    if (!enabled || !isAdmin) return;
    const selectWindow = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.closest('[data-admin-editor]')) return;
      if (target === document.body || target.id === 'root') return;
      const windowElement = findWindowRoot(target);
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setSelected(windowElement);
    };
    document.addEventListener('pointerdown', selectWindow, true);
    return () => document.removeEventListener('pointerdown', selectWindow, true);
  }, [enabled, isAdmin]);

  useEffect(() => {
    if (!selected) return;
    const previous = selected.style.outline;
    const previousOffset = selected.style.outlineOffset;
    selected.style.outline = '2px solid #fbbf24';
    selected.style.outlineOffset = '3px';
    return () => { selected.style.outline = previous; selected.style.outlineOffset = previousOffset; };
  }, [selected]);

  const save = async () => {
    setSaving(true);
    setMessage('');
    try {
      await setDoc(doc(db, 'gameConfig', 'uiLayout'), { layout: config, updatedAt: serverTimestamp(), updatedBy: auth.currentUser?.uid ?? '' });
      setMessage('Збережено для всіх гравців');
    } catch (error) { setMessage('Не збережено: ' + (error as Error).message); }
    finally { setSaving(false); }
  };

  const startMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!selected || !entry) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX, startY = event.clientY;
    const originX = entry.x, originY = entry.y;
    const pointerId = event.pointerId;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      patchSelected({ x: Math.max(-2000, Math.min(2000, originX + e.clientX - startX)), y: Math.max(-2000, Math.min(2000, originY + e.clientY - startY)) });
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', end, true);
    };
    window.addEventListener('pointermove', move, { capture: true, passive: false });
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', end, true);
  };

  const startResize = (direction: ResizeDirection, event: React.PointerEvent<HTMLButtonElement>) => {
    if (!selected || !entry) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX, startY = event.clientY;
    const rect = selected.getBoundingClientRect();
    const startW = rect.width, startH = rect.height;
    const sx = entry.sx, sy = entry.sy;
    const pointerId = event.pointerId;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      const widthDelta = direction.includes('e') ? dx : direction.includes('w') ? -dx : 0;
      const heightDelta = direction.includes('s') ? dy : direction.includes('n') ? -dy : 0;
      patchSelected({
        sx: Math.max(0.55, Math.min(1.6, sx * (1 + widthDelta / Math.max(120, startW)))),
        sy: Math.max(0.55, Math.min(1.6, sy * (1 + heightDelta / Math.max(70, startH)))),
      });
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', end, true);
    };
    window.addEventListener('pointermove', move, { capture: true, passive: false });
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', end, true);
  };

  if (!isAdmin) return null;

  const handles: { direction: ResizeDirection; style: React.CSSProperties }[] = [
    { direction: 'nw', style: { left: -7, top: -7, cursor: 'nwse-resize' } },
    { direction: 'n', style: { left: '50%', top: -7, marginLeft: -6, cursor: 'ns-resize' } },
    { direction: 'ne', style: { right: -7, top: -7, cursor: 'nesw-resize' } },
    { direction: 'e', style: { right: -7, top: '50%', marginTop: -6, cursor: 'ew-resize' } },
    { direction: 'se', style: { right: -7, bottom: -7, cursor: 'nwse-resize' } },
    { direction: 's', style: { left: '50%', bottom: -7, marginLeft: -6, cursor: 'ns-resize' } },
    { direction: 'sw', style: { left: -7, bottom: -7, cursor: 'nesw-resize' } },
    { direction: 'w', style: { left: -7, top: '50%', marginTop: -6, cursor: 'ew-resize' } },
  ];

  return createPortal(<div data-admin-editor className="contents">
    <button type="button" onClick={() => { setEnabled((v) => !v); setSelected(null); }} className="fixed bottom-3 right-3 z-[10000] rounded-full border border-amber-300/70 bg-[#17130f]/95 px-3 py-2 text-xs font-black text-amber-100 shadow-xl" style={{ touchAction: 'none' }}>
      {enabled ? '✕ ВИЙТИ З РЕДАГУВАННЯ' : '✎ РЕДАГУВАТИ ВІКНА'}
    </button>
    {enabled && selected && entry && (() => {
      const rect = selected.getBoundingClientRect();
      const toolbarTop = Math.max(8, rect.top - 48);
      return <>
        <div className="fixed z-[9998] pointer-events-none border-2 border-amber-400" style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }} />
        {handles.map(({ direction, style }) => <button key={direction} type="button" aria-label={'Змінити розмір ' + direction} onPointerDown={(e) => startResize(direction, e)} className="fixed z-[10000] h-3 w-3 rounded-sm border border-black bg-amber-300 shadow" style={{ ...style, left: style.left !== undefined && typeof style.left === 'number' ? rect.left + style.left : style.left === '50%' ? rect.left + rect.width / 2 - 6 : style.left, right: style.right !== undefined ? window.innerWidth - rect.right - 7 : undefined, top: style.top !== undefined && typeof style.top === 'number' ? rect.top + style.top : style.top === '50%' ? rect.top + rect.height / 2 - 6 : style.top, bottom: style.bottom !== undefined ? window.innerHeight - rect.bottom - 7 : undefined, marginLeft: 0, marginTop: 0 }} />)}
        <div className="fixed z-[10001] flex max-w-[calc(100vw-16px)] items-center gap-1 rounded-xl border border-amber-300/60 bg-[#15110c]/95 p-1.5 text-[11px] text-white shadow-2xl" style={{ left: Math.max(8, Math.min(rect.left, window.innerWidth - 300)), top: toolbarTop, touchAction: 'none' }}>
          <button type="button" onPointerDown={startMove} className="rounded-lg bg-amber-500 px-2.5 py-2 font-black text-black">↕ ПЕРЕТЯГНУТИ</button>
          <button type="button" onClick={() => patchSelected({ sx: Math.max(.55, entry.sx - .05), sy: Math.max(.55, entry.sy - .05) })} className="rounded-lg bg-white/10 px-2 py-2">−</button>
          <button type="button" onClick={() => patchSelected({ sx: Math.min(1.6, entry.sx + .05), sy: Math.min(1.6, entry.sy + .05) })} className="rounded-lg bg-white/10 px-2 py-2">＋</button>
          <button type="button" onClick={() => { setConfig((old) => { const next = { ...old }; delete next[key]; return next; }); }} className="rounded-lg bg-white/10 px-2 py-2">Скинути</button>
          <button type="button" disabled={saving} onClick={save} className="rounded-lg bg-emerald-700 px-2 py-2 font-bold disabled:opacity-50">{saving ? '…' : 'ЗБЕРЕГТИ'}</button>
          <button type="button" onClick={() => setSelected(null)} className="rounded-lg bg-red-900 px-2 py-2">✕</button>
        </div>
        <div className="fixed z-[9997] rounded-md bg-black/85 px-2 py-1 text-[10px] text-amber-200" style={{ left: Math.max(8, rect.left), top: Math.min(window.innerHeight - 28, rect.bottom + 8) }}>
          Розмір: {Math.round(entry.sx * 100)}% × {Math.round(entry.sy * 100)}%
        </div>
      </>;
    })()}
    {message && <div className="fixed bottom-14 right-3 z-[10001] max-w-[min(320px,90vw)] rounded-lg bg-black/90 px-3 py-2 text-xs text-emerald-200">{message}</div>}
  </div>, document.body);
}
