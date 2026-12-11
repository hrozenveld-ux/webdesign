/* ============================================================
 * module:    webshop/overlay
 * doel:      overlay-shell op het podium (dim, Esc, blad)
 * exports:   initOverlay, openOverlay, sluitOverlay, isOverlayOpen, overlaySoort
 * gebruikt:  scripts/kern/dom.js
 * INDEX
 *   initOverlay   [f1]
 *   openOverlay   [f2]
 *   sluitOverlay  [f3]
 * ============================================================ */

import { q } from "../scripts/kern/dom.js";

let overlay;
let blad;
let vorige;
let soort = "";

export function initOverlay() {
  // [f1]
  overlay = q("[data-overlay]");
  blad = q("[data-overlay-blad]", overlay);
  q("[data-overlay-dim]", overlay)?.addEventListener("click", sluitOverlay);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !isOverlayOpen()) return;
    e.preventDefault();
    sluitOverlay();
  });
}

export function isOverlayOpen() {
  return Boolean(overlay && overlay.classList.contains("is-open"));
}

export function overlaySoort() {
  return soort;
}

export function openOverlay(teken, { focus = true, soort: s = "" } = {}) {
  // [f2]
  if (!overlay || !blad) return;
  if (focus) vorige = document.activeElement;
  soort = s;
  if (s) overlay.dataset.soort = s;
  else delete overlay.dataset.soort;
  blad.replaceChildren();
  teken(blad);
  overlay.classList.add("is-open");
  overlay.removeAttribute("hidden");
  if (!focus) return;
  const doel = q("[data-overlay-focus]", blad) || blad;
  if (typeof doel.focus === "function") doel.focus();
}

export function sluitOverlay() {
  // [f3]
  if (!overlay) return;
  soort = "";
  delete overlay.dataset.soort;
  overlay.classList.remove("is-open");
  overlay.setAttribute("hidden", "");
  blad?.replaceChildren();
  if (vorige && typeof vorige.focus === "function") vorige.focus();
}
