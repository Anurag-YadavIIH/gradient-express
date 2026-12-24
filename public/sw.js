// Keeps the last visited version so that the game also opens without a connection.
const CACHE = 'gradient-express-1'

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/icon.svg', '/manifest.webmanifest'])).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())))

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  const keep = (r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)) } return r }
  // Hashed files never change, so the cache comes first. Everything else asks the network first.
  if (url.pathname.startsWith('/assets/')) e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(keep)))
  else e.respondWith(fetch(e.request).then(keep).catch(() => caches.match(e.request).then((hit) => hit || caches.match('/'))))
})
