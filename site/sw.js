/**
 * zeromd service worker: offline-first app shell.
 * BUMP `VERSION` whenever any precached file changes, or returning visitors keep the old copy.
 */
const VERSION = 'zeromd-v2';
const PAGE = './index.html';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/styles.css',
  './assets/js/theme-init.js',
  './assets/js/main.js',
  './assets/icons/favicon.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/js/modules/carousel.js',
  './assets/js/modules/copy.js',
  './assets/js/modules/diagrams.js',
  './assets/js/modules/faq-assistant.js',
  './assets/js/modules/header.js',
  './assets/js/modules/mobile-nav.js',
  './assets/js/modules/motion.js',
  './assets/js/modules/pwa.js',
  './assets/js/modules/scheduler.js',
  './assets/js/modules/scrollspy.js',
  './assets/js/modules/section-nav.js',
  './assets/js/modules/spotlight.js',
  './assets/js/modules/terminal.js',
  './assets/js/modules/theme.js'
];

const scoped = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(PRECACHE.map(scoped)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  // Navigations: network first so updates arrive, cached page when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(scoped(PAGE), copy));
          return response;
        })
        .catch(() => caches.match(scoped(PAGE))),
    );
    return;
  }

  // Everything else: cache first, refresh in the background.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
