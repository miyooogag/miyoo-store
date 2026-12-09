// MIYOO STORE Owner service worker — minimal, installability only.
// Dashboard owner dinamis (Supabase Auth + live data), jadi worker ini TIDAK
// cache HTML, API routes, atau auth traffic. Hanya meneruskan request dan
// opsional meng-cache beberapa aset statis publik.
const CACHE = "miyoo-owner-static-v1";
const STATIC_ASSETS = [
  "/icon-192.png",
  "/icon-512.png",
  "/icon-512-maskable.png",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isStatic =
    sameOrigin &&
    (url.pathname.startsWith("/_next/static/") ||
      STATIC_ASSETS.includes(url.pathname) ||
      url.pathname === "/manifest.webmanifest");

  if (isStatic) {
    // Cache-first untuk aset statis berversi saja.
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((cache) => cache.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Selain itu (halaman, /api/*, Supabase): network only, tanpa cache.
});
