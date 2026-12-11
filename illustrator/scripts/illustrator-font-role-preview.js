/* ============================================================
 * module:    illustrator-font-role-preview
 * doel:      data-role voorbeeld (shadow DOM) in het font-paneel:
 *            stylesheets (fallback → CAT-stack → site → sier → preset) en
 *            schilderen: plain (lettertype + letterkleur) of CAT/sierletter
 * exports:   createFontRolePreview
 * ============================================================ */

import { illustratorAssetUrl, illustratorUrl } from "./illustrator-url.js";
import { injectCatFontFace, paintCatRolePreview } from "./illustrator-font-role-cat.js";
import {
  ensureIllustratorFontReady,
  faceGewichtenVoorFont,
  gekozenFace,
} from "./illustrator-font-manifest.js";
import { paintFontRolePreviewBg } from "./illustrator-font-role-picks.js";
import { resolveRijLinkedColors } from "./illustrator-font-role-colors.js";
import { fontRoleOpacityCss } from "./illustrator-font-role-opacity.js";
import { FONT_ROLE_CAT_JSON_PRESETS } from "./illustrator-font-role-preset-catalog.js";
import { fontSizeFh, meetEenheden } from "./font-role-schaal.js";

const FALLBACK_CSS = "scripts/illustrator-font-role.css";

/** Zelfde CAT-stack als font-generator / examples-site (data-role + glyphs). */
const CAT_CSS = [
  "scripts/cat.css",
  "scripts/cat-prisma.css",
  "scripts/cat-svg.css",
  "scripts/font-generator.css",
  "scripts/fontart.css",
];

/** Na site-stylesheets — goud/zilver uit sierletter-model */
const SIER_CSS = "scripts/illustrator-font-role-sier.css";

const PRESET_LINK_ID = "illustrator-cat-preset-css";

const SCHAAL_TOKENS = ["--xw", "--yh", "--fh", "--hr", "--tekst", "--tekst-zacht", "--lijn"];

const PLAIN_LETTERKLEUR = "#000000";

/** Inline typografie van de platte preview; het CAT-pad gebruikt lab-vars en wist deze. */
const PLAIN_PROPS = [
  "font-family",
  "font-weight",
  "font-style",
  "font-size",
  "letter-spacing",
  "color",
  "-webkit-text-fill-color",
  "text-transform",
  "font-synthesis",
  "-webkit-text-stroke",
];

/** Streekbreedte per 100 gewicht verschil met de gekozen face. */
const STREEK_PER_100_EM = 0.02;

/**
 * Site-sheets uit index.php; overslaan wat de pagina zelf of de CAT-stack al laadt.
 * @param {string} indexHtml
 * @param {string} siteId
 */
function siteStylesheetHrefs(indexHtml, siteId) {
  const doc = new DOMParser().parseFromString(indexHtml, "text/html");
  const alGeladen = new Set(CAT_CSS.map((rel) => rel.split("/").pop()));
  const skip = /standaard\.css|illustrator(-shell|-font-role)?\.css/i;
  /** @type {string[]} */
  const out = [];
  for (const link of doc.querySelectorAll('link[rel="stylesheet"][href]')) {
    const raw = String(link.getAttribute("href") ?? "").trim();
    const naam = raw.split("?")[0].split("/").pop() ?? "";
    if (!raw || skip.test(raw) || alGeladen.has(naam)) continue;
    const abs = /^https?:\/\//i.test(raw)
      ? raw
      : illustratorUrl(`../websites/${siteId}/${raw.replace(/^\//, "")}`).href;
    if (!out.includes(abs)) out.push(abs);
  }
  return out;
}

/**
 * @typedef {{ id?: string, family: string, file?: string, weight?: number, style?: string }} PreviewFont
 * @typedef {{
 *   role: string,
 *   tekst: string,
 *   cat: object | null,
 *   overrides: Record<string, unknown>,
 *   font: PreviewFont | null,
 *   bg: string,
 * }} PaintOpts
 */

/** @param {HTMLElement} mount — #illustrator-font-role-preview */
export function createFontRolePreview(mount) {
  const host = document.createElement("div");
  host.className = "illustrator-font-role-preview__host";
  const shadow = host.attachShadow({ mode: "open" });
  const sample = document.createElement("p");
  sample.className = "tekst-div illustrator-font-role-preview__sample";
  shadow.append(sample);
  mount.replaceChildren(host);

  let paintGen = 0;

  function kopieerSchaalTokens() {
    const bron = getComputedStyle(document.documentElement);
    for (const naam of SCHAAL_TOKENS) {
      const v = bron.getPropertyValue(naam);
      if (!v) continue;
      host.style.setProperty(naam, v);
      sample.style.setProperty(naam, v);
    }
  }

  /** @param {string} href @param {string} [id] */
  function link(href, id) {
    const el = document.createElement("link");
    el.rel = "stylesheet";
    el.href = href;
    if (id) el.id = id;
    return el;
  }

  /**
   * Stylesheets voor deze site (preset-sheet daarna via zetPresetCss).
   * @param {string} siteId
   * @param {string} indexHtml
   */
  function laadCss(siteId, indexHtml) {
    shadow.querySelectorAll('link[rel="stylesheet"]').forEach((n) => n.remove());
    const hrefs = [
      illustratorAssetUrl(FALLBACK_CSS).href,
      ...CAT_CSS.map((rel) => illustratorAssetUrl(rel).href),
      ...(siteId && indexHtml ? siteStylesheetHrefs(indexHtml, siteId) : []),
      illustratorAssetUrl(SIER_CSS).href,
    ];
    for (const href of hrefs) shadow.insertBefore(link(href), sample);
  }

  /** @param {string} slug — alleen presets met cat-config.<slug>.css; "" = geen preset-sheet */
  function zetPresetCss(slug) {
    shadow.getElementById(PRESET_LINK_ID)?.remove();
    const safe = String(slug ?? "").trim();
    if (!FONT_ROLE_CAT_JSON_PRESETS.has(safe)) return;
    shadow.insertBefore(
      link(illustratorAssetUrl(`scripts/cat-config.${safe}.css`).href, PRESET_LINK_ID),
      sample,
    );
  }

  /** @param {PreviewFont | null} font */
  function zetPlainFont(font) {
    if (!font) {
      sample.style.removeProperty("font-family");
      sample.style.removeProperty("font-weight");
      sample.style.removeProperty("font-style");
      return;
    }
    const generiek = /^(system-ui|sans-serif|serif|monospace|cursive|fantasy)$/i.test(font.family);
    sample.style.setProperty(
      "font-family",
      `${generiek ? font.family : `"${font.family}"`}, system-ui, sans-serif`,
    );
    sample.style.setProperty("font-weight", String(font.weight ?? 400));
    sample.style.setProperty("font-style", font.style ?? "normal");
  }

  /** @param {PaintOpts} opts */
  async function paint(opts) {
    const gen = ++paintGen;
    const { role, tekst, cat, overrides, font, bg } = opts;
    kopieerSchaalTokens();
    if (font) {
      injectCatFontFace(shadow, font);
      await ensureIllustratorFontReady({ ...font, id: font.id ?? font.family });
      if (gen !== paintGen) return;
    }

    if (cat && tekst.trim()) {
      for (const prop of PLAIN_PROPS) sample.style.removeProperty(prop);
      await paintCatRolePreview(shadow, sample, cat, role, tekst, resolveRijLinkedColors(overrides, bg));
      if (gen !== paintGen) return;
    } else {
      sample.className =
        "tekst-div illustrator-font-role-preview__sample illustrator-font-role-preview__sample--plain";
      sample.setAttribute("data-role", role || "txt");
      sample.textContent = tekst;
      zetPlainFont(font);
      const typo = resolveRijLinkedColors(overrides, bg);
      const letterkleur = String(typo.fillColor ?? "").trim() || PLAIN_LETTERKLEUR;
      sample.style.setProperty("color", letterkleur);
      sample.style.setProperty("-webkit-text-fill-color", letterkleur);
      sample.style.setProperty("text-transform", typo.uppercase ? "uppercase" : "none");
      const fh = Number(typo.fh);
      if (fh > 0) sample.style.setProperty("font-size", fontSizeFh(fh));
      else sample.style.removeProperty("font-size");
      const ls = Number(typo.letterSpacingEm);
      if (Number.isFinite(ls)) sample.style.setProperty("letter-spacing", `${ls}em`);
      else sample.style.removeProperty("letter-spacing");
    }

    const opacity = fontRoleOpacityCss(overrides);
    if (opacity != null) sample.style.opacity = opacity;
    else sample.style.removeProperty("opacity");
    paintFontRolePreviewBg(mount, bg);
    if (!(cat && tekst.trim())) zetGewichtStreek(font);
  }

  /**
   * Elke gewichtstap zichtbaar: de browser kiest de dichtstbijzijnde echte face; het verschil
   * daarmee wordt een streek in letterkleur (vetter) of achtergrondkleur (dunner).
   * @param {PreviewFont | null} font
   */
  function zetGewichtStreek(font) {
    const faces = font?.id ? faceGewichtenVoorFont(font.id) : null;
    const w = Number(font?.weight) || 400;
    const delta = faces ? w - gekozenFace(w, faces) : 0;
    if (!faces) {
      sample.style.removeProperty("font-synthesis");
      sample.style.removeProperty("-webkit-text-stroke");
      return;
    }
    sample.style.setProperty("font-synthesis", "none");
    if (!delta) {
      sample.style.removeProperty("-webkit-text-stroke");
      return;
    }
    const kleur = delta > 0 ? sample.style.color : getComputedStyle(mount).backgroundColor;
    sample.style.setProperty("-webkit-text-stroke", `${(Math.abs(delta) / 100) * STREEK_PER_100_EM}em ${kleur}`);
  }

  return {
    laadCss,
    zetPresetCss,
    paint,
    /** Huidige voorbeeld-markup (SVG-tekst overzet). */
    innerHtml: () => sample.innerHTML,
    /**
     * Inline style voor overzet naar de site: --lab-* vars UIT DE PREVIEW plus de
     * berekende echte properties (font-family/size/weight/color), zodat het lettertype
     * en de grootte ook werken zonder cat-text.css of glyph-class op de site.
     */
    styleAttr: () => {
      // Effect-voorbeelden (sier/kristal) maken de tekst zelf transparant; op de site moet de
      // tekst zonder JS (vóór het effect) wél leesbaar zijn → dan --effect-kleur gebruiken.
      const leesbareKleur = (/** @type {CSSStyleDeclaration} */ c) => {
        const m = String(c.color).match(/rgba?\(([^)]+)\)/);
        const alfa = m ? Number(m[1].split(/[\s,\/]+/).filter(Boolean)[3] ?? 1) : 1;
        const fallback = c.getPropertyValue("--effect-kleur").trim();
        return (alfa === 0 || c.color === "transparent") && fallback ? fallback : c.color;
      };
      const inline = sample.getAttribute("style") ?? "";
      const cs = getComputedStyle(sample);
      // Schaalmethodiek: lettergrootte en letterafstand altijd in --fh, nooit px.
      // 1. inline calc(var(--fh) …) uit het plain-pad  2. --lab-fh (CAT, mil × --xw)
      // 3. anders de berekende px omrekenen naar --fh.
      const { fhPx } = meetEenheden(sample.parentNode ?? sample.ownerDocument);
      const perFh = (/** @type {number} */ px) => (fhPx > 0 ? Math.round((px / fhPx) * 1000) / 1000 : 0);
      const inlineSize = sample.style.getPropertyValue("font-size").trim();
      const fhNum = Number(cs.getPropertyValue("--lab-fh").trim());
      const fsPx = parseFloat(cs.fontSize);
      const sizeDecl = inlineSize.includes("var(--fh)")
        ? `font-size: ${inlineSize};`
        : Number.isFinite(fhNum) && fhNum > 0
          ? `font-size: ${fontSizeFh(fhNum)};`
          : fsPx > 0 && fhPx > 0 ? `font-size: calc(var(--fh) * ${perFh(fsPx)});` : "";
      const lsPx = parseFloat(cs.letterSpacing);
      const lsDecl = Number.isFinite(lsPx) && lsPx !== 0 && fhPx > 0
        ? `letter-spacing: calc(var(--fh) * ${perFh(lsPx)});`
        : "";
      // font-family: alleen de eerste (gekozen) familie; computed voegt 'system-ui, sans-serif' toe.
      const fam = String(cs.fontFamily ?? "").split(",")[0].trim();
      const extra = [
        ["font-family", fam],
        sizeDecl,
        ["font-weight", cs.fontWeight],
        ["font-style", cs.fontStyle],
        ["color", leesbareKleur(cs)],
        lsDecl,
        ["text-transform", cs.textTransform],
      ]
        .filter((v) => Boolean(v) && v !== "initial" && v !== "normal" && !(Array.isArray(v) && !v[1]))
        .map((v) => (Array.isArray(v) ? `${v[0]}: ${v[1]};` : v))
        .join(" ");
      // Inline px-maten/em-letterafstand van het voorbeeld niet meesturen (extra wint toch, maar schoon).
      const schoon = inline
        .split(";")
        .map((d) => d.trim())
        .filter((d) => d && !/^(font-size|letter-spacing)\s*:/i.test(d))
        .map((d) => `${d};`)
        .join(" ");
      return schoon ? `${schoon} ${extra}` : extra;
    },
    /** Class van het sample zónder preview-specifieke modifiers (site-klaar). */
    siteClass: () =>
      sample.className
        .split(/\s+/)
        .filter((c) => c && !c.startsWith("illustrator-font-role-preview__"))
        .join(" "),
  };
}
