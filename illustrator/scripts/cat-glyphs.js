/* ============================================================
 * module:    cat-glyphs
 * doel:      gedeelde .menu-glas / fontlab-glyph laag-markup
 * exports:   catGlyphInnerHtml
 * ============================================================ */

import { catEffectPhaseStyle, catSparklePathD, catSparkleSpec } from "./cat-effect-phase.js?v=24";

export function escTextForHtml(text) {
  return String(text).replace(/</g, "").replace(/&/g, "&amp;");
}

/** Regelafstand van meerregelige SVG-tekst (em). */
export const SVG_REGEL_HOOGTE = 1.2;

/** @param {string} text @returns {string[]} niet-lege regels (\n in de bron = nieuwe regel) */
export function tekstRegels(text) {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean);
}

/**
 * Inhoud voor een SVG-<text>: één regel = platte tekst, meer regels = <tspan>'s
 * (SVG breekt zelf niet af). x = de x van de <text>.
 * @param {string} text @param {string|number} [x]
 */
export function svgRegels(text, x = 0) {
  const regels = tekstRegels(text);
  if (regels.length <= 1) return escTextForHtml(regels[0] ?? "");
  return regels
    .map((r, i) => `<tspan x="${x}" dy="${i ? `${SVG_REGEL_HOOGTE}em` : "0"}">${escTextForHtml(r)}</tspan>`)
    .join("");
}

/** @param {string} text */
export function catGlyphInnerHtml(text) {
  const t = escTextForHtml(text);
  return `<span class="fontlab-glyph__vlak">${t}</span>
    <span class="fontlab-glyph__rand" aria-hidden="true">${t}</span>
    <span class="fontlab-glyph__mist" aria-hidden="true">${t}</span>
    <span class="fontlab-glyph__shimmer" aria-hidden="true">${t}</span>
    <span class="fontlab-glyph__glint" aria-hidden="true">${t}</span>`;
}

/** Productie: zelfde lagen, klassen menu-glas__* */
export function catMenuGlasInnerHtml(text) {
  const t = escTextForHtml(text);
  return `<span class="menu-glas__vlak">${t}</span>
    <span class="menu-glas__rand" aria-hidden="true">${t}</span>
    <span class="menu-glas__mist" aria-hidden="true">${t}</span>
    <span class="menu-glas__shimmer" aria-hidden="true">${t}</span>
    <span class="menu-glas__glint" aria-hidden="true">${t}</span>`;
}

/**
 * Kristal SVG — alle lagen zijn &lt;text&gt;, styling via cat-svg.css + --lab-* (geen JS-paint).
 * @param {string} text
 * @param {{ uppercase?: boolean }} [opts]
 */
export function catMenuGlasSvgInnerHtml(text, opts = {}) {
  const plain =
    opts.uppercase !== false ? String(text).toUpperCase() : String(text);
  const shown = svgRegels(plain, 0);
  const tag = escTextForHtml(text);
  const spark = catSparkleSpec(plain, opts.index ?? 0);
  return `<svg class="menu-glas__svg cat-svg--motion" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" data-label="${tag}">
  <g class="menu-glas__svg-root" fill="none" dominant-baseline="alphabetic">
    <g class="menu-glas__svg-tube" filter="url(#cat-svg-glass)">
      <text class="menu-glas__svg-far" x="0" y="1em">${shown}</text>
      <text class="menu-glas__svg-near" x="0" y="1em">${shown}</text>
      <text class="menu-glas__svg-ridge" x="0" y="1em">${shown}</text>
    </g>
    <text class="menu-glas__svg-sheen" x="0" y="1em">${shown}</text>
    <g class="menu-glas__svg-flare">
      <g class="menu-glas__svg-flare-spin" transform="rotate(${spark.rot.toFixed(1)}) scale(${spark.scale.toFixed(3)})">
        <circle class="menu-glas__svg-flare-core" r="${spark.core.toFixed(2)}" />
        <path class="menu-glas__svg-flare-rays" d="${catSparklePathD(spark)}" />
      </g>
    </g>
  </g>
</svg>`;
}

/** @param {string} label @param {number} i @param {string} href @param {number} [count] @param {{ render?: 'css' | 'svg'; uppercase?: boolean }} [opts] */
export function catMenuGlasLinkHtml(label, i, href, count = 4, opts = {}) {
  const render = opts.render ?? "css";
  const phases = catEffectPhaseStyle(label, i, Math.max(1, count));
  const aria = escTextForHtml(label);
  if (render === "svg") {
    const inner = catMenuGlasSvgInnerHtml(label, { ...opts, index: i });
    return `<li>
  <a href="${href}" class="rijz rijz--glas" style="--i: ${i}" aria-label="${aria}">
    <span class="menu-glas menu-glas--svg" style="${phases}">${inner}</span>
  </a>
</li>`;
  }
  const inner = catMenuGlasInnerHtml(label);
  return `<li>
  <a href="${href}" class="rijz rijz--glas" style="--i: ${i}">
    <span class="menu-glas" style="${phases}">${inner}</span>
  </a>
</li>`;
}

/** Zet sparkles op de glyph-rand (getExtentOfChar), niet ernaast in em-gok. */
export function catPlaceSvgFlares(root = document) {
  const run = () => {
    const scope = root.querySelectorAll ? root : document;
    scope.querySelectorAll(".menu-glas__svg, .fontlab-glyph__svg").forEach((svg) => {
      const text =
        svg.querySelector(".menu-glas__svg-near, .fontlab-glyph__svg-near") ||
        svg.querySelector("text");
      const flare = svg.querySelector(".menu-glas__svg-flare, .fontlab-glyph__svg-flare");
      if (!text || !flare || typeof text.getNumberOfChars !== "function") return;
      const n = text.getNumberOfChars();
      if (n < 1) return;
      const label = svg.dataset?.label || text.textContent || "";
      const wrap = svg.closest(".menu-glas, .fontlab-glyph");
      const idx = Number(wrap?.closest("a")?.style?.getPropertyValue("--i") || 0);
      const spark = catSparkleSpec(label.toUpperCase(), idx);
      const i = Math.min(n - 1, Math.floor((spark.along * 0.9 + spark.rot / 360) * n) % n);
      let box;
      try {
        box = text.getExtentOfChar(i);
      } catch {
        return;
      }
      if (!box.width || !box.height) return;
      const x = box.x + spark.along * box.width;
      const inset = Math.max(1.4, box.height * 0.09);
      const y = spark.bottom ? box.y + box.height - inset : box.y + inset;
      flare.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    });
  };
  run();
  requestAnimationFrame(run);
  document.fonts?.ready?.then(run);
}