/* ============================================================
 * module:    pwa
 * doel:      service worker registreren (installeerbare site)
 * exports:   initPwa
 * gebruikt:  sw.js in sitewortel
 * INDEX
 *   initPwa  [f1]
 * ============================================================ */

/** @see PWA.md — alleen op https of localhost */
export function initPwa() {
  if (!("serviceWorker" in navigator)) return;
  const lokaal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (location.protocol !== "https:" && !lokaal) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
  });
}