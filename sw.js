// Offline shell for Surround. Network-first so edits are picked up while
// online, falling back to the cache when offline.

const CACHE = 'surround-v2';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './js/audio.js',
  './js/theory.js',
  './js/notation.js',
  './js/clefs.js',
  './js/mic.js',
  './js/pitch.js',
  './js/midi.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './samples/A1.mp3',
  './samples/C1.mp3',
  './samples/Ds1.mp3',
  './samples/Fs1.mp3',
  './samples/A2.mp3',
  './samples/C2.mp3',
  './samples/Ds2.mp3',
  './samples/Fs2.mp3',
  './samples/A3.mp3',
  './samples/C3.mp3',
  './samples/Ds3.mp3',
  './samples/Fs3.mp3',
  './samples/A4.mp3',
  './samples/C4.mp3',
  './samples/Ds4.mp3',
  './samples/Fs4.mp3',
  './samples/A5.mp3',
  './samples/C5.mp3',
  './samples/Ds5.mp3',
  './samples/Fs5.mp3',
  './samples/A6.mp3',
  './samples/C6.mp3',
  './samples/Ds6.mp3',
  './samples/Fs6.mp3',
  './samples/A7.mp3',
  './samples/C7.mp3',
  './samples/Ds7.mp3',
  './samples/Fs7.mp3',
  './samples/C8.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => {
        if (cached) return cached;
        if (request.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      })),
  );
});
