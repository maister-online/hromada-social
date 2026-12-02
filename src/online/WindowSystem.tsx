import { useEffect } from 'react';

const BACKDROP_SELECTOR = [
  '.fixed.inset-0:has(> .panel-window)',
  '.egypt-profile-backdrop',
  '.bunker-dialog-backdrop',
].join(', ');

function isVisible(element: HTMLElement): boolean {
  const style = window.getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  return style.display !== 'none' && style.visibility !== 'hidden' &&
    Number(style.opacity) !== 0 && rect.width > 0 && rect.height > 0;
}

/**
 * Modal coordinator only. Window geometry is owned by the layout CSS and each
 * component; runtime dragging/injected close buttons caused overlapping and
 * unpredictable positioning on touch devices, so they are intentionally gone.
 */
export function WindowSystem() {
  useEffect(() => {
    const getOpenBackdrops = () =>
      Array.from(document.querySelectorAll<HTMLElement>(BACKDROP_SELECTOR)).filter(isVisible);

    const updateScrollLock = () => {
      document.body.style.overflow = getOpenBackdrops().length ? 'hidden' : '';
    };

    const closeTopmost = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const backdrops = getOpenBackdrops();
      const top = backdrops[backdrops.length - 1];
      if (!top) return;
      event.preventDefault();
      event.stopPropagation();
      top.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    };

    const observer = new MutationObserver(updateScrollLock);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
    document.addEventListener('keydown', closeTopmost, true);
    updateScrollLock();

    return () => {
      observer.disconnect();
      document.removeEventListener('keydown', closeTopmost, true);
      document.body.style.overflow = '';
    };
  }, []);

  return null;
}
