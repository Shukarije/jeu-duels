// Garde tout le jeu sur l'appareil pour qu'il fonctionne hors ligne.
// À chaque publication : changer VERSION ici et dans js/version.js.
const VERSION = '0.1.0';
const CACHE = 'jeu-duels-' + VERSION;
const FICHIERS = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/version.js', 'js/main.js', 'js/duel.js', 'js/dame.js', 'js/figure.js', 'js/rendu.js', 'js/son.js', 'js/gestes.js',
  'polices/shippori-500.woff2', 'polices/shippori-800.woff2',
  'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith('jeu-duels-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(e.request, { ignoreSearch: true }))
    .then((r) => r || fetch(e.request)));
});
