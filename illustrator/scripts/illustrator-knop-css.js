/* ============================================================
 * module:    illustrator-knop-css
 * doel:      rekenwerk voor knopstijlen (data-knop), zonder DOM:
 *            - knopCss(): de CSS-regels van één stijl, gelijk aan knop_css() in
 *              scripts/examples-apply.php (de server schrijft, dit is de preview)
 *            - leesKnopStijlen(): de @knop-blokken uit dataroles.css
 *            - fontsUit(): lettertypen met @font-face in dataroles.css
 *            - knopContrast(): WCAG-contrast per toestand op een ondergrond
 * exports:   KNOP_STANDAARD, KNOP_MIN_REM, ONDERGRONDEN, knopCss, leesKnopStijlen,
 *            fontsUit, fontFaceVan, knopContrast, kloonStijl
 * ============================================================ */

/** Ondergrens van de aanraakmaat (WCAG 2.5.8, AA: 24px). */
export const KNOP_MIN_REM = "1.5rem";

/** Startwaarden van een nieuwe stijl (gelijk aan "primair" van Campo Rosas, maar systeemfont). */
export const KNOP_STANDAARD = Object.freeze({
  tekst: { font: "system-ui", grootte: 0.8, gewicht: 400, kleur: "#fa027c", spatie: 0.08, hoofdletters: true },
  vlak: { kleur: "#120c10", dekking: 0.7, volgtRijGlas: true, blur: 3 },
  rand: { dikte: 0.06, kleur: "#ffffff", dekking: 0.16, hoek: 0.5 },
  ruimte: { y: 0.6, x: 1.4, minHoogte: 35 },
  hover: { vlak: "#fa027c", tekst: "#120c10" },
  focus: { kleur: "#fa027c", dikte: 0.12, afstand: 0.2 },
  ondergrond: "glas-foto",
});

/** Ondergronden voor preview en contrast: de slechtste gevallen. */
export const ONDERGRONDEN = Object.freeze({
  licht: { label: "Lichte rij (wit)", rgb: [255, 255, 255] },
  donker: { label: "Donkere rij (zwart)", rgb: [0, 0, 0] },
  "glas-foto": { label: "Glaspaneel op witte foto", rgb: null },
});

/** @param {unknown} s @returns {any} */
export function kloonStijl(s) {
  return JSON.parse(JSON.stringify(s ?? KNOP_STANDAARD));
}

/** Getal zoals PHP knop_getal(): max. 3 decimalen, zonder nullen achteraan. @param {number} n */
function getal(n) {
  const s = String(Number(Number(n).toFixed(3)));
  return s === "-0" ? "0" : s;
}

/** @param {string} hex @returns {number[]} */
export function rgbUitHex(hex) {
  const h = String(hex).replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** @param {string} hex @param {number} a */
function kleur(hex, a = 1) {
  if (a >= 1) return hex;
  return `rgb(${rgbUitHex(hex).join(" ")} / ${getal(a)})`;
}

/** @param {number} n */
const fh = (n) => (Number(n) === 0 ? "0" : `calc(var(--fh) * ${getal(n)})`);

/**
 * CSS van één knopstijl. Moet gelijk blijven aan knop_css() in examples-apply.php.
 * @param {string} naam @param {any} s
 */
export function knopCss(naam, s) {
  const sel = `:root [data-knop="${naam}" i]`;
  const t = s.tekst;
  const v = s.vlak;
  const r = s.rand;
  const ru = s.ruimte;
  const family = t.font === "system-ui" ? "system-ui, sans-serif" : `"${t.font}", system-ui, sans-serif`;
  /** @type {Array<[string, string]>} */
  const d = [
    ["font-family", family],
    ["font-size", fh(t.grootte)],
    ["font-weight", String(t.gewicht)],
    ["font-style", "normal"],
    ["color", t.kleur],
    ["-webkit-text-fill-color", "currentcolor"],
    ["letter-spacing", `${getal(t.spatie)}em`],
    ["text-transform", t.hoofdletters ? "uppercase" : "none"],
    ["line-height", "1.2"],
    ["min-height", `max(calc(var(--xw) * ${getal(ru.minHoogte)}), ${KNOP_MIN_REM})`],
    ["padding", `${fh(ru.y)} ${fh(ru.x)}`],
  ];
  let blur;
  if (v.volgtRijGlas) {
    d.push(["background-color", `rgb(${rgbUitHex(v.kleur).join(" ")} / var(--glas-dekking, ${getal(v.dekking)}))`]);
    blur = `blur(calc(var(--xw) * var(--glas-blur-mil, ${getal(v.blur)})))`;
  } else {
    d.push(["background-color", kleur(v.kleur, v.dekking)]);
    blur = v.blur > 0 && v.dekking < 1 ? `blur(calc(var(--xw) * ${getal(v.blur)}))` : "none";
  }
  d.push(["backdrop-filter", blur], ["-webkit-backdrop-filter", blur]);
  d.push(["border", r.dikte > 0 ? `${fh(r.dikte)} solid ${kleur(r.kleur, r.dekking)}` : "0"]);
  d.push(["border-radius", fh(r.hoek)]);

  /** @param {string} sel @param {Array<[string, string]>} decls */
  const regel = (sel, decls) => `${sel} {\n${decls.map(([k, w]) => `  ${k}: ${w};\n`).join("")}}`;
  return [
    regel(sel, d),
    regel(`${sel}:hover`, [
      ["background-color", s.hover.vlak],
      ["color", s.hover.tekst],
    ]),
    regel(`${sel}:focus-visible`, [
      ["outline", `${fh(s.focus.dikte)} solid ${s.focus.kleur}`],
      ["outline-offset", fh(s.focus.afstand)],
    ]),
  ].join("\n");
}

/**
 * Knopstijlen uit dataroles.css: naam, stijl (uit de @knop-data-comment) en of het blok
 * met de hand gewijzigd lijkt (alleen te bepalen door de server; hier: heeft handwerk).
 * @param {string} css
 * @returns {Array<{ naam: string, stijl: any, handwerk: boolean }>}
 */
export function leesKnopStijlen(css) {
  const uit = [];
  const re = /\/\* @knop ([a-z][a-z0-9-]*) #[0-9a-f]{8} \*\/\n([\s\S]*?)\/\* @knop-end \1 \*\//g;
  for (const m of String(css ?? "").matchAll(re)) {
    const data = /\/\* @knop-data (\{[\s\S]*?\}) \*\//.exec(m[2])?.[1];
    let stijl = null;
    try {
      stijl = data ? JSON.parse(data) : null;
    } catch {
      stijl = null;
    }
    uit.push({ naam: m[1], stijl: stijl ?? kloonStijl(KNOP_STANDAARD), handwerk: m[2].includes("/* handmatig */") });
  }
  return uit;
}

/** Lettertypen met een @font-face in dataroles.css (alleen die kan een knopstijl gebruiken). @param {string} css */
export function fontsUit(css) {
  const namen = new Set();
  for (const m of String(css ?? "").matchAll(/@font-face\s*\{[^}]*\}/gi)) {
    const f = /font-family\s*:\s*["']?([^;"']+)["']?\s*;/i.exec(m[0])?.[1]?.trim();
    if (f) namen.add(f);
  }
  return [...namen].sort((a, b) => a.localeCompare(b));
}

/** @font-face-regel van een lettertype, of "". @param {string} css @param {string} font */
export function fontFaceVan(css, font) {
  for (const m of String(css ?? "").matchAll(/@font-face\s*\{[^}]*\}/gi)) {
    const f = /font-family\s*:\s*["']?([^;"']+)["']?\s*;/i.exec(m[0])?.[1]?.trim();
    if (f === font) return m[0];
  }
  return "";
}

/** @param {number[]} rgb */
function luminantie(rgb) {
  const [r, g, b] = rgb.map((x) => {
    const c = x / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {number[]} a @param {number[]} b */
export function contrast(a, b) {
  const [l1, l2] = [luminantie(a), luminantie(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** @param {number[]} k @param {number} a @param {number[]} onder */
function meng(k, a, onder) {
  return k.map((g, i) => a * g + (1 - a) * onder[i]);
}

/**
 * Contrast per toestand op de gekozen ondergrond. Glas wordt gemengd met wat eronder ligt.
 * "glas-foto": de knop staat op een glaspaneel van dezelfde kleur en dekking, over een witte foto
 * (het slechtste geval in een fotorij).
 * @param {any} s
 * @returns {{ onder: number[], vlak: number[], regels: Array<{ naam: string, waarde: number, norm: number, ok: boolean }> }}
 */
export function knopContrast(s) {
  const wit = [255, 255, 255];
  const vlakRgb = rgbUitHex(s.vlak.kleur);
  const onder =
    s.ondergrond === "glas-foto" ? meng(vlakRgb, s.vlak.dekking, wit) : (ONDERGRONDEN[s.ondergrond]?.rgb ?? wit);
  const vlak = meng(vlakRgb, s.vlak.dekking, onder);
  const r = (naam, waarde, norm) => ({ naam, waarde, norm, ok: waarde >= norm });
  return {
    onder,
    vlak,
    regels: [
      r("Tekst op vlak", contrast(rgbUitHex(s.tekst.kleur), vlak), 4.5),
      r("Tekst bij hover", contrast(rgbUitHex(s.hover.tekst), rgbUitHex(s.hover.vlak)), 4.5),
      r("Focusring tegen ondergrond", contrast(rgbUitHex(s.focus.kleur), onder), 3),
    ],
  };
}
