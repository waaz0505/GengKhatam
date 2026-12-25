import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyTheme, loadLang, loadTheme } from './i18n/translations';
import App from './App.tsx';
import './index.css';

// Terapkan tema, bahasa & laluan latar lebih awal untuk elakkan kelipan skrin
applyTheme(loadTheme());
document.documentElement.lang = loadLang();

const lightBgUrl = new URL('./bg/courtyard-light.webp', document.baseURI).href;
const darkBgUrl = new URL('./bg/courtyard-dark.webp', document.baseURI).href;
document.documentElement.style.setProperty('--bg-photo-light', `url("${lightBgUrl}")`);
document.documentElement.style.setProperty('--bg-photo-dark', `url("${darkBgUrl}")`);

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
