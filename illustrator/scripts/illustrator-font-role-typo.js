/* ============================================================
 * module:    illustrator-font-role-typo
 * doel:      CAT-typografie helpers zonder cat-config importketen
 * exports:   typographyUitGlobal, withStyleRoles, labVarsVoorRol
 * ============================================================ */

import { labVarsFromTypography, strokeColor } from "./cat-tokens.js";

/**
 * labVarsFromTypography + Mist-dekking op de mist-rand: cat-tokens gebruikt
 * mistOpacity alleen als halo-terugval, waardoor de Mist-slider niets deed.
 * Preview én export gebruiken dit, zodat de site hetzelfde krijgt.
 * @param {Record<string, unknown>} typo
 * @param {{ family?: string, weight?: number }} [font]
 */
export function labVarsVoorRol(typo, font = {}) {
  const vars = labVarsFromTypography(typo, font);
  const mist = Number(typo.mistOpacity);
  if (Number.isFinite(mist)) {
    vars["--lab-mist-stroke"] = strokeColor(String(typo.edgeLight ?? "#ffffff"), Math.min(1, Math.max(0, mist)));
  }
  return vars;
}

/** @param {object} g */
export function typographyUitGlobal(g) {
  if (!g) return {};
  return {
    fh: g.fh,
    edgeW: g.edgeW,
    edgeOpacity: g.edgeOpacity,
    edgeColor: g.edgeColor,
    edgeLight: g.edgeLight,
    fillColor: g.fillColor,
    fillOpacity: g.fillOpacity,
    mistW: g.mistW,
    mistOpacity: g.mistOpacity,
    haloStrength: g.haloStrength,
    mistBlur: g.mistBlur,
    glowR: g.glowR,
    glowColor: g.glowColor,
    useRijFill: g.useRijFill,
    useRijGlow: g.useRijGlow,
    glowStrength: g.glowStrength,
    letterSpacingEm: g.letterSpacingEm,
    uppercase: g.uppercase,
    adaptiveBlend: g.adaptiveBlend,
    sparkStrength: g.sparkStrength,
    sparkDur: g.sparkDur,
    glintDur: g.glintDur,
    prismStrength: g.prismStrength,
    glintStrength: g.glintStrength,
    bloomStrength: g.bloomStrength,
    catRender: g.catRender,
    facetOpacity: g.facetOpacity,
    glassOpacity: g.glassOpacity,
    glassBlur: g.glassBlur,
    reflectStrength: g.reflectStrength,
    reflectColor: g.reflectColor,
    bandCount: g.bandCount,
    sierMetal: g.sierMetal,
  };
}

/** @param {object|null|undefined} config */
const STANDAARD_ROLES = ["kop", "subkop", "txt", "menu", "bedrijfsnaam"];

/**
 * styleRoles aanvullen: elke missende role (standaard óf site-custom zoals ptxt/mtxt)
 * krijgt de global-typografie als fallback, zodat elke data-role een geldige stijl heeft.
 * @param {object|null} config
 * @param {string[]} [extraRoles] — data-roles uit de site (on-the-fly)
 */
export function withStyleRoles(config, extraRoles = []) {
  const base = config && typeof config === "object" ? config : {};
  const t = typographyUitGlobal(base.global ?? {});
  const hebben = base.styleRoles && typeof base.styleRoles === "object" ? base.styleRoles : {};
  const alle = [...STANDAARD_ROLES, ...extraRoles];
  const styleRoles = { ...hebben };
  for (const r of alle) {
    if (r && !styleRoles[r]) styleRoles[r] = { ...t };
  }
  return { ...base, styleRoles };
}