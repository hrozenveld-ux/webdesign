/* ============================================================
 * module:    cat-merge
 * doel:      global + rij-defaults + overrides → typography
 * exports:   mergeRowTypography, buildCatConfig
 * ============================================================ */

import { ROW_BG, GLOBAL_DEFAULTS, getPodiumRows } from "./cat-rows.js";

export function mergeRowTypography(global, rowIndex, overrides = {}) {
  const rows = getPodiumRows();
  const row = rows[rowIndex];
  if (!row) throw new Error(`podium row ${rowIndex} ontbreekt — laad podium-rows.json`);
  const base = row.defaults ?? {};
  const g = global;
  const o = overrides;
  const useRijGlow = o.useRijGlow ?? g.useRijGlow;
  const useRijFill = o.useRijFill ?? g.useRijFill;
  const rijEind = row.rij["--rij-eind"];
  const lockCrystal = Boolean(g.lockNavCrystal);
  return {
    fh: o.fh ?? g.fh,
    edgeW: o.edgeW ?? g.edgeW,
    edgeOpacity: o.edgeOpacity ?? (lockCrystal ? g.edgeOpacity : base.edgeOpacity ?? g.edgeOpacity),
    edgeColor: o.edgeColor ?? (lockCrystal ? g.edgeColor : base.edgeColor ?? g.edgeColor),
    edgeLight: o.edgeLight ?? (lockCrystal ? g.edgeLight : base.edgeLight ?? g.edgeLight),
    fillColor:
      o.fillColor !== undefined
        ? o.fillColor
        : useRijFill
          ? rijEind
          : lockCrystal
            ? g.fillColor
            : (base.fillColor ?? g.fillColor),
    fillOpacity: o.fillOpacity ?? (lockCrystal ? g.fillOpacity : base.fillOpacity ?? g.fillOpacity),
    mistW: o.mistW ?? (lockCrystal ? g.mistW : base.mistW ?? g.mistW),
    mistOpacity: o.mistOpacity ?? (lockCrystal ? g.mistOpacity : base.mistOpacity ?? g.mistOpacity),
    haloStrength: o.haloStrength ?? (lockCrystal ? g.haloStrength : base.haloStrength ?? g.haloStrength),
    mistBlur: o.mistBlur ?? g.mistBlur,
    glowR: o.glowR ?? g.glowR,
    glowColor:
      o.glowColor !== undefined
        ? o.glowColor
        : useRijGlow
          ? (base.glowColor ?? rijEind)
          : g.glowColor,
    glowStrength: o.glowStrength ?? g.glowStrength,
    letterSpacingEm: o.letterSpacingEm ?? g.letterSpacingEm,
    uppercase: o.uppercase ?? g.uppercase,
    adaptiveBlend: o.adaptiveBlend ?? g.adaptiveBlend,
    useRijGlow,
    useRijFill,
    sparkStrength: o.sparkStrength ?? g.sparkStrength ?? 0,
    sparkDur: o.sparkDur ?? g.sparkDur ?? 2.8,
    glintDur: o.glintDur ?? g.glintDur ?? 16,
    prismStrength: o.prismStrength ?? g.prismStrength ?? 0,
    glintStrength: o.glintStrength ?? g.glintStrength ?? 0,
    bloomStrength: o.bloomStrength ?? g.bloomStrength ?? 0,
    facetOpacity: o.facetOpacity ?? g.facetOpacity ?? 0.36,
    glassOpacity: o.glassOpacity ?? g.glassOpacity ?? 0,
    glassBlur: o.glassBlur ?? g.glassBlur ?? 0,
    reflectStrength: o.reflectStrength ?? g.reflectStrength ?? 0,
    reflectColor: o.reflectColor ?? g.reflectColor ?? "#ffffff",
    bandCount: o.bandCount ?? g.bandCount ?? 3,
    catRender: o.catRender ?? g.catRender ?? "css",
  };
}

/**
 * @param {object} opts
 * @param {string} [opts.preset]
 * @param {object} opts.global — lab state / preset + defaults
 * @param {object} [opts.font]
 * @param {Record<string, object>} [opts.rowOverrides]
 */
export function buildCatConfig({ preset = null, global, font = null, rowOverrides = {} }) {
  const g = { ...GLOBAL_DEFAULTS, ...global };
  return {
    version: 1,
    preset,
    font,
    global: {
      fh: g.fh,
      edgeW: g.edgeW,
      edgeOpacity: g.edgeOpacity,
      edgeColor: g.edgeColor,
      edgeLight: g.edgeLight,
      fillColor: g.fillColor,
      fillOpacity: g.fillOpacity,
      useRijFill: g.useRijFill,
      mistW: g.mistW,
      mistOpacity: g.mistOpacity,
      haloStrength: g.haloStrength,
      mistBlur: g.mistBlur,
      glowColor: g.glowColor,
      glowR: g.glowR,
      glowStrength: g.glowStrength,
      letterSpacingEm: g.letterSpacingEm,
      uppercase: g.uppercase,
      adaptiveBlend: g.adaptiveBlend,
      useRijGlow: g.useRijGlow,
      sparkStrength: g.sparkStrength,
      sparkDur: g.sparkDur,
      glintDur: g.glintDur,
      prismStrength: g.prismStrength,
      glintStrength: g.glintStrength,
      bloomStrength: g.bloomStrength,
      catRender: g.catRender ?? "css",
    },
    rows: getPodiumRows().map((row, i) => ({
      id: row.id,
      label: row.label,
      rijTokens: row.rij,
      foto: row.foto ?? null,
      fotoOverlay: row.fotoOverlay ?? null,
      typography: mergeRowTypography(g, i, rowOverrides[row.id] ?? {}),
      override: rowOverrides[row.id] ?? null,
    })),
  };
}