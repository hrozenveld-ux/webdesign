# Showcase — modulair podium (voer dit aan een AI)

**Doel:** iemand begrijpt meteen **wat** je bouwt en **hoe** je het specificeert.  
**Gebruik:** geef een AI **dit bestand** + **`WERKINSTRUCTIE.md`** + de **sitespecificatie** onderaan (ingevuld per klant).  
**Referentie die werkt:** werkplaats `methodiek/` (`index.html`, `webshop.html`, `scripts/standaard.css`). **Live site:** `websites/<naam>/` met start **`index.php`** (backbone).

Geen npm, geen framework, geen build. Eén podium, één schaal (`--xw` / `--yh` / `--fh`), ES-modules in de browser.

---

## 1. Wat is het systeem?

Een **auto-adapt podium** (letterbox rond een vast 1000-mil-raster). Zichtbare letterbox-randen krijgen **standaard** een fade-spiegel van de stage (`spiegel.js` / **`SPIEGEL.md`**) — geen aparte letterbox-kleur per site. Klantsites zijn **standaard PWA** (`PWA.md`: manifest, service worker, startscherm-icoon). Elke **pagina** is een stapeling van **rijen**; elke rij heeft een **raster** en per **cel** een **inhoudstype**.

```mermaid
flowchart TB
  subgraph podium [Podium]
    R1[Rij 1 — kop / geen]
    R2[Rij 2 — stapel of geen]
    Rn[Rij n — voet / geen]
  end
  R2 --> C1[Cel kolom A]
  R2 --> C2[Cel kolom B]
  C2 --> G[galerij extern]
  C1 --> V[vlak of paneel]
```

**Drie soorten “module” (niet door elkaar halen):**

| Soort | Waar vastgelegd | Voorbeeld |
|-------|-----------------|-----------|
| **Code-module** | `modules.md` | `gallery.js`, `shop.js` |
| **Rij-raster** | Opdrachtnotatie §2 | `stapel(320, 12, 668)`, `stapel(288, 12, 700)`, `geen` |
| **Cel-inhoud** | Opdrachtnotatie §2 | `galerij`, `collectie(2, …)`, vlakke HTML |

**Architectuurregel:** **galerij** en **webshop** zijn **optionele mappen** (`galerij/`, `webshop/`). De homepage importeert die nooit; zonder die mappen blijft de basis-site werken.

---

## 2. Opdrachttaal — zo beschrijf je een site

Elke **podiumrij** één regel: **raster** + **per cel** wat erin zit.

### 2.1 Rij-rasters (intern)

| Notatie | Betekenis |
|---------|-----------|
| **`geen`** | Geen KB-verdeling; meestal één cel over de rij. Schaal: `--fh`, `--xw` (§7 WERKINSTRUCTIE). |
| **`stapel(KB, gap, KB, …)`** | Kolommen in mil; **gap** staat **in de lijst**. Begint en eindigt met KB. **Horizontale som ≤ 1000**; kleiner ⇒ inhoud **flex-centreren**; gap **H = V** in CSS (`gap`). Portrait: kolommen onder elkaar (§7.2). |

Voorbeelden:

| Notatie | Waar |
|---------|------|
| `stapel(320, 12, 668)` | `methodiek/index.html` (som = 1000) |
| `stapel(288, 12, 700)` | `methodiek/examples.html` (som = 1000) |
| `stapel(480, 20, 480)` | `examples.html` in `.stapel-wrap` (som = 980, gecentreerd) |

Gap in CSS: `--g01-gap-mil` → `--g01-gap`. Bij som &lt; 1000: `--stapel-context-mil` en `.stapel-wrap` (WERKINSTRUCTIE §7.1).

### 2.2 Cel-inhoud (intern)

| Notatie | Waar | Betekenis |
|---------|------|-----------|
| **`collectie(r, KB, gap, …)`** | **In één gridshell-cel** (geen eigen rij-grid). | `r` tegelrijen; daarna horizontale mil-lijst zoals bij stapel. Per tegel: `.collectie__kop` (titel boven), `.collectie__beeld` (4:3), `.collectie__info` (artikelinfo). **Geen** Pinterest. Zie **COLLECTIE.md**. Optioneel **`.collectie-kolom__kop`** boven de hele collectie. |
| **vlak** | cel | Gewone inhoud (tekst, beeld, formulier) zonder motor. |

### 2.2b Kaderrijen (kop / voet)

| Patroon | Betekenis |
|---------|-----------|
| **`menubalk--1`** | Koprij `geen`; hoogte `40 × --xw` (`--menubalk-h`); `menubalk.js` |
| **`geen-footer`** | Voetrij `geen`; `min-height 100 × --xw`; inhoud in flex-blokken; portrait = kolom |

### 2.3 Cel-inhoud (extern)

| Notatie | Betekenis |
|---------|-----------|
| **`galerij`** | Optionele module: `galerij.html` + map **`galerij/`**. Zelfde tegelwand als webshop (**`gallery.js`**), **geen** prijzen/mandje. Beheer: `items.json`. Zie **GALERIJ.md**. ≠ **collectie**. |
| **`webshop`** | Optionele module: `webshop.html` + map **`webshop/`**. Zelfde tegelwand + mandje/betalen (§9). Catalogus: kassa-sqlite. Zie **webshop.md**. |

**Kader:** eerste rij **kop** (`geen`), laatste **voet** (`geen`) — eigen layout, geen `kolom`-schaal.

---

## 3. Schalen — alleen dit onthouden (stapel)

Volledige regels: **WERKINSTRUCTIE §7.2**. Voor de AI, **niet afwijken**:

| Wat | Regel |
|-----|--------|
| Kolomcel | `class="kolom"`, `--kol-land-w` = KB uit `stapel` |
| Type & spacing in kolom | `--k-fh` / `--k-xw` = `KB/1000 × (kol-n/20) × --fh/--xw` — **zelfde** landscape én portrait |
| Portrait | Rijhoogte per kolom: `inhoud-h × context-mil / KB` met **`--stapel-context-mil`** (KB’s + gap uit notatie); **geen** `1000/KB` op lettergrootte |
| Collectie in gallery (portrait) | Gallery-rij **`auto`**; menu-kolom houdt vaste min-hoogte |
| Geen `kolom` | Kop, voet, vlakke rijen: gewoon `--fh` / `--xw` |
| Gallery in kolom | Tekst nooit in masonry-flex; kop apart |

---

## 4. Galerij vs webshop (optionele modules)

| | Galerij | Webshop |
|--|---------|---------|
| **Commercieel** | Optioneel (meerprijs) | Optioneel (meerprijs) |
| **Map** | `galerij/` + `galerij.html` | `webshop/` + `webshop.html` |
| **Tegelwand** | `gallery.js` (§8) | **Zelfde** profiel |
| **Prijzen / mandje** | **Nee** | Ja |
| **Data** | `galerij/data/items.json` (+ beheer) | Kassa-sqlite + `artikelen/` |
| **Klik** | Detail-overlay | Product → mandje → betalen |
| **Home importeert module** | **Nee** | **Nee** |

**Collectie** is géén module — flex-tegels in een cel (**COLLECTIE.md**).

---

## 5. Modulair uitbreiden

| Je wilt … | Doe … |
|-----------|--------|
| Nieuwe pagina / rijtype | Rij beschrijven met bestaande notatie; zo nodig token in `:root` |
| Nieuwe celmotor | ES-module + regel in `modules.md`; clientside tekenen |
| Nieuwe tegelsoort in galerij | `gallery.js` + CSS; **Pinterest + §8** blijven |
| Collectie-component | `.collectie` in `standaard.css` (flex-wrap, tokens `--collectie-k`, `--collectie-gap-mil`); zie `examples.html` |
| Kop / menubalk | `menubalk--1` + `initMenubalk`; sjabloon op `examples.html` |
| **Headsection + reels** | `.headsection` + `.reels` / `stapel(288,12,700)` · hero op **rij** · `reel.js` + `multimedia/reels/manifest.json` · **`REELS.md`** |
| Winkel erbij | Hele map `webshop/` + menulink; sqlite = kassa |
| Nieuwe rij-notatie | Eerst WERKINSTRUCTIE §7.1 uitbreiden, dan bouwen |

**Niet doen:** tweede schaal, npm/framework, gallery-tokens overriden in shop, prijzen/rechten in de speler (zie WERKINSTRUCTIE §1.1), eigen product-sqlite.

---

## 6. Sitespecificatie (sjabloon — invullen per klant)

Kopieer dit blok, vul in, voer samen met dit SHOWCASE-bestand en `WERKINSTRUCTIE.md` aan de AI.

```
KLANT: …
DOEL (één zin): …
WEBSHOP: ja | nee

PODIUM (rijen van boven naar beneden):
  R1 — raster: geen
       inhoud: kop — titel, menu (links naar …)
  R2 — raster: stapel(…, …, …)   [som mil ≤ 1000]
       cel 1: …                    [paneel / vlak / …]
       cel 2: galerij                [tegeldata: …; klik: …]
  R3 — raster: geen
       cel (span): collectie(r, …)   [of vlak]
  R-last — raster: geen
       inhoud: voet — …

GALERIJ (indien van toepassing):
  data-hoogte: beeld | verhouding
  tegeltypen: …
  modal bij klik: …

WEBSHOP (indien ja):
  sqlite: kassa-pad / demo
  Mollie: ja | nee (live)

CONTENT-BRON:
  artikelen/{code}/, partners/, JSON, sqlite — …

BUITEN SCOPE:
  …
```

---

## 7. Voorbeeld — fictieve showcase “Atelier Noor”

```
KLANT: Atelier Noor (keramiek)
DOEL: sfeer tonen + optioneel kleine webshop
WEBSHOP: ja

PODIUM:
  R1 — geen — kop: logo, links Home | Winkel | Contact
  R2 — stapel(280, 12, 708) — cel1: paneel/menu; cel2: galerij (sfeerbeelden, klik opent light modal met verhaal per stuk)
  R3 — geen — vlak: korte tekst + atelierfoto
  R4 — geen — voet: adres, social

GALERIJ: beeld; tegels uit map / JSON; geen mandje op home
WEBSHOP: webshop.html; catalogus uit kassa-sqlite; zelfde tegelprofiel als R2
```

De AI: kopieert `methodiek/`-skelet, zet `gridshell` volgens R1–R4, `kolom` op stapel-cellen, `initGallery` alleen waar `galerij` staat, `webshop/` alleen als shop = ja.

---

## 8. Wat de AI moet doen (volgorde)

1. `WERKINSTRUCTIE.md` §0–§7 lezen; bij winkel §6 en §9; bij reels **`REELS.md`**; letterbox-spiegel **`SPIEGEL.md`**; fonts/glas-knop **`TYPOGRAFIE.md`**.
2. Sitespecificatie parsen (rij → raster → cel).
3. Podium-skelet + `initSpiegel()` (standaard); `stapel`: som controleren; §7.2 op kolommen; gap als `gap` (H=V).
4. Cel: intern (`collectie`, vlak) vs extern (`galerij`); galerij nooit als rij-grid.
5. Homepage **zonder** `shop.js`; cache-bust `standaard.css?v=…`.
6. `modules.md` bij nieuwe code-modules.
7. Test smal/breed (letterbox-spiegel), portrait, klik-paden; bij reels: hero zichtbaar, rotatie, fade, portrait-volgorde kolommen.

---

## 9. Sjablonen (`examples.html`)

Open **`methodiek/examples.html`** voor kant-en-klare markup: interne rijen/cellen **én** het voorbeeld **headsection + reels**. Keuzelijst + **Code**-knop (modal met HTML). Zelfde podium en `standaard.css` als de rest.

| Sjabloon-id | Wat je kopieert |
|-------------|-----------------|
| `#menubalk-1` | `menubalk--1` |
| `#menu-per-sectie` | iframe → `menu-per-sectie-demo.html` (`MENU-PER-SECTIE.md`) |
| `#glas-knop` | Milton glas-knop (`TYPOGRAFIE.md`) |
| `#lettertypen` | Anoxic SC / Lumberjack / Anoxic Light |
| `#typografie` | Overzicht knop + fonts + effecten |
| `#geen-leeg` / `#geen-gecentreerd` / `#geen-footer` | `geen`-rijen |
| `#stapel-288-700` | Volle-breedte stapel |
| `#stapel-480-480` | Gecentreerde stapel met `.stapel-wrap` |
| `#collectie-span` | Collectie over volle rij |
| `#stapel-collectie` | Stapel + collectie in kolom 2 |
| `#headsection-reels` | Lege `.headsection` + `.reels` met `stapel(288,12,700)`, hero op rij, roterende reel links — **`REELS.md`** |

Details en parse-regels: **WERKINSTRUCTIE §7.1** (sjablonentabel) + **REELS.md** voor video/hero/portrait.

### 9.1 `examples.js` — hoe de preview werkt (voor AI)

| Stap | Gedrag |
|------|--------|
| `SJABLONEN` | Array met `id`, `label`, `notatie`, `html` (string) |
| `#sjabloon` | Vult dropdown; `change` → `toon(id)` + hash `#id` |
| `toon()` | Zet `#voorbeeld-inhoud`.innerHTML; roept `initMenubalk`, `initReelRotatie` |
| Code-knop | Toont ruwe `html` van huidig sjabloon in modal |

Geen build: alleen injectie + init-hooks. Nieuwe sjabloon = object in `SJABLONEN` + eventueel CSS in `standaard.css` + regel in deze tabel en WERKINSTRUCTIE.

---

## 10. Bestanden bij dit systeem

| Bestand | Rol |
|---------|-----|
| **SHOWCASE.md** | Dit briefingblad + sjabloon (deze map) |
| **WERKINSTRUCTIE.md** | Harde bouwregels (v1.9, o.a. speler/partituur §1.1) |
| **SPIEGEL.md** | Letterbox-spiegel (standaardprocedure) |
| **PWA.md** | Manifest + service worker (standaard klantsite) |
| **COLLECTIE.md** | Intern tegelraster: kop + beeld + artikelinfo |
| **GALERIJ.md** | Externe galerij-module (`galerij/` naast `webshop/`, gepland) |
| **REELS.md** | Headsection + reels: hero, video, manifest, portrait |
| **TYPOGRAFIE.md** | Fonts (`fonts-proef/`), Milton-display, donkere glas-knop (`glas-knop.css`) |
| **modules.md** | Register JS/PHP-bestanden |
| **webshop.md** | Winkel-diepgang |
| **index.html** | Demo homepage `stapel(320, 12, 668)` + galerij (alleen werkplaats) |
| **backbone/index.php** | Skelet: inject-markers, vaste hero, `cam.css` → kopie naar `websites/` |
| **websites/…/index.php** | Klant-home (zelfde podium als demo; mag later PHP-includes) |
| **examples.html** | Sjablonen + `#headsection-reels` + Code-modal |
| **multimedia/** | `hero1.jpg`, map `reels/` + `manifest.json` |
| **scripts/** | `standaard.css`, `spiegel.js`, `examples.js`, `reel.js`, `menubalk.js`, … |

*Showcase v1.3 · 29 november 2026 · bij `WERKINSTRUCTIE` v1.9*