import { useEffect } from 'react';

const WINDOW_SELECTOR = '.panel-window, .egypt-profile-window, .home-egypt-panel, .bunker-dialog, .city-detail-window';
let nextLayer = 180;

function isControl(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('button, a, input, textarea, select, [role="button"], [contenteditable="true"]');
}

function isCloseAction(button: HTMLButtonElement): boolean {
  const label = [
    button.getAttribute('aria-label') ?? '',
    button.getAttribute('title') ?? '',
    button.textContent ?? '',
  ].join(' ').toLocaleLowerCase('uk');
  return /(закрити|close|назад|повернути|до бункера|вихід|вийти)/i.test(label);
}

function visible(element: HTMLElement): boolean {
  const style = window.getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && rect.width > 0 && rect.height > 0;
}

function clampPanel(panel: HTMLElement) {
  const rect = panel.getBoundingClientRect();
  const margin = 8;
  const maxWidth = Math.max(280, window.innerWidth - margin * 2);
  const maxHeight = Math.max(180, window.innerHeight - margin * 2);
  panel.style.maxWidth = maxWidth + 'px';
  panel.style.maxHeight = maxHeight + 'px';
  if (panel.dataset.windowFloating !== 'true') return;
  const left = Math.min(Math.max(margin, rect.left), Math.max(margin, window.innerWidth - panel.offsetWidth - margin));
  const top = Math.min(Math.max(margin, rect.top), Math.max(margin, window.innerHeight - panel.offsetHeight - margin));
  panel.style.left = left + 'px';
  panel.style.top = top + 'px';
}

/** A nested panel is content inside its parent, not a second independent window. */
function installWindowControls(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(WINDOW_SELECTOR).forEach((panel) => {
    if (panel.dataset.windowSystemReady === 'true') return;

    const header = panel.classList.contains('bunker-dialog')
      ? panel.querySelector<HTMLElement>(':scope > .bunker-dialog-topbar')
      : panel.firstElementChild as HTMLElement | null;
    if (!header) return;

    const parentWindow = panel.parentElement?.closest<HTMLElement>(WINDOW_SELECTOR);
    if (parentWindow) {
      panel.dataset.windowSystemReady = 'true';
      panel.removeAttribute('aria-modal');
      return;
    }

    panel.dataset.windowSystemReady = 'true';
    panel.setAttribute('role', panel.getAttribute('role') || 'dialog');
    panel.setAttribute('aria-modal', 'true');

    header.dataset.windowDragHandle = 'true';
    if (!header.style.position) header.style.position = 'relative';
    header.style.cursor = 'grab';
    header.style.touchAction = 'none';

    const headerButtons = Array.from(header.querySelectorAll<HTMLButtonElement>(':scope > button'));
    const authoredCloseActions = headerButtons.filter(
      (button) => !button.classList.contains('window-system-close') && isCloseAction(button)
    );
    const generated = Array.from(header.querySelectorAll<HTMLButtonElement>(':scope > button.window-system-close'));
    generated.forEach((button, index) => {
      if (authoredCloseActions.length > 0 || index > 0) button.remove();
    });

    const hasClose = authoredCloseActions.length > 0 ||
      !!header.querySelector(':scope > button[data-window-close]');
    if (!hasClose) {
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
        if (backdrop instanceof HTMLElement) backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
    }
  });
}

export function WindowSystem() {
  useEffect(() => {
    installWindowControls(document);
    const observer = new MutationObserver(() => {
      installWindowControls(document);
      document.querySelectorAll<HTMLElement>(WINDOW_SELECTOR).forEach((panel) => {
        if (visible(panel)) clampPanel(panel);
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const getTopBackdrop = (): HTMLElement | null => {
      const backdrops = Array.from(document.querySelectorAll<HTMLElement>(
        '.fixed.inset-0:has(> .panel-window), .egypt-profile-backdrop, .bunker-dialog-backdrop'
      ));
      const active = backdrops.filter((element) => {
        const style = window.getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
      });
      return active[active.length - 1] ?? null;
    };

    const previousOverflow = document.body.style.overflow;
    const updateScrollLock = () => {
      const desired = getTopBackdrop() ? 'hidden' : previousOverflow;
      if (document.body.style.overflow !== desired) document.body.style.overflow = desired;
    };
    const scrollObserver = new MutationObserver(updateScrollLock);
    scrollObserver.observe(document.body, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'],
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const backdrop = getTopBackdrop();
      if (!backdrop) return;
      event.preventDefault();
      event.stopPropagation();
      backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    };

    let drag: { panel: HTMLElement; handle: HTMLElement; pointerId: number; offsetX: number; offsetY: number } | null = null;

    const focusPanel = (panel: HTMLElement) => {
      nextLayer = nextLayer >= 249 ? 180 : nextLayer + 1;
      panel.style.zIndex = String(nextLayer);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || isControl(event.target)) {
        const panel = event.target instanceof Element ? event.target.closest<HTMLElement>(WINDOW_SELECTOR) : null;
        if (panel) focusPanel(panel);
        return;
      }
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-window-drag-handle]') : null;
      const panel = target?.closest<HTMLElement>(WINDOW_SELECTOR);
      if (!target || !panel || window.matchMedia('(max-width: 760px)').matches) return;

      focusPanel(panel);
      const rect = panel.getBoundingClientRect();
      panel.style.position = 'fixed';
      panel.dataset.windowFloating = 'true';
      panel.style.left = rect.left + 'px';
      panel.style.top = rect.top + 'px';
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      panel.style.width = rect.width + 'px';
      panel.style.maxWidth = 'calc(100vw - 16px)';
      panel.style.maxHeight = 'calc(100dvh - 16px)';
      panel.style.margin = '0';
      panel.style.transform = 'none';
      panel.style.transition = 'none';
      drag = { panel, handle: target, pointerId: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
      target.style.cursor = 'grabbing';
      event.preventDefault();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const maxLeft = Math.max(8, window.innerWidth - drag.panel.offsetWidth - 8);
      const maxTop = Math.max(8, window.innerHeight - drag.panel.offsetHeight - 8);
      drag.panel.style.left = Math.min(maxLeft, Math.max(8, event.clientX - drag.offsetX)) + 'px';
      drag.panel.style.top = Math.min(maxTop, Math.max(8, event.clientY - drag.offsetY)) + 'px';
    };

    const finishDrag = (event?: PointerEvent) => {
      if (!drag || (event && event.pointerId !== drag.pointerId)) return;
      drag.handle.style.cursor = 'grab';
      drag = null;
    };
    const onResize = () => document.querySelectorAll<HTMLElement>(WINDOW_SELECTOR).forEach(clampPanel);
    const onBlur = () => finishDrag();

    updateScrollLock();
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerup', finishDrag, true);
    document.addEventListener('pointercancel', finishDrag, true);
    window.addEventListener('resize', onResize);
    window.addEventListener('blur', onBlur);

    return () => {
      observer.disconnect();
      scrollObserver.disconnect();
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerup', finishDrag, true);
      document.removeEventListener('pointercancel', finishDrag, true);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('blur', onBlur);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return null;
}
