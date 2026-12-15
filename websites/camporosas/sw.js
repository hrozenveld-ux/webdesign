/* service worker — podium PWA shell (zie PWA.md) */

const CACHE = "pwa-shell-v24";
const PRECACHE = [
  "./",
  "./index.php",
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
      .then((cache) =>
        Promise.all(PRECACHE.map((u) => cache.add(u).catch(() => null))),
      )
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
    // Netwerk eerst; elke bezochte pagina (ook /en/) bewaren voor offline, zodat je offline
    // de taal krijgt waarin je de pagina bekeek en niet altijd het Nederlands.
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const kopie = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, kopie));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            .then((hit) => hit || caches.match("./index.php"))
            .then((hit) => hit || caches.match("./index.html") || caches.match("./"))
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