# Moduleregister — backbone

Volledig register: `../../modules.md`. Layout/secties: `../../illustrator.html`.

## Standaard (in elke kopie)

| module | doel | exports |
|--------|------|---------|
| scripts/standaard.css | schaal, podium, gridshell, hero | — |
| scripts/spiegel.js | letterbox-spiegel | `initSpiegel`, `refreshSpiegel`, `stopSpiegel` |
| scripts/pwa.js | PWA | `initPwa` |
| scripts/hero.js | carousel op `[data-podium-hero-beelden]` | `initPodiumHero` |
| scripts/kern/dom.js | DOM-helpers | `q`, `qa`, `maak` |
| scripts/app.js | index.php start | — |
| scripts/i18n-apply.js | runtime: module+text JSON → `#id` / `data-tekst-for` | `initI18n`, `applyI18nMap` |
| scripts/i18n-text.js | authoring: auto-load `../index` + `./\*.json`, export POST | `i18n/home\|galerij\|webshop.*.html` |
| scripts/i18n-text.css | sheet-tabel: Tekst-Id \| data-role \| Tekst-Uitvoer (volle breedte) | `../scripts/i18n-text.css` in sheets |
| scripts/i18n-export.php | schrijf `i18n/<module>.<lang>.json` + merge `text.*` + markup-patch | POST lokaal |
| i18n/home.*.html (+ galerij/webshop via module) | exportknop + tabel; slots `MN-`/`PR#-`/`FT-` | `data-i18n-lang`, `data-i18n-module` |
| i18n/*.json | scaffold `{}`; runtime in `websites/<site>/i18n/` | i18n-apply.js |
| scripts/menubalk.js | kop **menubalk--1**: HOME+INFO; hamburger; modulelinks (WEBSHOP/GALERIJ) zet de module | `initMenubalk` |
| scripts/data-pad.php | data-map buiten de webroot (env SITE_DATA_DIR → ../data → WebDesign/data/<site>) | `site_data_dir` |
| scripts/dev-veilig.php | lokale schrijf-endpoints: dev_guard, dev_schrijf (backup + atomair) | `dev_guard`, `dev_schrijf` |
| podium-rows.json | CAT/CAM rijen + menulabels | — |
| multimedia/fonts/ | site-lettertypen; illustrator-catalogus (+ manifest) | — |

## CAM + CAT (optioneel; overlay-menu — meestal menubalk--1)

| module | doel | exports |
|--------|------|---------|
| scripts/cam.js | logobalk + navbalk sticky / rijzen | `initCam`, `mountCamSjabloon` |
| scripts/cam.css | CAM layout | — |
| scripts/cam-demo.css | podium-demo tokens | — |
| scripts/cam-site-boot.js | site-start; wrapt stapel tot `.sectie` | `initCamMenuGelaagd`, `wrapPodiumRijenAlsSecties`, … |
| scripts/cat-config.js | tokens op `.sectie` | `initCat`, `applyCatConfig` |
| scripts/cat-config.kristal.* | preset kristal | — |
| scripts/cat-rows.js | podium-rows.json | `loadPodiumRows`, `getMenuLabels` |
| scripts/cat-merge.js, cat-tokens.js, cat-effect-phase.js, cat-glyphs.js | CAT-hulp | — |

## index.php — podium

1. `<!-- @inject-hier -->`: één invoegpunt. Na **Toevoegen** in de illustrator staat het direct **boven** het nieuwe blok; verplaats de regel met de hand voor de volgende plek. Precies één per pagina. (Het oude paar `@examples-inject-start`/`-end` wordt bij de eerstvolgende injectie automatisch omgezet.)
2. **Hero** (`data-podium-hero`) staat los van het invoegpunt; de illustrator maakt hem niet meer automatisch aan.
3. Vaste kop: **menubalk--1** + `initMenubalk()`; overlay: CAM + `initCamMenuGelaagd()` (optioneel).
4. Tekstslots `MN-` / `PR#-` / `FT-`; authoring in `i18n/*.html` (via http, zie **LEESMIJ.txt**), runtime `initI18n()`.
## Optionele modules (WebDesign/modules/)

| module | pagina | data-map | adopteren |
|--------|--------|----------|-----------|
| galerij | galerij.html + galerij/ | galerij/items.json | illustrator → sjabloonlijst → Modules |
| webshop | webshop.html + webshop/ | webshop/*.sqlite, bestellingen/, config.php | illustrator → sjabloonlijst → Modules |

Registratie per site: `<data-map>/modules.json` (versie + hash per bestand → "handmatig aangepast" detectie).
