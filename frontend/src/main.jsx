// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './features/store';
import App from './App';
import './index.css';

function shouldEnableMocking() {
  // Enable ONLY if explicitly requested.
  // 1) .env: VITE_USE_MSW=true
  // 2) URL:  ?msw=1  (handy for quick local testing)
  const envFlag = String(import.meta.env.VITE_USE_MSW || '').toLowerCase() === 'true';
  const urlFlag = new URLSearchParams(window.location.search).get('msw') === '1';
  const isDev = import.meta.env.MODE === 'development';

  return isDev && (envFlag || urlFlag);
}

async function enableMockingIfNeeded() {
  if (!shouldEnableMocking()) {
    console.log('[MSW] Disabled. Using REAL backend.');
    return null;
  }

  console.log('[MSW] Starting mock service worker...');
  const { worker } = await import('./mocks/browser');

  await worker.start({
    onUnhandledRequest: 'bypass',
    serviceWorker: { url: '/mockServiceWorker.js' },
  });

  console.log('[MSW] Mocking enabled.');
  return worker;
}

async function startApp() {
  console.log('[App] Starting application...');
  try {
    await enableMockingIfNeeded();
    console.log('[App] MSW check complete, rendering React app...');
  } catch (err) {
    console.error('[App] Error setting up MSW:', err);
  }

  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </React.StrictMode>
  );
}

startApp();
