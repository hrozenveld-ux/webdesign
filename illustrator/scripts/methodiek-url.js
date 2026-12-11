/* ============================================================
 * module:    methodiek-url
 * doel:      paden t.o.v. de open HTML-pagina (nooit document.baseURI)
 * exports:   methodiekRoot, methodiekUrl
 * ============================================================ */

/** @returns {string} */
function pageHref() {
  if (typeof window !== "undefined" && window.location?.href) {
    return window.location.href;
  }
  return "";
}

export function methodiekRoot() {
  const href = pageHref();
  if (href) {
    return new URL("./", href);
  }
  return new URL("../", import.meta.url);
}

/** @param {string} rel — bv. "examples-apply.php" of "websites/x/index.php" */
export function methodiekUrl(rel) {
  const path = String(rel || "").replace(/^\//, "");
  const href = pageHref();
  if (href) {
    const isRootPhp = path.endsWith(".php") && !path.includes("/");
    const resolved = isRootPhp && !path.startsWith("./") ? `./${path}` : path;
    return new URL(resolved, href);
  }
  return new URL(path, new URL("../", import.meta.url));
}