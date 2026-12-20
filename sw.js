// Service worker template. At build time, `service-worker-plugin.mjs` fills in
// the version and the file list below and writes the result to `dist/sw.js`.
//
// Strategy: every file of the build is precached when the worker installs, so
// the game starts and plays offline (online matches still need a network).
// Requests are answered cache-first. A new build produces a new worker with a
// new cache; it waits until the page asks it to take over (see src/pwa.ts), so
// an update never swaps files under a match in progress.

const VERSION = '3b6003786c78'
const PRECACHE = [
  "apple-touch-icon.png",
  "assets/index-BEvpyPPG.css",
  "assets/index-Bgb6SHr7.js",
  "favicon.ico",
  "favicon.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "index.html",
  "site.webmanifest"
]

const CACHE_PREFIX = 'battle-pong-'
const CACHE_NAME = `${CACHE_PREFIX}${VERSION}`
const SCOPE = self.registration.scope

const toUrl = (path) => new URL(path, SCOPE).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // `reload` skips the HTTP cache, so a build is never stored half old.
      cache.addAll(PRECACHE.map((path) => new Request(toUrl(path), { cache: 'reload' }))),
    ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || !url.href.startsWith(SCOPE)) return

  if (request.mode === 'navigate') {
    // Any page URL (including a shared #room link) opens the cached app shell.
    event.respondWith(
      caches
        .match(toUrl('index.html'), { cacheName: CACHE_NAME })
        .then((cached) => cached || fetch(request)),
    )
    return
  }

  event.respondWith(
    caches
      .match(request, { cacheName: CACHE_NAME, ignoreSearch: true })
      .then((cached) => cached || fetch(request)),
  )
})
