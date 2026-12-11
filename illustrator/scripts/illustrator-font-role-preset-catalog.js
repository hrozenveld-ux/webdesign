/* ============================================================
 * module:    illustrator-font-role-preset-catalog
 * doel:      zelfde preset-lijst als fontart.html (.fontlab__presets)
 * exports:   FONTART_PRESET_OPTIONS, getFontRolePresetTypo, isFontRoleCatPreset
 * ============================================================ */

/** @type {{ value: string, label: string }[]} */
export const FONTART_PRESET_OPTIONS = [
  { value: "", label: "— geen effect —" },
  { value: "fontart-mix", label: "Mix (aanbevolen)" },
  { value: "rose-goud", label: "Roségoud" },
  { value: "kristal-art", label: "Kristal-stack" },
  { value: "kristal-helder", label: "Kristal helder" },
  { value: "omlijnd-vulling", label: "Omlijnd + vulling" },
  { value: "glas", label: "Glas-menu" },
  { value: "kristal", label: "Kristal" },
  { value: "kristal-prisma", label: "Kristal prisma" },
  { value: "contour", label: "Alleen contour" },
  { value: "goud", label: "Sierletter — goud" },
  { value: "zilver", label: "Sierletter — zilver" },
];

/** Presets met eigen cat-config.*.json — overige presets: alleen PRESET_TYPO (geen kristal-default merge). */
export const FONT_ROLE_CAT_JSON_PRESETS = new Set([
  "kristal",
  "kristal-helder",
  "kristal-prisma",
]);

/**
 * Vaste eindstand zoals sierletter-model (.vlak--vast, --d:1) + font-generator .fontlab-sier.
 * Geen CAT-contour/gloed; metaal via .fontlab-sier--goud|--zilver.
 * Kleuren = metaalpalet (controls tonen wat de preview tekent).
 */
export const FONT_ROLE_SIER_PRESET_BASE = {
  catRender: "sier",
  fh: 30,
  letterSpacingEm: 0.05,
  uppercase: true,
  edgeW: 0,
  edgeOpacity: 0,
  mistW: 0,
  mistOpacity: 0,
  haloStrength: 0,
  fillOpacity: 0,
  glowR: 0,
  glowStrength: 0,
  sparkStrength: 0,
  adaptiveBlend: false,
  useRijGlow: false,
  useRijFill: false,
};

/** Sierletter — goud (g-0…g-5). */
export const FONT_ROLE_SIER_GOUD_COLORS = Object.freeze({
  fillColor: "#d4b45c",
  edgeColor: "#9a7a28",
  edgeLight: "#edd9a0",
  glowColor: "#c09a38",
  reflectColor: "#edd9a0",
});

/** Sierletter — zilver (s-0…s-5). */
export const FONT_ROLE_SIER_ZILVER_COLORS = Object.freeze({
  fillColor: "#c2c8d0",
  edgeColor: "#6d7582",
  edgeLight: "#dde2e8",
  glowColor: "#9aa3ae",
  reflectColor: "#dde2e8",
});

/** @param {string} slug */
export function isFontRoleSierPresetSlug(slug) {
  const k = String(slug ?? "").trim();
  return k === "goud" || k === "zilver";
}

/** Typografievelden uit font-generator applyStylePreset (CAT-pad). */
const PRESET_TYPO = {
  glas: {
    fh: 32,
    edgeW: 0.26,
    edgeOpacity: 0.55,
    edgeColor: "#ffffff",
    edgeLight: "#ffffff",
    mistW: 0.14,
    mistOpacity: 0.35,
    fillColor: "#e8f0f8",
    fillOpacity: 0.12,
    glowR: 1.1,
    glowStrength: 0.35,
    glowColor: "#b8edff",
    uppercase: true,
    letterSpacingEm: 0.06,
    sparkStrength: 0.15,
    sparkDur: 3.4,
  },
  kristal: {
    catRender: "css",
    fh: 26,
    edgeW: 0.22,
    edgeOpacity: 0.72,
    edgeColor: "#ffffff",
    edgeLight: "#ffffff",
    mistW: 0.2,
    haloStrength: 0.75,
    fillColor: "#e8f4ff",
    fillOpacity: 0.22,
    glowR: 2.4,
    glowStrength: 0.85,
    glowColor: "#b8edff",
    useRijGlow: false,
    useRijFill: false,
    adaptiveBlend: false,
    uppercase: true,
    letterSpacingEm: 0.04,
    sparkStrength: 0.58,
    sparkDur: 2.6,
  },
  "kristal-prisma": {
    fh: 26,
    edgeW: 0.22,
    edgeOpacity: 0.92,
    edgeColor: "#ffffff",
    edgeLight: "#ffffff",
    mistW: 0.12,
    mistOpacity: 0.28,
    haloStrength: 0.62,
    fillColor: "#e8f4ff",
    fillOpacity: 0.04,
    glowR: 2,
    glowStrength: 0.48,
    glowColor: "#d4f0ff",
    useRijGlow: false,
    useRijFill: false,
    adaptiveBlend: false,
    uppercase: true,
    letterSpacingEm: 0.05,
    sparkStrength: 0.42,
    sparkDur: 10,
    glintDur: 16,
    prismStrength: 0.44,
    glintStrength: 0.32,
    bloomStrength: 0.28,
    catRender: "svg",
  },
  "kristal-art": {
    catRender: "crystal",
    fh: 30,
    edgeW: 0.22,
    edgeOpacity: 0.85,
    edgeColor: "#ffffff",
    fillColor: "#c9866f",
    fillOpacity: 0,
    glowR: 1.4,
    glowStrength: 0.55,
    glowColor: "#ffffff",
    adaptiveBlend: true,
    facetOpacity: 0.36,
    glassOpacity: 0,
    glassBlur: 0,
    reflectStrength: 0,
    reflectColor: "#ffffff",
    bandCount: 3,
    letterSpacingEm: 0.075,
    uppercase: true,
  },
  "fontart-mix": {
    catRender: "hybrid",
    fh: 30,
    edgeW: 0.22,
    edgeOpacity: 0.88,
    edgeColor: "#ffffff",
    edgeLight: "#fff4ea",
    fillColor: "#c9866f",
    fillOpacity: 0.72,
    facetOpacity: 0.24,
    glassOpacity: 0.05,
    glassBlur: 2,
    reflectStrength: 0.58,
    reflectColor: "#fff4ea",
    bandCount: 4,
    glowR: 1.2,
    glowStrength: 0.42,
    glowColor: "#f0c4a8",
    adaptiveBlend: true,
    letterSpacingEm: 0.06,
    uppercase: false,
    sparkStrength: 0.48,
    sparkDur: 9,
    glintDur: 14,
    glintStrength: 0.38,
    prismStrength: 0.36,
    bloomStrength: 0.22,
    haloStrength: 0.62,
    mistW: 0.12,
  },
  "rose-goud": {
    catRender: "crystal",
    fh: 30,
    edgeW: 0.18,
    edgeOpacity: 0.9,
    edgeColor: "#ffffff",
    edgeLight: "#fff4ea",
    fillColor: "#c9866f",
    fillOpacity: 0.88,
    facetOpacity: 0.22,
    glowStrength: 0.28,
    glowR: 0.9,
    glowColor: "#f0c4a8",
    glassOpacity: 0.06,
    reflectStrength: 0.72,
    reflectColor: "#fff4ea",
    bandCount: 4,
    adaptiveBlend: true,
    letterSpacingEm: 0.075,
    uppercase: false,
  },
  "kristal-helder": {
    fh: 26,
    edgeW: 0.16,
    edgeOpacity: 0.92,
    edgeColor: "#ffffff",
    edgeLight: "#ffffff",
    mistW: 0.12,
    mistOpacity: 0.28,
    haloStrength: 0.62,
    fillColor: "#e8f4ff",
    fillOpacity: 0.04,
    glowR: 2,
    glowStrength: 0.48,
    glowColor: "#d4f0ff",
    adaptiveBlend: false,
    uppercase: true,
    letterSpacingEm: 0.05,
    sparkStrength: 0.42,
    sparkDur: 12,
    glintDur: 16,
    prismStrength: 0.44,
    glintStrength: 0.32,
    bloomStrength: 0.28,
    catRender: "svg",
  },
  "omlijnd-vulling": {
    fh: 30,
    edgeW: 0.34,
    edgeOpacity: 0.95,
    edgeColor: "#1a1510",
    edgeLight: "#ffffff",
    mistW: 0.06,
    mistOpacity: 0.18,
    haloStrength: 0.3,
    fillColor: "#c45c3e",
    fillOpacity: 0.52,
    glowR: 0.45,
    glowStrength: 0.12,
    glowColor: "#1a1510",
    useRijGlow: false,
    useRijFill: false,
    adaptiveBlend: false,
    uppercase: true,
    letterSpacingEm: 0.03,
  },
  contour: {
    fh: 30,
    edgeW: 0.35,
    edgeOpacity: 0.75,
    edgeColor: "#ffffff",
    edgeLight: "#ffffff",
    mistW: 0,
    mistOpacity: 0,
    fillColor: "#000000",
    fillOpacity: 0,
    glowR: 0.5,
    glowStrength: 0.2,
    glowColor: "#ffffff",
    uppercase: true,
    sparkStrength: 0,
  },
  goud: {
    ...FONT_ROLE_SIER_PRESET_BASE,
    ...FONT_ROLE_SIER_GOUD_COLORS,
    sierMetal: "goud",
  },
  zilver: {
    ...FONT_ROLE_SIER_PRESET_BASE,
    ...FONT_ROLE_SIER_ZILVER_COLORS,
    sierMetal: "zilver",
  },
};

/* Preset-definities zijn read-only — UI/overrides muteren nooit de catalogus. */
Object.freeze(FONT_ROLE_SIER_PRESET_BASE);
for (const v of Object.values(PRESET_TYPO)) Object.freeze(v);
Object.freeze(PRESET_TYPO);

/** @param {string} slug */
export function isFontRoleCatPreset(slug) {
  return Boolean(String(slug ?? "").trim());
}

/**
 * Catalogus-typo voor controls/preview. Geen fontId, geen preview-tekst —
 * voorbeeldtekst blijft aan de data-role (#font-role-tekst).
 * @param {string} slug
 */
export function getFontRolePresetTypo(slug) {
  const key = String(slug ?? "").trim();
  if (!key) return {};
  const raw = PRESET_TYPO[key] ?? {};
  const {
    fontId: _fontId,
    previewText: _previewText,
    subPreviewText: _subPreviewText,
    bodyPreviewText: _bodyPreviewText,
    ...typo
  } = raw;
  return { ...typo };
}
