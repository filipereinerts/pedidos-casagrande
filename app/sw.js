// Uso sem internet: responde com a cópia guardada e busca a versão nova em segundo plano.
const CACHE = 'pedido-sushi-v1';
const ASSETS = [
  './', './index.html', './style.css', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './js/app.js', './js/menu.js', './js/rules.js', './js/storage.js',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys
      .filter(k => k.startsWith('pedido-sushi-') && k !== CACHE)
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const cache = caches.open(CACHE);
  const fresh = cache.then(async c => {
    const response = await fetch(request.url, { cache: 'no-cache' });
    if (response.ok) await c.put(request, response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(cache.then(async c => (await c.match(request, { ignoreSearch: true })) ?? fresh));
});
