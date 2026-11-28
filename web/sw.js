// Flowforge service worker.
// Strategy:
//   - Static assets (css/js/icon): cache-first, refreshed in the background.
//   - Navigations (HTML): network-first, fall back to cache, then /offline.html.
//   - API + SSE: NEVER cached or intercepted — always go to the network.
// The cache name is versioned; bump CACHE_V whenever shipping new assets so old
// caches are dropped on activate.

const CACHE_V = "flowforge-v20";
// Precache only stable, unversioned URLs. Versioned assets (style.css?v=N,
// shared.js?v=N) are cached at runtime keyed by their full URL, so bumping ?v
// on a release naturally busts them — no stale CSS/JS after a deploy.
const PRECACHE = ["/offline.html", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_V).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: "reload" })))).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_V).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Only handle same-origin GETs. Never touch the API or the SSE stream.
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Navigations → network-first with offline fallback.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match(req).then((r) => r || caches.match("/offline.html")))
    );
    return;
  }

  // Static assets → cache-first, then network (and cache the result).
  const isAsset = /\.(css|js|svg|png|webmanifest|woff2?)$/i.test(url.pathname);
  if (isAsset) {
    event.respondWith(
      caches.match(req).then((cached) =>
        cached ||
        fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE_V).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        }).catch(() => cached)
      )
    );
  }
});
