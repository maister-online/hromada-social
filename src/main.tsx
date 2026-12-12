import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { OnlineGameProvider } from './online/OnlineGame';
import './index.css';
import './classic-rpg-redesign.css';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch((error) => console.warn('Offline cache registration failed:', error));
  });
}

createRoot(document.getElementById('root')!).render(
  <OnlineGameProvider>
    <App />
  </OnlineGameProvider>
);
