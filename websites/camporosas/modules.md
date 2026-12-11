# Moduleregister — backbone

Volledig register en sjablonen: `../modules.md`, `../examples.html`.

## Standaard (in elke kopie)

| module | doel | exports |
|--------|------|---------|
| scripts/standaard.css | schaal, podium, gridshell, hero | — |
| scripts/spiegel.js | letterbox-spiegel | `initSpiegel`, `refreshSpiegel`, `stopSpiegel` |
| scripts/pwa.js | PWA | `initPwa` |
| scripts/hero.js | carousel op `[data-podium-hero-beelden]` | `initPodiumHero` |
| scripts/kern/dom.js | DOM-helpers | `q`, `qa`, `maak` |
| scripts/app.js | index.php start | — |
| scripts/i18n-apply.js | module+text JSON → `#id` / `data-tekst-for` | `initI18n`, `applyI18nMap` |
| scripts/i18n-text.js | blanco sheets laden/exporteren (site-slots) | home/galerij/webshop sheets |
| scripts/i18n-export.php | schrijf `<module>.<lang>.json` + merge `text.*` + markup-patch | POST lokaal |
| i18n/home\|galerij\|webshop.*.html | blanco authoring-sheets; Tekst-Id `MN-`/`PR#-`/`FT-` | i18n-text.js |
| i18n/*.json | scaffold `{}`; runtime in `websites/<site>/i18n/` | i18n-apply.js |
| scripts/menubalk.js | kop **menubalk--1**: HOME+INFO; hamburger; WEBSHOP/GALERIJ | `initMenubalk` |
| podium-rows.json | CAT/CAM rijen + menulabels | — |
| multimedia/fonts/ | site-lettertypen; illustrator-catalogus (+ manifest) | — |

## CAM + CAT (vooraf aanwezig; examples zet markup + inits)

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

Glas-menu (SVG) en extra presets voegt **examples** toe via `features.json` (commitPaths).

## index.php — samenwerking examples

1. Tussen `@examples-inject-start` / `-end`: CAM (`#cam-sjabloon` + `#s1`) en daarna extra rijen (stapel, …) via **Toevoegen**.
2. **Hero** staat **na** `@examples-inject-end` → examples overschrijft die niet.
3. Eerste scherm: hero beeldvullend + menu overlay (`cam.css`). Extra rijen = `.sectie` (s2…) zodat het menu opnieuw rijst.
4. `@examples-css` en `@examples-imports` / `@examples-init` in `app.js`: **samenvoegen** bij elke Naar site (cam blijft bij een stapel).
5. Merk: logo uit `multimedia/menu/`, naam uit `<title>` / hero `aria-label` (niet demo “Atelier Roos”).
6. Kop-menu (**niet** CAM): examples → **Menubalk 1** → HOME + INFO; op telefoon hamburger rechts, logo links; **WEBSHOP** / **GALERIJ** links van de hamburger. `menubalk.js` zit in backbone; markup via Naar site.