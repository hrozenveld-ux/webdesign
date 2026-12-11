/* ============================================================
 * module:    illustrator-font-roles
 * doel:      font-paneel (rechts) — regie rond data-role + preset + preview.
 *
 * OWNERSHIP (vast model):
 *  1. data-role  = eigenaar van tekst (#font-role-tekst) + huidige opmaak
 *                  (site-basis en daarna user-edits in perRole*).
 *  2. Preset     = immutable catalogus-startpunt: vult effect/kleuren op déze
 *                  role; overschrijft nooit tekst of lettertype.
 *  3. Control-edit = altijd de actieve role; blijft bewaard bij role-wissel.
 *  4. Preview-tekst = alleen role-tekst; nooit preset/config.previewText.
 *
 * exports:   initFontRolePanel
 * luistert:  illustrator:right-pane, illustrator:font-role, illustrator:picker,
 *            illustrator:site-index
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";
import { getPickerState } from "./illustrator-picker.js";
import { getRightPaneMode } from "./illustrator-right-pane.js";
import { getFontRoleChoice } from "./illustrator-font-role-select.js";
import { collectFontRolesFromHtml,  laadSiteIndexHtml, meldSiteIndexGewijzigd } from "./illustrator-sites.js";
import {
  catPresetSlugFromIndexHtml,
  loadCatConfigBySlug,
  loadSiteCatConfigForSite,
} from "./illustrator-font-role-cat.js";
import { extractRowPreviewFromIndexHtml } from "./illustrator-row-preview-extract.js";
import { siteBase } from "./illustrator-url.js";
import {
  fontEntryToCatFont,
  getIllustratorFontById,
  laadFontsVoorSite,
  zorgVoorFontEntry,
  zorgVoorSiteFont,
} from "./illustrator-font-manifest.js";
import { laadSiteStijl } from "./illustrator-site-style.js";
import {
  getFontRoleCatOverrides,
  getFontRoleFontId,
  getFontRoleFontWeight,
  initFontRoleProps,
} from "./illustrator-font-role-props.js";
import { getFontRoleBgChoice, getFontRoleCatPreset } from "./illustrator-font-role-picks.js";
import { withStyleRoles } from "./illustrator-font-role-typo.js";
import {
  FONT_ROLE_CAT_JSON_PRESETS,
  isFontRoleCatPreset,
} from "./illustrator-font-role-preset-catalog.js";
import { createFontRolePreview } from "./illustrator-font-role-preview.js";

/**
 * @typedef {{ siteId: string, indexHtml: string, catSlug: string, siteCat: object | null,
 *   siteStijl: Awaited<ReturnType<typeof laadSiteStijl>> }} SiteData
 */

/** Lichte letterkleur → donker voorbeeld, anders wit. @param {string} hex */
function achtergrondVoor(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex ?? ""));
  if (!m) return "wit";
  const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "zwart" : "wit";
}

/** @param {HTMLElement | null} el @param {string} tekst @param {{ fout?: boolean }} [opts] */
function zetStatus(el, tekst, opts = {}) {
  if (!el) return;
  el.textContent = tekst;
  el.hidden = !tekst;
  el.classList.toggle("voorbeeld-meta__status--fout", Boolean(tekst && opts.fout));
}

/** @param {{ kind?: string, id?: string } | null | undefined} target */
function onderdeelKey(target) {
  return target ? `${target.kind ?? ""}:${target.id ?? ""}` : "";
}

export function initFontRolePanel() {
  const previewMount = shellEl("illustrator-font-role-preview");
  const propsMount = shellEl("illustrator-font-role-props");
  const status = shellEl("illustrator-status");
  if (!previewMount || !propsMount) {
    throw new Error("illustrator-font-roles: #illustrator-font-role-preview en -props vereist");
  }

  const preview = createFontRolePreview(previewMount);

  /** @type {{ siteId: string, promise: Promise<SiteData> } | null} */
  let siteLaden = null;
  /** @type {SiteData | null} */
  let site = null;
  /** site + onderdeel waarvoor de rol-instellingen gelden */
  let contextKey = "";
  /** config van de actieve preset (site-CAT of gekozen preset); null = geen effect */
  /** @type {object | null} */
  let catConfig = null;
/** data-roles uit de site-index (standaard + site-customs), voor withStyleRoles. */
let siteRoles = [];
  let renderGen = 0;
  let presetGen = 0;
  let gepland = false;

  /** index.php, site-CAT en fonts — één keer per site. @param {string} siteId */
  function laadSite(siteId) {
    if (siteLaden?.siteId === siteId) return siteLaden.promise;
    const promise = (async () => {
      const indexHtml = (await laadSiteIndexHtml(siteId)) ?? "";
      const [siteCat, , siteStijl] = await Promise.all([
        loadSiteCatConfigForSite(siteId, indexHtml),
        laadFontsVoorSite(siteId),
        laadSiteStijl(siteId),
      ]);
      zorgVoorFontEntry(siteCat?.font);
      // Site-specifieke data-roles (ptxt, mtxt, …) on-the-fly als extra styleRoles.
      siteRoles = collectFontRolesFromHtml(indexHtml);
      return { siteId, indexHtml, catSlug: catPresetSlugFromIndexHtml(indexHtml), siteCat, siteStijl };
    })();
    siteLaden = { siteId, promise };
    return promise;
  }

  /** @param {string} role */
  function fontVoorRol(role) {
    const entry = getIllustratorFontById(getFontRoleFontId(role));
    const basis = entry ? fontEntryToCatFont(entry) : (catConfig?.font ?? null);
    return basis ? { ...basis, weight: getFontRoleFontWeight(role) } : null;
  }

  /** Preset-config met het lettertype van de rol (preset wijzigt nooit het lettertype). */
  function catVoorRol(role) {
    if (!isFontRoleCatPreset(getFontRoleCatPreset())) return null;
    const font = fontVoorRol(role);
    const cfg = catConfig ? withStyleRoles(catConfig, siteRoles) : null;
    if (!cfg) return font ? { font } : null;
    return font ? { ...cfg, font } : cfg;
  }

  async function schilder() {
    const { role, tekst } = getFontRoleChoice();
    if (!role) return;
    await preview.paint({
      role,
      tekst,
      cat: catVoorRol(role),
      overrides: getFontRoleCatOverrides(role),
      font: fontVoorRol(role),
      bg: getFontRoleBgChoice(),
    });
  }

  /**
   * Preset → catalogus-startpunt op de actieve data-role (effect/kleuren).
   * Bewaart lettertype; raakt #font-role-tekst niet. Catalogus blijft frozen.
   * Na user-edit (dirty): geen tweede apply die kleuren terugzet.
   * @param {string} slug
   */
  async function bijPreset(slug) {
    const { role } = getFontRoleChoice();
    if (!role) return;
    const fontId = getFontRoleFontId(role);
    const gen = ++presetGen;
    if (!isFontRoleCatPreset(slug)) {
      catConfig = null;
      preview.zetPresetCss("");
      props.resetOverridesOnly();
      if (fontId) props.setFontId(role, fontId);
      props.laadRol(null, role);
      await schilder();
      return;
    }
    /* 1) Catalogus → role-state + controls; font terugzetten (preset wijzigt lettertype niet). */
    props.applyPresetForRole(role, slug, catConfig);
    if (fontId) props.setFontId(role, fontId);
    props.laadRol(catConfig, role);
    void schilder();

    /* 2) cat-JSON alleen voor paint; role-state niet opnieuw tenzij JSON-preset + !dirty. */
    const next =
      site?.siteCat && slug === site.catSlug ? site.siteCat : await loadCatConfigBySlug(slug);
    if (gen !== presetGen) return;
    catConfig = next;
    preview.zetPresetCss(slug);
    if (FONT_ROLE_CAT_JSON_PRESETS.has(slug) && !props.isDirty(role)) {
      props.applyPresetForRole(role, slug, catConfig);
      if (fontId) props.setFontId(role, fontId);
      props.laadRol(catConfig, role);
    }
    await schilder();
  }

  const props = initFontRoleProps(propsMount, {
    getConfig: () => catConfig,
    getActiveRole: () => getFontRoleChoice().role,
    onChange: () => void schilder(),
    onPresetChange: (slug) => void bijPreset(slug),
    onBackgroundChange: () => void schilder(),
    getExportContext: () => {
      const { role, tekst } = getFontRoleChoice();
      if (!role) return null;
      const { siteId, target } = getPickerState();
      return {
        role,
        tekst,
        preset: getFontRoleCatPreset(),
        font: fontVoorRol(role),
        overrides: getFontRoleCatOverrides(role),
        config: catConfig,
        siteId,
        target: target ? { ...target } : null,
        previewInnerHtml: preview.innerHtml(),
        previewStyle: preview.styleAttr(),
        previewClass: preview.siteClass(),
      };
    },
    onStatus: (msg, opts) => zetStatus(status, msg, opts),
    onIndexPatched: () => meldSiteIndexGewijzigd(getPickerState().siteId),
  });

  /** Nieuwe site of onderdeel: rol-instellingen opnieuw, geen effect tot de gebruiker er een kiest. @param {SiteData} s */
  function zetContext(s) {
    props.resetAll();
    catConfig = null;
    props.picks.setPreset("");
    preview.laadCss(s.siteId, s.indexHtml);
    preview.zetPresetCss("");
  }

  /**
   * Eerste keer deze rol: paneel = echte site-CSS (lettertype/gewicht/kleur).
   * Geen CAT-effect / geen overname van een andere rol-preset.
   * @param {SiteData} s @param {string} role
   */
  function initRol(s, role) {
    const { target } = getPickerState();
    const web = s.siteStijl.voorRol(role, target);
    if (web) {
      const balkBg = "balkBg" in web ? String(/** @type {{ balkBg?: string }} */ (web).balkBg ?? "") : "";
      props.applySiteStijl(role, {
        fontId: zorgVoorSiteFont(web.family),
        weight: web.weight,
        fillColor: web.color,
        uppercase: web.uppercase,
        fh: "fh" in web ? web.fh : undefined,
        letterSpacingEm: "letterSpacingEm" in web ? web.letterSpacingEm : undefined,
        /* Menu: preview-bg = menubalk-kleur (#f0e8e0); anders contrast t.o.v. letterkleur. */
        bg: /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(balkBg) ? balkBg.toLowerCase() : achtergrondVoor(web.color),
      });
    } else if (s.siteCat) {
      props.applyFromSite({
        config: s.siteCat,
        role,
        scopedHtml: target
          ? extractRowPreviewFromIndexHtml(s.indexHtml, target, siteBase(s.siteId)).html
          : "",
        fullIndexHtml: s.indexHtml,
        target,
      });
    }
  }

  /**
   * Paint-config + preset-CSS afstemmen op de preset van déze data-role
   * (zonder panel-state opnieuw te overschrijven).
   * @param {string} role
   */
  async function syncPaintVoorRol(role) {
    const slug = props.getPresetForRole(role);
    if (!isFontRoleCatPreset(slug)) {
      catConfig = null;
      preview.zetPresetCss("");
      return;
    }
    const next =
      site?.siteCat && slug === site.catSlug ? site.siteCat : await loadCatConfigBySlug(slug);
    catConfig = next;
    preview.zetPresetCss(slug);
  }

  async function render() {
    const gen = ++renderGen;
    if (getRightPaneMode() !== "font") return;
    const { siteId, target } = getPickerState();
    const { role } = getFontRoleChoice();
    if (!siteId || !role) return;
    const s = await laadSite(siteId);
    if (gen !== renderGen) return;
    site = s;
    const key = `${siteId}|${onderdeelKey(target)}`;
    if (key !== contextKey) {
      contextKey = key;
      zetContext(s);
    }
    if (!props.hasRole(role)) initRol(s, role);
    props.laadRol(catConfig, role);
    await syncPaintVoorRol(role);
    if (gen !== renderGen) return;
    await schilder();
  }

  /** Meerdere triggers in dezelfde taak → één render met de eindstand. */
  function plan() {
    if (gepland) return;
    gepland = true;
    queueMicrotask(() => {
      gepland = false;
      render().catch((err) => console.error("illustrator-font-roles: render mislukt", err));
    });
  }

  window.addEventListener("illustrator:right-pane", (ev) => {
    if (/** @type {CustomEvent} */ (ev).detail?.mode === "font") plan();
  });
  window.addEventListener("illustrator:font-role", (ev) => {
    if (getRightPaneMode() !== "font") return;
    if (/** @type {CustomEvent} */ (ev).detail?.reden === "tekst") void schilder();
    else plan();
  });
  window.addEventListener("illustrator:picker", (ev) => {
    const siteId = String(/** @type {CustomEvent} */ (ev).detail?.siteId ?? "");
    if (siteId) void laadSite(siteId);
    else siteLaden = null;
    if (getRightPaneMode() === "font") plan();
  });
  window.addEventListener("illustrator:site-index", (ev) => {
    if (/** @type {CustomEvent} */ (ev).detail?.siteId === siteLaden?.siteId) siteLaden = null;
    if (getRightPaneMode() === "font") plan();
  });

  const { siteId } = getPickerState();
  if (siteId) void laadSite(siteId);
  plan();
}
