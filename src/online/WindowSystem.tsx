import { useEffect } from 'react';

const WINDOW_SELECTOR = '.panel-window, .egypt-profile-window, .home-egypt-panel, .bunker-dialog, .city-detail-window';

function isControl(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('button, a, input, textarea, select, [role="button"], [contenteditable="true"]');
}

function installWindowControls(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(WINDOW_SELECTOR).forEach((panel) => {
    if (panel.dataset.windowSystemReady === 'true') return;
    panel.dataset.windowSystemReady = 'true';

    const header = panel.classList.contains('bunker-dialog')
      ? panel.querySelector<HTMLElement>('.bunker-dialog-topbar')
      : panel.firstElementChild as HTMLElement | null;

    if (header) {
      header.dataset.windowDragHandle = 'true';
      header.style.cursor = 'grab';
      header.style.touchAction = 'none';
    }

    const hasClose = !!panel.querySelector(
      'button[aria-label*="закрити" i], button[aria-label*="close" i], button[title*="закрити" i], button[data-window-close]'
    );
    if (!hasClose && header) {
      const close = document.createElement('button');
      close.type = 'button';
      close.dataset.windowClose = 'true';
      close.setAttribute('aria-label', 'Закрити вікно');
      close.title = 'Закрити вікно';
      close.textContent = '×';
      close.className = 'window-system-close';
      header.appendChild(close);
      close.addEventListener('click', (event) => {
        event.stopPropagation();
        const backdrop = panel.parentElement;
        if (backdrop instanceof HTMLElement) {
          backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        }
      });
    }
  });
}

export function WindowSystem() {
  useEffect(() => {
    installWindowControls(document);
    const observer = new MutationObserver(() => installWindowControls(document));
    observer.observe(document.body, { childList: true, subtree: true });

    let drag: { panel: HTMLElement; pointerId: number; offsetX: number; offsetY: number } | null = null;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || isControl(event.target)) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-window-drag-handle]') : null;
      if (!target) return;
      const panel = target.closest<HTMLElement>(WINDOW_SELECTOR);
      if (!panel) return;

      const rect = panel.getBoundingClientRect();
      panel.style.position = 'fixed';
      panel.style.left = rect.left + 'px';
      panel.style.top = rect.top + 'px';
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      panel.style.width = rect.width + 'px';
      panel.style.maxWidth = 'calc(100vw - 16px)';
      panel.style.maxHeight = 'calc(100dvh - 16px)';
      panel.style.margin = '0';
      panel.style.transform = 'none';
      panel.style.zIndex = '240';
      panel.style.transition = 'none';
      drag = { panel, pointerId: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
      target.style.cursor = 'grabbing';
      event.preventDefault();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const maxLeft = Math.max(8, window.innerWidth - drag.panel.offsetWidth - 8);
      const maxTop = Math.max(8, window.innerHeight - drag.panel.offsetHeight - 8);
      const left = Math.min(maxLeft, Math.max(8, event.clientX - drag.offsetX));
      const top = Math.min(maxTop, Math.max(8, event.clientY - drag.offsetY));
      drag.panel.style.left = left + 'px';
      drag.panel.style.top = top + 'px';
    };

    const finishDrag = (event?: PointerEvent) => {
      if (!drag || (event && event.pointerId !== drag.pointerId)) return;
      const handle = drag.panel.querySelector<HTMLElement>('[data-window-drag-handle]');
      if (handle) handle.style.cursor = 'grab';
      drag = null;
    };

    const onBlur = () => finishDrag();

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerup', finishDrag, true);
    document.addEventListener('pointercancel', finishDrag, true);
    window.addEventListener('blur', onBlur);

    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerup', finishDrag, true);
      document.removeEventListener('pointercancel', finishDrag, true);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return null;
}
