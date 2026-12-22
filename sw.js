// Cabina: guarda la app para abrir rápido. Los datos de vuelos y clima nunca se guardan aquí.
const V = 17;
const CACHE = 'cabina-v' + V;
const SHELL = ['./', 'index.html', 'style.css?v=17', 'data.js?v=17', 'school.js?v=17', 'aeropuertos.js?v=17', 'mundo.js?v=17', 'siluetas.js?v=17', 'nucleo.js?v=17', 'app.js?v=17', 'atis.js?v=17', 'hangar.js?v=17', 'geocielo.js?v=17', 'vista.js?v=17', 'practica.js?v=17', 'escuela.js?v=17', 'panel.js?v=17', 'tablero.js?v=17', 'cielo.js?v=17', 'espacios.json',
  'fonts/Inter-400.woff2', 'fonts/Inter-600.woff2', 'fonts/JBM-Regular.woff2', 'fonts/JBM-Medium.woff2', 'fonts/JBM-Bold.woff2', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cabina-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.json')) return;
  // Vuela es otra página: abre sin internet después de la primera vez, sin pisar la copia de Cabina
  if (/\/vuela\//.test(u.pathname) && (e.request.mode === 'navigate' || !/\/(datos|lib)\//.test(u.pathname))) {
    const k = e.request.mode === 'navigate' ? 'vuela/index.html' : e.request;
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(k, c)); } return r; }).catch(() => caches.match(k)));
    return;
  }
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
