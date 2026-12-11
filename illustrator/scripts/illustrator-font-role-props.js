/* ============================================================
 * module:    illustrator-font-role-props
 * doel:      controls per data-role (lettertype, preset, kleuren, sliders).
 *
 * OWNERSHIP: perRole* is van de data-role. Preset schrijft alleen via
 * applyPresetForRole (catalogus → effect/kleuren); lettertype = perRoleFontId
 * (blijft); tekst leeft buiten deze module (#font-role-tekst). Elke control-edit
 * muteert perRole[actieveRol] en markeert dirty — geen lock, geen catalogus-mutate.
 *
 * exports:   initFontRoleProps, getFontRoleCatOverrides, getFontRoleFontId,
 *            getFontRoleFontWeight
 * ============================================================ */

import { normalizeRole } from "./text-roles.js";
import { fhFactor } from "./font-role-schaal.js";
import { typographyUitGlobal, withStyleRoles } from "./illustrator-font-role-typo.js";
import { getFontRoleCatPreset, initFontRolePicks } from "./illustrator-font-role-picks.js";
import {
  getDefaultFontRoleFontId,
  getIllustratorFontById,
  getIllustratorFonts,
} from "./illustrator-font-manifest.js";
import {
  FONT_ROLE_CAT_JSON_PRESETS,
  getFontRolePresetTypo,
} from "./illustrator-font-role-preset-catalog.js";
import {
  FONT_ROLE_CAT_COLOR_SECTIONS,
  FONT_ROLE_RIJ_COLOR_TOGGLES,
  mountFontRoleColorControls,
} from "./illustrator-font-role-colors.js";
import {
  FONT_ROLE_CAT_OPACITY_SECTIONS,
  FONT_ROLE_FONT_ROW_OPACITY_KEYS,
  omitFontRoleOpacityFields,
  pickFontRoleOpacityFields,
  mountFontRoleOpacityControls,
} from "./illustrator-font-role-opacity.js";
import { initFontRoleActions } from "./illustrator-font-role-actions.js";
import { ILLUSTRATOR_BUILD } from "./illustrator-url.js";

/**
 * @typedef {Record<string, number | boolean | string | undefined>} RoleCatProps
 * @typedef {{ fontId?: string, weight?: number, fillColor: string, uppercase: boolean, bg?: string }} SiteRolStijl
 */

/**
 * Eén regel per control. Nieuwe control = regel toevoegen; de waarde komt als
 * perRole[rol][key] in de CAT-typografie (cat-tokens labVarsFromTypography).
 * plek: "font" = rij met lettergrootte/gewicht, "effect" = effecten-raster.
 * @typedef {{ key: string, label: string, type: "range"|"number"|"check",
 *   plek: "font"|"effect", min?: number, max?: number, step?: number }} PropControl
 * @type {PropControl[]}
 */
const CONTROLS = [
  { key: "fh", label: "Fontgrootte (× --fh)", type: "range", plek: "font", min: 5, max: 120, step: 1 },
  { key: "letterSpacingEm", label: "Letter-spacing (em)", type: "range", plek: "font", min: 0, max: 0.2, step: 0.01 },
  { key: "edgeW", label: "Contourdikte (mil)", type: "range", plek: "effect", min: 0, max: 0.6, step: 0.01 },
  { key: "mistW", label: "Mist / rand licht (mil)", type: "range", plek: "effect", min: 0, max: 0.4, step: 0.01 },
  { key: "glowR", label: "Gloed-radius (mil)", type: "range", plek: "effect", min: 0, max: 4, step: 0.1 },
  { key: "sparkStrength", label: "Edge-shimmer", type: "range", plek: "effect", min: 0, max: 1, step: 0.05 },
  { key: "sparkDur", label: "Shimmer-tempo (s)", type: "range", plek: "effect", min: 4, max: 28, step: 0.5 },
  { key: "glintDur", label: "Sparkle-tempo (s)", type: "range", plek: "effect", min: 6, max: 40, step: 0.5 },
  { key: "prismStrength", label: "Prisma", type: "range", plek: "effect", min: 0, max: 1, step: 0.05 },
  { key: "bloomStrength", label: "Bloom", type: "range", plek: "effect", min: 0, max: 1, step: 0.05 },
  { key: "glintStrength", label: "Sparkles", type: "range", plek: "effect", min: 0, max: 1, step: 0.05 },
  { key: "bandCount", label: "Aantal lichtgebieden", type: "number", plek: "effect", min: 1, max: 12, step: 1 },
  { key: "uppercase", label: "Hoofdletters", type: "check", plek: "effect" },
  { key: "adaptiveBlend", label: "Adaptieve contour", type: "check", plek: "effect" },
];

/** @type {Record<string, RoleCatProps>} */
let perRole = {};
/** @type {Record<string, string>} */
let perRoleFontId = {};
/** @type {Record<string, number>} */
let perRoleFontWeight = {};
/** Achtergrond van het voorbeeld per rol (wit | zwart | rij-N). @type {Record<string, string>} */
let perRoleBg = {};
/** Laatste site-CSS per rol — herstel bij «geen effect» / reset zonder preset. @type {Record<string, SiteRolStijl>} */
let perRoleSite = {};
/** User heeft controls van deze rol aangepast sinds laatste preset/site-apply. @type {Record<string, boolean>} */
let perRoleDirty = {};
/** Gekozen preset-slug per data-role (niet globaal). @type {Record<string, string>} */
let perRolePreset = {};
let actieveRol = "";


/**
 * @param {object} config
 * @param {string} role
 * @returns {RoleCatProps}
 */
function baseVoorRol(config, role) {
  if (!config) return {};
  const r = String(role ?? "").trim().toLowerCase();
  const nr = normalizeRole(role) ?? (r === "sub" ? "subkop" : r || "txt");
  const cfg = withStyleRoles(config, [
    r,
    nr,
    ...Object.keys(config?.styleRoles ?? {}),
  ]);
  const fromRole = cfg.styleRoles?.[nr];
  const g = config.global ?? {};
  return { ...typographyUitGlobal(g), ...(fromRole ?? {}) };
}

/** Plain preview / standaard letterkleur zonder CAT-preset. */
const PLAIN_DEFAULT_FILL_COLOR = "#000000";

/**
 * Neutrale paneel-basis zonder effect (site-sync / vóór preset).
 * Geen kristal-bleed: effect-keys op 0/uit zodat controls de site tonen, niet een verborgen preset.
 */
function plainPanelState(fillColor = PLAIN_DEFAULT_FILL_COLOR, uppercase = false) {
  return {
    catRender: "css",
    fh: 26,
    letterSpacingEm: 0,
    uppercase: Boolean(uppercase),
    fillColor: fillColor || PLAIN_DEFAULT_FILL_COLOR,
    /* Vuldekking-slider max 0.85 — plain site toont max (= geen CAT-vul). */
    fillOpacity: 0.85,
    fontOpacity: 1,
    edgeW: 0,
    edgeOpacity: 0,
    edgeColor: "#000000",
    edgeLight: "#ffffff",
    mistW: 0,
    mistOpacity: 0,
    haloStrength: 0,
    glowR: 0,
    glowStrength: 0,
    glowColor: "#b8edff",
    sparkStrength: 0,
    sparkDur: 10,
    glintDur: 16,
    glintStrength: 0,
    prismStrength: 0,
    bloomStrength: 0,
    bandCount: 1,
    facetOpacity: 0,
    glassOpacity: 0,
    glassBlur: 0,
    reflectStrength: 0,
    reflectColor: "#ffffff",
    adaptiveBlend: false,
    useRijFill: false,
    useRijGlow: false,
  };
}

/** @deprecated alias — plain basis, geen kristal-defaults meer */
function panelDefaultsVoorRol() {
  return plainPanelState();
}

/**
 * Één apply-pad voor alle presets: neutrale basis → (optioneel cat-JSON) → catalogus-typo.
 * Catalogus is de enige bron voor kleuren/sliders/render; geen preset-specifieke branches.
 * @param {string} slug
 * @param {string} role
 * @param {object|null} config
 * @returns {RoleCatProps}
 */
function stateVoorPreset(slug, role, config) {
  const key = String(slug ?? "").trim();
  const typo = getFontRolePresetTypo(key);
  const site = perRoleSite[String(role ?? "").trim()];
  if (!key || !Object.keys(typo).length) {
    return plainPanelState(site?.fillColor, site?.uppercase);
  }
  const neutraal = plainPanelState(
    String(typo.fillColor ?? "#ffffff"),
    typo.uppercase === true,
  );
  const basis =
    FONT_ROLE_CAT_JSON_PRESETS.has(key) && config
      ? { ...neutraal, ...baseVoorRol(config, role) }
      : neutraal;
  return { ...basis, ...typo };
}

/**
 * @param {string} role
 * @returns {RoleCatProps}
 */
export function getFontRoleCatOverrides(role) {
  const r = String(role ?? "").trim();
  if (!r) return {};
  return { ...(perRole[r] ?? {}) };
}

/** @param {string} role */
export function getFontRoleFontId(role) {
  const r = String(role ?? "").trim();
  if (!r) return "";
  return perRoleFontId[r] ?? "";
}

/** Effectief font-weight voor preview/export (override of manifest). */
export function getFontRoleFontWeight(role) {
  const r = String(role ?? "").trim();
  if (!r) return 400;
  if (perRoleFontWeight[r] != null && Number.isFinite(perRoleFontWeight[r])) {
    return perRoleFontWeight[r];
  }
  const id = perRoleFontId[r];
  const entry = id ? getIllustratorFontById(id) : null;
  return entry?.weight ?? 400;
}

/**
 * @param {HTMLElement|null} mount
 * @param {{
 *   onChange?: () => void,
 *   getConfig?: () => object|null,
 *   onPresetChange?: (slug: string) => void,
 *   onBackgroundChange?: (choice: string) => void,
 *   getActiveRole?: () => string,
 *   getExportContext?: () => object | null,
 *   onStatus?: (msg: string, opts?: { fout?: boolean }) => void,
 *   onIndexPatched?: () => void,
 * }} [hooks]
 */
export function initFontRoleProps(mount, hooks = {}) {
  const onChange = typeof hooks.onChange === "function" ? hooks.onChange : () => {};
  const getConfig = typeof hooks.getConfig === "function" ? hooks.getConfig : () => null;
  const getActiveRole =
    typeof hooks.getActiveRole === "function"
      ? hooks.getActiveRole
      : () => actieveRol;
  const roleKey = () => String(getActiveRole() ?? actieveRol ?? "").trim();

  const picksMount = document.createElement("div");
  picksMount.className = "illustrator-font-role-picks illustrator-font-role-props__picks";
  const slidersHost = document.createElement("div");
  slidersHost.className = "illustrator-font-role-props__sliders";
  const colorHost = document.createElement("div");
  colorHost.className = "illustrator-font-role-props__color-host";
  const fontSlidersRow = document.createElement("div");
  fontSlidersRow.className = "illustrator-font-role-props__font-sliders";
  const effectSliders = document.createElement("div");
  effectSliders.className = "illustrator-font-role-props__effect-sliders";
  slidersHost.append(colorHost, fontSlidersRow, effectSliders);
  const actionsMount = document.createElement("div");
  actionsMount.className = "illustrator-font-role-props__actions";

  const buildStamp = document.createElement("p");
  buildStamp.className = "illustrator-font-role-props__build";
  buildStamp.dataset.illustratorBuild = ILLUSTRATOR_BUILD;
  buildStamp.textContent = `build ${ILLUSTRATOR_BUILD}`;
  buildStamp.setAttribute("aria-hidden", "true");

  if (mount) {
    mount.className = "illustrator-preview-props illustrator-font-role-props";
    mount.replaceChildren(buildStamp, picksMount, slidersHost, actionsMount);
  }

  initFontRoleActions(actionsMount, {
    getExportContext:
      typeof hooks.getExportContext === "function" ? hooks.getExportContext : () => null,
    onStatus: typeof hooks.onStatus === "function" ? hooks.onStatus : () => {},
    onIndexPatched:
      typeof hooks.onIndexPatched === "function" ? hooks.onIndexPatched : () => {},
    onReset: () => {
      if (!actieveRol) return;
      const slug = getFontRoleCatPreset();
      const cfg = getConfig();
      if (slug) {
        perRole[actieveRol] = stateVoorPreset(slug, actieveRol, cfg);
      } else if (perRoleSite[actieveRol]) {
        const s = perRoleSite[actieveRol];
        perRole[actieveRol] = plainPanelState(s.fillColor, s.uppercase);
      } else {
        perRole[actieveRol] = plainPanelState();
      }
      laadRol(cfg, actieveRol);
      onChange();
    },
  });

  const picksApi = initFontRolePicks(picksMount, {
    onPresetChange: (slug) => {
      const rk = roleKey();
      if (rk) perRolePreset[rk] = String(slug ?? "");
      hooks.onPresetChange?.(slug);
    },
    onBackgroundChange: (choice) => {
      const rk = roleKey();
      if (rk) perRoleBg[rk] = choice;
      hooks.onBackgroundChange?.(choice);
    },
  });

  const fontPickRij = document.createElement("div");
  fontPickRij.className = "illustrator-font-role-props__pick-rij";
  const fontPickLab = document.createElement("label");
  fontPickLab.className = "illustrator-preview-props__label";
  fontPickLab.htmlFor = "illustrator-font-role-lettertype";
  fontPickLab.textContent = "Lettertype";
  /** @type {HTMLSelectElement | null} */
  let fontSel = null;
  fontSel = document.createElement("select");
  fontSel.id = "illustrator-font-role-lettertype";
  fontSel.setAttribute("aria-label", "Lettertype");
  fontSel.className = "illustrator-font-role-props__select";
  fontSel.addEventListener("change", () => {
    const rk = roleKey();
    if (!rk || !fontSel) return;
    perRoleFontId[rk] = fontSel.value;
    const entry = getIllustratorFontById(fontSel.value);
    perRoleFontWeight[rk] = syncFontWeightSelect(entry?.weight ?? getFontRoleFontWeight(rk));
    perRoleDirty[rk] = true;
    onChange();
  });
  fontPickRij.append(fontPickLab, fontSel);
  picksMount.prepend(fontPickRij);

  const weightRij = document.createElement("label");
  weightRij.className =
    "illustrator-preview-props__rij illustrator-font-role-props__font-slider illustrator-font-role-props__font-slider--gewicht";
  const weightPickLab = document.createElement("span");
  weightPickLab.className = "illustrator-preview-props__label";
  weightPickLab.textContent = "Fontgewicht";
  const weightSel = document.createElement("input");
  weightSel.type = "range";
  weightSel.id = "illustrator-font-role-fontgewicht";
  weightSel.setAttribute("aria-label", "Fontgewicht");
  weightSel.min = "100";
  weightSel.max = "900";
  weightSel.step = "100";
  weightSel.addEventListener("input", () => {
    const rk = roleKey();
    if (!rk) return;
    perRoleFontWeight[rk] = Number(weightSel.value) || 400;
    weightPickLab.textContent = `Fontgewicht (${perRoleFontWeight[rk]})`;
    perRoleDirty[rk] = true;
    onChange();
  });
  weightRij.append(weightPickLab, weightSel);
  fontSlidersRow.append(weightRij);

  /**
   * @param {number} weight
   * @returns {number} gewicht op de slider (100…900, stap 100)
   */
  function syncFontWeightSelect(weight) {
    const w = Math.min(900, Math.max(100, Math.round((Number(weight) || 400) / 100) * 100));
    weightSel.value = String(w);
    weightPickLab.textContent = `Fontgewicht (${w})`;
    return w;
  }

  /** @param {string} selectedId */
  function syncLettertypeSelect(selectedId) {
    if (!fontSel) return;
    const list = getIllustratorFonts();
    fontSel.replaceChildren();
    for (const f of list) {
      const o = document.createElement("option");
      o.value = f.id;
      o.textContent = f.label;
      fontSel.append(o);
    }
    if (!list.length) {
      const o = document.createElement("option");
      o.value = "";
      o.textContent = "— geen fonts —";
      fontSel.append(o);
      fontSel.value = "";
      return;
    }
    const fallbackId = getDefaultFontRoleFontId(list);
    if (selectedId && list.some((f) => f.id === selectedId)) {
      fontSel.value = selectedId;
    } else if (fallbackId) {
      fontSel.value = fallbackId;
      const rk = roleKey();
      if (rk && !perRoleFontId[rk]) perRoleFontId[rk] = fallbackId;
    }
  }

  /** @param {object|null} config @param {string} role */
  function laadRol(config, role) {
    actieveRol = String(role ?? "").trim();
    if (!mount || !actieveRol) return;
    const fontId = perRoleFontId[roleKey()] ?? perRoleFontId[actieveRol] ?? "";
    slidersHost.hidden = false;
    colorHost.replaceChildren();
    effectSliders.replaceChildren();
    syncLettertypeSelect(fontId);
    perRoleFontWeight[actieveRol] = syncFontWeightSelect(getFontRoleFontWeight(actieveRol));
    /* Preset + bg = per data-role (niet de vorige rol overnemen). */
    picksApi.setPreset(perRolePreset[actieveRol] ?? "");
    if (perRoleBg[actieveRol]) picksApi.setBgChoice(perRoleBg[actieveRol]);

    if (!perRole[actieveRol]) {
      perRole[actieveRol] = config ? baseVoorRol(config, actieveRol) : panelDefaultsVoorRol();
    }
    const state = perRole[actieveRol];

    /** @param {string} key @param {string} hex */
    function bijKleur(key, hex) {
      /* Schrijf altijd op de paneel-rol (actieveRol); roleKey is dezelfde keuze. */
      const r = String(actieveRol || roleKey() || "").trim();
      if (!r) return;
      const cur = perRole[r] ?? plainPanelState();
      const next = { ...cur, [key]: hex };
      if (key === "fillColor") {
        next.useRijFill = false;
        const sier = next.catRender === "sier" || next.sierMetal != null;
        if (!sier) {
          const op = Number(next.fillOpacity ?? 0);
          if (op < 0.08) next.fillOpacity = 0.2;
        }
      }
      if (key === "glowColor") next.useRijGlow = false;
      perRole[r] = next;
      perRoleDirty[r] = true;
      onChange();
    }

    /** @param {string} key @param {boolean} checked */
    function bijRijKleurToggle(key, checked) {
      const r = roleKey() || actieveRol;
      if (!r) return;
      perRole[r] = { ...(perRole[r] ?? {}), [key]: checked };
      perRoleDirty[r] = true;
      onChange();
    }

    /** @param {string} key @param {number} value */
    function bijOpacity(key, value) {
      const r = roleKey() || actieveRol;
      if (!r) return;
      const n = Number(value);
      perRole[r] = {
        ...(perRole[r] ?? {}),
        [key]: Number.isFinite(n) ? n : 0,
      };
      perRoleDirty[r] = true;
      onChange();
    }

    mountFontRoleColorControls(colorHost, {
      sections: FONT_ROLE_CAT_COLOR_SECTIONS,
      rijToggles: FONT_ROLE_RIJ_COLOR_TOGGLES,
      state,
      onPick: bijKleur,
      onToggle: bijRijKleurToggle,
    });
    /* Kleurinputs altijd bewerkbaar (geen disabled/alleen-effect). */
    for (const inp of colorHost.querySelectorAll("input")) {
      inp.disabled = false;
      inp.readOnly = false;
      inp.closest("label")?.classList.remove("illustrator-font-role-props__alleen-effect");
    }

    fontSlidersRow
      .querySelectorAll(
        "[data-font-slider], .illustrator-font-role-props__font-slider:not(.illustrator-font-role-props__font-slider--gewicht)",
      )
      .forEach((el) => el.remove());
    fontSlidersRow
      .querySelectorAll(".illustrator-font-role-props__font-opacity")
      .forEach((el) => el.remove());

    /** @param {string} key @param {number | string | boolean} value */
    function zetRolVeld(key, value) {
      const r = roleKey() || actieveRol;
      if (!r) return;
      perRole[r] = { ...(perRole[r] ?? {}), [key]: value };
      perRoleDirty[r] = true;
      onChange();
    }

    /** @param {PropControl} def */
    function maakControl(def) {
      const wrap = document.createElement("label");
      const inp = document.createElement("input");
      if (def.type === "check") {
        wrap.className = "illustrator-preview-props__rij illustrator-preview-props__rij--check";
        inp.dataset.propKey = def.key;
        inp.type = "checkbox";
        inp.checked = Boolean(state[def.key]);
        inp.addEventListener("change", () => zetRolVeld(def.key, inp.checked));
        wrap.append(inp, document.createTextNode(` ${def.label}`));
        return wrap;
      }
      wrap.className =
        def.plek === "font"
          ? "illustrator-preview-props__rij illustrator-font-role-props__font-slider"
          : "illustrator-preview-props__rij";
      if (def.plek === "font") wrap.dataset.fontSlider = def.key;
      const lab = document.createElement("span");
      lab.className = "illustrator-preview-props__label";
      const min = def.min ?? 0;
      const waarde = state[def.key] ?? min;
      // Lettergrootte intern in mil × --xw (CAT), getoond als factor × --fh (schaalmethodiek).
      const toon = (/** @type {number} */ v) => (def.key === "fh" ? fhFactor(v) : v);
      lab.textContent = def.type === "range"
        ? `${def.label} (${toon(Number(waarde))})`
        : def.label;
      inp.dataset.propKey = def.key;
      inp.type = def.type;
      inp.min = String(min);
      inp.max = String(def.max ?? 100);
      inp.step = String(def.step ?? 1);
      inp.value = String(waarde);
      if (def.type === "number") inp.className = "illustrator-font-role-props__number";
      inp.addEventListener("input", () => {
        const n = Number(inp.value);
        const v = Number.isFinite(n) ? n : min;
        zetRolVeld(def.key, v);
        if (def.type === "range") lab.textContent = `${def.label} (${toon(v)})`;
      });
      wrap.append(lab, inp);
      return wrap;
    }

    /* Font-rij: eerste control (lettergrootte) vóór Fontgewicht, de rest erna in tabelvolgorde. */
    let anker = weightRij;
    CONTROLS.filter((def) => def.plek === "font").forEach((def, i) => {
      const el = maakControl(def);
      if (i === 0) {
        fontSlidersRow.insertBefore(el, weightRij);
      } else {
        anker.insertAdjacentElement("afterend", el);
        anker = el;
      }
    });

    const catOpacityFields = FONT_ROLE_CAT_OPACITY_SECTIONS[0]?.fields ?? [];
    const fontOpacityFields = pickFontRoleOpacityFields(
      catOpacityFields,
      FONT_ROLE_FONT_ROW_OPACITY_KEYS,
    );
    mountFontRoleOpacityControls(fontSlidersRow, {
      fields: fontOpacityFields,
      state,
      onInput: bijOpacity,
      compact: true,
    });

    const restOpacityFields = omitFontRoleOpacityFields(
      catOpacityFields,
      FONT_ROLE_FONT_ROW_OPACITY_KEYS,
    );
    mountFontRoleOpacityControls(effectSliders, {
      fields: restOpacityFields,
      state,
      onInput: bijOpacity,
    });

    for (const def of CONTROLS) {
      if (def.plek === "effect") effectSliders.append(maakControl(def));
    }
    /* Controls blijven altijd bewerkbaar (preset = startpunt, geen vergrendeling). */
  }

  return {
    laadRol,
    picks: picksApi,
    /** Heeft deze rol al instellingen (site, preset of gebruiker)? @param {string} role */
    hasRole(role) {
      return Boolean(perRole[String(role ?? "").trim()]);
    },
    /**
     * Preset vult alle controls (complete state). Lettertype blijft buiten deze state.
     * @param {string} role @param {string} slug @param {object|null} [config]
     */
    applyPresetForRole(role, slug, config) {
      const r = String(role ?? "").trim();
      if (!r) return;
      const cfg = config !== undefined ? config : getConfig();
      const s = String(slug ?? "").trim();
      perRole[r] = stateVoorPreset(s, r, cfg);
      perRolePreset[r] = s;
      perRoleDirty[r] = false;
    },
    /** @param {string} role */
    isDirty(role) {
      return Boolean(perRoleDirty[String(role ?? "").trim()]);
    },
    /** @param {string} role */
    getPresetForRole(role) {
      return perRolePreset[String(role ?? "").trim()] ?? "";
    },
    /**
     * Wis effect-overrides; herstel site-CSS in het paneel als die bekend is.
     * Lettertype/gewicht blijven staan tenzij site-stijl ze zet.
     */
    resetOverridesOnly: () => {
      const rollen = Object.keys(perRoleSite);
      const actief = actieveRol;
      perRole = {};
      perRoleDirty = {};
      if (actief) perRolePreset[actief] = "";
      for (const r of rollen) {
        const s = perRoleSite[r];
        perRole[r] = plainPanelState(s.fillColor, s.uppercase);
        if (s.fontId) perRoleFontId[r] = s.fontId;
        if (Number.isFinite(s.weight)) perRoleFontWeight[r] = /** @type {number} */ (s.weight);
        if (s.bg) perRoleBg[r] = s.bg;
        perRoleDirty[r] = false;
      }
    },
    /**
     * Opmaak zoals de live site de rol toont → complete plain paneel-state
     * (lettertype, gewicht, letterkleur, hoofdletters, neutrale effect-sliders).
     * @param {string} role
     * @param {{ fontId: string, weight: number, fillColor: string, uppercase: boolean, bg?: string, fh?: number, letterSpacingEm?: number }} stijl
     */
    applySiteStijl(role, stijl) {
      const r = String(role ?? "").trim();
      if (!r) return;
      perRoleSite[r] = {
        fontId: stijl.fontId,
        weight: stijl.weight,
        fillColor: stijl.fillColor,
        uppercase: stijl.uppercase,
        bg: stijl.bg,
      };
      if (stijl.fontId) perRoleFontId[r] = stijl.fontId;
      if (Number.isFinite(stijl.weight)) perRoleFontWeight[r] = stijl.weight;
      if (stijl.bg) perRoleBg[r] = stijl.bg;
      perRole[r] = plainPanelState(stijl.fillColor, stijl.uppercase);
      // Echte grootte/letterafstand uit de site (dataroles.css) als startwaarde.
      if (Number.isFinite(stijl.fh) && stijl.fh > 0) perRole[r].fh = stijl.fh;
      if (Number.isFinite(stijl.letterSpacingEm)) perRole[r].letterSpacingEm = stijl.letterSpacingEm;
      perRoleDirty[r] = false;
    },
    /** @param {string} role @param {string} fontId */
    setFontId(role, fontId) {
      const r = String(role ?? "").trim();
      const id = String(fontId ?? "").trim();
      if (!r) return;
      if (id) perRoleFontId[r] = id;
      else delete perRoleFontId[r];
    },
    resetAll: () => {
      perRole = {};
      perRoleFontId = {};
      perRoleFontWeight = {};
      perRoleBg = {};
      perRoleSite = {};
      perRoleDirty = {};
      perRolePreset = {};
      actieveRol = "";
    },
    /**
     * Alleen lettertype/gewicht uit site-cat-config als er geen live CSS is.
     * Geen CAT-effectvelden in het paneel — die komen pas via een preset.
     * @param {{ config: object|null, role: string, scopedHtml?: string, fullIndexHtml?: string, target?: { kind?: string, id?: string }|null }} opts
     */
    applyFromSite(opts) {
      const r = String(opts.role ?? "").trim();
      if (!r || !opts.config) return;
      if (perRoleSite[r]) return;
      const font = opts.config.font;
      const fid = String(font?.id ?? "").trim();
      if (fid) {
        perRoleFontId[r] = fid;
        if (font?.weight != null && Number.isFinite(Number(font.weight))) {
          perRoleFontWeight[r] = Number(font.weight);
        }
      }
      if (!perRole[r]) perRole[r] = plainPanelState();
    },
  };
}