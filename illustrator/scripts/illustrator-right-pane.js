/* ============================================================
 * module:    illustrator-right-pane
 * doel:      rechterkolom — strikt één paneel zichtbaar; enige schrijver van
 *            .illustrator-pane[hidden] en de --<mode>-mode klasse op de shell.
 *            Routes staan in illustrator.html, niet hier:
 *              control  data-pane="<mode>" [data-pane-keuze="<select-id>"]
 *              paneel   class="illustrator-pane illustrator-pane--<mode>"
 *            Modus volgt alleen gebruikersinteractie (change, focus met waarde);
 *            programmatische lijst-updates wisselen nooit van paneel, behalve
 *            terug naar empty als de actieve keuzelijst geen waarde meer heeft.
 * exports:   initIllustratorRightPane, getRightPaneMode
 * events:    illustrator:right-pane { mode, bron } — bij elke (her)activering
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";

/** @typedef {{ el: HTMLElement, mode: string, keuzeVan: string }} PaneRoute */

let mode = "empty";
/** @type {PaneRoute | null} */
let bron = null;
/** @type {(mode: string) => void} */
let onModeChange = () => {};

/** @returns {string} empty | layout | tekst | font | … (zoals in de HTML gedeclareerd) */
export function getRightPaneMode() {
  return mode;
}

/** @param {PaneRoute} route */
function heeftKeuze(route) {
  const keuze = route.keuzeVan ? shellEl(route.keuzeVan) : route.el;
  return Boolean(String(/** @type {HTMLInputElement | null} */ (keuze)?.value ?? "").trim());
}

/** @param {string} next @param {PaneRoute | null} route */
function toon(next, route) {
  const vorige = mode;
  mode = next;
  bron = next === "empty" ? null : route;
  const shell = shellEl("illustrator-right");
  if (shell) {
    shell.classList.remove(`illustrator-shell__right--${vorige}-mode`);
    shell.classList.add(`illustrator-shell__right--${next}-mode`);
    for (const paneel of shell.querySelectorAll(":scope > .illustrator-pane")) {
      if (paneel instanceof HTMLElement) {
        paneel.hidden = !paneel.classList.contains(`illustrator-pane--${next}`);
      }
    }
  }
  if (next !== vorige) onModeChange(next);
  window.dispatchEvent(
    new CustomEvent("illustrator:right-pane", { detail: { mode: next, bron: route?.el.id ?? "" } }),
  );
}

/** Actieve keuzelijst leeggemaakt (bv. website gewist) → paneel leeg. */
function controleerBron() {
  if (bron && !heeftKeuze(bron)) toon("empty", null);
}

/**
 * @param {{ onModeChange?: (mode: string) => void }} [opts]
 */
export function initIllustratorRightPane(opts = {}) {
  onModeChange = typeof opts.onModeChange === "function" ? opts.onModeChange : () => {};

  for (const el of document.querySelectorAll(".podium__vulling [data-pane]")) {
    if (!(el instanceof HTMLElement)) continue;
    /** @type {PaneRoute} */
    const route = { el, mode: el.dataset.pane ?? "", keuzeVan: el.dataset.paneKeuze ?? "" };
    if (!route.mode) continue;
    el.addEventListener("change", () => {
      toon(heeftKeuze(route) ? route.mode : "empty", route);
    });
    el.addEventListener("focus", () => {
      if (heeftKeuze(route) && mode !== route.mode) toon(route.mode, route);
    });
  }

  window.addEventListener("illustrator:picker", controleerBron);
  window.addEventListener("illustrator:font-role", controleerBron);

  toon("empty", null);
}
