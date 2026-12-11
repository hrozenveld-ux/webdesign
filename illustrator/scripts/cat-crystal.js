/* ============================================================
 * module:    cat-crystal
 * doel:      CAT kristal-stack (fontgenerator.html) — meerdere SVG-tekstlagen
 * exports:   buildCrystalGlyphHtml, refreshCrystalSheens, crystalExtraVars
 * ============================================================ */

import { svgRegels, tekstRegels, SVG_REGEL_HOOGTE } from "./cat-glyphs.js";
import { hexToRgb } from "./cat-tokens.js";

let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

function shadeHex(hex, amt) {
  const { r, g, b } = hexToRgb(hex);
  const mix = (t) => Math.round(Math.max(0, Math.min(255, t + amt)));
  const h = (x) => x.toString(16).padStart(2, "0");
  return `#${h(mix(r))}${h(mix(g))}${h(mix(b))}`;
}

export function hashLabel(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

/**
 * @param {object} p — typography + crystal velden
 * @param {number} [xw]
 */
export function crystalExtraVars(p, xw = 1) {
  const edgePx = Math.max(0.5, xw * (p.edgeW ?? 0.26) * 22);
  const glowR = Math.max(0, (p.glowR ?? 1.1) * xw * 4.5);
  const glowStr = Math.min(1, p.glowStrength ?? 0.55);
  return {
    "--cat-edge-width": `${edgePx}px`,
    "--cat-facet-opacity": String(p.facetOpacity ?? 0.36),
    "--cat-glass-opacity": String(p.glassOpacity ?? 0),
    "--cat-glass-blur": `${p.glassBlur ?? 0}px`,
    "--cat-glass-blur-n": String((p.glassBlur ?? 0) / 12),
    "--cat-body-color": p.fillColor ?? "#c9866f",
    "--cat-body-fill-opacity": String(p.fillOpacity ?? 0),
    "--cat-reflect-color": p.reflectColor ?? "#ffffff",
    "--cat-reflect-strength": String(p.reflectStrength ?? 0),
    "--cat-band-count": String(Math.max(1, Math.min(12, p.bandCount ?? 3))),
    "--cat-glow-color": p.glowColor ?? "#ffffff",
    "--cat-glow-opacity": String(Math.max(0, glowStr * 0.78)),
    "--cat-glow-radius": `${glowR}px`,
    "--cat-adaptive-blend": p.adaptiveBlend ? "1" : "0",
  };
}

function setGradientStops(el, stops, color) {
  const svgNS = "http://www.w3.org/2000/svg";
  while (el.firstChild) el.removeChild(el.firstChild);
  stops.forEach(({ offset, opacity }) => {
    const stop = document.createElementNS(svgNS, "stop");
    stop.setAttribute("offset", `${(offset * 100).toFixed(2)}%`);
    stop.setAttribute("stop-color", color);
    stop.setAttribute("stop-opacity", opacity.toFixed(3));
    el.appendChild(stop);
  });
}

function mergeBandStops(rawStops) {
  const sorted = rawStops
    .map((s) => ({ offset: Math.max(0, Math.min(1, s.offset)), opacity: s.opacity }))
    .sort((a, b) => a.offset - b.offset);
  const merged = [];
  for (const s of sorted) {
    const last = merged[merged.length - 1];
    if (last && Math.abs(last.offset - s.offset) < 0.0005) {
      last.opacity = Math.max(last.opacity, s.opacity);
    } else {
      merged.push({ ...s });
    }
  }
  return merged;
}

/**
 * @param {SVGSVGElement} svg
 */
export function layoutCrystalSheen(svg) {
  const measure = svg.querySelector(".fontlab-crystal__adaptive");
  const sheenGradient = svg.querySelector("[data-crystal-sheen-grad]");
  if (!measure || !sheenGradient) return;

  const root = svg.closest(".fontlab-rij") || svg;
  const style = getComputedStyle(root);
  const intensity = numVar(style, "--cat-reflect-strength", 0);
  const color = strVar(style, "--cat-reflect-color", "#ffffff");
  const bands = Math.max(1, Math.min(12, Math.round(numVar(style, "--cat-band-count", 3))));
  const label = measure.textContent?.trim() || "CRYSTAL";

  if (intensity <= 0.001) {
    setGradientStops(sheenGradient, [
      { offset: 0, opacity: 0 },
      { offset: 1, opacity: 0 },
    ], color);
    return;
  }

  let bb;
  try {
    bb = measure.getBBox();
  } catch {
    return;
  }
  if (!bb?.width) return;

  const layoutSeed =
    hashLabel(label) ^
    (bands * 7919) ^
    (Math.floor(intensity * 1000) * 131) ^
    Math.round(intensity * 100);

  const rng = mulberry32(layoutSeed);
  const basePeak = Math.min(1, 0.32 + intensity * 0.68);
  const baseHalf = bb.width * Math.max(0.022, 0.18 / bands + 0.015);
  const bandSpecs = [];
  for (let i = 0; i < bands; i += 1) {
    bandSpecs.push({
      cx: bb.x + bb.width * (0.04 + rng() * 0.92),
      halfW: baseHalf * (0.45 + rng() * 1.45),
      peak: Math.min(1, basePeak * (0.35 + rng() * 0.75)),
      shoulderMix: 0.38 + rng() * 0.22,
    });
  }

  const raw = [{ offset: 0, opacity: 0 }];
  bandSpecs.forEach(({ cx, halfW, peak, shoulderMix }) => {
    const shoulder = peak * shoulderMix;
    const left = (cx - halfW - bb.x) / bb.width;
    const coreL = (cx - halfW * 0.35 - bb.x) / bb.width;
    const core = (cx - bb.x) / bb.width;
    const coreR = (cx + halfW * 0.35 - bb.x) / bb.width;
    const right = (cx + halfW - bb.x) / bb.width;
    raw.push(
      { offset: left, opacity: 0 },
      { offset: coreL, opacity: shoulder },
      { offset: core, opacity: peak },
      { offset: coreR, opacity: shoulder },
      { offset: right, opacity: 0 }
    );
  });
  raw.push({ offset: 1, opacity: 0 });

  setGradientStops(sheenGradient, mergeBandStops(raw), color);
  sheenGradient.setAttribute("gradientUnits", "userSpaceOnUse");
  sheenGradient.setAttribute("x1", bb.x.toFixed(2));
  sheenGradient.setAttribute("x2", (bb.x + bb.width).toFixed(2));
  sheenGradient.setAttribute("y1", (bb.y + bb.height * 0.22).toFixed(2));
  sheenGradient.setAttribute("y2", (bb.y + bb.height * 0.78).toFixed(2));
}

/** @param {ParentNode} [root] */
export function refreshCrystalSheens(root = document) {
  const run = () => {
    root.querySelectorAll(".fontlab-crystal__svg").forEach((svg) => layoutCrystalSheen(svg));
  };
  run();
  requestAnimationFrame(run);
  requestAnimationFrame(() => requestAnimationFrame(run));
  document.fonts?.ready?.then(run);
}

/**
 * @param {string} text
 * @param {CSSStyleDeclaration} style
 * @param {{ uppercase?: boolean }} [opts]
 */
export function buildCrystalGlyphHtml(text, style, opts = {}) {
  const transform = strVar(style, "--lab-text-transform", "uppercase");
  const upper = opts.uppercase !== false && transform === "uppercase";
  const plain = upper ? String(text).toUpperCase() : String(text);
  // Meerregelig + lange teksten: viewBox vooraf geschat (breedte/hoogte uit regels),
  // daarna precies passend gemaakt door tekst-effect.js (getBBox). Niets wordt afgesneden.
  const regels = tekstRegels(plain);
  const n = Math.max(1, regels.length);
  const langste = Math.max(0, ...regels.map((r) => r.length));
  const breed = Math.max(1000, Math.round(langste * 56 * 0.62 + 60));
  const cx = Math.round(breed / 2);
  const hoog = Math.round(72 + (n - 1) * 56 * SVG_REGEL_HOOGTE);
  const shown = svgRegels(plain, cx);
  const body = strVar(style, "--cat-body-color", "#c9866f");
  const gid = nextId("crystal");

  return `<span class="fontlab-glyph fontlab-glyph--crystal">
  <svg class="fontlab-crystal__svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${breed} ${hoog}" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true">
    <defs>
      <linearGradient id="${gid}-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${shadeHex(body, 52)}"/>
        <stop offset="48%" stop-color="${body}"/>
        <stop offset="100%" stop-color="${shadeHex(body, -58)}"/>
      </linearGradient>
      <linearGradient id="${gid}-facet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="1"/>
        <stop offset=".45" stop-color="#b9e5ff" stop-opacity=".75"/>
        <stop offset="1" stop-color="#fff" stop-opacity=".9"/>
      </linearGradient>
      <linearGradient id="${gid}-sheen" data-crystal-sheen-grad gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0"></linearGradient>
    </defs>
    <text class="fontlab-crystal__support" x="${cx}" y="56" font-size="56">${shown}</text>
    <text class="fontlab-crystal__body" x="${cx}" y="56" font-size="56" fill="url(#${gid}-body)" stroke="none">${shown}</text>
    <text class="fontlab-crystal__glass" x="${cx}" y="56" font-size="56">${shown}</text>
    <text class="fontlab-crystal__adaptive" x="${cx}" y="56" font-size="56">${shown}</text>
    <text class="fontlab-crystal__facet" x="${cx}" y="56" font-size="56" stroke="url(#${gid}-facet)">${shown}</text>
    <text class="fontlab-crystal__sheen" x="${cx}" y="56" font-size="56" fill="url(#${gid}-sheen)" stroke="url(#${gid}-sheen)">${shown}</text>
  </svg>
</span>`;
}