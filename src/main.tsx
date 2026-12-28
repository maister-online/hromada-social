import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { OnlineGameProvider } from './online/OnlineGame';
import './index.css';
import './classic-rpg-redesign.css';
import './polissia-ui-overhaul.css';
import './fairytale-typography.css';

// Service workers are production-only: registering one in Vite dev mode can
// interfere with HMR and make local code changes appear stale.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  let updatePromptShown = false;
  let updateAccepted = false;
  let activeRegistration: ServiceWorkerRegistration | null = null;

  const showUpdatePrompt = (registration: ServiceWorkerRegistration) => {
    if (updatePromptShown || !navigator.serviceWorker.controller || !registration.waiting) return;
    updatePromptShown = true;

    const banner = document.createElement('div');
    banner.setAttribute('role', 'status');
    banner.style.cssText = [
      'position:fixed',
      'z-index:2147483647',
      'left:12px',
      'right:12px',
      'bottom:calc(12px + env(safe-area-inset-bottom, 0px))',
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'gap:12px',
      'padding:12px 14px',
      'border:1px solid rgba(190,148,75,.72)',
      'border-radius:8px',
      'background:linear-gradient(155deg,#30271b,#17130e 58%,#0b0907)',
      'color:#eadfc9',
      'font:18px/1.15 Arial,Helvetica,sans-serif',
      'box-shadow:0 8px 28px rgba(0,0,0,.35)',
    ].join(';');

    const message = document.createElement('span');
    message.textContent = 'Доступна нова версія гри. Локальний прогрес збережено на пристрої.';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Оновити';
    button.style.cssText = "flex:none;border:1px solid rgba(230,199,127,.8);border-radius:6px;padding:10px 14px;background:linear-gradient(180deg,#e6c77f,#98713c);color:#21180c;font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:18px;";

    button.addEventListener('click', () => {
      updateAccepted = true;
      button.disabled = true;
      button.textContent = 'Оновлення…';
      button.style.opacity = '0.7';
      registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
    });

    banner.append(message, button);
    document.body.appendChild(banner);
  };

  const checkForWaitingUpdate = () => {
    if (activeRegistration) showUpdatePrompt(activeRegistration);
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // The first installation also triggers controllerchange; reload only after
    // the player explicitly accepts an update to an already-running game.
    if (updateAccepted) {
      window.location.reload();
      return;
    }
    // The controller can become available just after registration completes.
    checkForWaitingUpdate();
  });

  window.addEventListener('load', () => {
    const buildId = import.meta.env.VITE_BUILD_ID || 'dev';
    const serviceWorkerUrl = `${import.meta.env.BASE_URL}sw.js?v=${encodeURIComponent(buildId)}`;
    navigator.serviceWorker.register(serviceWorkerUrl, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    }).then(async (registration) => {
      activeRegistration = registration;
      // Ask Chromium to protect the offline game cache from automatic storage-pressure eviction.
      // This is best-effort: browsers may deny persistence, but normal caching still works.
      try {
        if (navigator.storage?.persist) {
          const persistentStorage = await navigator.storage.persist();
          console.info('Offline game storage persistence:', persistentStorage ? 'granted' : 'not granted');
        }
      } catch (error) {
        console.warn('Offline storage persistence request failed:', error);
      }

      // Check immediately, and explicitly ask the browser to compare the worker
      // script now instead of waiting for its next scheduled update check.
      checkForWaitingUpdate();
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed') {
            // Give the browser a moment to expose the newly installed worker
            // through registration.waiting before checking for the prompt.
            window.setTimeout(checkForWaitingUpdate, 0);
          }
        });
      });

      try {
        await registration.update();
      } catch (error) {
        console.warn('Service worker update check failed:', error);
      }
      checkForWaitingUpdate();
    }).catch((error) => console.warn('Offline cache registration failed:', error));
  });

  // If the app was opened before the new worker finished installing, re-check
  // when the player returns to the game.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && activeRegistration) {
      activeRegistration.update()
        .then(checkForWaitingUpdate)
        .catch((error) => console.warn('Service worker update check failed:', error));
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <OnlineGameProvider>
    <App />
  </OnlineGameProvider>
);
