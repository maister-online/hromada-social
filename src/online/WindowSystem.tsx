import { useEffect } from 'react';

/**
 * Central modal behavior:
 * - App.tsx owns the modal state and guarantees a single secondary window.
 * - Components own their close buttons and close callbacks.
 * - This component adds Escape-to-close and body scroll locking only.
 * It deliberately does not inject controls or make panels draggable: both
 * behaviors caused duplicate close buttons and windows moving off-screen.
 */
export function WindowSystem() {
  useEffect(() => {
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
    const observer = new MutationObserver(updateScrollLock);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });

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
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return null;
}
