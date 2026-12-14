/* ============================================================
 * module:    illustrator-rij-css
 * doel:      site-stylesheets bruikbaar maken binnen een shadow root
 *            (oorzaak "rij zonder opmaak" in de oude preview):
 *              - :root / html  → :host      (tokens, kleuren, --xw-keten)
 *              - body          → .ill-body  (lettertype, achtergrond)
 *              - url() en @import absoluut t.o.v. het CSS-bestand
 *              - @font-face óók in het document: Chromium negeert
 *                @font-face binnen shadow roots
 * exports:   laadSiteSheets(hrefs) → Promise<CSSStyleSheet[]>
 *            herschrijfSelector(selector) (voor tests)
 * ============================================================ */

/** @type {Map<string, Promise<CSSStyleSheet|null>>} abs-URL → sheet */
const cache = new Map();

/** Eén document-sheet met alle @font-face regels van geladen sites. */
let fontSheet = null;
/** @type {Set<string>} */
const fontRegels = new Set();

const MAX_IMPORT_DIEPTE = 3;

/**
 * @param {string[]} hrefs absolute URL's, in bronvolgorde (cascade!)
 * @returns {Promise<CSSStyleSheet[]>}
 */
export async function laadSiteSheets(hrefs) {
  const sheets = await Promise.all(hrefs.map((h) => laadEen(h)));
  return sheets.filter((s) => s !== null);
}

/** @param {string} href */
function laadEen(href) {
  if (!cache.has(href)) {
    cache.set(
      href,
      (async () => {
        try {
          const tekst = await haalCss(href, 0);
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(tekst);
          herschrijfRegels(sheet.cssRules);
          verzamelFonts(sheet.cssRules);
          return sheet;
        } catch (err) {
          console.warn("illustrator-rij-css: stylesheet overgeslagen", href, err);
          cache.delete(href); // volgende keer opnieuw proberen
          return null;
        }
      })(),
    );
  }
  return /** @type {Promise<CSSStyleSheet|null>} */ (cache.get(href));
}

/**
 * Tekst ophalen, url()'s absoluut maken en @imports inline zetten
 * (replaceSync negeert @import).
 * @param {string} href @param {number} diepte
 * @returns {Promise<string>}
 */
async function haalCss(href, diepte) {
  const r = await fetch(href);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  let tekst = await r.text();
  tekst = tekst.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (m, _q, u) => {
    const url = u.trim();
    if (/^(data:|#|[a-z][a-z0-9+.-]*:)/i.test(url)) return m;
    return `url("${new URL(url, href).href.replace(/"/g, "%22")}")`;
  });

  const importRe = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?([^;]*);/gi;
  const imports = [...tekst.matchAll(importRe)];
  if (!imports.length) return tekst;
  const vervangers = await Promise.all(
    imports.map(async (m) => {
      if (diepte >= MAX_IMPORT_DIEPTE) return "";
      try {
        const binnen = await haalCss(new URL(m[1], href).href, diepte + 1);
        const rest = m[2].trim();
        const laag = /layer\(\s*([\w.-]+)\s*\)/i.exec(rest);
        const media = rest.replace(/layer\([^)]*\)/i, "").replace(/supports\([^)]*\)/i, "").trim();
        let blok = binnen;
        if (media) blok = `@media ${media} {\n${blok}\n}`;
        if (laag) blok = `@layer ${laag[1]} {\n${blok}\n}`;
        return blok;
      } catch {
        return "";
      }
    }),
  );
  let i = 0;
  return tekst.replace(importRe, () => vervangers[i++] ?? "");
}

/**
 * :root/html → :host, body → .ill-body; `:host.x` wordt `:host(.x)`.
 * @param {string} selector
 */
export function herschrijfSelector(selector) {
  return splitsOpKomma(selector)
    .map((s) =>
      s
        .replace(/:root\b/g, ":host")
        .replace(/(^|[\s>+~(,])html(?=$|[\s>+~.:#[)])/gi, "$1:host")
        .replace(/(^|[\s>+~(,])body(?=$|[\s>+~.:#[)])/gi, "$1.ill-body")
        .replace(/:host((?:\.[\w-]+|#[\w-]+|\[[^\]]*\])+)/g, ":host($1)"),
    )
    .join(", ");
}

/** Komma's op topniveau (niet binnen :is(), :not(), [attr="a,b"]). @param {string} sel */
function splitsOpKomma(sel) {
  const delen = [];
  let diepte = 0;
  let q = "";
  let huidig = "";
  for (const c of sel) {
    if (q) {
      if (c === q) q = "";
    } else if (c === '"' || c === "'") q = c;
    else if (c === "(" || c === "[") diepte++;
    else if (c === ")" || c === "]") diepte = Math.max(0, diepte - 1);
    else if (c === "," && diepte === 0) {
      delen.push(huidig.trim());
      huidig = "";
      continue;
    }
    huidig += c;
  }
  if (huidig.trim()) delen.push(huidig.trim());
  return delen;
}

/** @param {CSSRuleList} regels */
function herschrijfRegels(regels) {
  for (const regel of regels) {
    if (regel instanceof CSSStyleRule) {
      const nieuw = herschrijfSelector(regel.selectorText);
      if (nieuw !== regel.selectorText) {
        try {
          regel.selectorText = nieuw;
        } catch {
          /* ongeldige herschrijving: oude selector blijft (raakt dan niets) */
        }
      }
    }
    // @media/@supports/@layer/@container en CSS-nesting
    if ("cssRules" in regel && regel.cssRules) herschrijfRegels(regel.cssRules);
  }
}

/** @param {CSSRuleList} regels */
function verzamelFonts(regels) {
  for (const regel of regels) {
    if (regel instanceof CSSFontFaceRule) {
      const tekst = regel.cssText;
      if (fontRegels.has(tekst)) continue;
      fontRegels.add(tekst);
      if (!fontSheet) {
        fontSheet = new CSSStyleSheet();
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, fontSheet];
      }
      try {
        fontSheet.insertRule(tekst, fontSheet.cssRules.length);
      } catch {
        /* onbekende descriptor: overslaan */
      }
    } else if ("cssRules" in regel && regel.cssRules) {
      verzamelFonts(regel.cssRules);
    }
  }
}
