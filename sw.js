// Hors ligne : réseau d'abord (pour recevoir les mises à jour), cache en secours.
const CACHE = 'point-dencre-6';
const FILES = ['./', 'css/style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'assets/people.json', 'assets/people.bin', 'fonts/pirata-one.woff2',
  ...['device', 'main', 'world', 'people', 'clients', 'tattoo', 'designs', 'state', 'ui', 'audio', 'kit', 'items', 'icons', 'textures', 'post', 'goth', 'city', 'flash', 'flash-parts', 'flash-book', 'flash-work', 'piercing'].map(f => `js/${f}.js`),
  ...['three.module', 'three.core', 'RoomEnvironment', 'RoundedBoxGeometry'].map(f => `vendor/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('point-dencre-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
