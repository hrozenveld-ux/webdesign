/* ============================================================
 * module:    illustrator-font-role-site-sync
 * doel:      CAT/typografie + font-id uit site-index + cat-config laden
 * exports:   typographyFromSiteForRole, typographyFromElementLabVars, readTextForDataRoleFromHtml
 * ============================================================ */

import { dataRoleMatches, normalizeRole } from "./text-roles.js";
import { typographyUitGlobal, withStyleRoles } from "./illustrator-font-role-typo.js";

/** [data-role]-elementen in document-volgorde, inclusief <template>-inhoud (bv. cam-sjabloon). @param {string} html */
function dataRoleElementen(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const roots = [doc, ...[...doc.querySelectorAll("template")].map((t) => t.content)];
  return roots.flatMap((root) => [...root.querySelectorAll("[data-role]")]);
}

/** @param {string} html @param {string} dataRole */
export function readTextForDataRoleFromHtml(html, dataRole) {
  return readSourceForDataRoleFromHtml(html, dataRole).tekst;
}

/**
 * Eerste element met deze data-role en tekst: de tekst plus het tekst-id (leeg als het
 * element geen id heeft; dan kan "Tekst opslaan" niet).
 * @param {string} html @param {string} dataRole
 * @returns {{ tekst: string, id: string }}
 */
export function readSourceForDataRoleFromHtml(html, dataRole) {
  if (!html || !dataRole) return { tekst: "", id: "" };
  for (const el of dataRoleElementen(html)) {
    if (!dataRoleMatches(el.getAttribute("data-role"), dataRole)) continue;
    // Na een overzet: bron-tekst in data-tekst; anders de hoofdlaag (lagen herhalen de tekst).
    const hoofd = el.querySelector(".fontlab-glyph__vlak, .fontlab-sier__vlak, .fontlab-crystal__body");
    const text = (el.getAttribute("data-tekst") ?? hoofd?.textContent ?? el.textContent ?? "").trim();
    // Spiegel (bv. mobiel menu) zonder eigen id: data-tekst-for wijst naar het tekst-id.
    if (text) return { tekst: text, id: el.id || el.getAttribute("data-tekst-for") || "" };
  }
  return { tekst: "", id: "" };
}

/** @param {Element|null} el */
export function typographyFromElementLabVars(el) {
  if (!el || !(el instanceof Element)) return null;
  const raw = el.getAttribute("style") ?? "";
  if (!raw.includes("--lab-")) return null;
  /** @param {string} name */
  function varNum(name) {
    const m = raw.match(new RegExp(`${name}:\\s*([^;]+)`));
    if (!m) return undefined;
    const n = parseFloat(m[1].replace(/px$/, "").trim());
    return Number.isFinite(n) ? n : undefined;
  }
  /** @param {string} name */
  function varStr(name) {
    const m = raw.match(new RegExp(`${name}:\\s*([^;]+)`));
    return m ? m[1].trim() : undefined;
  }
  const out = /** @type {Record<string, number | boolean | string | undefined>} */ ({});
  const fh = varNum("--lab-fh");
  if (fh != null) out.fh = fh;
  const edgeW = varNum("--lab-edge-w");
  if (edgeW != null) out.edgeW = edgeW;
  const mistW = varNum("--lab-mist-w");
  if (mistW != null) out.mistW = mistW;
  const glowR = varNum("--lab-glow-r");
  if (glowR != null) out.glowR = glowR;
  const fillColor = varStr("--lab-fill-color");
  if (fillColor) out.fillColor = fillColor;
  const fillOpacity = varNum("--lab-fill-opacity");
  if (fillOpacity != null) out.fillOpacity = fillOpacity;
  const letterSpacingEm = varStr("--lab-letter-spacing");
  if (letterSpacingEm) {
    const n = parseFloat(letterSpacingEm);
    if (Number.isFinite(n)) out.letterSpacingEm = n;
  }
  const uppercase = varStr("--lab-text-transform");
  if (uppercase) out.uppercase = /uppercase/i.test(uppercase);
  return Object.keys(out).length ? out : null;
}

/**
 * @param {{
 *   config: object|null,
 *   scopedHtml: string,
 *   fullIndexHtml?: string,
 *   dataRole: string,
 *   target?: { kind?: string, id?: string }|null,
 * }} opts
 */
export function typographyFromSiteForRole(opts) {
  const config = opts.config;
  const dataRole = String(opts.dataRole ?? "").trim();
  if (!config || !dataRole) return null;
  const cfg = withStyleRoles(config, collectFontRolesFromHtml(opts.fullIndexHtml ?? opts.scopedHtml ?? ""));
  const styleKey = normalizeRole(dataRole) ?? dataRole;
  let typo = {
    ...typographyUitGlobal(cfg.global),
    ...(cfg.styleRoles?.[styleKey] ?? {}),
  };

  /* Rij-typografie alleen waar de rol staat (zoals cat-config.<slug>.css per #sectie):
     in de gekozen rij, anders de sectie van het eerste voorkomen; daarbuiten (footer) global. */
  const target = opts.target;
  const inGekozenRij =
    target?.kind === "rij" && target.id && eersteElementInHtml(opts.scopedHtml, dataRole);
  const rijId = inGekozenRij
    ? target.id
    : (eersteElementInHtml(opts.fullIndexHtml ?? "", dataRole)?.closest("section.sectie")?.id ?? "");
  const row = rijId && Array.isArray(config.rows) ? config.rows.find((r) => r.id === rijId) : null;
  if (row?.typography) typo = { ...typo, ...row.typography };
  if (dataRole.toLowerCase() === "menu" && target?.kind === "menubalk") {
    typo = { ...typographyUitGlobal(cfg.global), ...(cfg.styleRoles?.menu ?? {}) };
  }

  const fromScoped = typographyFromElementLabVars(
    eersteElementInHtml(opts.scopedHtml, dataRole),
  );
  if (fromScoped) typo = { ...typo, ...fromScoped };

  if (!fromScoped && dataRole.toLowerCase() === "menu" && opts.fullIndexHtml) {
    const fromFull = typographyFromElementLabVars(
      eersteElementInHtml(opts.fullIndexHtml, dataRole),
    );
    if (fromFull) typo = { ...typo, ...fromFull };
  }

  return typo;
}

/** @param {string} html @param {string} dataRole */
function eersteElementInHtml(html, dataRole) {
  if (!html) return null;
  return dataRoleElementen(html).find((el) => dataRoleMatches(el.getAttribute("data-role"), dataRole)) ?? null;
}