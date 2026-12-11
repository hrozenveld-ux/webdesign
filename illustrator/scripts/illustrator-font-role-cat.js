/* ============================================================
 * module:    illustrator-font-role-cat
 * doel:      zelfde data-role/CAT-pad als applyCatConfig → applyTextRoles (examples/sites)
 *            CAT-JSON zelf ophalen: geen cat-config.js (en zijn ?v=-imports) in deze graph
 * exports:   catPresetSlugFromIndexHtml, loadSiteCatConfigForSite, loadCatConfigBySlug,
 *            injectCatFontFace, paintCatRolePreview, ensureSierLetterStylesInShadow
 * ============================================================ */

import { illustratorAssetUrl, illustratorUrl } from "./illustrator-url.js";
import { ensureIllustratorFontFace } from "./illustrator-font-manifest.js";
import DEFAULT_CAT_CONFIG from "./cat-config.kristal.js";
import { applyTextRoles, normalizeRole } from "./text-roles.js";
import { labVarsForSierTypography } from "./cat-tokens.js";
import { crystalExtraVars } from "./cat-crystal.js";
import { bouwEffect } from "./effect-decorator.js";
import {
  FONT_ROLE_CAT_JSON_PRESETS,
  FONT_ROLE_SIER_PRESET_BASE,
} from "./illustrator-font-role-preset-catalog.js";
import { labVarsVoorRol, typographyUitGlobal, withStyleRoles } from "./illustrator-font-role-typo.js";

export { typographyUitGlobal, withStyleRoles } from "./illustrator-font-role-typo.js";


/** @param {string} text @param {{ metal?: string, uppercase?: boolean }} [opts] */
/** @param {HTMLElement} el */
function ensureLabSchalenOpHost(el) {
  let xw = parseFloat(getComputedStyle(el).getPropertyValue("--xw"));
  if (!Number.isFinite(xw) || xw <= 0) {
    xw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--xw"));
  }
  if (!Number.isFinite(xw) || xw <= 0) {
    xw = Math.min(window.innerWidth, window.innerHeight) * 0.001 || 1;
  }
  el.style.setProperty("--xw", `${xw}px`);
  el.style.setProperty("--fontlab-xw", `${xw}px`);
}

/**
 * @param {Record<string, unknown>} override
 * @returns {Record<string, unknown>}
 */
function mergeSierRoleTypo(override) {
  const metal = override.sierMetal === "zilver" ? "zilver" : "goud";
  return {
    ...FONT_ROLE_SIER_PRESET_BASE,
    ...override,
    catRender: "sier",
    sierMetal: metal,
  };
}

/**
 * Role-kleuren → --g-0…5 (font-generator sier-model). Inline wint van class-defaults.
 * @param {HTMLElement} el
 * @param {Record<string, unknown>} typo
 */
function applySierColorVarsFromRole(el, typo, prefix = "--g-") {
  const light = String(typo.edgeLight ?? "").trim() || "#edd9a0";
  const mid = String(typo.fillColor ?? "").trim() || "#d4b45c";
  const glow = String(typo.glowColor ?? "").trim() || mid;
  const deep = String(typo.edgeColor ?? "").trim() || "#9a7a28";
  /** @type {[string, string][]} */
  const stops = [
    ["0", light],
    ["1", mid],
    ["2", glow],
    ["3", deep],
    ["4", deep],
    ["5", deep],
  ];
  for (const [i, c] of stops) {
    el.style.setProperty(`${prefix}${i}`, c);
  }
}

const SIER_LETTER_STYLE_LINK_ID = "illustrator-font-role-sier-css";

/** Zorgt dat sierletter-metaal CSS na site-styles staat (sierletter-model). */
export function ensureSierLetterStylesInShadow(shadow) {
  if (!shadow) return;
  let link = shadow.getElementById(SIER_LETTER_STYLE_LINK_ID);
  if (!link) {
    link = document.createElement("link");
    link.id = SIER_LETTER_STYLE_LINK_ID;
    link.rel = "stylesheet";
    link.href = illustratorAssetUrl("scripts/illustrator-font-role-sier.css").href;
    shadow.append(link);
    return;
  }
  shadow.append(link);
}



function zetCrystalVars(sample, typo) {
  let xw = parseFloat(getComputedStyle(sample).getPropertyValue("--xw"));
  if (!Number.isFinite(xw) || xw <= 0) {
    xw =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--xw")) || 1;
  }
  for (const [k, v] of Object.entries(crystalExtraVars(typo, xw))) {
    sample.style.setProperty(k, v);
  }
}

/**
 * CAT-preset van de site (<meta name="cat-preset">); "" = site heeft geen CAT.
 * @param {string} indexHtml
 */
export function catPresetSlugFromIndexHtml(indexHtml) {
  const doc = new DOMParser().parseFromString(String(indexHtml ?? ""), "text/html");
  const raw = doc.querySelector('meta[name="cat-preset"]')?.getAttribute("content");
  if (raw == null) return "";
  let s = String(raw)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 32);
  if (!/^[a-z0-9]/.test(s)) s = "kristal";
  return s;
}

/** @param {string} url @returns {Promise<object|null>} */
async function laadJson(url) {
  try {
    const r = await fetch(url, { cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/**
 * Site-eigen cat-config.<slug>.json (websites/<id>/scripts/…), anders methodiek-default.
 * @returns {Promise<object|null>} null = site zonder CAT-preset
 */
export async function loadSiteCatConfigForSite(siteId, indexHtml) {
  const site = String(siteId ?? "").trim();
  const slug = catPresetSlugFromIndexHtml(indexHtml);
  if (!slug) return null;
  if (site) {
    const eigen = await laadJson(illustratorUrl(`../websites/${site}/scripts/cat-config.${slug}.json`).href);
    if (eigen) return eigen;
  }
  return loadCatConfigBySlug(slug);
}

/** Alleen presets met een eigen cat-config.<slug>.json worden opgehaald; de rest start van kristal. @param {string} slug */
export async function loadCatConfigBySlug(slug) {
  const safe = String(slug ?? "kristal").trim() || "kristal";
  if (!FONT_ROLE_CAT_JSON_PRESETS.has(safe)) return DEFAULT_CAT_CONFIG;
  return (await laadJson(illustratorUrl(`scripts/cat-config.${safe}.json`).href)) ?? DEFAULT_CAT_CONFIG;
}

/** @param {ShadowRoot | null} _shadow @param {{ id?: string, family?: string, file?: string, weight?: number, style?: string }} font */
export function injectCatFontFace(_shadow, font) {
  if (!font?.family || !font?.file) return;
  ensureIllustratorFontFace({
    id: font.id ?? String(font.family).replace(/\s+/g, "-").toLowerCase(),
    family: font.family,
    file: font.file,
    weight: font.weight,
    style: font.style,
  });
}

/**
 * @param {HTMLElement} sample
 * @param {object} typo
 * @param {object} font
 */
function glyphMods(typo) {
  const mods = [];
  if (Number(typo.sparkStrength ?? 0) > 0.04) mods.push("shimmer");
  if (
    Number(typo.prismStrength ?? 0) > 0.06 ||
    Number(typo.glintStrength ?? 0) > 0.06 ||
    Number(typo.bloomStrength ?? 0) > 0.06
  ) mods.push("prisma");
  if (typo.adaptiveBlend) mods.push("blend");
  return mods;
}

/**
 * Effect-eigenschappen op het voorbeeld zetten. Ze gaan via styleAttr mee naar het rolblok
 * in dataroles.css, zodat de site precies dit effect opbouwt.
 * @param {HTMLElement} sample
 * @param {{ soort: string, hoofdletters: boolean, metaal?: string, mods?: string[], kleur?: string }} e
 */
function zetEffectVars(sample, e) {
  sample.style.setProperty("--effect", e.soort);
  sample.style.setProperty("--effect-hoofdletters", e.hoofdletters ? "1" : "0");
  if (e.metaal) sample.style.setProperty("--effect-metaal", e.metaal);
  else sample.style.removeProperty("--effect-metaal");
  if (e.mods?.length) sample.style.setProperty("--effect-mods", `"${e.mods.join(" ")}"`);
  else sample.style.removeProperty("--effect-mods");
  // Leesbare tekstkleur voor als het effect (nog) niet getoond wordt (zonder JS).
  if (e.kleur) sample.style.setProperty("--effect-kleur", e.kleur);
  else sample.style.removeProperty("--effect-kleur");
}

/**
 * Zelfde keten als cat-config applyTextRoles + lab-glyph (css/svg/crystal), geen fontart/fa-*.
 * @param {ShadowRoot} shadow
 * @param {HTMLElement} sample
 * @param {object} config — cat-config JSON
 * @param {string} role — data-role waarde
 * @param {string} text
 * @param {Record<string, number|boolean|undefined>} [roleOverride]
 */
export async function paintCatRolePreview(shadow, sample, config, role, text, roleOverride = {}) {
  const cfg = withStyleRoles(config, [
    role,
    ...Object.keys(config?.styleRoles ?? {}),
  ]);
  injectCatFontFace(shadow, cfg.font ?? {});

  const nr = normalizeRole(role) ?? "txt";
  const sierRender =
    roleOverride.catRender === "sier" || roleOverride.sierMetal != null
      ? "sier"
      : null;
  if (sierRender === "sier") {
    ensureSierLetterStylesInShadow(shadow);
    const sierTypo = mergeSierRoleTypo(roleOverride);
    /* Tekst = argument uit data-role (#font-role-tekst), nooit uit preset/config. */
    sample.className =
      "tekst-div illustrator-font-role-preview__sample illustrator-font-role-preview__sample--sier";
    sample.setAttribute("data-role", role);
    sample.replaceChildren();
    ensureLabSchalenOpHost(sample);
    for (const [k, v] of Object.entries(
      labVarsForSierTypography(sierTypo, cfg.font ?? {}),
    )) {
      sample.style.setProperty(k, v);
    }
    // Fase 5: effect als rol-eigenschap (--effect-*), opgebouwd door dezelfde decorator als de site.
    zetEffectVars(sample, {
      soort: "sier",
      hoofdletters: sierTypo.uppercase !== false,
      metaal: sierTypo.sierMetal ?? "goud",
      kleur: String(sierTypo.fillColor ?? "").trim() || "#d4b45c",
    });
    applySierColorVarsFromRole(sample, sierTypo, "--effect-g-");
    await bouwEffect(sample, String(text), { defsRoot: shadow, laadCss: false });
    return;
  }

  const roleTypo = {
    ...typographyUitGlobal(cfg.global),
    ...(cfg.styleRoles?.[nr] ?? {}),
    ...roleOverride,
  };
  cfg.styleRoles = { ...cfg.styleRoles, [nr]: { ...cfg.styleRoles[nr], ...roleOverride } };
  let render = roleTypo.catRender ?? cfg.global?.catRender ?? "css";
  if (render === "hybrid") render = "crystal";

  sample.className = "tekst-div illustrator-font-role-preview__sample";
  sample.setAttribute("data-role", role);
  sample.replaceChildren();

  zetCrystalVars(sample, roleTypo);
  applyTextRoles(shadow, cfg);
  /* Na applyTextRoles: die zet alleen styleRoles-vars; de rol-state (incl. Mist) wint. */
  for (const [k, v] of Object.entries(labVarsVoorRol(roleTypo, cfg.font ?? {}))) {
    sample.style.setProperty(k, v);
  }

  const style = getComputedStyle(sample);

  // Fase 5: zelfde decorator als de site; het effect gaat als --effect-* mee naar dataroles.css.
  const soort = render === "crystal" ? "crystal" : render === "svg" ? "svg" : "glyph";
  zetEffectVars(sample, {
    soort,
    hoofdletters: roleTypo.uppercase !== false,
    mods: soort === "glyph" ? glyphMods(roleTypo) : [],
    kleur: String(roleTypo.fillColor ?? style.getPropertyValue("--cat-body-color") ?? "").trim(),
  });
  await bouwEffect(sample, String(text), { defsRoot: shadow, laadCss: false });
}