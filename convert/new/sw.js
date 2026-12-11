/* service worker — podium PWA shell (zie PWA.md) */

const CACHE = "pwa-shell-v1";
const PRECACHE = [
  "./",
  "./index.php",
  "./index.html",
  "./manifest.webmanifest",
  "./scripts/standaard.css",
  "./scripts/app.js",
  "./scripts/spiegel.js",
  "./scripts/pwa.js",
  "./scripts/kern/dom.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() =>
        caches.match("./index.php").then((hit) => hit || caches.match("./index.html") || caches.match("./"))
      )
    );
    return;
  }

  if (url.pathname.includes("/scripts/") || url.pathname.endsWith(".webmanifest")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        const net = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => null);
        return hit || net || fetch(req);
      })
    );
  }
});