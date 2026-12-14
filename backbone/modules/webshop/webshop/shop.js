/* ============================================================
 * module:    webshop/shop
 * doel:      winkelpagina: categorieën, gallery, modal, mandje
 * exports:   —
 * gebruikt:  kern/dom.js, webshop.js, product.js, overlay, mandje, producten
 * INDEX
 *   start  [f1]
 * ============================================================ */

import { q, maak } from "../scripts/kern/dom.js";
import { initSpiegel } from "../scripts/spiegel.js";
import { laadWebshop } from "./webshop.js";
import { WINKEL, haalCatalogus } from "./producten.js";
import { initOverlay } from "./overlay.js";
import { initMandje, toonTerug } from "./mandje.js";
import { openProduct } from "./product.js";

const bak = q("[data-module=webshop]");
const nav = q("[data-shop-cats]");
let cat = "alles";

function tekenCats() {
  if (!nav) return;
  nav.replaceChildren();
  for (const c of WINKEL.categorieen ?? []) {
    const knop = maak("button", { type: "button", class: "shop-cat" + (c.id === cat ? " is-actief" : "") }, c.naam);
    knop.addEventListener("click", () => toonCat(c.id));
    nav.append(knop);
  }
}

function toonCat(id) {
  cat = id;
  tekenCats();
  if (!bak) return;
  laadWebshop(bak, {
    categorie: cat === "alles" ? null : cat,
    onOpen: (tegel) => {
      if (tegel.soort === "partner") {
        if (tegel.url) window.open(tegel.url, "_blank", "noopener,noreferrer");
        return;
      }
      openProduct(tegel.id);
    }
  });
}

async function start() {
  // [f1]
  initOverlay();
  initSpiegel();
  try {
    await haalCatalogus();
  } catch {
    WINKEL.producten = [];
  }
  initMandje();
  toonCat("alles");
  const params = new URLSearchParams(location.search);
  const bestelling = params.get("bestelling");
  if (params.get("betaling") === "terug" && bestelling) toonTerug(bestelling);
}

start();
