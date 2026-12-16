import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App'

// Retire caches that previously stored private classroom files without account scope.
if ('caches' in window) void caches.keys().then(keys=>Promise.all(keys.filter(key=>/^(episode-opened-assets|own-english|teaching-stone|question-journal|appwrite-api)/.test(key)).map(key=>caches.delete(key))));
const updateSW = registerSW({
  onNeedRefresh() {
    const accepted = window.confirm(
      'A new version is available. Reload to update?'
    )
    if (accepted) {
      updateSW(true)
    }
  },
  onOfflineReady() {
    console.log('App ready for offline use')
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// The first visit can load route chunks before the new service worker takes control.
// Ask Workbox to cache those already-used immutable resources for offline reopening.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const controller = navigator.serviceWorker.controller;
    if (!controller) return;
    const takeover = performance.now();
    const cache = (entries: PerformanceEntry[]) => {
      const urls = entries.filter(entry => entry.startTime < takeover).map(entry => new URL(entry.name))
        .filter(url => url.origin === location.origin && /^\/Learningisfun\/assets\/[\w.-]+-[\w-]+\.(js|css)$/.test(url.pathname))
        .map(url => url.href);
      if (urls.length) controller.postMessage({ type: 'CACHE_URLS', payload: { urlsToCache: [...new Set(urls)] } });
    };
    cache(performance.getEntriesByType('resource'));
    // Include imports already in flight when the service worker took over.
    const observer = new PerformanceObserver(list => cache(list.getEntries()));
    observer.observe({ entryTypes: ['resource'] });
    window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
  }, { once: true });
}
