import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { listenForInstallPrompt } from './services/installApp';

listenForInstallPrompt();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Appen virker uten; den åpner da bare ikke uten nett.
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
