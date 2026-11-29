/* Astro Paquita — service worker de production
   - Pages HTML : réseau d'abord (toujours la dernière version), copie en cache pour le hors-ligne.
   - Scripts, styles, images, polices : cache puis mise à jour en arrière-plan.
   - Appels API (backend) et requêtes non-GET : jamais mis en cache.
   - Changer VERSION à chaque déploiement purge les anciens caches. */
const VERSION = 'astro-paquita-prod-20261129-theme';
const CACHE = 'ap-' + VERSION;
const SHELL = [
  './',
  './index.html',
  './app-v121.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './offline.html'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(SHELL.map(u => cache.add(new Request(u, { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Backend, Stripe, IA : toujours en direct, jamais en cache.
  if (url.origin !== self.location.origin && !/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host)) return;
  if (url.pathname.startsWith('/api/')) return;

  // Pages : réseau d'abord.
  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        const cache = await caches.open(CACHE);
        cache.put(url.origin + url.pathname, fresh.clone());
        return fresh;
      } catch (e) {
        return (await caches.match(url.origin + url.pathname)) ||
               (await caches.match('./app-v121.html')) ||
               (await caches.match('./offline.html'));
      }
    })());
    return;
  }

  // Ressources : cache puis mise à jour en arrière-plan.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req);
    const network = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    self.registration.showNotification(event.data.title || 'Astro Paquita', {
      body: event.data.body || '',
      icon: event.data.icon || 'icons/icon-192.png'
    });
  }
});
