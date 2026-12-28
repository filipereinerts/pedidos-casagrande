// Uso sem internet. A cópia guardada só é trocada inteira: cada versão tem seu cache,
// preenchido de uma vez na instalação, e passa a valer na próxima abertura do app.
// Mudou algum arquivo do app? Atualize CACHE (o `npm test` diz o valor).
const CACHE = 'pedido-sushi-2e426240';
const ASSETS = [
  './', './index.html', './style.css', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './js/app.js', './js/dom.js', './js/menu.js', './js/rules.js', './js/storage.js',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))));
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
  event.respondWith(caches.open(CACHE)
    .then(async cache => (await cache.match(request, { ignoreSearch: true })) ?? fetch(request)));
});
