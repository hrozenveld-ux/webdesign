# Moduleregister

**Feature-keuze (dependsOn, commitPaths, groepen):** `features.json` · helpers: `scripts/features-registry.js` (`laadRegistry`, `geslotenDepends`, `commitPaden`).

| module | doel | exports | gebruikt |
|--------|------|---------|----------|
| scripts/kern/dom.js | korte DOM-helpers | `q`, `qa`, `maak` | — |
| scripts/gallery/gallery.js | tegelwanden tekenen en kiezen | `TEGELS`, `TEGELS_BEELD`, `initGallery` | kern/dom.js |
| galerij/galerij.js | galerijpagina starten | — | items.js, overlay.js, gallery.js, spiegel |
| galerij/items.js | galerij-items laden | `GALERIJ`, `haalItems`, `itemsNaarTegels`, `itemById` | php/galerij.php, data/items.json |
| galerij/overlay.js | galerij detail-overlay | `initGalerijOverlay`, `openGalerijItem` | kern/dom.js |
| galerij/beheer.js | items beheren (lokaal) | — | php/galerij.php |
| galerij/php/galerij.php | lijst / opslaan / verwijder | — | data/items.json |
| scripts/app.js | home starten | — | kern, gallery |
| scripts/examples.js | sjablonen op examples.html wisselen + init hooks | — | kern/dom.js, menubalk.js, reel.js, features-registry.js |
| scripts/features-registry.js | feature.json laden; dependsOn; select-optgroups | `laadRegistry`, `geslotenDepends`, `commitPaden`, … | `features.json` |
| scripts/examples-site.js | sjabloon → websites/ (client) | `naarSite`, `bronnenVoorSjabloon`, `laadSites` | features-registry, site-init-map.json |
| scripts/examples-multimedia.js | hero-paneel examples (map, waas) | `initMultimediaPanel`, `pasHeroToe`, `heroStyleSnippet` | multimedia-browse.php |
| multimedia-browse.php | lijst mappen/bestanden (lokaal) | GET folders, files | websites/…/multimedia |
| scripts/examples-apply.php | sjabloon → websites/ (schrijven, lokaal) | GET sites, POST apply | merge CSS/inits; CAM: template+s1, extra rijen → `.sectie`; hero ná inject; PWA |
| scripts/site-init-map.json | welke init in app.js vs examples-only | — | examples-apply |
| scripts/font-generator.js | font lab: manifest, params per rij, export | — | kern/dom.js, fonts/manifest.json |
| scripts/menubalk.js | menubalk--1 hamburger + INFO | `initMenubalk` | kern/dom.js |
| scripts/menubalk-sectie.js | sticky menu per sectie; logo + nav; rijzen op scroll | `initMenubalkSectie`, `stopMenubalkSectie` | **MENU-PER-SECTIE.md**, demo `menu-per-sectie-demo.html` |
| scripts/cam.js | gelaagd: logobalk + navbalk per sectie (CAM) | `initCam`, `mountCamSjabloon`, `initCamCat` (via cat-config) | cam.css, MENU-PER-SECTIE.md, podium-rows.json |
| scripts/cam-site-boot.js | site-start; wrapt stapel tot `.sectie` (s2…) | `initCamMenuGelaagd`, `wrapPodiumRijenAlsSecties` | cam.js, cat-config, examples |
| scripts/cat-config.js | CAT-config → sectietokens + font | `applyCatConfig`, `initCat`, `initCamCat` | cat-tokens, cat-config.kristal.* |
| scripts/cat-effect-phase.js | Fase per link/kanaal | `computeCatEffectPhase`, `catEffectPhaseStyle` | shimmer / glint / prisma / mist |
| scripts/cat-svg.js | CAT fase 3 — SVG + glimpse (SMIL) | `buildMenuGlasSvg`, `applyCatSvgMode` | cat-effect-phase, cat-svg.css |
| scripts/reel.js | reels roteren uit multimedia/reels/ | `initReelRotatie` | manifest.json in multimedia/reels/ |
| scripts/parallax.js | podium-achtergrond langzamer dan scroll | `initParallax`, `stopParallax` | `.podium--parallax`, `.podium__vulling` |
| scripts/spiegel.js | letterbox spiegelt stage-rand (fade) | `initSpiegel`, `stopSpiegel`, `refreshSpiegel` | lege letterbox-divs rond `.podium__vulling` |
| scripts/pwa.js | PWA: service worker registreren | `initPwa` | `sw.js`, `manifest.webmanifest` in sitewortel — **PWA.md** |
| webshop/shop.js | winkelpagina starten | — | webshop, product, overlay, mandje |
| webshop/webshop.js | winkel tekenen via gallery | `laadWebshop` | scripts/gallery, producten.js, partners.js |
| webshop/producten.js | catalogus laden | `WINKEL`, `haalCatalogus`, `euro`, `productById` | php catalogus of artikelen/catalogus.json |
| webshop/partners.js | partnertegels tussen artikelen | `mengPartners`, `pasPartnerTitels` | partners/{id}/gold.txt of platina.txt |
| webshop/overlay.js | modal-shell (dim, Esc) | `initOverlay`, `openOverlay`, `sluitOverlay`, `isOverlayOpen`, `overlaySoort` | kern/dom.js |
| webshop/product.js | product-modal | `openProduct` | overlay, mandje, producten |
| webshop/mandje.js | mandje, badge, afrekenen | `initMandje`, `voegToe`, `toonMandje`, `toonTerug` | overlay, producten |
| webshop/php/webshop.php | catalogus, betaling, webhook, status | — | catalogus.php, Mollie |
| webshop/php/catalogus.php | sqlite-artikelen + artikelmap + partners | — | sqlite3, artikelen/{code}/, partners/ |

## Referentiepagina’s (geen ES-module)

| bestand | doel | start / gebruikt |
|---------|------|-------------------|
| index.html | werkplaats: referentie homepage `stapel(320,12,668)` + `galerij` | `app.js` |
| backbone/index.php | master-skelet: inject-markers + vaste hero + `cam.css`; CAM/CAT-bestanden meegeleverd | `app.js`, `LEESMIJ.txt`, `modules.md` |
| websites/…/index.php | klant-home (zelfde podium; vóór upload dev-tekst weg) | `app.js` |
| examples.html | sjablonen §7.1 + reels + menu-per-sectie + `#glas-knop` / `#lettertypen` / `#typografie` | `examples.js`, `standaard.css`, `glas-knop.css`, `typografie-demo.css`, … |
| webshop.html | winkelpagina | `shop.js` |
| menu-per-sectie-demo.html | referentie menu-per-sectie (inline CSS/JS) | — |
| font-camporosas-milton.html | Milton + glas-knop `.btn-1` / `.txtDisplay` | `glas-knop.css` of inline; **TYPOGRAFIE.md** |
| font-menu-kandidaten.html | Anoxic SC + Lumberjack menu-proef | fonts-proef/ |
| font-anoxic-sierletter.html | Anoxic Light sierletter (subtiele 3D) | fonts-proef/ |
| scripts/glas-knop.css | donkere glas-knop + scherp Milton-vlak | **TYPOGRAFIE.md** |
| fonts-proef/ | AnoxicSC-Medium, Lumberjack, Anoxic-Light, MiltonBold, … | TYPOGRAFIE.md |

CSS voor interne module-patronen (`collectie`, `menubalk--1`, `geen-footer`, `stapel-wrap`, `.reels`, `.reel`, `.podium--parallax`, `.podium__spiegel`, …) staat in **`scripts/standaard.css`**. **Collectie-tegel:** **COLLECTIE.md**. Externe galerij-module (gepland): **GALERIJ.md** · map `galerij/` naast `webshop/`. Sjablonen: **WERKINSTRUCTIE §7.1**, **SHOWCASE §9**. Reels: **REELS.md**. Parallax: **PARALLAX.md**. Letterbox-spiegel: **SPIEGEL.md**. Menu per sectie: **MENU-PER-SECTIE.md**. Fonts/glas-knop: **TYPOGRAFIE.md**.
