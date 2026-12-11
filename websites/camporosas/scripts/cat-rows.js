/* ============================================================
 * module:    cat-rows
 * doel:      podiumrijen uit podium-rows.json (lab + CAT-merge)
 * exports:   GLOBAL_DEFAULTS, loadPodiumRows, getPodiumRows, getMenuLabels, ROW_BG
 * ============================================================ */

export const PODIUM_ROWS_URL = new URL("../podium-rows.json", import.meta.url);

/** @type {Array<{ id: string, label: string, tabLabel?: string, rij: object, foto?: string|null, fotoOverlay?: string|null, defaults?: object }>} */
export let ROW_BG = [];

let menuLabels = ["Home", "Gids", "Acties", "Contact"];

/** Fallback als podium-rows.json niet laadt (file:// of offline). */
const EMBEDDED_PODIUM_ROWS = {
  menuLabels: ["Home", "Gids", "Acties", "Contact"],
  rows: [
    {
      id: "s1",
      label: "Rij 1 — donker",
      tabLabel: "Rij 1",
      rijTokens: {
        "--rij-bg": "#1c1f26",
        "--rij-eind": "#f5c542",
        "--rij-inhoud": "#c8cdd6",
        "--rij-beeld":
          "radial-gradient(ellipse 80% 50% at 20% 0%, rgb(255 255 255 / 0.06), transparent 55%)",
      },
      defaults: {
        edgeColor: "#f5c542",
        edgeLight: "#ffffff",
        edgeOpacity: 0.82,
        fillColor: "#fff8e6",
        fillOpacity: 0.22,
        glowColor: "#f5c542",
      },
    },
    {
      id: "s2",
      label: "Rij 2 — licht",
      tabLabel: "Rij 2",
      rijTokens: {
        "--rij-bg": "#f3efe6",
        "--rij-eind": "#1a1510",
        "--rij-inhoud": "#3d342c",
        "--rij-beeld": "radial-gradient(ellipse 70% 45% at 70% 0%, rgb(0 0 0 / 0.05), transparent 55%)",
      },
      defaults: { edgeColor: "#000000", glowColor: "#1a1510", edgeOpacity: 0.48 },
    },
    {
      id: "s3",
      label: "Rij 3 — foto",
      tabLabel: "Rij 3",
      rijTokens: {
        "--rij-bg": "#152238",
        "--rij-eind": "#e8dcc8",
        "--rij-inhoud": "#b8c4d6",
      },
      foto: "multimedia/hero1.jpg",
      fotoOverlay: "rgb(21 34 56 / 0.38)",
      defaults: {
        edgeColor: "#e8dcc8",
        edgeLight: "#ffffff",
        edgeOpacity: 0.78,
        fillColor: "#ffffff",
        fillOpacity: 0.18,
        glowColor: "#e8dcc8",
      },
    },
    {
      id: "s4",
      label: "Rij 4 — licht warm",
      tabLabel: "Rij 4",
      rijTokens: {
        "--rij-bg": "#faf6f1",
        "--rij-eind": "#8b3a2a",
        "--rij-inhoud": "#4a3a32",
      },
      foto: "multimedia/hero2.png",
      fotoOverlay: "rgb(250 246 241 / 0.28)",
      defaults: {
        edgeColor: "#2c1810",
        edgeLight: "#ffffff",
        edgeOpacity: 0.88,
        fillColor: "#3d2a22",
        fillOpacity: 0.28,
        glowColor: "#8b3a2a",
      },
    },
  ],
};

export const GLOBAL_DEFAULTS = {
  fh: 28,
  edgeW: 0.26,
  edgeOpacity: 0.55,
  edgeColor: "#000000",
  edgeLight: "#ffffff",
  fillColor: "#ffffff",
  fillOpacity: 0,
  useRijFill: false,
  mistW: 0.14,
  mistOpacity: 0.22,
  haloStrength: 0.55,
  mistBlur: 3.2,
  glowR: 1.1,
  glowColor: "#b8edff",
  glowStrength: 0.7,
  letterSpacingEm: 0.04,
  uppercase: true,
  adaptiveBlend: false,
  useRijGlow: true,
  sparkStrength: 0,
  sparkDur: 2.8,
  glintDur: 16,
  prismStrength: 0,
  glintStrength: 0,
  bloomStrength: 0,
  catRender: "css",
  facetOpacity: 0.36,
  glassOpacity: 0,
  glassBlur: 0,
  reflectStrength: 0,
  reflectColor: "#ffffff",
  bandCount: 3,
};

/**
 * @param {object} raw
 */
export function normalizePodiumRow(raw) {
  return {
    id: raw.id,
    label: raw.label ?? raw.id,
    tabLabel: raw.tabLabel ?? raw.label ?? raw.id,
    rij: raw.rijTokens ?? raw.rij ?? {},
    foto: raw.foto ?? null,
    fotoOverlay: raw.fotoOverlay ?? null,
    defaults: raw.defaults ?? {},
  };
}

/**
 * @param {object} data — parsed podium-rows.json
 */
export function applyPodiumRowsData(data) {
  ROW_BG = (data?.rows ?? []).map(normalizePodiumRow);
  if (Array.isArray(data?.menuLabels) && data.menuLabels.length) {
    menuLabels = data.menuLabels;
  }
  return ROW_BG;
}

export function getPodiumRows() {
  return ROW_BG;
}

export function getMenuLabels() {
  return menuLabels;
}

/** @returns {Promise<typeof ROW_BG>} */
export async function loadPodiumRows(url = PODIUM_ROWS_URL) {
  try {
    const r = await fetch(url);
    if (r.ok) return applyPodiumRowsData(await r.json());
    console.warn(`podium-rows: HTTP ${r.status}`);
  } catch (err) {
    console.warn(err);
  }
  if (ROW_BG.length) return ROW_BG;
  return applyPodiumRowsData(EMBEDDED_PODIUM_ROWS);
}