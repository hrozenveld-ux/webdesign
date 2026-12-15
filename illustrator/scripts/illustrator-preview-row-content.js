/* ============================================================
 * module:    illustrator-preview-row-content
 * doel:      podiumrij-fragment (indeling + beelden) uit websites/<site>/index
 * exports:   laadPodiumRijInhoud, absoluteSiteAssetUrl
 * ============================================================ */

import { illustratorUrl, siteUrl, siteBase as siteBasePad } from "./illustrator-url.js";
import { extractRowPreviewFromIndexHtml } from "./illustrator-row-preview-extract.js";
import { absoluteSiteResourceUrl } from "./illustrator-preview-row-hydrate.js";

/**
 * @typedef {{ kind: 'menubalk'|'rij'|'footer', id?: string, label?: string }} RowTarget
 * @typedef {{ html: string, css: string[], siteBase: string }} RowPreviewPayload
 */

/**
 * @param {string} siteId
 * @param {RowTarget|null} target
 * @returns {Promise<RowPreviewPayload|null>}
 */
export async function laadPodiumRijInhoud(siteId, target) {
  const site = String(siteId ?? "").trim();
  if (!site || !target) return null;
  const siteBase = siteBasePad(site);

  try {
    const url = illustratorUrl("illustrator-row-preview.php");
    url.searchParams.set("site", site);
    url.searchParams.set("kind", target.kind);
    if (target.kind === "rij" && target.id) {
      url.searchParams.set("id", target.id);
    }
    const r = await fetch(url.href);
    let data = null;
    try {
      data = await r.json();
    } catch {
      return await laadPodiumRijInhoudClient(site, target);
    }
    if (!r.ok || !data?.ok || data.useClientFallback) {
      return await laadPodiumRijInhoudClient(site, target);
    }
    return {
      html: String(data.html ?? ""),
      css: Array.isArray(data.css) ? data.css.map(String) : [],
      siteBase: String(data.siteBase ?? siteBase),
    };
  } catch {
    return await laadPodiumRijInhoudClient(site, target);
  }
}

/**
 * @param {string} siteId
 * @param {RowTarget} target
 */
async function laadPodiumRijInhoudClient(siteId, target) {
  const siteBase = siteBasePad(siteId);
  const bases = [
    siteUrl(`${siteId}/index.php?alles=1`), // alles=1: alle pagina's (taal-render werkweergave)
    siteUrl(`${siteId}/index.html`),
  ];
  let raw = null;
  for (const u of bases) {
    try {
      const r = await fetch(u.href);
      if (r.ok) {
        raw = await r.text();
        break;
      }
    } catch {
      /* volgende */
    }
  }
  if (!raw) return { html: "", css: [], siteBase };

  const { html, css } = extractRowPreviewFromIndexHtml(raw, target, siteBase);
  return { html, css, siteBase };
}

/** @param {string} rel @param {string} [siteBase] */
export function absoluteSiteAssetUrl(rel, siteBase = "") {
  if (siteBase) return absoluteSiteResourceUrl(rel, siteBase);
  return illustratorUrl(String(rel || "").replace(/^\//, "")).href;
}