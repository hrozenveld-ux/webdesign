/* ============================================================
 * module:    illustrator-sites
 * doel:      #website = subdirs websites/ via illustrator-sites.php
 *            #onderdeel = parse websites/<id>/index.php|html
 *            index.php één keer per site gedeeld (cache tot vergeet/meld)
 *            géén examples API, géén podium-rows.json
 * exports:   laadSites, laadOnderdelenVoorSite, parseOnderdelenUitHtml,
 *            collectFontRolesFromHtml, laadFontRolesVoorSite, laadSiteIndexHtml,
 *            vergeetSiteIndex, meldSiteIndexGewijzigd
 * events:    illustrator:site-index { siteId } — index.php is herschreven
 * ============================================================ */

import { illustratorUrl, siteUrl } from "./illustrator-url.js";
import { mergeStandardDataRoles } from "./font-role-standaard.js";

/**
 * Projectkeuze: alleen methodiek/websites/* met index.
 * @returns {Promise<{ id: string, label: string }[]>}
 */
export async function laadSites() {
  try {
    const r = await fetch(illustratorUrl("illustrator-sites.php").href);
    const data = await r.json();
    if (!data?.ok) return [];
    return Array.isArray(data.sites) ? data.sites : [];
  } catch {
    return [];
  }
}

/**
 * @param {string} siteId
 * @returns {Promise<string|null>}
 */
async function haalSiteIndexHtml(siteId) {
  const bases = [
    siteUrl(`${siteId}/index.php?alles=1`), // alles=1: alle pagina's (taal-render werkweergave)
    siteUrl(`${siteId}/index.html`),
  ];
  for (const url of bases) {
    try {
      const r = await fetch(url.href, { cache: "no-store" });
      if (!r.ok) continue;
      return await r.text();
    } catch {
      /* volgende */
    }
  }
  return null;
}

/**
 * Is dit een lege placeholder-sectie (alleen .inhoud)?
 * @param {Element} el
 */
function isLegePlaceholderSectie(el) {
  const clone = el.cloneNode(true);
  for (const n of clone.querySelectorAll("script, style, template")) n.remove();
  const tekst = (clone.textContent || "").replace(/\s+/g, "");
  const heeftStructuur = Boolean(
    el.querySelector(
      ".gridshell, .stapel-wrap, .collectie, .geen-leeg, .geen-gecentreerd, .hero-paneel-stack, [data-podium-hero]",
    ),
  );
  if (heeftStructuur) return false;
  const kids = [...el.children].filter((c) => c.tagName !== "SCRIPT");
  if (kids.length === 1 && kids[0].classList.contains("inhoud") && !tekst) return true;
  if (!tekst && !heeftStructuur) return true;
  return false;
}

/**
 * Podiumrijen uit index HTML: section.sectie, uniek per #id.
 * @param {string} html
 */
export function parseOnderdelenUitHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");

  const hasMenubalk = Boolean(
    doc.querySelector(
      [
        ".menubalk",
        ".menubalk--1",
        "template#cam-sjabloon",
        ".logobalk",
        ".navbalk",
        "nav.navbalk",
      ].join(", "),
    ),
  );

  /** @type {Map<string, { el: Element, order: number }>} */
  const byId = new Map();
  let order = 0;
  for (const el of doc.querySelectorAll("section.sectie")) {
    const id = el.id || `anon-${order}`;
    const cur = byId.get(id);
    if (!cur) {
      byId.set(id, { el, order: order++ });
      continue;
    }
    const curLeeg = isLegePlaceholderSectie(cur.el);
    const neuLeeg = isLegePlaceholderSectie(el);
    if (curLeeg && !neuLeeg) {
      byId.set(id, { el, order: cur.order });
    }
  }

  // Alleen als er nog geen .sectie is (Campo-stijl): losse podiumrij zoals .geen-leeg hero.
  // Backbone heeft wél secties + vaste hero buiten inject — die niet als extra Rij N tellen.
  if (byId.size === 0) {
    const vulling = doc.querySelector(".podium__vulling") || doc.body;
    for (const el of vulling.children) {
      if (!(el instanceof Element)) continue;
      if (el.matches("section.sectie, header, footer, script, style, template, link")) continue;
      if (
        el.classList.contains("menubalk") ||
        [...el.classList].some((c) => c.startsWith("menubalk"))
      ) {
        continue;
      }
      const isRow = el.matches(
        [
          "section.rij",
          ".geen-leeg",
          ".geen-gecentreerd",
          ".gridshell",
          ".stapel-wrap",
          ".collectie",
          ".hero-paneel-stack",
          "[data-podium-hero]",
        ].join(", "),
      ) || /^PR\d+$/i.test(el.id);
      if (!isRow) continue;
      const id = el.id || `anon-${order}`;
      byId.set(id, { el, order: order++ });
    }
  }

  const sorted = [...byId.values()].sort((a, b) => a.order - b.order);
  const rows = sorted.map((item, i) => {
    const n = i + 1;
    const id = item.el.id || `s${n}`;
    return { id, label: item.el.id ? `Rij ${n} (${id})` : `Rij ${n}`, eigenId: Boolean(item.el.id) };
  });

  const hasFooter = Boolean(
    doc.querySelector("footer, .geen-footer, footer.geen-footer"),
  );

  return { rows, hasMenubalk, hasFooter };
}

/** @param {string} siteId */
export async function laadOnderdelenVoorSite(siteId) {
  if (!siteId) return { rows: [], hasMenubalk: false, hasFooter: false };
  const html = await laadSiteIndexHtml(siteId);
  if (!html) return { rows: [], hasMenubalk: false, hasFooter: false };
  return parseOnderdelenUitHtml(html);
}

/**
 * Unieke data-role waarden uit index (incl. custom), gesorteerd.
 * @param {string|null|undefined} html
 * @returns {string[]}
 */
export function collectFontRolesFromHtml(html) {
  if (!html) return mergeStandardDataRoles();
  const doc = new DOMParser().parseFromString(html, "text/html");
  const roots = [doc, ...[...doc.querySelectorAll("template")].map((t) => t.content)];
  /** @type {string[]} */
  const found = [];
  for (const el of roots.flatMap((root) => [...root.querySelectorAll("[data-role]")])) {
    const raw = String(el.getAttribute("data-role") ?? "").trim();
    if (!raw) continue;
    // Elke data-role telt: site-customs (ptxt, mtxt, …) komen on-the-fly mee.
    // Schrijfwijze uit index.php behouden; dubbelen haalt mergeStandardDataRoles weg.
    found.push(raw.toLowerCase() === "subkop" ? "sub" : raw);
  }
  return mergeStandardDataRoles(found);
}

/** @param {string} siteId */
export async function laadFontRolesVoorSite(siteId) {
  if (!siteId) return mergeStandardDataRoles();
  const html = await laadSiteIndexHtml(siteId);
  return collectFontRolesFromHtml(html);
}

/** @type {Map<string, Promise<string|null>>} */
const indexCache = new Map();

/**
 * Gedeelde index.php per site: picker, data-role-lijst en font-paneel lezen dezelfde respons.
 * @param {string} siteId
 * @returns {Promise<string|null>}
 */
export function laadSiteIndexHtml(siteId) {
  if (!siteId) return Promise.resolve(null);
  let p = indexCache.get(siteId);
  if (!p) {
    p = haalSiteIndexHtml(siteId);
    indexCache.set(siteId, p);
    void p.then((html) => {
      if (html == null && indexCache.get(siteId) === p) indexCache.delete(siteId);
    });
  }
  return p;
}

/** @param {string} [siteId] — leeg = alles vergeten */
export function vergeetSiteIndex(siteId = "") {
  if (siteId) indexCache.delete(siteId);
  else indexCache.clear();
}

/** Na een schrijfactie op index.php: cache weg + lezers verversen. @param {string} siteId */
export function meldSiteIndexGewijzigd(siteId) {
  if (!siteId) return;
  vergeetSiteIndex(siteId);
  window.dispatchEvent(new CustomEvent("illustrator:site-index", { detail: { siteId } }));
}
