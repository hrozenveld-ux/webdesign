/**
 * Publicatiebuild (CodeShield)
 *
 *   dist/input/<sitenaam>/   ← leesbare website (bron, blijft staan)
 *   dist/output/<sitenaam>/  ← publicatieklare, beschermde versie
 *
 * Per bestandstype:
 *   JS   → minify + obfuscatie (per bestand; geen bundelen, ES-modules blijven heel)
 *   CSS  → alleen minify (calc/--xw/--fh blijven intact)
 *   HTML/tekst/PHP → ongewijzigd (SEO, WCAG, voorlezen, server-side PHP)
 *
 * Een harde uitsluitlijst en een fontfilter (publicatie.json) bepalen wat NIET
 * in output terechtkomt. Na afloop controleert de build op eval/new Function en
 * op verwijzingen naar uitgesloten/ontbrekende bestanden, en schrijft een
 * publicatie-rapport.txt.
 *
 *   ./build.sh [sitenaam] [--light]
 *
 * --light = alleen minify, geen obfuscatie (sneller, voor testen).
 */

import * as esbuild from "esbuild";
import JavaScriptObfuscator from "javascript-obfuscator";
import {
  cpSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  rmSync,
  existsSync,
  readdirSync,
  statSync
} from "node:fs";
import { dirname, join, relative, extname, basename, sep } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = dirname(fileURLToPath(import.meta.url)); // scripts staan in dist/
const INPUT = join(DIST, "input");
const OUTPUT = join(DIST, "output");
const CONFIG_PAD = join(DIST, "publicatie.json");

const args = process.argv.slice(2).filter((a) => a !== "--");
const LIGHT = args.includes("--light");
const SITE_ARG = args.find((a) => !a.startsWith("--")) || null;

const CONFIG = JSON.parse(readFileSync(CONFIG_PAD, "utf8"));
const UITSLUITEN = CONFIG.uitsluiten || [];
const FONT_EXT = new Set((CONFIG.fonts?.extensies || []).map((e) => e.toLowerCase()));
const LICENTIE_NAMEN = new Set(CONFIG.fonts?.licentiebestanden || []);
const VERBODEN_JS = CONFIG.verboden_in_js || [];

function log(msg) {
  console.log(`• ${msg}`);
}

/* ---------- patroon-matching (glob-light) --------------------------------
 * Patronen zijn relatief aan de sitemap. * = binnen één map, ** = door mappen.
 * `**​/x` matcht op elke diepte. Zonder `**​/` is het patroon verankerd aan de
 * sitewortel.
 */
function patroonNaarRegex(patroon) {
  let re = "";
  for (let i = 0; i < patroon.length; i++) {
    const c = patroon[i];
    if (c === "*") {
      if (patroon[i + 1] === "*") {
        // ** (optioneel gevolgd door /)
        if (patroon[i + 2] === "/") {
          re += "(?:.*/)?";
          i += 2;
        } else {
          re += ".*";
          i += 1;
        }
      } else {
        re += "[^/]*";
      }
    } else if ("\\^$.|?+()[]{}".includes(c)) {
      re += "\\" + c;
    } else {
      re += c;
    }
  }
  return new RegExp("^" + re + "$");
}

const UITSLUIT_REGEX = UITSLUITEN.map(patroonNaarRegex);

function isUitgesloten(relPad) {
  const p = relPad.split(sep).join("/");
  return UITSLUIT_REGEX.some((re) => re.test(p));
}

/* ---------- bestandsbomen ------------------------------------------------ */
function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

function listSites() {
  if (!existsSync(INPUT)) return [];
  return readdirSync(INPUT).filter((name) => {
    if (name.startsWith(".")) return false;
    if (name === "LEESMIJ.txt") return false;
    return statSync(join(INPUT, name)).isDirectory();
  });
}

/* ---------- fontfilter ---------------------------------------------------
 * Een fontbestand mag alleen mee als het met naam in de LICENTIE.txt van zijn
 * eigen map staat, OF als zijn map een los licentiebestand bevat.
 */
function fontToegestaan(absPad, siteRoot) {
  const map = dirname(absPad);
  const bestand = basename(absPad);
  // 1) los licentiebestand in de map?
  for (const lic of LICENTIE_NAMEN) {
    if (existsSync(join(map, lic))) return true;
  }
  // 2) met naam genoemd in LICENTIE.txt van de map?
  const licPad = join(map, "LICENTIE.txt");
  if (existsSync(licPad)) {
    const tekst = readFileSync(licPad, "utf8");
    if (tekst.includes(bestand)) return true;
  }
  return false;
}

/* ---------- bewerkers ---------------------------------------------------- */
function obfuscateCode(code) {
  return JavaScriptObfuscator.obfuscate(code, {
    compact: true,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 0.35,
    deadCodeInjection: false,
    debugProtection: false,
    disableConsoleOutput: false,
    identifierNamesGenerator: "hexadecimal",
    renameGlobals: false,
    selfDefending: false,
    stringArray: true,
    stringArrayThreshold: 0.5,
    stringArrayEncoding: ["base64"],
    transformObjectKeys: false,
    unicodeEscapeSequence: false
  }).getObfuscatedCode();
}

async function bewerkJs(file, site, rapport) {
  const code = readFileSync(file, "utf8");
  // Per bestand minifyen met esbuild; format blijft (ES-modules: import/export heel).
  const result = await esbuild.transform(code, {
    loader: "js",
    minify: true,
    format: "esm",
    target: "es2020",
    legalComments: "none"
  });
  let out = result.code;
  if (!LIGHT) out = obfuscateCode(out);
  writeFileSync(file, out, "utf8");
  const kb = (statSync(file).size / 1024).toFixed(1);
  rapport.js.push(relative(OUTPUT, file).split(sep).join("/"));
  log(`[${site}] JS  ${relative(OUTPUT, file).split(sep).join("/")} (${kb} KB${LIGHT ? ", light" : ", obfuscated"})`);
}

async function bewerkCss(file, site, rapport) {
  const css = readFileSync(file, "utf8");
  const result = await esbuild.transform(css, {
    loader: "css",
    minify: true,
    legalComments: "none"
  });
  writeFileSync(file, result.code, "utf8");
  const kb = (statSync(file).size / 1024).toFixed(1);
  rapport.css.push(relative(OUTPUT, file).split(sep).join("/"));
  log(`[${site}] CSS ${relative(OUTPUT, file).split(sep).join("/")} (${kb} KB)`);
}

/* ---------- controles ---------------------------------------------------- */
function controleerVerbodenJs(outRoot) {
  const treffers = [];
  for (const file of walkFiles(outRoot)) {
    if (extname(file).toLowerCase() !== ".js") continue;
    const tekst = readFileSync(file, "utf8");
    for (const term of VERBODEN_JS) {
      if (tekst.includes(term)) {
        treffers.push(`${relative(outRoot, file).split(sep).join("/")}: bevat "${term}"`);
      }
    }
  }
  return treffers;
}

// Zoekt letterlijke href/src naar .css/.js in HTML/PHP en controleert of het doel
// in output bestaat. Mist het doel → mogelijke 404 na publicatie.
function controleerVerwijzingen(outRoot) {
  const waarschuwingen = [];
  const re = /(?:href|src)\s*=\s*["']([^"']+\.(?:css|js))(?:\?[^"']*)?["']/gi;
  for (const file of walkFiles(outRoot)) {
    const e = extname(file).toLowerCase();
    if (e !== ".html" && e !== ".php") continue;
    const tekst = readFileSync(file, "utf8");
    let m;
    while ((m = re.exec(tekst))) {
      let ref = m[1];
      if (/^(https?:)?\/\//i.test(ref) || ref.startsWith("data:")) continue;
      if (ref.includes("<?") || ref.includes("$")) continue; // dynamisch PHP-pad: overslaan
      const doel = join(dirname(file), ref);
      if (!existsSync(doel)) {
        waarschuwingen.push(
          `${relative(outRoot, file).split(sep).join("/")} → ${ref} (ontbreekt in output)`
        );
      }
    }
  }
  return waarschuwingen;
}

/* ---------- build per site ----------------------------------------------- */
function cleanOutputSite(site) {
  const out = join(OUTPUT, site);
  if (existsSync(out)) rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  return out;
}

function kopieerMetFilter(siteRoot, outRoot, rapport) {
  cpSync(siteRoot, outRoot, {
    recursive: true,
    filter: (from) => {
      if (statSync(from).isDirectory()) {
        const rel = relative(siteRoot, from);
        if (rel && isUitgesloten(rel + "/x")) {
          // map zelf uitgesloten (bv. illustrator/**): sla over
          if (isUitgesloten(rel)) {
            rapport.uitgesloten.push(rel.split(sep).join("/") + "/");
            return false;
          }
        }
        return true;
      }
      const rel = relative(siteRoot, from).split(sep).join("/");
      if (isUitgesloten(rel)) {
        rapport.uitgesloten.push(rel);
        return false;
      }
      // fontfilter
      if (FONT_EXT.has(extname(from).toLowerCase())) {
        if (!fontToegestaan(from, siteRoot)) {
          rapport.fonts_geweigerd.push(rel);
          return false;
        }
        rapport.fonts_toegestaan.push(rel);
      }
      return true;
    }
  });
}

async function buildSite(site, rapport) {
  const siteRoot = join(INPUT, site);
  if (!existsSync(siteRoot) || !statSync(siteRoot).isDirectory()) {
    throw new Error(`Site niet gevonden: dist/input/${site}/`);
  }
  const outRoot = cleanOutputSite(site);
  console.log(`\n=== ${site} (${LIGHT ? "light" : "obfuscate"}) ===`);

  kopieerMetFilter(siteRoot, outRoot, rapport);

  for (const file of walkFiles(outRoot)) {
    const e = extname(file).toLowerCase();
    if (e === ".css") await bewerkCss(file, site, rapport);
    else if (e === ".js") await bewerkJs(file, site, rapport);
    // HTML, PHP, tekst, JSON, afbeeldingen, fonts: ongewijzigd
  }

  // Controles
  const verboden = controleerVerbodenJs(outRoot);
  const verwijzingen = controleerVerwijzingen(outRoot);
  rapport.verboden = verboden;
  rapport.verwijzingen = verwijzingen;

  schrijfRapport(outRoot, site, rapport);
  log(`[${site}] klaar → dist/output/${site}/`);

  if (verboden.length) {
    console.error(`\nFOUT: verboden JS-constructies in output (CSP: geen eval/new Function):`);
    for (const t of verboden) console.error(`  - ${t}`);
    throw new Error(`Build geweigerd voor ${site}: ${verboden.length} verboden constructie(s).`);
  }
  if (verwijzingen.length) {
    console.warn(`\nLET OP: ${verwijzingen.length} verwijzing(en) naar ontbrekende bestanden (mogelijke 404):`);
    for (const w of verwijzingen) console.warn(`  - ${w}`);
  }
}

function schrijfRapport(outRoot, site, rapport) {
  const regels = [
    `Publicatierapport — ${site}`,
    `Gemaakt: ${new Date().toISOString()}`,
    `Modus: ${LIGHT ? "light (alleen minify)" : "minify + obfuscatie"}`,
    "",
    `JS bewerkt (${rapport.js.length}):`,
    ...rapport.js.map((x) => `  ${x}`),
    "",
    `CSS geminificeerd (${rapport.css.length}):`,
    ...rapport.css.map((x) => `  ${x}`),
    "",
    `Fonts toegestaan (${rapport.fonts_toegestaan.length}):`,
    ...rapport.fonts_toegestaan.map((x) => `  ${x}`),
    "",
    `Fonts geweigerd — geen weblicentie (${rapport.fonts_geweigerd.length}):`,
    ...rapport.fonts_geweigerd.map((x) => `  ${x}`),
    "",
    `Uitgesloten door de lijst (${rapport.uitgesloten.length}):`,
    ...rapport.uitgesloten.map((x) => `  ${x}`),
    "",
    `Verboden JS-constructies (${rapport.verboden.length}):`,
    ...rapport.verboden.map((x) => `  ${x}`),
    "",
    `Mogelijke 404-verwijzingen (${rapport.verwijzingen.length}):`,
    ...rapport.verwijzingen.map((x) => `  ${x}`),
    ""
  ];
  writeFileSync(join(outRoot, "publicatie-rapport.txt"), regels.join("\n"), "utf8");
}

function leegRapport() {
  return {
    js: [],
    css: [],
    fonts_toegestaan: [],
    fonts_geweigerd: [],
    uitgesloten: [],
    verboden: [],
    verwijzingen: []
  };
}

function schrijfGidsen() {
  mkdirSync(INPUT, { recursive: true });
  mkdirSync(OUTPUT, { recursive: true });
  writeFileSync(
    join(INPUT, "LEESMIJ.txt"),
    [
      "Per website één map, bijv. input/camporosas/",
      "Kopieer de site hierheen (bv. uit websites/camporosas) en draai dan:",
      "  ./build.sh camporosas",
      "Regels (uitsluitlijst, fontfilter) staan in dist/publicatie.json.",
      ""
    ].join("\n"),
    "utf8"
  );
  writeFileSync(
    join(OUTPUT, "LEESMIJ.txt"),
    [
      "Beschermde, publicatieklare builds per sitenaam.",
      "Online zetten: de inhoud van output/<sitenaam>/.",
      "Zie publicatie-rapport.txt per site voor wat er wel/niet mee is gegaan.",
      ""
    ].join("\n"),
    "utf8"
  );
}

async function main() {
  schrijfGidsen();

  let sites = listSites();
  if (SITE_ARG) {
    if (!sites.includes(SITE_ARG)) {
      console.error(`Onbekende site "${SITE_ARG}".`);
      console.error(`Zet de website in: dist/input/${SITE_ARG}/`);
      if (sites.length) console.error(`Beschikbaar: ${sites.join(", ")}`);
      process.exit(1);
    }
    sites = [SITE_ARG];
  }

  if (!sites.length) {
    console.log("Geen sites in dist/input/.");
    console.log("Voorbeeld: cp -r websites/camporosas dist/input/ && ./build.sh camporosas");
    process.exit(0);
  }

  for (const site of sites) await buildSite(site, leegRapport());

  console.log("\nKlaar.");
  console.log(`Input:  ${INPUT}`);
  console.log(`Output: ${OUTPUT}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
