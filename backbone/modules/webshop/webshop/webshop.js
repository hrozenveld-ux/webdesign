/* ============================================================
 * module:    webshop/webshop
 * doel:      winkel tekenen (catalogus clientside, gallery hergebruikt)
 * exports:   laadWebshop
 * gebruikt:  scripts/gallery/gallery.js, producten.js, partners.js
 * INDEX
 *   laadWebshop  [f1]
 * ============================================================ */

import { initGallery } from "../scripts/gallery/gallery.js";
import { WINKEL, euro } from "./producten.js";
import { mengPartners, pasPartnerTitels } from "./partners.js";

export function laadWebshop(bak, { onKies, onOpen, winkel = WINKEL, categorie = null } = {}) {
  // [f1]
  if (winkel.hoogte) bak.dataset.hoogte = winkel.hoogte;
  if (winkel.info) bak.dataset.info = winkel.info;
  else delete bak.dataset.info;
  const bron = (winkel.producten ?? []).filter((p) => !categorie || p.categorie === categorie);
  const producten = bron.map((p) => ({
    id: p.id,
    soort: "product",
    naam: p.naam,
    hue: p.hue,
    beeld: p.beeld,
    prijs: p.prijsCent != null ? euro(p.prijsCent) : p.prijs,
    regel: p.regel
  }));
  const tegels = mengPartners(producten, winkel.partners);
  const gallery = initGallery(bak, { tegels, onKies, onOpen });
  pasPartnerTitels(bak);
  return { ...gallery, tegels };
}
