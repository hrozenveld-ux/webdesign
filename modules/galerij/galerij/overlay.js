/* ============================================================
 * module:    galerij/overlay
 * doel:      detail-overlay voor galerij-item (geen webshop)
 * exports:   initGalerijOverlay, openGalerijItem, sluitGalerijOverlay
 * gebruikt:  ../scripts/kern/dom.js
 * ============================================================ */

import { q, maak } from "../scripts/kern/dom.js";

let overlay;
let blad;
let vorige;

export function initGalerijOverlay() {
  overlay = q("[data-galerij-overlay]");
  blad = q("[data-galerij-blad]", overlay);
  q("[data-galerij-dim]", overlay)?.addEventListener("click", sluitGalerijOverlay);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !overlay?.classList.contains("is-open")) return;
    e.preventDefault();
    sluitGalerijOverlay();
  });
}

export function sluitGalerijOverlay() {
  if (!overlay) return;
  overlay.classList.remove("is-open");
  overlay.setAttribute("hidden", "");
  blad?.replaceChildren();
  vorige?.focus?.();
  vorige = null;
}

/** @param {{ id: string, naam?: string, regel?: string, beeld?: string, omschrijving?: string }} tegel */
export function openGalerijItem(tegel) {
  if (!overlay || !blad || !tegel) return;
  vorige = document.activeElement;
  const kop = maak("h2", { class: "galerij-detail__titel", id: "galerij-detail-titel" }, tegel.naam || tegel.id);
  const regel = tegel.regel ? maak("p", { class: "galerij-detail__regel" }, tegel.regel) : null;
  const body = tegel.omschrijving
    ? maak("div", { class: "galerij-detail__tekst" }, tegel.omschrijving)
  : null;
  const media = tegel.beeld
    ? maak("img", { class: "galerij-detail__beeld", src: tegel.beeld, alt: "" })
    : null;
  const knop = maak(
    "button",
    { type: "button", class: "galerij-detail__sluit", "data-overlay-focus": "" },
    "Sluiten"
  );
  knop.addEventListener("click", sluitGalerijOverlay);
  const binnen = maak(
    "div",
    {
      class: "galerij-detail",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "galerij-detail-titel",
    },
    ...(media ? [media] : []),
    kop,
    ...(regel ? [regel] : []),
    ...(body ? [body] : []),
    knop
  );
  blad.replaceChildren(binnen);
  overlay.classList.add("is-open");
  overlay.removeAttribute("hidden");
  knop.focus();
}