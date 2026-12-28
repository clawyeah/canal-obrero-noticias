// App sin conexión: guarda la interfaz y la última lista de noticias.
const V = 'co-noticias-v1';
const BASE = ['./', 'index.html', 'manifest.webmanifest', 'logo.png', 'icon-192.png', 'fonts/alfa.woff2', 'fonts/archivo.woff2', 'fonts/oswald.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(BASE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Primero la red (para tener lo último); si no hay conexión, lo guardado.
  e.respondWith(fetch(e.request).then(r => {
    const copia = r.clone();
    const k = u.pathname.endsWith('noticias.json') ? new Request(u.origin + u.pathname) : e.request;
    caches.open(V).then(c => c.put(k, copia));
    return r;
  }).catch(() => caches.match(u.pathname.endsWith('noticias.json') ? new Request(u.origin + u.pathname) : e.request)));
});
