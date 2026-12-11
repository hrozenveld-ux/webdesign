/* ============================================================
 * module:    font-role-schaal
 * doel:      lettergrootte per data-role volgens de schaalmethodiek:
 *            op de site altijd calc(var(--fh) * k), nooit px.
 *            Intern (slider, CAT/--lab-fh) blijft de grootte in mil × --xw;
 *            omrekening via de referentie 16:9 (1 --fh = 13.5 × --xw).
 * exports:   XW_PER_FH, fhFactor, fhMilUitFactor, fontSizeFh, meetEenheden
 * ============================================================ */

/** 16:9 liggend: --xw = sw·0.001, --fh = sh·0.024 → --fh / --xw = 0.024·9 / (0.001·16) = 13.5 */
export const XW_PER_FH = 13.5;

/** mil × --xw → factor × --fh (3 decimalen). @param {number} fhMil */
export function fhFactor(fhMil) {
  return Math.round((Number(fhMil) / XW_PER_FH) * 1000) / 1000;
}

/** factor × --fh → mil × --xw. @param {number} k */
export function fhMilUitFactor(k) {
  return Math.round(Number(k) * XW_PER_FH * 100) / 100;
}

/** @param {number} fhMil */
export function fontSizeFh(fhMil) {
  return `calc(var(--fh) * ${fhFactor(fhMil)})`;
}

/**
 * 1 --xw en 1 --fh in px, gemeten binnen een container (document, of de ouder van
 * een element in een shadow root — daar kunnen de tokens anders zijn).
 * @param {Document | Element | ShadowRoot} plek
 * @returns {{ xwPx: number, fhPx: number }}
 */
export function meetEenheden(plek) {
  const doc = /** @type {Document} */ ("createElement" in plek ? plek : plek.ownerDocument);
  const host = "body" in plek ? (plek.body ?? plek.documentElement) : plek;
  const meet = doc.createElement("div");
  meet.style.cssText = "position:absolute;visibility:hidden;width:calc(var(--xw) * 1000);height:calc(var(--fh) * 100)";
  host.append(meet);
  const r = meet.getBoundingClientRect();
  meet.remove();
  return { xwPx: r.width / 1000, fhPx: r.height / 100 };
}
