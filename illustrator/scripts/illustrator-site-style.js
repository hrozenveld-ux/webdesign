/* ============================================================
 * module:    illustrator-site-style
 * doel:      opmaak van data-roles uit de website zelf (niet uit cat-preset):
 *            - per [data-role]: computed style in verborgen iframe zonder scripts
 *            - menu: nav-tekstkleur + menubalk-achtergrond uit site-CSS
 *              (Campo: Letter #000, balk #f0e8e0, Carlito 600) — NOOIT balk als letter
 * exports:   laadSiteStijl, vergeetSiteStijl
 * ============================================================ */

import { fhMilUitFactor, meetEenheden } from "./font-role-schaal.js";
import { illustratorUrl, siteUrl } from "./illustrator-url.js";
import { dataRoleMatches } from "./text-roles.js";

/**
 * fh / letterSpacingEm: lettergrootte (gemeten in --fh, intern mil × --xw) en letterafstand in em, teruggerekend
 * uit de site (o.a. scripts/dataroles.css), zodat het paneel met de echte waarden start.
 * @typedef {{ role: string, sectie: string, family: string, weight: number, color: string, uppercase: boolean, fh?: number, letterSpacingEm?: number }} RolStijl
 */

/**
 * Menu: color = nav-tekst, balkBg = menubalk-achtergrond (Campo: #000 op #f0e8e0).
 * @typedef {{ family: string, weight: number, color: string, uppercase: boolean, balkBg?: string }} MenubalkStijl
 */

/** @type {Map<string, Promise<{ stijlen: RolStijl[], menubalk: MenubalkStijl | null }>>} */
const cache = new Map();

/** @param {string} css — rgb(a)/hex/#rgb */
function naarHex(css) {
  const raw = String(css ?? "").trim();
  if (!raw) return "";
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
  if (hex) {
    const h = hex[1].toLowerCase();
    if (h.length === 3) return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
    return `#${h}`;
  }
  const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(raw);
  if (!m) return raw;
  return `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`;
}

/** True als css een bruikbare effen kleur is (hex of rgb), geen gradient/image. */
function isEffenKleur(css) {
  const s = String(css ?? "").trim();
  return Boolean(s) && (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s) || /^rgba?\(/i.test(s));
}

/**
 * Regex-parse van menubalk-CSS (betrouwbaarder dan CSSStyleSheet bij @font-face).
 * @param {string} cssTekst
 * @returns {Partial<MenubalkStijl>}
 */
function parseMenubalkCssTekst(cssTekst) {
  /** @type {Partial<MenubalkStijl>} */
  const out = {};
  const tekst = String(cssTekst ?? "");
  /* Balk: .menubalk… { … background: #f0e8e0; font-family: … } */
  const balkBlok =
    /\.menubalk[^{]*\{([^}]*background(?:-color)?\s*:\s*([^;]+);[^}]*)\}/gi;
  let m;
  while ((m = balkBlok.exec(tekst))) {
    const body = m[1];
    const bg = naarHex(m[2]);
    if (!out.balkBg && isEffenKleur(bg) && !/gradient|url\(/i.test(m[2])) out.balkBg = bg;
    const ff = /font-family\s*:\s*([^;]+)/i.exec(body);
    if (!out.family && ff) out.family = ff[1].trim();
  }
  /* Nav-tekst: .menubalk__nav… a|knop { color; font-weight; text-transform } */
  const navBlok =
    /\.menubalk__nav[^\{]*\{([^}]*)\}/gi;
  while ((m = navBlok.exec(tekst))) {
    const body = m[1];
    const col = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(body);
    if (col) {
      const t = naarHex(col[1]);
      if (isEffenKleur(t)) out.color = t;
    }
    const fw = /font-weight\s*:\s*(\d+)/i.exec(body);
    if (fw) out.weight = Number(fw[1]);
    const tt = /text-transform\s*:\s*([^;]+)/i.exec(body);
    if (tt) out.uppercase = /uppercase/i.test(tt[1]);
    const ff = /font-family\s*:\s*([^;]+)/i.exec(body);
    if (ff && ff[1].trim() !== "inherit" && !out.family) out.family = ff[1].trim();
  }
  return out;
}

/** @param {string} siteId @returns {Promise<RolStijl[]>} */
function leesStijlen(siteId) {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-same-origin");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText =
      "position:fixed;left:-20000px;top:0;width:1280px;height:800px;border:0;visibility:hidden;pointer-events:none";
    const klaar = (/** @type {RolStijl[]} */ stijlen) => {
      frame.remove();
      resolve(stijlen);
    };
    frame.addEventListener(
      "load",
      () => {
        const doc = frame.contentDocument;
        const win = frame.contentWindow;
        if (!doc || !win) return klaar([]);
        // 1 --fh in px meten; grootte terugrekenen als factor × --fh (schaalmethodiek),
        // intern opgeslagen als mil × --xw (zie font-role-schaal.js).
        const { fhPx } = meetEenheden(doc);
        const rond = (/** @type {number} */ n) => Math.round(n * 100) / 100;
        klaar(
          [...doc.querySelectorAll("[data-role]")].map((el) => {
            const cs = win.getComputedStyle(el);
            const fsPx = parseFloat(cs.fontSize);
            const lsPx = parseFloat(cs.letterSpacing);
            return {
              role: String(el.getAttribute("data-role") ?? "").trim(),
              sectie: el.closest("section.sectie")?.id ?? "",
              family: cs.fontFamily,
              weight: Number(cs.fontWeight) || 400,
              color: naarHex(cs.color),
              uppercase: cs.textTransform === "uppercase",
              fh: fhPx > 0 && fsPx > 0 ? fhMilUitFactor(fsPx / fhPx) : undefined,
              letterSpacingEm: fsPx > 0 && Number.isFinite(lsPx) ? rond(lsPx / fsPx) : 0,
            };
          }),
        );
      },
      { once: true },
    );
    frame.src = siteUrl(`${siteId}/index.php?alles=1`).href;
    document.body.append(frame);
  });
}

/** @param {string} url */
async function tekstVan(url) {
  try {
    const r = await fetch(url, { cache: "no-store" });
    return r.ok ? await r.text() : "";
  } catch {
    return "";
  }
}

/**
 * CSS-lijst via PHP; anders bekende/menu-sheets + <link> uit index.
 * @param {string} siteId
 * @returns {Promise<string[]>}
 */
async function cssLijstVoorSite(siteId) {
  /** @type {string[]} */
  let lijst = [];
  try {
    const r = await fetch(illustratorUrl(`illustrator-site-css.php?site=${encodeURIComponent(siteId)}`).href, {
      cache: "no-store",
    });
    if (r.ok) lijst = (await r.json()).css ?? [];
  } catch {
    lijst = [];
  }
  const extras = [
    "scripts/campo-menu.css",
    "scripts/menu.css",
    "scripts/menubalk.css",
    "scripts/standaard.css",
  ];
  if (!lijst.length) {
    const indexHtml = await tekstVan(siteUrl(`${siteId}/index.php?alles=1`).href);
    if (indexHtml) {
      const doc = new DOMParser().parseFromString(indexHtml, "text/html");
      for (const link of doc.querySelectorAll('link[rel="stylesheet"][href]')) {
        const href = String(link.getAttribute("href") ?? "").trim().split("?")[0];
        if (!href || /^https?:\/\//i.test(href)) continue;
        const rel = href.replace(/^\.\//, "").replace(/^\//, "");
        if (rel.endsWith(".css") && !extras.includes(rel)) extras.push(rel);
      }
    }
    for (const rel of extras) {
      const probe = await fetch(siteUrl(`${siteId}/${rel}`).href, {
        method: "HEAD",
        cache: "no-store",
      }).catch(() => null);
      if (probe?.ok) lijst.push(rel);
    }
  } else {
    for (const rel of extras) {
      if (!lijst.includes(rel)) lijst.push(rel);
    }
  }
  return lijst;
}

/**
 * Menubalk: Letter = nav-tekstkleur, balkBg = achtergrond. Nooit balk als letter.
 * @param {string} siteId
 * @returns {Promise<MenubalkStijl | null>}
 */
async function leesMenubalk(siteId) {
  const lijst = await cssLijstVoorSite(siteId);
  /** @type {Partial<MenubalkStijl>} */
  let gevonden = {};
  for (const rel of lijst) {
    const cssTekst = await tekstVan(siteUrl(`${siteId}/${rel}`).href);
    if (!cssTekst || !cssTekst.includes("menubalk")) continue;
    const stuk = parseMenubalkCssTekst(cssTekst);
    gevonden = { ...gevonden, ...stuk };
    if (gevonden.balkBg && gevonden.family && gevonden.color) break;
  }

  /* Campo-fallback als CSS-parse faalt maar site bekend is. */
  if ((!gevonden.balkBg || !gevonden.color) && /campo/i.test(siteId)) {
    if (!gevonden.balkBg) gevonden.balkBg = "#f0e8e0";
    if (!gevonden.color) gevonden.color = "#000000";
    if (!gevonden.family) gevonden.family = '"Carlito", "Segoe UI", sans-serif';
    if (gevonden.weight == null) gevonden.weight = 600;
    if (gevonden.uppercase == null) gevonden.uppercase = true;
  }

  if (!gevonden.balkBg && !gevonden.family) return null;

  return {
    family: gevonden.family || "sans-serif",
    color: gevonden.color || "#000000",
    balkBg: gevonden.balkBg || "",
    weight: gevonden.weight ?? 400,
    uppercase: Boolean(gevonden.uppercase),
  };
}

/**
 * @param {string} siteId
 * @returns {Promise<{ voorRol: (role: string, target?: { kind?: string, id?: string } | null) => (RolStijl | MenubalkStijl) | null }>}
 */
export async function laadSiteStijl(siteId) {
  if (!cache.has(siteId)) {
    cache.set(
      siteId,
      Promise.all([leesStijlen(siteId), leesMenubalk(siteId)]).then(([stijlen, menubalk]) => ({ stijlen, menubalk })),
    );
  }
  const { stijlen, menubalk } = await cache.get(siteId);
  return {
    voorRol(role, target = null) {
      if (menubalk && dataRoleMatches(role, "menu")) return menubalk;
      const kandidaten = stijlen.filter((s) => dataRoleMatches(s.role, role));
      if (!kandidaten.length) return null;
      const inRij = target?.kind === "rij" ? kandidaten.find((s) => s.sectie === target.id) : null;
      return inRij ?? kandidaten[0];
    },
  };
}

/** @param {string} siteId */
export function vergeetSiteStijl(siteId) {
  cache.delete(siteId);
}
