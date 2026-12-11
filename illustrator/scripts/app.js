/* ============================================================
 * module:    app
 * doel:      pagina starten: galleries
 * exports:   —
 * gebruikt:  kern/dom.js, gallery/gallery.js
 * INDEX
 *   start  [f1]
 * ============================================================ */

import { q, qa } from "./kern/dom.js";
import { initGallery, TEGELS_BEELD } from "./gallery/gallery.js";
import { initSpiegel } from "./spiegel.js";
import { initPwa } from "./pwa.js";

function toonKeuze(tegel) {
  const el = q("#gallery-keuze");
  if (el) el.textContent = tegel.naam;
}

qa("[data-gallery]").forEach((bak) => initGallery(bak, { tegels: TEGELS_BEELD, onKies: toonKeuze }));
initSpiegel();
initPwa();
