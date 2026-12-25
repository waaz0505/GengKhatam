import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyTheme, loadLang, loadTheme } from './i18n/translations';
import App from './App.tsx';
import './index.css';

// Terapkan tema & bahasa lebih awal untuk elakkan kelipan skrin putih
applyTheme(loadTheme());
document.documentElement.lang = loadLang();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
