/* ============================================================
 * module:    cat-svg
 * doel:      CAT fase 3 — SVG <text> stroke + filters + shimmer
 * exports:   ensureCatSvgDefs, buildMenuGlasSvg, buildFontlabGlyphHtml, applyCatSvgMode, maybeApplyCatRenderMode
 * ============================================================ */

import { svgRegels } from "./cat-glyphs.js";
import {
  CAT_EFFECT,
  computeCatEffectPhase,
  computeCatSvgPhase,
  catEffectPhaseStyle,
} from "./cat-effect-phase.js";

export { computeCatSvgPhase, computeCatEffectPhase, CAT_EFFECT } from "./cat-effect-phase.js";

const FILTER_DEFS = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <filter id="cat-svg-glass" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="0.45" result="blur"/>
      <feSpecularLighting in="blur" surfaceScale="4.5" specularConstant="1.15" specularExponent="32" lighting-color="#ffffff" result="spec">
        <fePointLight x="-50" y="-90" z="140"/>
      </feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="specCut"/>
      <feOffset in="SourceAlpha" dx="-0.7" dy="0.15" result="oL"/>
      <feFlood flood-color="#8ed4ff" flood-opacity="0.28" result="fL"/>
      <feComposite in="fL" in2="oL" operator="in" result="cL"/>
      <feOffset in="SourceAlpha" dx="0.7" dy="-0.15" result="oR"/>
      <feFlood flood-color="#ffb0d0" flood-opacity="0.22" result="fR"/>
      <feComposite in="fR" in2="oR" operator="in" result="cR"/>
      <feOffset in="SourceAlpha" dx="0" dy="1.1" result="offS"/>
      <feGaussianBlur in="offS" stdDeviation="0.7" result="blurS"/>
      <feFlood flood-color="#000000" flood-opacity="0.32" result="fS"/>
      <feComposite in="fS" in2="blurS" operator="in" result="shadow"/>
      <feMerge>
        <feMergeNode in="shadow"/>
        <feMergeNode in="cL"/>
        <feMergeNode in="cR"/>
        <feMergeNode in="SourceGraphic"/>
        <feMergeNode in="specCut"/>
      </feMerge>
    </filter>
    <filter id="cat-svg-spark" x="-90%" y="-90%" width="280%" height="280%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0.55" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="cat-svg-float" x="-40%" y="-60%" width="180%" height="220%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="0.5" result="blur"/>
      <feOffset in="blur" dx="0" dy="0.6" result="off"/>
      <feFlood flood-color="#000000" flood-opacity="0.25" result="col"/>
      <feComposite in="col" in2="off" operator="in" result="shadow"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="cat-svg-lift-blur" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0.45"/>
    </filter>
    <filter id="cat-svg-spark-soft" x="-40%" y="-50%" width="180%" height="200%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0.28" result="blur"/>
      <feComponentTransfer in="blur" result="boost"><feFuncA type="linear" slope="1.15" intercept="-0.08"/></feComponentTransfer>
      <feMerge><feMergeNode in="boost"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="cat-svg-glint" x="-120%" y="-120%" width="340%" height="340%" color-interpolation-filters="sRGB">
      <feDropShadow dx="0" dy="-0.35" stdDeviation="0.22" flood-color="#ffffff" flood-opacity="0.92"/>
      <feDropShadow dx="0" dy="0.35" stdDeviation="0.22" flood-color="#ffffff" flood-opacity="0.92"/>
      <feDropShadow dx="-0.35" dy="0" stdDeviation="0.22" flood-color="#d2ebff" flood-opacity="0.88"/>
      <feDropShadow dx="0.35" dy="0" stdDeviation="0.22" flood-color="#d2ebff" flood-opacity="0.88"/>
      <feDropShadow dx="0" dy="0" stdDeviation="2.2" flood-color="#ffffff" flood-opacity="0.48" result="halo"/>
      <feMerge><feMergeNode in="halo"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="cat-svg-prisma" x="-45%" y="-45%" width="190%" height="190%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0.35" result="b"/>
      <feOffset in="b" dx="-0.6" dy="0" result="offR"/>
      <feFlood flood-color="#ff6eb4" flood-opacity="0.45" result="cR"/>
      <feComposite in="cR" in2="offR" operator="in" result="chR"/>
      <feOffset in="b" dx="0.6" dy="0" result="offB"/>
      <feFlood flood-color="#6ec8ff" flood-opacity="0.5" result="cB"/>
      <feComposite in="cB" in2="offB" operator="in" result="chB"/>
      <feMerge><feMergeNode in="chR"/><feMergeNode in="chB"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
</svg>`;

let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

function numVar(style, name, fallback) {
  const v = style.getPropertyValue(name).trim();
  if (!v) return fallback;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

function strVar(style, name, fallback = "") {
  const v = style.getPropertyValue(name).trim();
  return v || fallback;
}

function durVar(style, name, fallbackSec) {
  const v = strVar(style, name, `${fallbackSec}s`);
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallbackSec;
}

/** @param {CSSStyleDeclaration} style */
function effectCyclesFromStyle(style) {
  const sheen = durVar(style, "--cat-sheen-cycle", durVar(style, "--lab-spark-dur", 12));
  const glint = durVar(style, "--cat-glint-cycle", sheen * 1.33);
  return { sheenCycle: sheen, glintCycle: glint };
}

/** @param {string} css */
function parseRgb(css) {
  const modern = css.match(/rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)/);
  if (modern) {
    return {
      rgb: `rgb(${modern[1]} ${modern[2]} ${modern[3]})`,
      a: parseFloat(modern[4]),
    };
  }
  const hex = css.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) return { rgb: css, a: 1 };
  return { rgb: css || "rgb(255 255 255)", a: 0.85 };
}

function motionAllowed() {
  try {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
}

/** Alleen Firefox animatieert SMIL betrouwbaar; overal CSS `.cat-svg--motion`. */
export function svgSmilSupported() {
  if (typeof navigator === "undefined") return false;
  return /Firefox\//.test(navigator.userAgent);
}

function smilPhaseBegin(phase, dur) {
  if (!phase || phase <= 0) return "";
  return ` begin="${(-phase * dur).toFixed(4)}s"`;
}

/** Rustige veeg: `--lab-spark-dur` is basistyds; werkelijke cyclus langer + korte glimp */
function shimmerSweepDur(sparkDur) {
  return Math.max(11, sparkDur * 3.6);
}

function sparkAnim(dur, values, phase = 0) {
  return `<animateTransform attributeName="gradientTransform" type="translate"
    values="${values}" dur="${dur}s" repeatCount="indefinite" calcMode="spline"
    keyTimes="0;1" keySplines="0.32 0 0.68 1"${smilPhaseBegin(phase, dur)}/>`;
}

function effectGlimpseAnim(dur, phase, peak, hold = 0.84) {
  const lo = 0.02;
  const p = Math.min(0.55, peak);
  const mid = (p * 0.52).toFixed(3);
  const k1 = hold.toFixed(2);
  const k2 = Math.min(0.97, hold + 0.05).toFixed(2);
  const k3 = Math.min(0.99, hold + 0.11).toFixed(2);
  return `<animate attributeName="opacity"
    values="${lo};${lo};${p.toFixed(3)};${mid};${lo}"
    keyTimes="0;${k1};${k2};${k3};1" dur="${dur}s" repeatCount="indefinite" calcMode="spline"
    keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"${smilPhaseBegin(phase, dur)}/>`;
}

function shimmerGlimpseAnim(dur, phase, strength) {
  return effectGlimpseAnim(dur, phase, Math.min(0.38, 0.08 + strength * 0.36), 0.8);
}

function prismaFillAnim(dur, phase = 0) {
  const pDur = Math.max(18, dur * 5.2);
  return `<animateTransform attributeName="gradientTransform" type="translate"
    values="-0.04 0; 0.06 0.04; -0.03 0" dur="${pDur}s" repeatCount="indefinite" calcMode="spline"
    keyTimes="0;0.55;1" keySplines="0.42 0 0.58 1;0.42 0 0.58 1"${smilPhaseBegin(phase, pDur)}/>`;
}

/** @param {ParentNode} root — document, shadow root, of andere host */
export function ensureCatSvgDefsHost(root) {
  if (!root) return;
  const bestaand =
    root instanceof Document
      ? root.getElementById("cat-svg-defs")
      : root.querySelector?.("#cat-svg-defs");
  if (bestaand) return;
  const host = document.createElement("div");
  host.id = "cat-svg-defs";
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  host.innerHTML = FILTER_DEFS;
  if (root instanceof Document && root.body) root.body.prepend(host);
  else if (typeof root.prepend === "function") root.prepend(host);
  else root.append(host);
}

/** @param {Document} doc */
export function ensureCatSvgDefs(doc = document) {
  ensureCatSvgDefsHost(doc.body ?? doc);
}

function displayText(text, transform) {
  if (transform === "uppercase") return text.toUpperCase();
  if (transform === "lowercase") return text.toLowerCase();
  return text;
}

function effectFlags(style) {
  const spark = numVar(style, "--lab-spark-strength", 0);
  const prism = numVar(style, "--lab-prism-strength", 0);
  const glint = numVar(style, "--lab-glint-strength", 0);
  return {
    shimmer: spark > 0.04,
    prisma: prism > 0.06 || glint > 0.06 || numVar(style, "--lab-bloom-strength", 0) > 0.06,
    glint: glint > 0.06,
    spark,
    prism,
    glint,
  };
}

/**
 * @param {string} text
 * @param {CSSStyleDeclaration} style
 * @param {{ prisma?: boolean, shimmer?: boolean, motion?: boolean, phase?: number, svgClass?: string, layerPrefix?: string }} [opts]
 */
export function buildMenuGlasSvg(text, style, opts = {}) {
  const svgClass = opts.svgClass ?? "menu-glas__svg";
  const lp = opts.layerPrefix ?? "menu-glas__svg";
  const family = strVar(style, "--lab-font-family", "system-ui, sans-serif");
  const weight = strVar(style, "--lab-font-weight", "400");
  const spacing = strVar(style, "--lab-letter-spacing", "0.04em");
  const transform = strVar(style, "--lab-text-transform", "uppercase");
  const edgeStroke = strVar(style, "--lab-edge-stroke", "rgb(255 255 255 / 0.85)");
  const mistStroke = strVar(style, "--lab-mist-stroke", "rgb(255 255 255 / 0.4)");
  const fillColor = strVar(style, "--lab-fill-color", "#e8f4ff");
  const fillOp = numVar(style, "--lab-fill-opacity", 0.12);
  const edgeW = strVar(style, "--lab-edge-w", "0.22");
  const mistW = strVar(style, "--lab-mist-w", "0.12");
  const xw = numVar(style, "--xw", 1);
  const strokePx = Math.max(0.5, xw * parseFloat(edgeW) * 22);
  const mistPx = Math.max(0.35, xw * parseFloat(mistW) * 18);
  const halo = numVar(style, "--lab-halo-strength", 0.55);
  const plain = displayText(text, transform);
  const shown = svgRegels(plain, 0); // meerregelig → <tspan>'s; maat volgt via tekst-effect.js

  const fx = effectFlags(style);
  const prisma = opts.prisma ?? fx.prisma;
  const shimmer = opts.shimmer ?? fx.shimmer;
  const motion = opts.motion ?? motionAllowed();
  const sparkDur = durVar(style, "--lab-spark-dur", 2.8);
  const sparkCore = parseRgb(strVar(style, "--lab-spark-core", "rgb(255 255 255 / 0.5)"));
  const sparkStroke = parseRgb(strVar(style, "--lab-spark-stroke", "rgb(255 255 255 / 0.2)"));
  const edgeLight = parseRgb(strVar(style, "--lab-edge-light-stroke", "rgb(255 255 255 / 0.65)"));
  const edgeParsed = parseRgb(edgeStroke);
  const index = opts.index ?? 0;
  const count = Math.max(1, opts.count ?? 1);
  const phaseShimmer =
    opts.phase ?? computeCatEffectPhase(plain, index, count, CAT_EFFECT.SHIMMER);
  const phaseGlint = computeCatEffectPhase(plain, index, count, CAT_EFFECT.GLINT);
  const phasePrisma = computeCatEffectPhase(plain, index, count, CAT_EFFECT.PRISMA);
  const phaseMist = computeCatEffectPhase(plain, index, count, CAT_EFFECT.MIST);
  const phaseStyle = catEffectPhaseStyle(plain, index, count, effectCyclesFromStyle(style));

  const gradId = nextId("cat-fill");
  const sparkId = nextId("cat-spark");
  const tubeHiId = nextId("cat-tube-hi");
  const hollow = fillOp <= 0.14;
  const fillFilter = prisma && hollow ? "url(#cat-svg-prisma)" : "";
  const specW = Math.max(0.22, strokePx * 0.38);
  const innerW = Math.max(0.2, strokePx * 0.52);
  const liftY = xw * 0.42;

  const fillStops = `
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="35%" stop-color="${fillColor}" stop-opacity="${Math.min(0.09, fillOp * 0.55)}"/>
      <stop offset="55%" stop-color="#ffffff" stop-opacity="${Math.min(0.11, 0.04 + fx.prism * 0.14)}"/>
      <stop offset="100%" stop-color="${fillColor}" stop-opacity="${Math.min(0.05, fillOp * 0.28)}"/>`;

  const useSmil = motion && svgSmilSupported();
  const fillAnim = prisma && useSmil ? prismaFillAnim(sparkDur, phasePrisma) : "";

  const tubeDefs = `
    <linearGradient id="${tubeHiId}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
      <stop offset="0%" stop-color="rgb(255 255 255)" stop-opacity="0.2"/>
      <stop offset="22%" stop-color="rgb(255 255 255)" stop-opacity="${Math.min(0.92, edgeLight.a * 0.95)}"/>
      <stop offset="38%" stop-color="rgb(255 255 255)" stop-opacity="${edgeLight.a * 0.35}"/>
      <stop offset="100%" stop-color="rgb(255 255 255)" stop-opacity="0"/>
    </linearGradient>`;

  const sweepDur = shimmerSweepDur(sparkDur);

  const shimmerDefs = shimmer
    ? `
    <linearGradient id="${sparkId}" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox" spreadMethod="pad">
      <stop offset="0%" stop-color="white" stop-opacity="0"/>
      <stop offset="44%" stop-color="white" stop-opacity="0"/>
      <stop offset="50%" stop-color="${sparkCore.rgb}" stop-opacity="${Math.min(0.72, sparkCore.a * 0.58)}"/>
      <stop offset="56%" stop-color="white" stop-opacity="0"/>
      <stop offset="100%" stop-color="white" stop-opacity="0"/>
      ${useSmil ? sparkAnim(sweepDur, "-0.28 0; 0.52 0", phaseShimmer) : ""}
    </linearGradient>`
    : "";

  const sparkStrokeW = Math.max(0.3, strokePx * 0.38);
  const glintDur = sweepDur * 2.15;
  const mistDur = sweepDur * 1.72;
  const motionClass = motion ? " cat-svg--motion" : "";
  const smilClass = useSmil ? " cat-svg--smil" : "";
  const sparkLayer = shimmer
    ? `
  <g class="${lp}-shimmer" filter="url(#cat-svg-spark-soft)" style="mix-blend-mode:screen">
    ${useSmil && shimmer ? shimmerGlimpseAnim(sweepDur, phaseShimmer, fx.spark) : ""}
    <text class="${lp}-shimmer-a" x="0" y="1em" fill="none" stroke="url(#${sparkId})" stroke-width="${sparkStrokeW}"
      stroke-linejoin="round">${shown}</text>
  </g>`
    : "";

  const glintLayer = fx.glint
    ? `
  <g class="${lp}-glint" filter="url(#cat-svg-glint)">
    ${useSmil && fx.glint ? effectGlimpseAnim(glintDur, phaseGlint, Math.min(0.48, 0.07 + fx.glint * 0.52), 0.85) : ""}
    <text x="0" y="1em" fill="none" stroke="${sparkStroke.rgb}" stroke-opacity="${Math.min(0.45, sparkStroke.a + fx.glint * 0.28)}"
      stroke-width="${Math.max(0.18, xw * 0.05)}">${shown}</text>
  </g>`
    : "";

  const mistOpacity = 0.35 + halo * 0.65;

  const mistBase = shimmer ? Math.min(0.55, 0.32 + halo * 0.38) : mistOpacity;

  return `<svg class="${svgClass}${motionClass}${smilClass}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
    style="font-family:${family};font-weight:${weight};letter-spacing:${spacing};text-transform:${transform};${phaseStyle}">
  <defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="120%" y2="120%" gradientUnits="objectBoundingBox">
      ${fillStops}
      ${fillAnim}
    </linearGradient>
    ${tubeDefs}
    ${shimmerDefs}
  </defs>
  <g fill="none" dominant-baseline="alphabetic">
    <g class="${lp}-contour" filter="url(#cat-svg-float)">
      <text class="${lp}-lift-shadow" x="0" y="1em" transform="translate(0 ${liftY})" fill="rgb(0 0 0 / 0.22)" filter="url(#cat-svg-lift-blur)">${shown}</text>
      <text class="${lp}-mist" x="0" y="1em" stroke="${mistStroke}" stroke-width="${mistPx * 1.15}" opacity="${Math.min(0.42, mistBase * 0.72)}">${useSmil && shimmer ? effectGlimpseAnim(mistDur, phaseMist, Math.min(0.28, 0.12 + halo * 0.14), 0.87) : ""}${shown}</text>
      <text class="${lp}-edge" x="0" y="1em" stroke="${edgeStroke}" stroke-width="${strokePx}" paint-order="stroke">${shown}</text>
      <text class="${lp}-edge-inner" x="0" y="1em" stroke="rgb(255 255 255 / 0.55)" stroke-width="${innerW}">${shown}</text>
    </g>
    ${
      hollow
        ? `<text class="${lp}-fill" x="0" y="1em" fill="${fillColor}" fill-opacity="${Math.min(0.07, fillOp * 0.55)}"${fillFilter ? ` filter="${fillFilter}"` : ""}>${shown}</text>`
        : `<text class="${lp}-fill" x="0" y="1em" fill="url(#${gradId})"${fillFilter ? ` filter="${fillFilter}"` : ""}>${shown}</text>`
    }
    <text class="${lp}-tube-spec" x="0" y="1em" fill="none" stroke="url(#${tubeHiId})" stroke-width="${specW}" opacity="0.85">${shown}</text>
    ${sparkLayer}
    ${glintLayer}
  </g>
</svg>`;
}

/** @param {string} text @param {CSSStyleDeclaration} style @param {{ prisma?: boolean, index?: number, count?: number, phase?: number }} [opts] */
export function buildFontlabGlyphHtml(text, style, opts = {}) {
  ensureCatSvgDefs();
  const fx = effectFlags(style);
  const prisma = opts.prisma ?? fx.prisma;
  const phase =
    opts.phase ?? computeCatSvgPhase(text, opts.index ?? 0, Math.max(1, opts.count ?? 1));
  const svg = buildMenuGlasSvg(text, style, {
    prisma,
    shimmer: fx.shimmer,
    phase,
    index: opts.index,
    count: opts.count,
    svgClass: "fontlab-glyph__svg",
    layerPrefix: "fontlab-glyph__svg",
  });
  const cls = [
    "fontlab-glyph",
    "fontlab-glyph--svg",
    fx.shimmer ? "fontlab-glyph--shimmer" : "",
    prisma ? "fontlab-glyph--prisma" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const idx = opts.index ?? 0;
  const cnt = Math.max(1, opts.count ?? 1);
  const phaseCss = catEffectPhaseStyle(text, idx, cnt, effectCyclesFromStyle(style));
  return `<span class="${cls}" style="${phaseCss}">${svg}</span>`;
}

function prismaFromStyle(style) {
  return effectFlags(style).prisma;
}

function paintMenuGlasSvg(wrap, index, count) {
  const label = wrap.querySelector(".menu-glas__vlak")?.textContent?.trim() ?? "";
  if (!label) return;
  const host = wrap.closest(".sectie") ?? wrap.parentElement ?? wrap;
  const style = getComputedStyle(host);
  const fx = effectFlags(style);
  const prisma = prismaFromStyle(style);
  const phase = computeCatEffectPhase(label, index, count, CAT_EFFECT.SHIMMER);
  wrap.classList.add("menu-glas--svg");
  wrap.classList.toggle("menu-glas--prisma", prisma);
  wrap.classList.toggle("menu-glas--shimmer", fx.shimmer);
  const cycles = effectCyclesFromStyle(style);
  wrap.setAttribute("style", `${wrap.getAttribute("style") ?? ""};${catEffectPhaseStyle(label, index, count, cycles)}`);
  wrap.innerHTML = buildMenuGlasSvg(label, style, { prisma, shimmer: fx.shimmer, phase, index, count });
  const link = wrap.closest("a.rijz--glas, a");
  if (link) link.setAttribute("aria-label", label);
}

/** @param {Document} doc */
export function applyCatSvgMode(doc = document) {
  ensureCatSvgDefs(doc);
  const painted = new Set();
  doc.querySelectorAll(".navbalk").forEach((nav) => {
    const items = [...nav.querySelectorAll(".menu-glas:not(.menu-glas--svg)")];
    const n = Math.max(1, items.length);
    items.forEach((wrap, idx) => {
      painted.add(wrap);
      paintMenuGlasSvg(wrap, idx, n);
    });
  });
  doc.querySelectorAll(".menu-glas:not(.menu-glas--svg)").forEach((wrap) => {
    if (painted.has(wrap)) return;
    paintMenuGlasSvg(wrap, 0, 1);
  });
}

/** @param {Document} doc @param {object} config */
export function maybeApplyCatRenderMode(doc, config) {
  const mode = config?.global?.catRender ?? "css";
  if (mode !== "svg") return;
  ensureCatSvgDefs(doc);
  const heeftSvg = doc.querySelector(".menu-glas--svg .menu-glas__svg");
  if (heeftSvg) return;
  applyCatSvgMode(doc);
}