// Service worker: deixa a ficha funcionar offline (rede primeiro, cache como reserva).
const CACHE = 'oblivion-v5';
const ASSETS = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/share.js', 'js/portrait.js', 'portrait.html', 'js/questionario.js', 'css/questionario.css', 'img/rg.jpg', 'img/textura_pc.jpg', 'img/textura_mobile.jpeg', 'manifest.webmanifest',
  'icons/avatar.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/optima.ttf', 'fonts/optima-bold.ttf', 'fonts/optima-unicode.ttf', 'fonts/special-elite.ttf'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
