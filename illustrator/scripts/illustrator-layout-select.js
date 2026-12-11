/* ============================================================
 * module:    illustrator-layout-select
 * doel:      alleen #sjabloon vullen + gekozen id melden aan de picker
 *            (paneel-wissel doet illustrator-right-pane.js)
 * exports:   initLayoutSelect, getGekozenSjabloonId
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";
import { vulSjabloonSelect } from "./illustrator-sjablonen.js";

/** Actuele waarde van #sjabloon — onafhankelijk van listener-volgorde. */
export function getGekozenSjabloonId() {
  return String(/** @type {HTMLSelectElement | null} */ (shellEl("sjabloon"))?.value ?? "").trim();
}

/**
 * @param {{
 *   onSjabloonId?: (id: string) => void,
 *   pasSelectBreedte?: (sel: HTMLSelectElement) => void,
 * }} [opts]
 */
export function initLayoutSelect(opts = {}) {
  const onSjabloonId = typeof opts.onSjabloonId === "function" ? opts.onSjabloonId : () => {};
  const pasBreedte = typeof opts.pasSelectBreedte === "function" ? opts.pasSelectBreedte : () => {};

  const sel = /** @type {HTMLSelectElement | null} */ (shellEl("sjabloon"));
  if (!sel) {
    console.warn("illustrator-layout-select: #sjabloon ontbreekt");
    return { getSjabloonId: () => "" };
  }

  vulSjabloonSelect(sel);
  sel.value = "";
  pasBreedte(sel);

  sel.addEventListener("change", () => {
    pasBreedte(sel);
    onSjabloonId(getGekozenSjabloonId());
  });

  return { getSjabloonId: getGekozenSjabloonId };
}
