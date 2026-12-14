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
    if (!isOverlayOpen()) return;
    if (e.key === "Escape") {
      e.preventDefault();
      sluitOverlay();
    } else if (e.key === "Tab") {
      houdFocusBinnen(e);
    }
  });
  // Focus die buiten het open venster belandt (klik, schermlezer) terug naar binnen.
  document.addEventListener("focusin", (e) => {
    if (isOverlayOpen() && blad && !blad.contains(/** @type {Node} */ (e.target))) focusEerste();
  });
}

const FOCUSBAAR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Focusval (WCAG 2.4.3 bij aria-modal): Tab en Shift+Tab blijven binnen het venster. @param {KeyboardEvent} e */
function houdFocusBinnen(e) {
  const els = [...blad.querySelectorAll(FOCUSBAAR)].filter((el) => !el.closest("[hidden]") && el.getClientRects().length);
  if (!els.length) {
    e.preventDefault();
    blad.focus();
    return;
  }
  const eerste = els[0];
  const laatste = els[els.length - 1];
  const nu = document.activeElement;
  if (e.shiftKey && (nu === eerste || !blad.contains(nu))) {
    e.preventDefault();
    laatste.focus();
  } else if (!e.shiftKey && (nu === laatste || !blad.contains(nu))) {
    e.preventDefault();
    eerste.focus();
  }
}

function focusEerste() {
  const doel = blad.querySelector("[data-overlay-focus]") || blad.querySelector(FOCUSBAAR) || blad;
  doel.focus();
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
  blad.setAttribute("tabindex", "-1");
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
