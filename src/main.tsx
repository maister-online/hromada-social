import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { OnlineGameProvider } from './online/OnlineGame';
import './index.css';
import './classic-rpg-redesign.css';
import './wild-polissya-fairytale-theme.css';
import './fairytale-ui.css';

createRoot(document.getElementById('root')!).render(
  <OnlineGameProvider>
    <App />
  </OnlineGameProvider>
);
