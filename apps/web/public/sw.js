/* UangRumah offline app-shell service worker. No third-party service required. */
const CACHE_NAME = "uangrumah-shell-v3";
const APP_SHELL = [
  "/",
  "/transaksi",
  "/anggaran",
  "/laporan",
  "/lainnya",
  "/dompet",
  "/tagihan",
  "/target",
  "/utang",
  "/anggota",
  "/pengaturan",
  "/manifest.webmanifest",
  "/icon.svg",
  "/icon-192x192.png",
  "/icon-512x512.png",
];

async function precacheAppShell() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);

  // HTML saja tidak cukup untuk membuka rute yang belum pernah dikunjungi saat
  // offline. Ambil juga chunk JS/CSS yang dirujuk setiap rute aplikasi.
  const assets = new Set();
  const pages = APP_SHELL.filter(
    (path) => !path.includes(".") && path !== "/manifest.webmanifest",
  );
  await Promise.all(
    pages.map(async (path) => {
      const response = await fetch(path, { cache: "no-store" });
      if (!response.ok) return;
      const html = await response.text();
      for (const match of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) {
        assets.add(match[1]);
      }
    }),
  );
  await cache.addAll([...assets]);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheAppShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API responses are session-bound and must always reach the server.
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match("/")),
        ),
    );
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() => caches.match(request)),
  );
});
