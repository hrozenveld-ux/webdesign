/* ============================================================
 * module:    tekst-effect
 * doel:      SVG-teksteffecten (glas/svg, kristal) passend maken:
 *            - meerregelige tekst (\n in de bron) als <tspan>'s
 *            - viewBox en hoogte uit de echte tekstmaat (getBBox), zodat lange
 *              vertalingen nooit worden afgesneden
 *            - nieuwe tekst in álle lagen zetten (i18n), hoofdletter-variant per laag
 * gebruikt:  site (via i18n-apply.js) én illustrator-voorbeeld
 * exports:   initTekstEffecten, pasSvgTekstAan, zetTekstInLagen, zetSvgTekst
 * ============================================================ */

const SVG_SEL = "svg.fontlab-crystal__svg, svg.fontlab-glyph__svg, svg.menu-glas__svg";
const SVG_NS = "http://www.w3.org/2000/svg";
/** Gelijk aan SVG_REGEL_HOOGTE in cat-glyphs.js (em). */
const REGEL_HOOGTE = 1.2;

/** @param {string} t @returns {string[]} */
function regels(t) {
  return String(t ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean);
}

const norm = (/** @type {string} */ t) => regels(t).join("\n");
const rond = (/** @type {number} */ n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/* ---------- tekst in lagen ---------------------------------------- */

/** @param {Element} textEl */
function svgTekstVan(textEl) {
  const ts = textEl.querySelectorAll("tspan");
  if (ts.length) return [...ts].map((t) => (t.textContent ?? "").trim()).join("\n");
  return [...textEl.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.nodeValue ?? "")
    .join("");
}

/**
 * Inhoud van één SVG-<text> vervangen; animatie-kinderen (<animate>, <set>) blijven staan.
 * @param {Element} textEl @param {string} tekst
 */
export function zetSvgTekst(textEl, tekst) {
  const doc = textEl.ownerDocument;
  const x = textEl.getAttribute("x") ?? "0";
  for (const n of [...textEl.childNodes]) {
    if (n.nodeType === Node.TEXT_NODE || n.nodeName.toLowerCase() === "tspan") n.remove();
  }
  const r = regels(tekst);
  if (r.length <= 1) {
    textEl.append(doc.createTextNode(r[0] ?? ""));
    return;
  }
  r.forEach((regel, i) => {
    const ts = doc.createElementNS(SVG_NS, "tspan");
    ts.setAttribute("x", x);
    ts.setAttribute("dy", i ? `${REGEL_HOOGTE}em` : "0");
    ts.textContent = regel;
    textEl.append(ts);
  });
}

/**
 * Nieuwe tekst in alle lagen van een element (HTML-lagen én SVG-<text>).
 * Per laag wordt de schrijfwijze van de oude tekst gevolgd (gewoon / HOOFDLETTERS / kleine letters).
 * @param {Element} el @param {string} oud @param {string} nieuw
 */
export function zetTekstInLagen(el, oud, nieuw) {
  if (oud === nieuw) return;
  const varianten = (/** @type {string} */ o, /** @type {string} */ n) =>
    new Map([
      [o, n],
      [o.toLocaleUpperCase(), n.toLocaleUpperCase()],
      [o.toLocaleLowerCase(), n.toLocaleLowerCase()],
    ]);

  // SVG: hele <text> vervangen (regels → <tspan>'s)
  const svgParen = varianten(norm(oud), nieuw);
  for (const t of el.querySelectorAll("text")) {
    const v = norm(svgTekstVan(t));
    if (svgParen.has(v)) zetSvgTekst(t, /** @type {string} */ (svgParen.get(v)));
  }

  // HTML-lagen: tekstknopen buiten <svg>
  const paren = varianten(oud.trim(), nieuw);
  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  /** @type {Text[]} */
  const nodes = [];
  while (walker.nextNode()) nodes.push(/** @type {Text} */ (walker.currentNode));
  for (const t of nodes) {
    if (t.parentElement?.closest("svg")) continue;
    const v = t.nodeValue ?? "";
    const kern = v.trim();
    if (!kern || !paren.has(kern)) continue;
    t.nodeValue = v.slice(0, v.length - v.trimStart().length) + paren.get(kern) + v.slice(v.trimEnd().length);
  }
  for (const a of el.querySelectorAll("[aria-label], [data-label], [title]")) {
    for (const naam of ["aria-label", "data-label", "title"]) {
      const w = a.getAttribute(naam);
      if (w != null && paren.has(w.trim())) a.setAttribute(naam, paren.get(w.trim()) ?? w);
    }
  }
  pasSvgTekstAan(el);
}

/* ---------- maat ----------------------------------------------------- */

/** @param {SVGSVGElement} svg */
function pasEenAan(svg) {
  /** @type {DOMRect | null} */
  let bb = null;
  try {
    bb = svg.getBBox();
  } catch {
    return; // niet gerenderd (verborgen / <template>)
  }
  if (!bb || bb.width <= 0 || bb.height <= 0) return;
  const pad = Math.max(bb.height * 0.08, 2);
  const w = bb.width + 2 * pad;
  const h = bb.height + 2 * pad;
  const vb = `${rond(bb.x - pad)} ${rond(bb.y - pad)} ${rond(w)} ${rond(h)}`;
  if (svg.getAttribute("viewBox") !== vb) svg.setAttribute("viewBox", vb);
  // Schaal vast aan de rol: 1 eenheid tekstgrootte in de viewBox = 1em van de rol
  // (calc(var(--fh) * k) uit dataroles.css). Hoogte in em, breedte volgt de viewBox;
  // een max-width in de css mag een te lange regel verkleinen, nooit afsnijden.
  const tekst = svg.querySelector("text");
  const fs = tekst ? parseFloat(getComputedStyle(tekst).fontSize) : 0;
  if (fs > 0) {
    svg.style.height = `${rond(h / fs, 3)}em`;
    svg.style.width = "auto";
  }
}

/** @param {ParentNode} [root] */
export function pasSvgTekstAan(root = document) {
  const lijst = root instanceof Element && root.matches(SVG_SEL) ? [root] : [...root.querySelectorAll(SVG_SEL)];
  for (const svg of lijst) pasEenAan(/** @type {SVGSVGElement} */ (svg));
}

/* ---------- opstart -------------------------------------------------- */

/** @type {ResizeObserver | null} */
let waarnemer = null;

/**
 * Eenmalig per document: nu, na het laden van de lettertypen en bij elke maatwijziging
 * (venster, zichtbaar worden van een paneel) opnieuw passend maken.
 * @param {Document} [doc]
 */
export function initTekstEffecten(doc = document) {
  const alle = () => pasSvgTekstAan(doc);
  alle();
  requestAnimationFrame(alle);
  doc.fonts?.ready?.then(alle);
  if (typeof ResizeObserver === "undefined") return;
  waarnemer ??= new ResizeObserver((items) => {
    for (const it of items) pasSvgTekstAan(it.target);
  });
  for (const svg of doc.querySelectorAll(SVG_SEL)) {
    const ouder = svg.parentElement;
    if (ouder) waarnemer.observe(ouder);
  }
}
