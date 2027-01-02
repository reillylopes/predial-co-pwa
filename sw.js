/* Predial App — service worker
   Estratégia: HTML sempre da rede primeiro (nunca prende versão velha),
   imagens/manifest do cache com atualização em segundo plano.
   A API (Apps Script) nunca passa por cache. */
const CACHE_NAME = 'predial-app-v13-bi-predial';
const ASSETS = [
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './logopredial-branca.png',
  './logopredial.png',
  './logor2al.png',
  './logo-r2al.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = event.request.url;
  if (event.request.method !== 'GET') return;
  if (url.includes('script.google.com') || url.includes('googleusercontent.com')) return;

  const isHTML = event.request.mode === 'navigate'
    || url.endsWith('.html') || url.endsWith('/');
  if (isHTML) {
    /* rede primeiro; cache só como reserva offline */
    event.respondWith(
      fetch(event.request)
        .then(res => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put('./index.html', clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  /* demais arquivos: cache primeiro, atualiza em segundo plano */
  event.respondWith(
    caches.match(event.request).then(cached => {
      const rede = fetch(event.request)
        .then(res => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone)).catch(() => {});
          return res;
        })
        .catch(() => cached);
      return cached || rede;
    })
  );
});
