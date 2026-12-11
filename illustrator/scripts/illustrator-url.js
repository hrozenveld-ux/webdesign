/* ============================================================
 * module:    illustrator-url
 * doel:      paden t.o.v. de open HTML-pagina (nooit document.baseURI)
 * exports:   ILLUSTRATOR_BUILD, illustratorRoot, illustratorUrl, illustratorAssetUrl
 * ============================================================ */

/**
 * Build-marker uit <html data-illustrator-build> — dezelfde waarde als ?v= in de
 * import map van illustrator.html; één plek om te verhogen.
 */
export const ILLUSTRATOR_BUILD =
  (typeof document !== "undefined" && document.documentElement?.dataset?.illustratorBuild) || "dev";

/** @returns {string} */
function pageHref() {
  if (typeof window !== "undefined" && window.location?.href) {
    return window.location.href;
  }
  return "";
}

/**
 * Map van de HTML-pagina (…/methodiek/).
 * @returns {URL}
 */
export function illustratorRoot() {
  const href = pageHref();
  if (href) {
    return new URL("./", href);
  }
  return new URL("../", import.meta.url);
}

/**
 * @param {string} rel — bv. "illustrator-sites.php", "websites/x/index.php"
 * Nooit document.baseURI — <base href="../../"> zou PHP-paden breken.
 */
export function illustratorUrl(rel) {
  const path = String(rel || "").replace(/^\//, "");
  const href = pageHref();
  if (href) {
    const isRootPhp = path.endsWith(".php") && !path.includes("/");
    const resolved = isRootPhp && !path.startsWith("./") ? `./${path}` : path;
    return new URL(resolved, href);
  }
  return new URL(path, new URL("../", import.meta.url));
}

/**
 * Site-pad: websites zitten in WebDesign/websites (één niveau boven illustrator/).
 * @param {string} rel — bv. "camporosas/index.php" → "../websites/camporosas/index.php"
 */
export function siteUrl(rel) {
  const path = String(rel || "").replace(/^\//, "");
  return illustratorUrl(`../websites/${path}`);
}

/** Relatieve site-base voor asset-paden in geëxtraheerde HTML (bv. "../websites/camporosas/"). */
export function siteBase(siteId) {
  return `../websites/${String(siteId || "").replace(/^\//, "")}/`;
}

/** Methodiek-asset (CSS in shadow-previews) met build-marker. @param {string} rel */
export function illustratorAssetUrl(rel) {
  const url = illustratorUrl(rel);
  url.searchParams.set("v", ILLUSTRATOR_BUILD);
  return url;
}
