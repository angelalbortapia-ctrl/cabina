// Cabina: guarda la app para abrir rápido. Los datos de vuelos y clima nunca se guardan aquí.
const V = 78;
const CACHE = 'cabina-v' + V;
// la foto de satélite, el relieve y los edificios de Vuela pesan y casi no cambian: tienen su propia copia
const DATOS = 'vuela-datos-2', TOPE = 700;
const SHELL = ['./', 'index.html', 'style.css?v=78', 'data.js?v=78', 'school.js?v=78', 'aeropuertos.js?v=78', 'mundo.js?v=78', 'siluetas.js?v=78', 'nucleo.js?v=78', 'queja.js?v=78', 'queja.css?v=78', 'tele.js?v=78', 'app.js?v=78', 'inicio.js?v=78', 'fonts/B612-700.woff2', 'vuela/img/inicio-dia.webp', 'vuela/img/inicio-ocaso.webp', 'vuela/img/inicio-noche.webp', 'atis.js?v=78', 'hangar.js?v=78', 'geocielo.js?v=78', 'vista.js?v=78', 'plan.js?v=78', 'practica.js?v=78', 'oido.js?v=78', 'hoy.js?v=78', 'escuela.js?v=78', 'panel.js?v=78', 'tablero.js?v=78', 'cielo.js?v=78', 'espacios.json',
  'fonts/Inter-400.woff2', 'fonts/Inter-600.woff2', 'fonts/JBM-Regular.woff2', 'fonts/JBM-Medium.woff2', 'fonts/JBM-Bold.woff2', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== DATOS && (k.startsWith('cabina-') || k.startsWith('vuela-datos')) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.json')) return;
  // lo que lleva huella o número en el nombre no cambia: se guarda aparte y no se vuelve a pedir al subir de versión
  if (/\/vuela\/(modelo\/|listo\/.*-[A-Z0-9]{8}\.js$)/.test(u.pathname)) {
    const base = (x) => new URL(x).pathname.replace(/-[A-Z0-9]{8}\.js$/, '');
    e.respondWith(caches.open(DATOS).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); c.keys().then((L) => Promise.all(L.filter((q) => base(q.url) === base(e.request.url) && !/chunk$/.test(base(q.url))).map((q) => c.delete(q)))).then(() => c.put(e.request, k)).catch(() => {}); } return r; }))));
    return;
  }
  if (/\/vuela\/datos\//.test(u.pathname)) {
    e.respondWith(caches.open(DATOS).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); c.put(e.request, k).then(() => c.keys()).then((L) => { if (L.length > TOPE) return Promise.all(L.filter((q) => /\/datos\/[snme]\//.test(q.url)).slice(0, 80).map((q) => c.delete(q))); }).catch(() => {}); } return r; }))));
    return;
  }
  // Vuela es otra página: abre sin internet después de la primera vez, sin pisar la copia de Cabina
  if (/\/vuela\//.test(u.pathname) && (e.request.mode === 'navigate' || !/\/(datos|listo|img|lib\d*)\//.test(u.pathname) && !u.searchParams.has('v'))) {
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
