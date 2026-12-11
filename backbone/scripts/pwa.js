/* ============================================================
 * module:    pwa
 * doel:      service worker registreren (installeerbare site)
 * exports:   initPwa
 * gebruikt:  sw.js in sitewortel (ook vanaf een taal-URL zoals /en/)
 * INDEX
 *   initPwa  [f1]
 * ============================================================ */

/** @see PWA.md — alleen op https of localhost */
export function initPwa() {
  if (!("serviceWorker" in navigator)) return;
  const lokaal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (location.protocol !== "https:" && !lokaal) return;
  window.addEventListener("load", () => {
    // Vanaf de sitewortel (dit bestand staat in scripts/), niet vanaf de pagina: anders krijgt
    // /en/ een eigen service worker op /en/sw.js.
    const wortel = new URL("../", import.meta.url);
    navigator.serviceWorker.register(new URL("sw.js", wortel), { scope: wortel.pathname }).catch(() => {});
  });
}