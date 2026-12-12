import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { OnlineGameProvider } from './online/OnlineGame';
import './index.css';
import './classic-rpg-redesign.css';

// Service workers are production-only: registering one in Vite dev mode can
// interfere with HMR and make local code changes appear stale.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const buildId = import.meta.env.VITE_BUILD_ID || 'dev';
    const serviceWorkerUrl = `${import.meta.env.BASE_URL}sw.js?v=${encodeURIComponent(buildId)}`;
    navigator.serviceWorker.register(serviceWorkerUrl, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    }).catch((error) => console.warn('Offline cache registration failed:', error));
  });
}

createRoot(document.getElementById('root')!).render(
  <OnlineGameProvider>
    <App />
  </OnlineGameProvider>
);
