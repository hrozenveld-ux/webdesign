/* ============================================================
 * module:    illustrator-font-manifest
 * doel:      lettertypen voor font-role: site multimedia/fonts (+ manifest),
 *            aangevuld met methodiek/fonts; @font-face op de pagina
 * exports:   laadFontsVoorSite, laadIllustratorFonts, getIllustratorFonts,
 *            getIllustratorFontById, getDefaultFontRoleFontId, zorgVoorFontEntry,
 *            fontEntryToCatFont, ensureIllustratorFontFace, ensureIllustratorFontReady
 * ============================================================ */

import { illustratorUrl } from "./illustrator-url.js";

/** @typedef {{ id: string, label: string, family: string, file: string, weight?: number, style?: string }} FontEntry */

/** Standaard in font-role lettertype-keuze (catalog label). */
export const FONT_ROLE_DEFAULT_FONT_LABEL = "Anita NL semi square";

/**
 * Geen vaste extra fonts meer: de lijst komt uit de fontmap van de site (+ manifest), en daar
 * staan alleen fonts met een weblicentie (zie multimedia/fonts/LICENTIE.txt). Fonts zonder
 * weblicentie staan in WebDesign/fonts-zonder-weblicentie/ en komen via de catalogus als "proef".
 */
const FALLBACK_FONTS = /** @type {FontEntry[]} */ ([]);

/** Gewicht uit de bestandsnaam (Carlito-Bold, Tomorrow-SemiBold, …); eerste treffer wint. */
const NAAM_GEWICHT = /** @type {[RegExp, number][]} */ ([
  [/(extra|ultra)[-_ ]?bold$/i, 800],
  [/(semi|demi)[-_ ]?bold$/i, 600],
  [/bold$/i, 700],
  [/(black|heavy)$/i, 900],
  [/medium$/i, 500],
  [/(extra|ultra)[-_ ]?light$/i, 200],
  [/light$/i, 300],
  [/thin$/i, 100],
]);

/**
 * Familie-basis + gewicht uit de naam: Carlito-Regular en Carlito-Bold → basis "carlito".
 * @param {{ file?: string, label?: string }} entry
 * @returns {{ basis: string, gewicht: number | null }}
 */
function naamGewicht(entry) {
  const naam = String(entry.file || entry.label || "")
    .split("/")
    .pop()
    .replace(/\.[^.]+$/, "")
    .replace(/[-_ ]?(regular|normal|book|roman)$/i, "");
  const norm = (/** @type {string} */ s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const [re, gewicht] of NAAM_GEWICHT) {
    if (re.test(naam)) return { basis: norm(naam.replace(re, "")), gewicht };
  }
  return { basis: norm(naam), gewicht: null };
}

/** @type {FontEntry[]} */
let fonts = [];
/** @type {string} */
let activeSiteId = "";
/** @type {"site"|"methodiek"|""} */
let activeSource = "";
/** Relatief t.o.v. methodiek-root, bv. websites/x/multimedia/fonts of fonts */
let activeBase = "fonts";

/** @param {FontEntry[]} primary @param {FontEntry[]} fallback */
function mergeFontLists(primary, fallback) {
  const seen = new Set();
  const out = [];
  for (const entry of [...primary, ...fallback]) {
    if (!entry?.id || seen.has(entry.id)) continue;
    seen.add(entry.id);
    out.push(entry);
  }
  return out;
}

/** @param {string} siteId */
function siteFontsBase(siteId) {
  return `../websites/${siteId}/multimedia/fonts`;
}

/** @param {string} siteId */
async function laadSiteManifest(siteId) {
  try {
    const r = await fetch(illustratorUrl(`${siteFontsBase(siteId)}/manifest.json`).href, {
      cache: "no-store",
    });
    if (!r.ok) return [];
    const data = await r.json();
    return Array.isArray(data.fonts) ? data.fonts : [];
  } catch {
    return [];
  }
}

/** @param {string} siteId */
async function laadSiteCatalog(siteId) {
  try {
    const url = illustratorUrl("illustrator-fonts-catalog.php").href;
    const r = await fetch(`${url}?site=${encodeURIComponent(siteId)}`, { cache: "no-store" });
    if (!r.ok) return { fonts: [], base: siteFontsBase(siteId) };
    const data = await r.json();
    return {
      fonts: Array.isArray(data.fonts) ? data.fonts : [],
      base: typeof data.base === "string" && data.base ? data.base : siteFontsBase(siteId),
    };
  } catch {
    return { fonts: [], base: siteFontsBase(siteId) };
  }
}

async function laadMethodiekManifest() {
  try {
    const r = await fetch(illustratorUrl("fonts/manifest.json").href, { cache: "no-store" });
    if (!r.ok) return [];
    const data = await r.json();
    return Array.isArray(data.fonts) ? data.fonts : [];
  } catch {
    return [];
  }
}

async function laadMethodiekCatalog() {
  try {
    const r = await fetch(illustratorUrl("fonts/catalog.php").href, { cache: "no-store" });
    if (!r.ok) return [];
    const data = await r.json();
    return Array.isArray(data.fonts) ? data.fonts : [];
  } catch {
    return [];
  }
}

let laadTeller = 0;

/**
 * Alleen de laatst gestarte lading zet de actieve lijst (snelle site-wissel).
 * @param {string} [siteId]
 * @returns {Promise<FontEntry[]>}
 */
export async function laadIllustratorFonts(siteId = "") {
  const mijn = ++laadTeller;
  const site = String(siteId ?? "").trim();
  /** @type {FontEntry[]} */
  let lijst = [];
  let bron = /** @type {"site"|"methodiek"} */ ("methodiek");
  let base = "fonts";

  if (site) {
    const manifest = await laadSiteManifest(site);
    const scanned = await laadSiteCatalog(site);
    const primary = mergeFontLists(manifest, scanned.fonts);
    if (primary.length) {
      lijst = mergeFontLists(primary, FALLBACK_FONTS);
      bron = "site";
      base = scanned.base || siteFontsBase(site);
    }
  }

  if (!lijst.length) {
    const methodiekManifest = await laadMethodiekManifest();
    const methodiekScanned = await laadMethodiekCatalog();
    lijst = mergeFontLists(mergeFontLists(methodiekManifest, methodiekScanned), FALLBACK_FONTS);
  }
  lijst = lijst.map((f) => ({ ...f, weight: naamGewicht(f).gewicht ?? f.weight ?? 400 }));
  lijst.sort((a, b) => a.label.localeCompare(b.label, "nl"));

  if (mijn === laadTeller) {
    fonts = lijst;
    activeSiteId = site;
    activeSource = bron;
    activeBase = base;
  }
  return lijst;
}

/** @type {{ siteId: string, promise: Promise<FontEntry[]> } | null} */
let laadVoorSite = null;

/**
 * Eén keer per site laden (gedeelde promise); @font-face van de vorige site weg.
 * @param {string} [siteId]
 * @returns {Promise<FontEntry[]>}
 */
export function laadFontsVoorSite(siteId = "") {
  const site = String(siteId ?? "").trim();
  if (laadVoorSite?.siteId === site) return laadVoorSite.promise;
  clearIllustratorFontFaces();
  laadVoorSite = { siteId: site, promise: laadIllustratorFonts(site) };
  return laadVoorSite.promise;
}

/**
 * CAT-font (cat-config.font) die niet in de lijst staat alsnog kiesbaar maken.
 * @param {{ id?: string, family?: string, file?: string, weight?: number, style?: string } | null | undefined} font
 * @returns {string} font-id in de lijst, of ""
 */
export function zorgVoorFontEntry(font) {
  const id = String(font?.id ?? "").trim();
  if (!id) return "";
  if (getIllustratorFontById(id)) return id;
  if (!font?.family || !font?.file) return "";
  fonts.push({
    id,
    label: font.family.replace(/^Lab/, ""),
    family: font.family,
    file: font.file,
    weight: font.weight ?? 400,
    style: font.style ?? "normal",
  });
  fonts.sort((a, b) => a.label.localeCompare(b.label, "nl"));
  return id;
}

/**
 * Lettertype zoals de live site het rendert (computed font-family) kiesbaar maken.
 * Bekend lettertype → bestaand id; anders "<familie> (site)" zonder bestand (systeemfont).
 * @param {string} cssFamily — bv. 'system-ui, sans-serif' of '"LabTomorrowsemibold", serif'
 * @returns {string} font-id, of ""
 */
export function zorgVoorSiteFont(cssFamily) {
  const family = String(cssFamily ?? "").split(",")[0].trim().replace(/^["']|["']$/g, "");
  if (!family) return "";
  const want = family.toLowerCase();
  const bekend = fonts.find(
    (f) => f.family.toLowerCase() === want || f.label.toLowerCase() === want,
  );
  if (bekend) return bekend.id;
  const id = `site-${want.replace(/[^a-z0-9]+/g, "-")}`;
  if (!getIllustratorFontById(id)) {
    fonts.push({ id, label: `${family} (site)`, family, file: "", weight: 400, style: "normal" });
  }
  return id;
}

/**
 * Gewichten van de echte bestanden van deze familie (Carlito-Regular 400 / Carlito-Bold 700).
 * null = traploos (variabel font of systeemfont zonder bestand).
 * @param {string} id
 * @returns {number[] | null}
 */
export function faceGewichtenVoorFont(id) {
  const entry = getIllustratorFontById(id);
  if (!entry?.file || /variable/i.test(entry.file)) return null;
  const { basis } = naamGewicht(entry);
  const set = new Set([entry.weight ?? 400]);
  for (const f of fonts) {
    if (f.file && naamGewicht(f).basis === basis) set.add(f.weight ?? 400);
  }
  return [...set].sort((a, b) => a - b);
}

/**
 * Welke face de browser kiest voor `w` (CSS font-matching op gewicht).
 * @param {number} w
 * @param {number[]} faces — oplopend
 */
export function gekozenFace(w, faces) {
  if (faces.includes(w)) return w;
  const af = [...faces].reverse();
  if (w >= 400 && w <= 500) {
    return (
      faces.find((f) => f > w && f <= 500) ??
      af.find((f) => f < w) ??
      faces.find((f) => f > 500) ??
      faces[0]
    );
  }
  if (w < 400) return af.find((f) => f < w) ?? faces.find((f) => f > w) ?? faces[0];
  return faces.find((f) => f > w) ?? af.find((f) => f < w) ?? faces[0];
}

/** @returns {FontEntry[]} */
export function getIllustratorFonts() {
  return fonts;
}

export function getIllustratorFontSource() {
  return { siteId: activeSiteId, source: activeSource, base: activeBase };
}

/** @param {FontEntry[]} [list] */
export function getDefaultFontRoleFontId(list = fonts) {
  const want = FONT_ROLE_DEFAULT_FONT_LABEL.trim().toLowerCase();
  const byLabel = list.find((f) => String(f.label ?? "").trim().toLowerCase() === want);
  if (byLabel?.id) return byLabel.id;
  const slug = want.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const byId = list.find((f) => f.id === slug);
  if (byId?.id) return byId.id;
  return list[0]?.id ?? "";
}

/** @param {string} id */
export function getIllustratorFontById(id) {
  const key = String(id ?? "").trim();
  if (!key) return null;
  return fonts.find((f) => f.id === key) ?? null;
}

/** @param {FontEntry} entry */
export function fontEntryToCatFont(entry) {
  return {
    id: entry.id,
    family: entry.family,
    file: entry.file,
    weight: entry.weight ?? 400,
    style: entry.style ?? "normal",
  };
}

/** Pad-logica: site multimedia/fonts of methodiek/fonts (+ legacy ../). */
export function resolveIllustratorFontFileUrl(file) {
  const f = String(file ?? "").trim();
  if (!f) return "";
  if (/^https?:\/\//i.test(f)) return f;
  if (f.startsWith("../")) {
    return illustratorUrl(f.replace(/^\.\.\//, "")).href;
  }
  if (f.includes("/")) {
    return illustratorUrl(f).href;
  }
  const base = activeBase || "fonts";
  return illustratorUrl(`${base}/${f}`).href;
}

/**
 * Relatief pad voor @font-face op de SITE (t.o.v. index.php): alleen bestandsnaam →
 * multimedia/fonts/<file>. ActiveBase is bv. ../websites/x/multimedia/fonts.
 */
export function siteFontRelPath(file) {
  const f = String(file ?? "").trim();
  if (!f || /^https?:\/\//i.test(f)) return "";
  const naam = f.split("/").pop() ?? f;
  return `multimedia/fonts/${naam}`;
}

function fontFormatFromPath(file) {
  const ext = String(file ?? "").split(".").pop()?.toLowerCase() ?? "";
  if (ext === "otf") return "opentype";
  if (ext === "woff") return "woff";
  if (ext === "woff2") return "woff2";
  return "truetype";
}

/** Wis eerdere @font-face tags van deze module (site-wissel). */
export function clearIllustratorFontFaces() {
  document.querySelectorAll('style[id^="illustrator-font-face-"]').forEach((el) => el.remove());
}

/**
 * Gewicht van het bestand zelf, nooit het gekozen gewicht van de rol: anders claimt een
 * regular-bestand bv. 800 en tekent de browser geen (synthetisch) vet. Variabel → bereik.
 * @param {{ id?: string, file?: string, weight?: number }} entry
 */
function faceWeight(entry) {
  if (/variable/i.test(String(entry.file ?? ""))) return "100 900";
  const bestand = entry.id ? getIllustratorFontById(entry.id) : null;
  return String(bestand?.weight ?? naamGewicht(entry).gewicht ?? 400);
}

/**
 * @param {string} styleId
 * @param {string} family
 * @param {{ id?: string, file: string, style?: string }} bestand
 */
function declareerFace(styleId, family, bestand) {
  const abs = resolveIllustratorFontFileUrl(bestand.file);
  if (!abs) return;
  const css = `
@font-face {
  font-family: "${family}";
  src: url("${abs}") format("${fontFormatFromPath(bestand.file)}");
  font-weight: ${faceWeight(bestand)};
  font-style: ${bestand.style ?? "normal"};
  font-display: swap;
}`;
  let style = document.getElementById(styleId);
  if (!style) {
    style = document.createElement("style");
    style.id = styleId;
    document.head.append(style);
  }
  style.textContent = css;
}

/**
 * @font-face voor het lettertype + zijn gewicht-broers (Carlito-Bold bij Carlito-Regular) onder
 * dezelfde familie: vanaf gewicht 600 kiest de browser dan het echte vette bestand.
 * @param {FontEntry | { id?: string, family: string, file: string, weight?: number, style?: string }} entry
 */
export function ensureIllustratorFontFace(entry) {
  if (!entry?.family || !entry?.file) return;
  const key = entry.id ?? entry.family;
  declareerFace(`illustrator-font-face-${key}`, entry.family, entry);
  const { basis } = naamGewicht(entry);
  for (const broer of fonts) {
    if (broer.id === entry.id || !broer.file || naamGewicht(broer).basis !== basis) continue;
    declareerFace(`illustrator-font-face-${key}--${broer.id}`, entry.family, broer);
  }
}

/** @param {FontEntry} entry */
export async function ensureIllustratorFontReady(entry) {
  if (!entry?.family) return;
  ensureIllustratorFontFace(entry);
  const stack = `"${entry.family}", system-ui, sans-serif`;
  try {
    await document.fonts.load(`${entry.weight ?? 400} 16px ${stack}`);
  } catch {
    /* ignore */
  }
}
