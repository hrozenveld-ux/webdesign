/* ============================================================
 * module:    webshop/product
 * doel:      product-modal (beeld, tekst, in mandje)
 * exports:   openProduct
 * gebruikt:  overlay.js, mandje.js, producten.js, kern/dom.js
 * INDEX
 *   openProduct  [f1]
 * ============================================================ */

import { maak } from "../scripts/kern/dom.js";
import { openOverlay, sluitOverlay, overlaySoort, isOverlayOpen } from "./overlay.js";
import { voegToe } from "./mandje.js";
import { euro, productById } from "./producten.js";

let openId = null;

export function openProduct(id) {
  // [f1]
  const p = productById(id);
  if (!p) return;
  if (overlaySoort() === "product" && isOverlayOpen() && openId === id) return;
  openId = id;
  openOverlay((blad) => tekenProduct(blad, p), { soort: "product" });
}

function tekenProduct(blad, p) {
  const beelden = p.beelden?.length ? p.beelden : p.beeld ? [p.beeld] : [];
  const foto = beelden[0] ? maak("img", { class: "product__foto", src: beelden[0], alt: p.naam }) : maak("div");
  const beeld = maak("div", { class: "product__beeld" }, foto);

  if (beelden.length > 1) {
    const minis = maak("div", { class: "product__minis" });
    beelden.forEach((src, i) => {
      const knop = maak(
        "button",
        { type: "button", class: "product__mini" + (i === 0 ? " is-actief" : ""), "aria-label": `Foto ${i + 1}` },
        maak("img", { src, alt: "" })
      );
      knop.addEventListener("click", () => {
        foto.src = src;
        for (const k of minis.children) k.classList.toggle("is-actief", k === knop);
      });
      minis.append(knop);
    });
    beeld.append(minis);
  }

  const sluit = maak("button", {
    type: "button",
    class: "product__sluit",
    "aria-label": "Sluiten",
    "data-overlay-focus": ""
  });
  sluit.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round"/></svg>';
  sluit.addEventListener("click", sluitOverlay);
  // role="status": "In mandje" wordt voorgelezen (WCAG 4.1.3).
  const melding = maak("p", { class: "product__melding", role: "status" });
  const inMandje = maak("button", { type: "button", class: "product__mandje", "data-knop": "op-licht" }, "In mandje");
  inMandje.addEventListener("click", () => {
    voegToe(p.id);
    melding.textContent = `${p.naam} ligt in je mandje`;
  });

  const tekst = maak("div", { class: "product__tekst" });
  tekst.append(maak("div", { class: "overlay__kop" }, maak("h2", { id: "product-titel" }, p.naam)));
  if (p.regel) tekst.append(maak("p", { class: "product__regel" }, p.regel));
  tekst.append(maak("p", { class: "product__prijs" }, euro(p.prijsCent)));
  if (p.infoTekst) tekst.append(maak("pre", { class: "product__info" }, p.infoTekst));
  tekst.append(melding);

  const product = maak("div", { class: "product" }, beeld, tekst);
  product.append(sluit, inMandje);

  blad.setAttribute("role", "dialog");
  blad.setAttribute("aria-modal", "true");
  blad.setAttribute("aria-labelledby", "product-titel");
  blad.append(product);
}
