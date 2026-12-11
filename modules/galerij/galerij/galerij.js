/* ============================================================
 * module:    galerij/galerij
 * doel:      publieke galerijpagina: tegelwand + detail
 * exports:   —
 * gebruikt:  items.js, overlay.js, scripts/gallery, spiegel
 * ============================================================ */

import { q } from "../scripts/kern/dom.js";
import { initSpiegel } from "../scripts/spiegel.js";
import { initGallery } from "../scripts/gallery/gallery.js";
import { haalItems, itemsNaarTegels } from "./items.js";
import { initGalerijOverlay, openGalerijItem } from "./overlay.js";

async function start() {
  initGalerijOverlay();
  initSpiegel();
  const bak = q("[data-module=galerij]");
  const kopTitel = q("[data-galerij-titel]");
  try {
    const data = await haalItems();
    if (kopTitel) kopTitel.textContent = data.titel;
    if (bak) {
      if (data.hoogte) bak.dataset.hoogte = data.hoogte;
      if (data.info) bak.dataset.info = data.info;
      const tegels = itemsNaarTegels(data);
      initGallery(bak, {
        tegels,
        onOpen: (tegel) => openGalerijItem(tegel),
      });
    }
  } catch {
    if (bak) initGallery(bak, { tegels: [] });
  }
}

start();