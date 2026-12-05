/* Astro Paquita — service worker des notifications.
   Il ne met rien en cache et n'intercepte aucune requête : le site se charge
   toujours depuis le réseau (les anciennes versions étaient servies en cache).
   Il sert uniquement à afficher la notification du jour et à ouvrir le site. */
const VERSION = 'astro-paquita-push-20261205';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Purge des caches laissés par les anciennes versions du service worker.
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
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
