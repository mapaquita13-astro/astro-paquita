/* Astro Paquita — service worker.
   - Notifications du jour.
   - Cache UNIQUEMENT pour les fichiers dont l'adresse change à chaque modification :
     assets/app/*?v=<empreinte> (empreinte recalculée par tools/versionner.py) et les
     images assets/v121img/ (noms uniques). Tout le reste passe par le réseau. */
const VERSION = 'astro-paquita-20261205b';
const CACHE_FIXE = 'ap-fixe-v1';
function cachable(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith('/assets/app/') && /^[0-9a-f]{10}$/.test(url.searchParams.get('v') || '')) return true;
  if (url.pathname.startsWith('/assets/v121img/')) return true;
  return false;
}
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url; try { url = new URL(req.url); } catch (e) { return; }
  if (!cachable(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_FIXE);
    const trouve = await cache.match(req);
    if (trouve) return trouve;
    const rep = await fetch(req);
    if (rep && rep.ok && rep.type === 'basic') {
      cache.put(req, rep.clone()).catch(() => {});
      // Ménage : on ne garde qu'une version de chaque fichier assets/app/.
      if (url.pathname.startsWith('/assets/app/')) {
        cache.keys().then(cles => cles.forEach(k => {
          const u = new URL(k.url);
          if (u.pathname === url.pathname && u.search !== url.search) cache.delete(k);
        })).catch(() => {});
      }
    }
    return rep;
  })());
});

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Purge des caches laissés par les anciennes versions du service worker.
    try { for (const k of await caches.keys()) if (k !== CACHE_FIXE) await caches.delete(k); } catch (e) {}
    await self.clients.claim();
  })());
});

self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  const title = d.title || '☾ Astro Paquita';
  event.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: d.tag || 'astro-paquita',
    data: { url: d.url || '/' },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of fenetres) {
      if (new URL(c.url).origin === self.location.origin && 'focus' in c) return c.focus();
    }
    return self.clients.openWindow(url);
  })());
});
