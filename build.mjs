/**
 * CodeShield-light build
 *
 *   dist/input/<sitenaam>/   ← leesbare website
 *   dist/output/<sitenaam>/  ← beschermde versie
 *
 * Werkt voor methodiek-sites én gewone sites (bijv. assets/js + assets/css).
 *
 *   ./build.sh [sitenaam] [--light]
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
import { dirname, join, relative, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const TOOL_ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(TOOL_ROOT, "dist");
const INPUT = join(DIST, "input");
const OUTPUT = join(DIST, "output");

const args = process.argv.slice(2).filter((a) => a !== "--");
const LIGHT = args.includes("--light");
const SITE_ARG = args.find((a) => !a.startsWith("--")) || null;

/** Methodiek entrypoints: worden gebundeld (imports in één bestand). */
const BUNDLE_ENTRIES = [
  { entry: "scripts/app.js", out: "scripts/app.js" },
  { entry: "scripts/examples.js", out: "scripts/examples.js" },
  { entry: "webshop/shop.js", out: "webshop/shop.js" }
];

/** Na bundelen mogen deze bronmodules weg uit output (zitten in de bundle). */
const DROP_AFTER_BUNDLE = new Set([
  "webshop.js",
  "producten.js",
  "partners.js",
  "overlay.js",
  "product.js",
  "mandje.js",
  "dom.js",
  "gallery.js",
  "menubalk.js",
  "parallax.js",
  "reel.js",
  "menubalk-sectie.js",
  "spiegel.js"
]);

const SKIP_COPY_NAMES = new Set([
  "node_modules",
  "dist",
  ".git",
  ".DS_Store",
  "package.json",
  "package-lock.json",
  "build.mjs",
  "build.sh"
]);

function log(msg) {
  console.log(`• ${msg}`);
}

function ensureDirs() {
  mkdirSync(INPUT, { recursive: true });
  mkdirSync(OUTPUT, { recursive: true });
}

function listSites() {
  if (!existsSync(INPUT)) return [];
  return readdirSync(INPUT).filter((name) => {
    if (name.startsWith(".")) return false;
    if (name === "LEESMIJ.txt") return false;
    return statSync(join(INPUT, name)).isDirectory();
  });
}

function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

function cleanOutputSite(site) {
  const out = join(OUTPUT, site);
  if (existsSync(out)) rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  return out;
}

function copySite(siteRoot, outRoot) {
  cpSync(siteRoot, outRoot, {
    recursive: true,
    filter: (from) => {
      const base = basename(from);
      if (SKIP_COPY_NAMES.has(base)) return false;
      if (base.endsWith(".code-workspace")) return false;
      return true;
    }
  });
}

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

async function minifyCssFile(file, site) {
  const css = readFileSync(file, "utf8");
  const result = await esbuild.transform(css, {
    loader: "css",
    minify: true,
    legalComments: "none"
  });
  writeFileSync(file, result.code, "utf8");
  const kb = (statSync(file).size / 1024).toFixed(1);
  log(`[${site}] CSS ${relative(OUTPUT, file)} (${kb} KB)`);
}

async function protectClassicJs(file, site) {
  const code = readFileSync(file, "utf8");
  const result = await esbuild.transform(code, {
    loader: "js",
    minify: true,
    target: "es2018",
    legalComments: "none"
  });
  let out = result.code;
  if (!LIGHT) out = obfuscateCode(out);
  writeFileSync(file, out, "utf8");
  const kb = (statSync(file).size / 1024).toFixed(1);
  log(`[${site}] JS  ${relative(OUTPUT, file)} (${kb} KB${LIGHT ? ", light" : ", obfuscated"})`);
}

async function bundleMethodiekEntries(siteRoot, outRoot, site) {
  const bundled = [];
  for (const { entry, out } of BUNDLE_ENTRIES) {
    const src = join(siteRoot, entry);
    if (!existsSync(src)) continue;
    const outfile = join(outRoot, out);
    mkdirSync(dirname(outfile), { recursive: true });
    await esbuild.build({
      absWorkingDir: siteRoot,
      entryPoints: [entry],
      bundle: true,
      minify: true,
      format: "esm",
      platform: "browser",
      target: ["es2020"],
      outfile,
      legalComments: "none",
      sourcemap: false
    });
    if (!LIGHT) {
      writeFileSync(outfile, obfuscateCode(readFileSync(outfile, "utf8")), "utf8");
    }
    bundled.push(out.replace(/\\/g, "/"));
    const kb = (statSync(outfile).size / 1024).toFixed(1);
    log(`[${site}] JS  bundle ${entry} (${kb} KB${LIGHT ? ", light" : ", obfuscated"})`);
  }

  if (!bundled.length) return;

  // Verwijder losse modules die in de bundle zitten
  for (const file of walkFiles(outRoot)) {
    if (extname(file) !== ".js") continue;
    const rel = relative(outRoot, file).replace(/\\/g, "/");
    if (bundled.includes(rel)) continue;
    if (DROP_AFTER_BUNDLE.has(basename(file))) {
      rmSync(file, { force: true });
      log(`[${site}] drop ${rel} (zit in bundle)`);
    }
  }
}

function patchCacheBust(outRoot, site) {
  const stamp = Date.now().toString(36);
  const files = walkFiles(outRoot).filter((f) => {
    const e = extname(f).toLowerCase();
    return e === ".html" || e === ".php";
  });
  for (const file of files) {
    let text = readFileSync(file, "utf8");
    const before = text;
    text = text.replace(
      /(href|src)=(["'])([^"']+\.(?:css|js))(\?v=[^"']*)?\2/gi,
      (_, attr, q, path) => `${attr}=${q}${path}?v=${stamp}${q}`
    );
    // PHP asset('/assets/...') helpers: laat ?v= in template met stamp via comment — skip als geen vaste path
    if (text !== before) {
      writeFileSync(file, text, "utf8");
      log(`[${site}] cache-bust ${relative(outRoot, file)}`);
    }
  }
}

function writeSiteReadme(outRoot, site) {
  writeFileSync(
    join(outRoot, "LEESMIJ.txt"),
    [
      `Beschermde build van: dist/input/${site}/`,
      "Zet de inhoud van deze map online.",
      "Bron blijft in dist/input/.",
      ""
    ].join("\n"),
    "utf8"
  );
}

async function buildSite(site) {
  const siteRoot = join(INPUT, site);
  if (!existsSync(siteRoot) || !statSync(siteRoot).isDirectory()) {
    throw new Error(`Site niet gevonden: dist/input/${site}/`);
  }

  const outRoot = cleanOutputSite(site);
  console.log(`\n=== ${site} (${LIGHT ? "light" : "obfuscate"}) ===`);

  copySite(siteRoot, outRoot);
  await bundleMethodiekEntries(siteRoot, outRoot, site);

  // Alle CSS in output verkleinen
  for (const file of walkFiles(outRoot)) {
    if (extname(file).toLowerCase() === ".css") await minifyCssFile(file, site);
  }

  // Overige JS (niet al gebundeld als methodiek-entry): classic minify/obfuscate
  const bundledOuts = new Set(
    BUNDLE_ENTRIES.filter((e) => existsSync(join(siteRoot, e.entry))).map((e) =>
      join(outRoot, e.out)
    )
  );
  for (const file of walkFiles(outRoot)) {
    if (extname(file).toLowerCase() !== ".js") continue;
    if (bundledOuts.has(file)) continue;
    // Geen second pass op modules die we net dropen konden missen
    if (DROP_AFTER_BUNDLE.has(basename(file)) && !existsSync(file)) continue;
    await protectClassicJs(file, site);
  }

  patchCacheBust(outRoot, site);
  writeSiteReadme(outRoot, site);
  log(`[${site}] klaar → dist/output/${site}/`);
}

function writeRootGuides() {
  writeFileSync(
    join(DIST, "LEESMIJ.txt"),
    [
      "CodeShield publicatiemap",
      "",
      "  input/<sitenaam>/   ← leesbare website",
      "  output/<sitenaam>/  ← beschermde versie",
      "",
      "  ./build.sh sitenaam",
      "  sh build.sh sitenaam",
      ""
    ].join("\n"),
    "utf8"
  );
  writeFileSync(
    join(INPUT, "LEESMIJ.txt"),
    [
      "Per website één map, bijv. input/pedicure/",
      "Daarna: ./build.sh pedicure",
      ""
    ].join("\n"),
    "utf8"
  );
  writeFileSync(
    join(OUTPUT, "LEESMIJ.txt"),
    [
      "Beschermde builds per sitenaam.",
      "Online: inhoud van output/<sitenaam>/",
      ""
    ].join("\n"),
    "utf8"
  );
}

async function main() {
  ensureDirs();
  writeRootGuides();

  for (const name of readdirSync(DIST)) {
    if (name === "input" || name === "output" || name === "LEESMIJ.txt") continue;
    rmSync(join(DIST, name), { recursive: true, force: true });
  }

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
    console.log("Voorbeeld: mkdir -p dist/input/mijnsite && …bestanden… && ./build.sh mijnsite");
    process.exit(0);
  }

  for (const site of sites) await buildSite(site);

  console.log("\nKlaar.");
  console.log(`Input:  ${INPUT}`);
  console.log(`Output: ${OUTPUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
