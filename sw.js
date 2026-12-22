// Cabina: guarda la app para abrir rápido. Los datos de vuelos y clima nunca se guardan aquí.
const V = 16.2;
const CACHE = 'cabina-v' + V;
const SHELL = ['./', 'index.html', 'style.css?v=16.2', 'data.js?v=16.2', 'school.js?v=16.2', 'aeropuertos.js?v=16.2', 'mundo.js?v=16.2', 'siluetas.js?v=16.2', 'nucleo.js?v=16.2', 'app.js?v=16.2', 'atis.js?v=16.2', 'hangar.js?v=16.2', 'geocielo.js?v=16.2', 'vista.js?v=16.2', 'practica.js?v=16.2', 'escuela.js?v=16.2', 'panel.js?v=16.2', 'tablero.js?v=16.2', 'cielo.js?v=16.2', 'espacios.json',
  'fonts/Inter-400.woff2', 'fonts/Inter-600.woff2', 'fonts/JBM-Regular.woff2', 'fonts/JBM-Medium.woff2', 'fonts/JBM-Bold.woff2', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cabina-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.json')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put('index.html', c)); return r; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => cs.length ? cs[0].focus() : self.clients.openWindow('./#radar')));
});
