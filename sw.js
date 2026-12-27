// Cabina: guarda la app para abrir rápido. Los datos de vuelos y clima nunca se guardan aquí.
const V = 49;
const CACHE = 'cabina-v' + V;
// la foto de satélite, el relieve y los edificios de Vuela pesan y casi no cambian: tienen su propia copia
const DATOS = 'vuela-datos-1', TOPE = 700;
const SHELL = ['./', 'index.html', 'style.css?v=49', 'data.js?v=49', 'school.js?v=49', 'aeropuertos.js?v=49', 'mundo.js?v=49', 'siluetas.js?v=49', 'nucleo.js?v=49', 'queja.js?v=49', 'queja.css?v=49', 'tele.js?v=49', 'app.js?v=49', 'atis.js?v=49', 'hangar.js?v=49', 'geocielo.js?v=49', 'vista.js?v=49', 'plan.js?v=49', 'practica.js?v=49', 'oido.js?v=49', 'hoy.js?v=49', 'escuela.js?v=49', 'panel.js?v=49', 'tablero.js?v=49', 'cielo.js?v=49', 'espacios.json',
  'fonts/Inter-400.woff2', 'fonts/Inter-600.woff2', 'fonts/JBM-Regular.woff2', 'fonts/JBM-Medium.woff2', 'fonts/JBM-Bold.woff2', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== DATOS && (k.startsWith('cabina-') || k.startsWith('vuela-datos')) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.json')) return;
  if (/\/vuela\/datos\//.test(u.pathname)) {
    e.respondWith(caches.open(DATOS).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); c.put(e.request, k).then(() => c.keys()).then((L) => { if (L.length > TOPE) return Promise.all(L.filter((q) => /\/datos\/[snme]\//.test(q.url)).slice(0, 80).map((q) => c.delete(q))); }).catch(() => {}); } return r; }))));
    return;
  }
  // Vuela es otra página: abre sin internet después de la primera vez, sin pisar la copia de Cabina
  if (/\/vuela\//.test(u.pathname) && (e.request.mode === 'navigate' || !/\/(datos|lib\d*)\//.test(u.pathname))) {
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
