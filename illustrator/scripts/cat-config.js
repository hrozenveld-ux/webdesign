/* ============================================================
 * module:    cat-config
 * doel:      CAT-config laden → tokens op .sectie + font-face
 * exports:   applyCatConfig, initCat, DEFAULT_CAT_CONFIG
 * gebruikt:  cat-tokens.js, cat-config.kristal.js (+ optioneel .json fetch)
 * ============================================================ */

import { labVarsFromTypography } from "./cat-tokens.js";
import { catEffectPhaseStyle } from "./cat-effect-phase.js?v=24";
import { catPlaceSvgFlares } from "./cat-glyphs.js?v=24";
import embeddedKristal from "./cat-config.kristal.js";
import { applyTextRoles } from "./text-roles.js";

export const DEFAULT_CAT_CONFIG = embeddedKristal;

export const DEFAULT_CAT_CONFIG_URL = new URL("./cat-config.kristal.json", import.meta.url);

function fontUrl(file, baseUrl = import.meta.url) {
  if (file.startsWith("../")) return new URL(file, baseUrl).href;
  return new URL(`../fonts/${file}`, baseUrl).href;
}

function injectCatFontFace(font, doc = document, baseUrl = import.meta.url) {
  if (!font?.family || !font?.file) return;
  const id = "cat-font-face";
  let el = doc.getElementById(id);
  if (!el) {
    el = doc.createElement("style");
    el.id = id;
    doc.head.append(el);
  }
  const url = fontUrl(font.file, baseUrl);
  const fmt = font.file.endsWith(".otf") ? "opentype" : "truetype";
  el.textContent = `
@font-face {
  font-family: "${font.family}";
  src: url("${url}") format("${fmt}");
  font-weight: ${font.weight ?? 400};
  font-style: ${font.style ?? "normal"};
  font-display: swap;
}`;
}

function applySectieAchtergrond(sectieEl, row, baseHref) {
  if (row.foto) {
    const url = new URL(row.foto, baseHref).href;
    const overlay = row.fotoOverlay ?? "rgb(0 0 0 / 0.35)";
    sectieEl.style.backgroundColor = row.rijTokens["--rij-bg"];
    sectieEl.style.backgroundImage = `linear-gradient(${overlay}, ${overlay}), url("${url}")`;
    sectieEl.style.backgroundSize = "cover";
    sectieEl.style.backgroundPosition = "center";
    sectieEl.style.backgroundRepeat = "no-repeat";
    return;
  }
  for (const [k, v] of Object.entries(row.rijTokens)) {
    sectieEl.style.setProperty(k, v);
  }
  if (row.rijTokens["--rij-beeld"]) {
    sectieEl.style.backgroundColor = row.rijTokens["--rij-bg"];
    sectieEl.style.backgroundImage = row.rijTokens["--rij-beeld"];
    sectieEl.style.backgroundSize = "cover";
    sectieEl.style.backgroundPosition = "center";
    sectieEl.style.backgroundRepeat = "no-repeat";
  }
}

/**
 * @param {Document} [doc]
 * @param {object} config — cat-config JSON (version 1)
 * @param {{ baseHref?: string }} [opts]
 */
export function applyCatConfig(doc = document, config = DEFAULT_CAT_CONFIG, opts = {}) {
  // Paden in podium-rows zijn site-relatief. Op een taal-URL (/en/, taal-render.php) ligt de
  // site één map hoger dan de pagina.
  const paginaHref = doc.baseURI ?? (typeof location !== "undefined" ? location.href : "");
  const serverTaal = doc.documentElement?.getAttribute("data-i18n-server") || "";
  // Pagina-URL's (/bruidswerk/, /en/bruidswerk/): taal-render zet het pad naar de sitewortel in data-site-basis.
  const siteBasis = doc.documentElement?.getAttribute("data-site-basis") || "";
  const baseHref =
    opts.baseHref ??
    (siteBasis && paginaHref
      ? new URL(siteBasis, paginaHref).href
      : serverTaal && serverTaal !== "nl" && paginaHref
        ? new URL("../", paginaHref).href
        : paginaHref);
  const font = config.font;
  injectCatFontFace(font, doc);

  if (config.global?.fh != null) {
    doc.documentElement.style.setProperty("--cat-nav-fh", String(config.global.fh));
  }

  for (const row of config.rows ?? []) {
    const sectie = doc.getElementById(row.id);
    if (!sectie) continue;

    if (sectie.classList.contains("sectie--hero-kop")) {
      for (const [k, v] of Object.entries(row.rijTokens ?? {})) {
        sectie.style.setProperty(k, v);
      }
      sectie.style.backgroundColor = "transparent";
      sectie.style.backgroundImage = "none";
    } else {
      applySectieAchtergrond(sectie, row, baseHref);
    }

    const typ = { ...config.global, ...row.typography };
    const effectCycles = {
      sheenCycle: Number(typ.sparkDur ?? 12),
      glintCycle: Number(typ.glintDur ?? (typ.sparkDur ?? 12) * 1.33),
    };
    const vars = labVarsFromTypography(typ, font);
    for (const [k, v] of Object.entries(vars)) {
      sectie.style.setProperty(k, v);
    }

    const blend = Boolean(typ.adaptiveBlend);
    const shimmer = Number(typ.sparkStrength ?? 0) > 0.04;
    const prisma =
      Number(typ.prismStrength ?? 0) > 0.06 ||
      Number(typ.glintStrength ?? 0) > 0.06 ||
      Number(typ.bloomStrength ?? 0) > 0.06;
    const nav = sectie.querySelector(".navbalk");
    const items = nav ? [...nav.querySelectorAll(".menu-glas")] : [];
    const n = Math.max(1, items.length);
    items.forEach((g, idx) => {
      g.classList.toggle("menu-glas--blend", blend);
      g.classList.toggle("menu-glas--shimmer", shimmer);
      g.classList.toggle("menu-glas--prisma", prisma);
      const label =
        g.querySelector(".menu-glas__vlak")?.textContent?.trim() ??
        g.querySelector(".menu-glas__svg")?.dataset?.label ??
        g.closest("a")?.getAttribute("aria-label") ??
        "";
      if (label) {
        g.style.cssText += `;${catEffectPhaseStyle(label, idx, n, effectCycles)}`;
      }
    });
  }
  applyTextRoles(doc, config);
  catPlaceSvgFlares(doc);
}

export async function loadCatConfig(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`cat-config: ${url}`);
  return r.json();
}

/**
 * Laadt optioneel .json (lab-export); valt terug op ingebedde cat-config.kristal.js.
 * @param {Document} [doc]
 */
/**
 * @param {Document} [doc]
 * @param {{ configUrl?: URL | string }} [opts]
 */
export async function initCat(doc = document, opts = {}) {
  let config = DEFAULT_CAT_CONFIG;
  const url = opts.configUrl ?? DEFAULT_CAT_CONFIG_URL;
  try {
    config = await loadCatConfig(url);
  } catch {
    /* embedded default — o.a. als JSON-import/assertion niet ondersteund wordt */
  }
  applyCatConfig(doc, config);
  try {
    const { maybeApplyCatRenderMode } = await import("./cat-svg.js?v=24");
    maybeApplyCatRenderMode(doc, config);
  } catch {
    /* glas-svg optioneel op sites zonder cat-svg.js */
  }
  return config;
}

/**
 * CAM (gelaagd menu) + CAT (sectietokens + optioneel glas-nav).
 * @param {Document} [doc]
 * @param {{ configUrl?: URL | string, autoRevealFirst?: boolean }} [opts]
 */
export async function initCamCat(doc = document, opts = {}) {
  const { initCam } = await import("./cam.js?v=27");
  const config = await initCat(doc, opts);
  initCam(doc, { autoRevealFirst: opts.autoRevealFirst ?? true });
  catPlaceSvgFlares(doc);
  return config;
}

/**
 * CSS-config voor productie (sectie-tokens + optioneel @font-face). Lab-export kan dit naar .css schrijven.
 * @param {object} config
 * @param {{ fontFacePathPrefix?: string, fotoPathPrefix?: string }} [opts]
 */
export function configToStylesheet(config, opts = {}) {
  const font = config.font ?? {};
  const prefix = opts.fontFacePathPrefix ?? "";
  const fotoPrefix = opts.fotoPathPrefix ?? "";
  const lines = [
    "/* CAT-config → CSS (sectie #s1… + --lab-*) */",
    ":root {",
    `  --cat-nav-fh: ${config.global?.fh ?? 26};`,
    "}",
    "",
  ];
  if (font.family && font.file) {
    const file = font.file.replace(/^\.\.\//, prefix ? `${prefix}/` : "../");
    const fmt = font.file.endsWith(".otf") ? "opentype" : "truetype";
    lines.push(
      "@font-face {",
      `  font-family: "${font.family}";`,
      `  src: url("${file}") format("${fmt}");`,
      `  font-weight: ${font.weight ?? 400};`,
      `  font-style: ${font.style ?? "normal"};`,
      "  font-display: swap;",
      "}",
      ""
    );
  }
  for (const row of config.rows ?? []) {
    lines.push(`/* ${row.label ?? row.id} */`, `#${row.id} {`);
    for (const [k, v] of Object.entries(row.rijTokens ?? {})) {
      lines.push(`  ${k}: ${v};`);
    }
    const vars = labVarsFromTypography(row.typography, font);
    for (const [k, v] of Object.entries(vars)) {
      lines.push(`  ${k}: ${v};`);
    }
    if (row.foto) {
      const url = `${fotoPrefix}${row.foto}`.replace(/^\//, "");
      const overlay = row.fotoOverlay ?? "rgb(0 0 0 / 0.35)";
      lines.push(
        `  background-image: linear-gradient(${overlay}, ${overlay}), url("${url}");`,
        "  background-size: cover;",
        "  background-position: center;",
        "  background-repeat: no-repeat;"
      );
    }
    lines.push("}", "");
  }
  return lines.join("\n");
}