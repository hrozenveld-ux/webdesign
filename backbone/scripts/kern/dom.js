/* ============================================================
 * module:    kern/dom
 * doel:      korte DOM-helpers
 * exports:   q, qa, maak
 * gebruikt:  —
 * INDEX
 *   q     [f1]
 *   qa    [f2]
 *   maak  [f3]
 * ============================================================ */

export function q(sel, root = document) {
  // [f1]
  return root.querySelector(sel);
}

export function qa(sel, root = document) {
  // [f2]
  return [...root.querySelectorAll(sel)];
}

export function maak(tag, attrs = {}, ...kinderen) {
  // [f3]
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  el.append(...kinderen);
  return el;
}
