// Service worker — IA Intelligence Platform
// Rôle : permettre l'installation (PWA) et ouvrir l'application même hors ligne.
// Les appels à l'IA (Gemini), aux flux RSS, aux proxys et aux polices Google sont
// des requêtes vers d'autres domaines : ils ne sont JAMAIS interceptés ni mis en cache.
//
// ➜ Après une mise à jour du site, incrémentez CACHE_VERSION pour forcer le rafraîchissement.
const CACHE_VERSION = 'v1';
const CACHE_NAME = `ia-veille-${CACHE_VERSION}`;

const APP_SHELL = [
  './',
  './index.html',
  './app.js',
  './style.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('ia-veille-') && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Réseau d'abord (vous avez toujours la dernière version déployée), cache en secours hors ligne.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API, proxys, polices… : on laisse passer

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
      )
  );
});
