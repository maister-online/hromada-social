import { useEffect } from 'react';

const WINDOW_SELECTOR = '.panel-window, .egypt-profile-window, .home-egypt-panel, .bunker-dialog, .city-detail-window';

function isCloseAction(button: HTMLButtonElement): boolean {
  const label = [
    button.getAttribute('aria-label') ?? '',
    button.getAttribute('title') ?? '',
    button.textContent ?? '',
  ].join(' ').toLocaleLowerCase('uk');
  return /(закрити|close|назад|повернути|до бункера|вихід|вийти)/i.test(label);
}

/**
 * Exactly one close action per visible top-level window.
 * Embedded panels (for example the journal inside the player profile) are
 * deliberately not given their own close button: their parent owns closing.
 */
function installWindowControls(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(WINDOW_SELECTOR).forEach((panel) => {
    if (panel.dataset.windowSystemReady === 'true') return;

    const header = panel.classList.contains('bunker-dialog')
      ? panel.querySelector<HTMLElement>(':scope > .bunker-dialog-topbar')
      : panel.firstElementChild as HTMLElement | null;
    if (!header) return;

    const parentWindow = panel.parentElement?.closest<HTMLElement>(WINDOW_SELECTOR);
    if (parentWindow) {
      // Embedded content is part of its parent's window, not another window.
      header.querySelectorAll<HTMLButtonElement>(':scope > button.window-system-close')
        .forEach((button) => button.remove());
      return;
    }

    panel.dataset.windowSystemReady = 'true';
    const headerButtons = Array.from(header.querySelectorAll<HTMLButtonElement>(':scope > button'));
    const authoredCloseActions = headerButtons.filter(
      (button) => !button.classList.contains('window-system-close') && isCloseAction(button)
    );

    // Keep at most one system-generated control, and prefer an authored close/back action.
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

    const getTopBackdrop = (): HTMLElement | null => {
      const backdrops = Array.from(document.querySelectorAll<HTMLElement>(
        '.fixed.inset-0:has(> .panel-window), .egypt-profile-backdrop, .bunker-dialog-backdrop'
      ));
      const visible = backdrops.filter((element) => {
        const style = window.getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
      });
      return visible[visible.length - 1] ?? null;
    };

    const previousOverflow = document.body.style.overflow;
    const updateScrollLock = () => {
      document.body.style.overflow = getTopBackdrop() ? 'hidden' : previousOverflow;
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

    updateScrollLock();
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      observer.disconnect();
      scrollObserver.disconnect();
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return null;
}
