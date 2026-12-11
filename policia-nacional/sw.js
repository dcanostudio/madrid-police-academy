const cacheName = 'opositor-pro-nacional-2';
const page = new URL('./index.html', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(['./index.html', './campus.js', './campus.css', './music.js', './media/patrulla.webp', './media/entrada.webp', './media/academia.webp', './manifest.webmanifest', './icon-192.png', './icon-512.png']);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => event.waitUntil(caches.delete('opositor-pro-nacional-1').then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(event.request.mode === 'navigate' ? page : event.request) || fetch(event.request);
  })());
});
