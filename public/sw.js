const CACHE = 'podwave-v1';
const SCOPE = self.registration.scope;
const PRECACHE = /* BUILD_ASSETS */ ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE.map(path => new URL(path, SCOPE).href)))); self.skipWaiting(); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('podwave-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if(event.request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(SCOPE) || url.pathname.startsWith('/.netlify/')) return;
  event.respondWith(fetch(event.request).then(response => { if(response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(c => c.put(event.request, copy))); } return response; }).catch(async () => (await caches.match(event.request)) || (event.request.mode === 'navigate' ? await caches.match(SCOPE) : Response.error())));
});
