# Werkinstructie — website met optionele webshop

**Versie 1.12** · 14 december 2026  
**Voor:** een AI die dit systeem nabouwt of uitbreidt  
**Referentie werkplaats:** deze map (`index.html`, `examples.html`, `scripts/`, `webshop/`). **Klantsites:** `websites/<naam>/` met **`index.php`** (backbone). Winkel: `webshop.md`.  
**Data:** dezelfde sqlite als het kassa-systeem (geen eigen artikelenbestand).

Dit is de bouwregel. Bij strijd met oudere notities (`WERKWIJZE.md`, `methodiek.md`, `CONVENTIES.md`) wint **deze instructie** plus de code in `methodiek/`.

---

## 0. Lees dit eerst

1. `SHOWCASE.md` (deze map: opdracht + modulair overzicht voor een klantsite).
2. Dit bestand (harde regels) — vooral **§1.1 speler/partituur**.
3. `modules.md` (code-modules: imports/exports).
4. §7 (podium, rij-notatie, schaal, **letterbox-spiegel**).
5. Alleen bij winkelwerk: `webshop.md`.
6. Bij **headsection + reels** (hero-rij, video-kolom): `REELS.md`.
7. Bij **parallax-achtergrond op het podium**: `PARALLAX.md`.
8. Bij **menu dat per sectie sticky rijst** (niet `menubalk--1`): `MENU-PER-SECTIE.md`.
9. Letterbox-spiegel (standaard): `SPIEGEL.md`.
10. PWA manifest + service worker (standaard op klantsites): `PWA.md`.
11. Bij **fonts, Milton-display, donkere glas-knop**: `TYPOGRAFIE.md` (+ `scripts/glas-knop.css`, demos `font-*.html`). Site-lettertypen: `multimedia/fonts/` (§5 + `backbone/LEESMIJ.txt`); illustrator-catalogus leest die map.
12. **i18n-sheets:** `backbone/i18n/home|galerij|webshop.<taal>.html`; Tekst-Id **`MN-`** / **`PR#-`** / **`FT-`** (`backbone/LEESMIJ.txt`).
13. **Collectie vs galerij:** `COLLECTIE.md` (intern tegelraster in een cel) · `GALERIJ.md` (externe module `galerij/`, gepland naast `webshop/`).
14. Daarna de bestanden die je gaat wijzigen. Verzin geen API’s of mappen.

Antwoord in het Nederlands. Geen npm, geen framework. ES-modules in de browser. Optionele productiebuild (`BUILD.md`) is ruis op de speler, geen vervanging van §1.1. Houd het simpel.

De harde regels (podium, tokens, kolommen, **speler/partituur**, kassa-sqlite) zijn het canvas. Binnen dat canvas is **niet** de opdracht om de demo te kopiëren. De opdracht is een **maximaal effectieve site**: helder voor de bezoeker, één geheel in ontwerp, slimmer waar een bestaand patroon tekortschiet. Zie §4, §6, §10–§11.

---

## 1. Doel

Eén auto-adapt podium (`--xw` / `--yh` / `--fh`). De **website** is de basis. **Webshop** en **galerij** zijn **optionele modules** (aparte mappen, aparte pagina’s): los meenemen of weglaten — commercieel en technisch gescheiden. De galerij is dezelfde tegelwand als de winkel, **zonder prijzen, mandje en afrekenen** (zie **GALERIJ.md**).

De **kassa** is de bron van artikelen, prijzen, categorieën en (later) voorraad en klanten. Website en winkel zijn **compatible consumenten** van die sqlite: zelfde `product.code`, zelfde schema, geen parallelle catalogus. Zie §6.

**Speler maximaal, partituur waar het moet** (§1.1): UI en interactie in de browser; betekenis en beslissingen van de server/data. Geen chatty server voor elke muisbeweging.

Elke site dient een doel (sfeer, verkoop, informatie). Techniek is middel. Als een truc de bezoeker of het totaalbeeld schaadt, niet toepassen — ook niet omdat hij in de galerij-demo of in `methodiek/` voorkomt.

### 1.1 Speler en partituur (harde wet)

Geldt voor de **hele site**, niet alleen de winkel. Zelfde eenvoud als de schaaltechniek: vaste motor, betekenis van bovenaf.

| | Speler | Partituur |
|---|--------|-----------|
| **Wat** | Generieke motor: podium, schaal, gallery, modal, renderer | Wat *deze* site/sessie betekent: inhoud, prijzen, rechten, bestelbeslissingen |
| **Waar** | `scripts/`, generieke `webshop/`-UI, CSS-tokens | PHP, sqlite/kassa, kleine JSON of HTML van de server |
| **Mag open** | Ja — snappen van de speler mag; zonder partituur geen werkende kopie van waarde | Nee als bron van waarheid — server beslist opnieuw |

**Vuistregel:** “hoe het podium werkt” → speler. “wat déze site mag of aan waardevols toont” → partituur.

| Wel | Niet |
|-----|------|
| Speler dun, cachebaar, zonder geheimen of geldende prijzen/rechten | Bedrijfslogica of “geldende” korting in JS |
| Partituur klein (catalogus, orderantwoord); UI lokaal (openen, scrollen, filteren-tonen) | Elke klik eerst naar PHP terwijl het lokaal kan |
| Server herberekent bij afrekenen / rechten | Obfuscatie of rare extensies als vervanging van deze splitsing |
| Acceptatie: alleen JS lezen volstaat niet om de winkel/site correct na te bootsen | Dikke partituren of trage heen-en-weer-rondjes |

Optionele minify/obfuscate (`BUILD.md`: `dist/input/` → `dist/output/`) is **ruis op de speler**. Echte bescherming = deze wet, altijd goed uitgevoerd (snel + veilig).

---

## 2. Verboden (hard)

Doe dit niet, ook niet “even” of “alleen in de shop”:

| Verboden | Waarom |
|----------|--------|
| Landscape- en portrait-pagina’s dupliceren | Orientatie = tokens op `--stage-w` / `--stage-h` |
| Tweede `:root` met eigen `--xw` / `--yh` / `--fh` | Eén schaallaag in `standaard.css` |
| Layout-% / vw / vh / rem op flex- of grid-kinderen | Gebruik `calc(var(--xw) * …)` / `--yh` / `--fh` |
| `--gallery-tegel-min`, `--gallery-kolommen-min/max`, `--shop-cat-w` in de shop overschrijven | Verneukt de auto-adapt-kolommen |
| `column-width` / `column-count` van `data-hoogte="beeld"` veranderen | Homepage en shop delen die rangschikking |
| Inhoud de kolombreedte laten bepalen (`width: max-content`, nowrap-titels zonder clip) | Rechts wit, minder kolommen |
| `transform` om layout uit te lijnen | Alleen decoratie (partner-titel `scale`) |
| Prijzen of korting vanuit de client laten gelden | Client stuurt alleen `id` + `aantal`; prijs komt uit kassa-sqlite |
| Betekenisvolle beslissingen in de speler i.p.v. partituur (§1.1) | Kopieerbare JS wordt de bron van waarheid |
| Elke UI-actie via de server “voor de veiligheid” | Remt de site; schendt §1.1 |
| Eigen producttabel, tweede sqlite of andere artikelcodes voor de shop | Kassa-schema is de enige catalogus |
| Kassa-kolommen hernoemen of `product.label` als webshoptitel gebruiken | Shop toont `webshop_titel`; kassa houdt `label` |
| In `receipt` / `stock` / `debiteur` schrijven zonder kassa-contract | Die tabellen zijn van de kassa |
| Sqlite of `config.php` via HTTP serveren | `.htaccess` weigert ze |
| Hover die de productmodal opent | Alleen klik |
| Partner als eerste tegel of twee partners naast elkaar | Mengregel |
| Nieuwe dependency of tweede layout-systeem zonder overleg | Eén canvas; wel nieuwe *inhoud* en *interactie* |
| Eigen extensies (`.scrd` e.d.) in de webroot als “anti-rip” | Bron lekken via HTTP; beschermt de site niet |
| Obfuscatie als vervanging van speler/partituur | Ruis ≠ bescherming |

Creativiteit is geen vrijbrief voor deze tabel.

---

## 3. Verplicht

- Elke pagina: podium-shell + `standaard.css` (verhoog `?v=` bij CSS-wijziging).
- JS: kopblok + INDEX-markers. Geen uitlegcommentaar tussen de regels.
- Nieuwe module: regel in `modules.md` (doel, exports, gebruikt).
- Afhankelijkheden: `pagina → onderdeel → kern`. `kern` importeert nooit uit onderdelen. PHP nooit in `scripts/`.
- Richtlijn: één verantwoordelijkheid, ~150–200 regels per bestand (uitzondering: de site-CSS, zie §7.3).
- Site-eigen CSS: één bestand `scripts/<site>.css`, globaal bovenaan, daarna per podiumrij in paginavolgorde met commentaarkop (§7.3).
- Inhoud vult de cel. Naast elkaar in een cel = kind-grid, geen losse horizontale flex.
- Gallery-beeld: kolombreedte bepaalt de content. Content in een div van `width: 100%` met `overflow: hidden` / `contain: inline-size`.
- Test in de browser (niet alleen een screenshot): klik, filter, mandje, smal én breed venster.
- Voor grote keuzes: kort zeggen wat je wilt doen en waarom het de bezoeker of het geheel helpt; daarna bouwen als de opdracht “maak het” is.

---

## 4. Houding: totaalontwerp, bezoeker, out-of-the-box

Je bouwt geen replica van `methodiek/`. Je bouwt **deze** site, met dat systeem als gereedschap.

### 4.1 Totaalontwerp

Home, winkel, modal, mandje en typografie moeten aanvoelen als één product: zelfde podium, zelfde tokens, zelfde ritme (gaps, radius, neon/glas alleen waar het past). Een losse “mooie truc” op één pagina die de rest breekt, is fout.

Vraag bij elke keuze: *helpt dit het geheel, of alleen dit stukje?*

### 4.2 Gebruikersvriendelijkheid

Ontwerp het pad van de bezoeker, niet het pad van de code.

- Weinig stappen tot het doel (kijken, kiezen, mandje, betalen, terug).
- Werkt met vinger: klik, geen hover-only; knoppen binnen het kader, groot genoeg.
- Smal en breed allebei goed; niet “desktop eerst, telefoon later”.
- Tekst leesbaar, contrast, geen inhoud die de layout opblaast.
- Fouten in mensentaal (“Betalen vraagt PHP op de server”), geen stack traces.
- Toegankelijkheid waar het weinig kost: echte knoppen/links, Esc sluit, focus terug.

Als een conventie de bezoeker hindert (bijv. hover-open modal): **niet** volgen. Dat is al beslist: alleen klik.

### 4.3 Out-of-the-box — wanneer verplicht

Binnen het canvas **moet** je verder denken dan het eerste patroon dat “werkt”.

Doe dit wél:

- Bedenk een oplossing die **eenvoudiger** is voor bezoeker of bouwer, ook als die niet in de demo staat (voorbeeld: artikelmap + JSON i.p.v. een CMS).
- Stel een beter interactie- of contentidee voor als de demo saai, onduidelijk of onhandig zou zijn voor *deze* opdracht.
- Kies de plek van de logica (browser vs PHP vs bestand) op effect: snel, veilig, weinig bewegende delen.
- Eén elegante greep boven drie workarounds.

Doe dit niet onder het mom van creativiteit:

- Tweede schaalsysteem, extra framework, kolommen “even” anders.
- Decoratie die content of snelheid bijt (globale `transition: all`, hover-trucs op touch).
- Complexiteit “voor later” die nu niemand nodig heeft.

**Simpel en creatief gaan samen.** De beste vondst haalt vaak een stap weg.

Als je een afwijking van `methodiek/` voorstelt: noem het, zeg wat de bezoeker of het ontwerp wint, en houd §2 intact. Grote afwijking: eerst voorstel, tenzij de gebruiker “maak het” zegt.

---

## 5. Architectuur

### 5.0 Twee mappen — niet door elkaar halen

| | **Werkplaats** `methodiek/` | **Klantsite** `websites/<naam>/` |
|--|-----------------------------|----------------------------------|
| **Home** | `index.html` (volledige demo + galerij) | **`index.php`** (backbone; mag HTML zijn tot je `require` nodig hebt) |
| **Sjablonen** | `examples.html` + **Naar site** | Markers `@examples-*` in **`index.php`** + `scripts/app.js` |
| **Server** | `php -S` in `methodiek/` | `php -S` in de **sitemap**; `.htaccess`: `DirectoryIndex index.php index.html` |
| **Menulink home** | `index.html` | `index.php` of `/` |

**Nieuwe site (vast):**

```bash
cd methodiek/websites
cp -a ../backbone <naam> && rm -r <naam>/modules          # nooit over een bestaande map heen
# Voorbeeld herstart Campo Rosas:
#   mv camporosas camporosas_oud && cp -a ../backbone camporosas && rm -r camporosas/modules
```

Je krijgt **`index.php`** (geen `index.html`). Backbone neemt mee: CAM/CAT + hero, **`i18n/`** (HTML-sheets + JSON), `scripts/i18n-apply.js`, plus optioneel **`galerij/`** en **`webshop/`**. Die modules zijn niet verplicht: na de kopie mag je `galerij/` en/of `webshop/` (en bijbehorende pagina’s/menulinks) **weglaten** als de site ze niet nodig heeft.

**i18n** staat daarna in `websites/<naam>/i18n/` (HTML-authoring + runtime-JSON). Tekst-Id-prefix per locatie: **`MN-`** (menu), **`PR#-`** (podiumrij, bv. `PR1-…`), **`FT-`** (footer). Markup: `div.tekst-div` met `id` of `data-tekst-for`. Zie `backbone/LEESMIJ.txt`.

- **Sheets:** per module `home|galerij|webshop .<taal>.html` (+ `.template.html`); export → `<module>.<taal>.json` (+ merge `text.<taal>.json`). Authoring start vaak bij `backbone/i18n/home.nl.html`.
- **INFO** = menupaneel op **home** (inhoud in home-sheet / home-rijen), **geen** aparte pagina en **geen** eigen i18n-sheet.
- **`PR#-` telt site-breed door** (ook over INFO-secties op home): bv. landing `PR1`–`PR4`, INFO `PR5`–`PR7` — niet per paneel opnieuw bij 1 beginnen.

**Lettertypen:** `backbone/multimedia/fonts/` → meegekopieerd naar `websites/<naam>/multimedia/fonts/`. **Illustrator** (`illustrator.html`) bouwt de lettertype-catalogus uit die site-map (+ optioneel `manifest.json`, scan `illustrator-fonts-catalog.php?site=`). Alleen bij lege/ontbrekende map: fallback `methodiek/fonts/`. `@font-face` / font-role preview wijzen naar het site-pad. Open de illustrator altijd via `php -S` in `methodiek/` (zoals vanuit de werkplaats), niet als los `file://`-bestand.

**examples** vult inject + `app.js`-inits. **Toevoegen** plakt rijen, voegt CSS/inits samen, en maakt van een stapel een **`.sectie`**. Hero blijft ná `@examples-inject-end`. Oude sites met alleen `index.html` blijven werken; **examples-apply** schrijft naar `index.php` als die bestaat.

Layout-referentie voor home-gridshell: nog steeds **`methodiek/index.html`** (zelfde HTML in `index.php` plakken of via Naar site).

```
methodiek/                     websites/<klant>/
  index.html                 home-demo (referentie)
  examples.html              (niet op live site)
  webshop.html               webshop.html (of later .php)
```

```
site/                        (inhoud klantmap — na kopie backbone)
  index.php                  website (podium)
  manifest.webmanifest       PWA — standaard
  sw.js                      service worker — standaard
  icons/                     PWA-iconen (192 + 512)
  contact.php, …             optionele podium-pagina’s
  webshop.html               winkel (eigen podium) — weglaten = geen shop
  scripts/                   gedeeld, clientside
    standaard.css
    app.js                   alleen de website starten
    examples.js              alleen examples.html
    reel.js                  reel-rotatie (initReelRotatie)
    parallax.js              podium-parallax (initParallax)
    spiegel.js               letterbox-spiegel (initSpiegel) — standaard
    pwa.js                   PWA (initPwa) — standaard op klantsites
    kern/dom.js
    gallery/gallery.js
  i18n/                      HTML-sheets + runtime-JSON
    home.nl.html             authoring home (ook .en / .template)
    home.nl.json             runtime na export (idem galerij/webshop)
    text.nl.json             merge van alle modules
  multimedia/                hero’s, reels, lettertypen (geen PHP)
    fonts/                   site-lettertypen (.ttf/.otf/.woff); bron = backbone → kopie per site
                             illustrator: manifest.json + illustrator-fonts-catalog.php;
                             fallback alleen methodiek/fonts/
    reels/                   mp4 + manifest.json
    hero1.jpg                voorbeeld hero (vervangbaar)
  galerij/                   module galerij + beheer (gepland; zie GALERIJ.md)
  webshop/                   module (optioneel meenemen)
    shop.js                  start winkelpagina
    webshop.js, producten.js, partners.js
    overlay.js, product.js, mandje.js
    artikelen/{code}/        foto’s + optioneel info.txt
    artikelen/catalogus.json fallback zonder PHP
    partners/{id}/           gold.txt of platina.txt
    php/                     servergrens
```

| | Website | Galerij (optioneel) | Webshop (optioneel) |
|-|---------|---------------------|---------------------|
| Start | `app.js` | `galerij/galerij.js` | `webshop/shop.js` |
| Map | backbone (`index.php`) + `scripts/` | `galerij/` + `galerij.html` | `webshop/` + `webshop.html` |
| Homepage importeert module? | **nee** | **nee** | **nee** |
| Zonder module-map | site werkt | geen galerijpagina | geen winkel |
| Tegelwand | — | `gallery.js`, geen prijs/mandje | `gallery.js` + mandje/betaal |

Referentie van deze structuur: `methodiek/`. In productie wijst `config.php` → `sqlite` naar de **kassa-database**, niet naar een kopie met andere data. De sqlite in `methodiek/webshop/` is alleen een demo-snapshot.

---

## 6. Kassa-database (compatibiliteit)

De sqlite komt uit het kassa-systeem dat parallel wordt gebouwd. Dit websitesysteem moet daar **tegenaan kunnen**: dezelfde bestanden, dezelfde betekenis van velden. De kassa is eigenaar van het schema; de site volgt.

### 6.1 Wat van wie is

| Kassa (sqlite) | Website (eromheen) |
|----------------|--------------------|
| `product`, `category`, prijzen, BTW, type | Weergave: tegels, modal, teksten op de site |
| `stock`, `web_drempel` (nog niet in de shop) | Foto’s en `info.txt` in `artikelen/{code}/` |
| `receipt*` , `debiteur`, `settings` | Partners, CSS/JS, mandje in `localStorage` |
| Schema-migraties (`schema_version`) | Weborders nu in `php/data/bestellingen/` (nog niet als kassa-bon) |

Nieuwe kassa-kolommen die de shop nodig heeft, komen **in de kassa** (migratie), daarna leest de shop ze. Nooit een lokale extra tabel “voor de website” met dezelfde artikelen.

### 6.2 Contract dat de shop nu leest

Tabellen: `product` ⋈ `category`. Sleutel overal: **`product.code`** = shop-`id` = map `artikelen/{code}/` = regel bij afrekenen.

| veld | rol |
|------|-----|
| `product.code` | unieke artikelcode; niet verzinnen of omnummeren |
| `product.webshop` | `1` = in de winkel, `0` = alleen kassa (bijv. verhuur) |
| `product.webshop_titel` | naam op tegel/modal; leeg = niet tonen, ook niet `label` als fallback |
| `product.webshop_omschr` | korte regel onder de naam |
| `product.price_incl` | euro incl. BTW; shop: `prijsCent = round(price_incl * 100)` |
| `product.category_id` → `category.id` | filter; `category.label`, `sort_order` |
| `product.label`, `type`, `btw_pct`, `barcode`, … | kassa; shop niet herschrijven en niet als web-titel gebruiken |

Query: `webshop = 1` én `trim(webshop_titel) != ''`.

Demo-schema (versie 9): `webshop`, `webshop_titel`, `webshop_omschr` staan **op `product`**, niet in een extra tabel.

### 6.3 Wanneer wel / niet

**Wel**

- Catalogus en prijzen altijd uit deze sqlite (live via PHP, of JSON-export die eruit is gebouwd).
- Artikelmap en partnerbestanden koppelen op `code` / partner-id, niet op een eigen nummer.
- Extra web-presentatie (foto, `info.txt`) buiten de sqlite, per `code`.
- Schema-uitbreiding voor de shop: eerst in de kassa, dan shop-query aanpassen.

**Niet**

- Tweede artikellijst in JSON als bron van waarheid (JSON is alleen fallback van dezelfde query).
- Prijzen, namen of `webshop`-vlag alleen in de site wijzigen.
- `product.label` tonen als de webshoptitel ontbreekt (dan hoort het artikel niet in de shop).
- Weborders stilletjes in `receipt` / voorraad afboeken tot dat met de kassa is afgesproken.
- Eigen klantentabel; als accounts komen: kassa-`debiteur` (of diens contract), niet een parallel bestand.

### 6.4 Open koppeling (niet zelf verzinnen)

- Weborder → kassa-bon (`receipt` / `receipt_line` met `artikel_code`).
- Voorraad (`stock`, `web_drempel`) bij webverkoop.
- Debiteur koppelen aan naam/e-mail van het mandje.

Tot die contracten er zijn: bestellingen blijven JSON naast de kassa, maar **altijd** met kassa-`code` en serverprijs uit sqlite.

---

## 7. Podium en schaal

HTML-skelet (niet wijzigen in opzet):

```html
<div class="podium">
  <div></div><!-- letterbox links -->
  <div class="podium__midden">
    <div></div><!-- letterbox boven -->
    <div class="podium__vulling">
      <!-- gridshell -->
    </div>
    <div></div><!-- letterbox onder -->
  </div>
  <div></div><!-- letterbox rechts -->
</div>
```

- `--stage-w` / `--stage-h` vormen het canvas; letterbox eromheen.
- **Letterbox-spiegel (standaard):** zichtbare letterbox-randen spiegelen de stage-rand met fade. Module `spiegel.js` → `initSpiegel()` op **elke** podium-pagina. Geen aparte “passende” letterbox-kleur per site zoeken. Details: **`SPIEGEL.md`**.
- Tokens: `--letterbox` (fallback onder de fade), `--spiegel-dekking`.
- `--xw = stage-w / 1000`, `--yh = stage-h / 1000`.
- `--fh` UI-tekst, `--fh-presentatie` titels.
- `@media (orientation: landscape)` mag **alleen** stage-tokens herrekenen.
- `@media (min-width: …)` mag **alleen** tokens in `:root` zetten, geen componenten kopiëren.
- Shop-layout: `gridshell--shop`. Groot: cats links (`--shop-cat-w` = `260 × --xw`). Klein (`max-width: 900px`): cats onderaan.

Maten in component-CSS: tokens, geen losse pixels behalve hairline (`--rd`) en `--gallery-tegel-min: 160px`.

### 7.1 Podiumrijen en module-notatie

Een **podiumrij** beschrijf je met een **rij-module** (raster). **Inhoud in een cel** beschrijf je apart (bijv. **`collectie(…)`**). Daarmee is duidelijk welke layout, schaal en JS horen.

**Twee registers — niet door elkaar halen**

| Register | Waar | Betekenis |
|----------|------|-----------|
| **Code-module** | `modules.md` | Bestanden, `import`, exports (`gallery.js`, `shop.js`, …) |
| **Rij-module** | opdracht / gridshell | Presentatie en gedrag van **één rij** op het podium |

**Intern vs extern**

| | Intern | Extern |
|--|--------|--------|
| Wat | Raster en eenvoudige celinhoud zonder eigen motor | Eigen **weergave + workflow** (JS/CSS-contract, meestal in `methodiek/scripts/` of `webshop/`) |
| Voorbeelden | `stapel`, `geen`, `collectie(…)` in een cel | **`galerij`**, **`webshop`** |
| Plaats | `stapel`/`geen` = rij; `collectie` = **in een cel** van dat grid | **`galerij`** = **in een cel** (zoals collectie); **`webshop`** = vaak hele pagina (`webshop.html`) |

Een **galerij** is een **externe module**: bij landing **zelfde tegelwand** als de webshop; **inhoud** van tegels en **klik** zijn per opdracht anders dan de winkelworkflow. Geen rij-grid — podium-raster blijft `stapel` / `geen`.

Kaderrijen (eerste en laatste rij in het podium): menubalk (**kop**), **footer** (**voet**). Meestal rij-module **`geen`**: eigen indeling, géén inhoudsmotor; zelfde schaal als §7 (geen `.kolom`).

**Referentie-kaderrijen in `standaard.css`**

| Patroon | Hoogte | Opmerking |
|---------|--------|-----------|
| **`menubalk--1`** | `--menubalk-h` = `40 × --xw` | Standaard **HOME** + **INFO**; portrait: hamburger rechts, logo links; **WEBSHOP**/**GALERIJ** links van hamburger; `initMenubalk` |
| **Menu per sectie** | hoogte uit menu-inhoud | Sticky binnen elke sectie; rijzen/fade op scroll — **`MENU-PER-SECTIE.md`** (niet de kopcel) |
| **`geen-footer`** | `min-height: 100 × --xw`, hoogte uit flex | Portrait: kolomstack (`geen-footer__binnen`); landscape: flex-rij met `geen-footer__blok` |

Zonder `.kop-cel` in het gridshell is de **inhoudsrij** standaard `--g01-rij-inhoud-h: 400` (mil × `--xw`). Menubalk en footer tellen **niet** mee in die vaste rijhoogte — zij hebben eigen min/max-hoogte.

#### Menu per sectie (samenvatting)

Volledige specificatie: **`MENU-PER-SECTIE.md`**. Niet verzinnen buiten die doc en de demo.

| Onderdeel | Regel |
|-----------|--------|
| Markup | `<template id="menu-sjabloon">`; logo + naam + nav; clone per sectie |
| Sectie | `min-height: 100svh`; tokens `--rij-bg` / `--rij-eind` / `--rij-inhoud` / `--rij-titel` / `--rij-diepte` |
| Rijzen | `--d` diepte uit bg; `--k` → eindkleur (~halverwege); contrast handmatig per rij |
| Zichtbaarheid | Max. één menu `is-up`; omlaag = rijzen; omhoog = fade |
| Demo | `menu-per-sectie-demo.html` (los, geen podium-overflow) |

#### Overzicht rij-modules

| Notatie | Soort | Wat bouwen | Schaal |
|---------|-------|------------|--------|
| **`geen`** | intern (rij) | Eén of meer cellen zonder `stapel`-raster; gewone inhoud in de cel(s) | §7: `--fh`, `--xw`, `--yh` op rij/cel zonder `kolom` tenzij expliciet |
| **`stapel(KB, gap, KB, …)`** | intern (rij) | **Podium-raster** van de rij: kolommen naast elkaar, gaps in de lijst. Portrait: kolommen onder elkaar | §7.2 op elke inhoudscel `kolom` |
| **`collectie(r, KB, gap, …)`** | intern (**cel**) | **Geen rij-grid** — tegels **binnen één gridshell-cel**. Eerst rijtal `r`, daarna horizontale mil-lijst | Schaal van de **host-cel** (§7 of §7.2); smal: max. **2** kolommen in de collectie |
| **`galerij`** | **extern** (cel) | Multifunctionele tegels in Pinterest-indeling; workflow/modal op maat (niet per se alleen foto’s) | §8 + `gallery.js`; `gallery-kolom` §7.2 |
| **`webshop`** | **extern** (pagina) | Vaste winkelworkflow + eigen gridshell | `webshop.html`, §9; visueel familie van `galerij` |

#### `geen`

Standaardrij: vaak **één cel** over de rij (`cel--span`) of meerdere cellen zonder KB-verdeling. Alleen §7-schaal. In zo’n cel mag een **`collectie(…)`** of andere inhoud; dat vervangt **geen** rij-raster.

#### Mil-lijst (gemeenschappelijk patroon)

In **`stapel`** (podium-kolommen) en in het horizontale deel van **`collectie`** (tegelkolommen **binnen een cel**) geldt hetzelfde getallenpatroon:

- Argumenten **van links naar rechts**: afwisselend **KB** (kolombreedte) en **gap** (ruimte ertussen), beide in **mil** op `--podium-mil` (1000).
- Lijst **begint en eindigt met KB**. Bij **n** kolommen: `n` keer KB en **n − 1** keer gap → **2n − 1** getallen (na het rijtal bij `collectie`).
- **Horizontale som** van KB’s + gaps: **maximaal de breedte van de context in mil** — bij **`stapel` op volle rij** = `--podium-mil` (1000); bij **`collectie` in een kolom** = **KB van die host-cel** (nooit groter dan die breedte).
- **Som < contextbreedte**: resterend mil blijft vrij. Inhoud **horizontaal centreren** met **flexbox** op de container van die context (`justify-content: center`); subgrid/collectie-blok breedte = `calc(var(--xw) * som)` of `calc(var(--k-xw) * som)` in een `.kolom`.
- **Som > 1000**: fout — KB’s of gaps verlagen tot ≤ 1000.
- **Vertikale gap = horizontale gap**: de gap-waarde(n) uit de notatie gelden voor **beide richtingen**. In CSS één token, bijv. `gap: calc(var(--xw) * 12)` (niet apart `row-gap` en `column-gap` met verschillende mil).
- Staan **meerdere gap-getallen** in één lijst, dan moeten ze **gelijk** zijn aan elkaar (één gap-maat per rij); anders opdracht corrigeren.
- **Geen gap als grid-cel** — alleen kolommen in `grid-template-columns` (`calc(var(--xw) * KB)`).
- **Gap-token:** op `.gridshell--g01` zet `--g01-gap-mil` (default `12`); CSS `--g01-gap: calc(var(--xw) * var(--g01-gap-mil))`.

Referentie-demo’s (zelfde mil-lijst-patroon):

| Notatie | Waar |
|---------|------|
| `stapel(320, 12, 668)` | `methodiek/index.html` (som = 1000) |
| `stapel(288, 12, 700)` | `methodiek/examples.html` (som = 1000) |

#### `stapel(480, 20, 480)` — bouw (som = 980)

- Op `.gridshell--g01` berekent CSS **`--stapel-context-mil`** = som KB’s + gap(s) uit de inline `--g01-kol-*-w` en `--g01-gap-mil`. **`--stapel-rand-mil`** = `(1000 − context) / 2` voor centreren.
- Bij **som < 1000**: wrapper **`.stapel-wrap`** (flex + `justify-content: center`); gridshell `width: context × --xw`; landscape zijmarge `margin-inline: rand-mil × --xw`, portrait ook `margin-block` (verhoudingsgewijs).
- Landscape: grid-kolommen uit KB’s; `gap` uit gap-mil (horizontaal én verticaal waar het grid rijen heeft).
- Portrait: één gridkolom; blokken onder elkaar met **dezelfde** gap-mil tussen stapels (§7.2 rijhoogtes). **Rest-mil** (podium − som)/2 als marge/padding rond de gridshell (`--stapel-rand-mil`) — landscape zijmarges, portrait ook boven/onder, **verhoudingsgewijs**.
- Elke **inhoudscel**: `class="cel kolom"`, `--kol-land-w` = haar KB.
- Inhoud: paneel, `gallery-kolom`, vlak — maten met `--k-*`.

**Stapel-schaling (verplicht, niet afwijken)** → volledige regels in **§7.2**. Samenvatting:

1. **`--k-fh` / `--k-xw`**: altijd `KB/1000 × (kol-n/20) × --fh/--xw`; **zelfde** in landscape en portrait.
2. **Portrait**: fysieke cel breed **1000** mil, maar **geen** `1000/KB` op `--k-fh` / `--k-xw` (typografie blijft KB-geschaald).
3. **Portrait rijhoogte** per kolom: `inhoud-h × context-mil / KB` met **globale** `--xw`. **`--stapel-context-mil`** = som KB’s + gap(s) uit de notatie (automatisch op `.gridshell--g01`); zo blijft **breedte:hoogte per kolom** gelijk aan landscape, ook bij som &lt; 1000 of andere KB/gap-combinaties.
4. Scroll op **`.podium__vulling`**; gallery-tekst in **`gallery-kolom__kop`**, niet in de masonry-flex.

Referentie-implementatie: `methodiek/index.html` + `standaard.css` (`gridshell--g01`).

#### `collectie(2, 200, 33, 200, 33, 200, 33, 200)` — bouw

**Plaatsing — geen rij-module**

- Een **collectie** is **geen podium-grid** zoals `stapel`. Het podium-grid (gridshell-rijen en -kolommen) bestaat al; de collectie zit **in één cel** daarvan als flexbox met 2, 4, 6 of 8 kolommen.
- Voorbeelden: `stapel(320, 12, 668)` met collectie in de rechter `kolom`; of `geen` met één volle cel en daarin `collectie(…)`.
- Opdracht expliciet: **rij** (`stapel` / `geen`) **én** cel-inhoud (`collectie(…)` / `galerij` / vlak).

**Binnen de cel**

- **Eerste argument `r`**: aantal **tegelrijen** binnen de collectie (hier `2`).
- **Daarna**: horizontale mil-lijst (KB/gap/KB/…) voor **één tegelrij**; herhaald conceptueel voor `r` rijen (CSS: **flexbox** `flex-wrap`, vaste kolomaantal per orientatie).
- **Aantal kolommen `k`** = aantal KB-waarden (hier `4`). **Tegels** = `k × r` (hier 8).
- Elke tegel: **titel boven** (`.collectie__kop`), beeld (`.collectie__beeld`), **artikelinfo onder** (`.collectie__info`); **geen** Pinterest. Intern layout met `gap` (H = V); **niet** de gridshell van het podium vervangen. Zie **COLLECTIE.md**.
- **Schaal**: host is `.kolom` → `--k-fh` / `--k-xw`; host is volle rij zonder kolom → `--fh` / `--xw`.
- **Portrait** (`orientation: portrait`): **2** tegelkolommen naast elkaar (`--collectie-k-actief: min(2, k)`); **landscape**: vast **`--collectie-k`** — tegels schalen binnen de host-breedte, kolomaantal wijzigt niet.
- Horizontale som KB’s + gaps: **≤ breedte host-cel in mil**; bij **<** die breedte: centreren in de cel (flex, zie mil-lijst).
- **Beeldtegel:** notatie *hoogte 4 : breedte 3* → CSS `aspect-ratio: 3 / 4` op `.collectie__beeld`; tekst **kop + info** (geen Pinterest).
- **In een gallery-kolom:** optioneel label `.collectie-kolom__kop` **boven** `.collectie`; koptekst default `--collectie-kolom-kop-fh: calc(var(--fh) * 0.75)` — **niet** `--k-fh` (host is geen `.kolom` op de kop zelf; collectie wél `--k-*`).
- **Portrait + collectie in gallery-kolom:** gridshell `--g01-rijen: auto auto` — gallery-rijhoogte volgt inhoud; menu-kolom behoudt portrait-compensatie met vaste `min-height` (zie `standaard.css`).
- **Implementatie:** `.collectie`, `.collectie__tegel`, tokens `--collectie-gap-mil`, `--collectie-k`, `--collectie-r` in `standaard.css`; sjabloon `stapel + collectie` in `examples.html`.

#### Externe module: `galerij`

- **Classificatie**: externe module; map **`galerij/`** naast `webshop/`; **geen** interne `collectie`. **GALERIJ.md** · pagina `galerij.html` · beheer `galerij/beheer.html`.
- **Plaatsing**: in een **gridshell-cel** (bijv. `stapel(320, 12, 668)` → galerij in de gallery-`kolom`), met `gallery-kolom__kop` + `gallery-kolom__lijst` (§7.2).
- **Landing = zelfde als webshop**: bij openen gedraagt een **galerij** zich **visueel en qua tegel-layout** hetzelfde als de winkel (zelfde Pinterest-indeling op de cel, zelfde tokens §8, zelfde `standaard.css`-regels voor `[data-gallery]` / tegels). Geen aparte “galerij-stijl”; **één gedeeld tegelprofiel** voor site en shop.
- **Wat wél mag variëren**  
  - **Inhoud van de tegels**: foto’s, partners met tekst, andere tegeltypes — data en markup per opdracht.  
  - **Na de klik**: galerij = modal/workflow **op maat**; webshop = vaste keten productmodal, mandje, betaling (§9).
- **Wat vast blijft (gelijk aan webshop-landing)**  
  - Pinterest op celbreedte: `data-hoogte="beeld"`, tokens §8, geen `collectie`-raster ter vervanging.  
  - Tegels volgen kolombreedte (§2); tokens niet overriden in de shop of per site.
- **Motor**: `initGallery` + `[data-gallery]`; partners in dezelfde bak mogelijk (§9.3 mengregels) zolang landing-gedrag gelijk blijft.

#### Externe module: `webshop`

| | `galerij` (module) | `webshop` (module) |
|--|-------------------|-------------------|
| Niveau | Eigen pagina `galerij.html` (ook embed in cel mogelijk) | Eigen pagina `webshop.html` |
| Beeldwand | `initGallery` §8, **geen prijs** | Zelfde tegelprofiel |
| Mandje / betalen | **Nee** | Ja (§9) |
| Optioneel | Aparte map `galerij/` | Aparte map `webshop/` |
| Klik | Modal op maat | Productmodal + mandje + betaling §9 |

Beide extern; **niet** gallery-tokens overriden (§2). Schaal §7 / §7.2 op omringende rij en kolom.

#### Parse-hulpt voor de AI

1. Lees **rij-raster** per rij: `geen` | `stapel(…)` (niet `collectie` — die hoort in een cel).
2. Bij `stapel`: KB/gap-lijst, **som ≤ 1000**; centreren indien kleiner; `gap` H = V; §7.2 op kolommen.
3. Per cel: **intern** (`collectie(…)`, vlak) of **extern** (`galerij`). Collectie: `r` + mil-lijst; som ≤ host-KB; §7/§7.2 schaal host.
4. **Galerij** (extern): `gallery.js` + §8 in de cel; **webshop** (extern): hele pagina §9 tenzij opdracht anders.

#### Sjablonenpagina `examples.html`

Interne rij-/celpatronen uit §7.1 staan als kopieerbare HTML in **`methodiek/examples.html`**: keuzelijst, live voorbeeld, **Code-modal** (800×500 mil × `--xw`, gecentreerd). `scripts/examples.js` laadt de markup; na injectie roept het `initMenubalk` aan waar `menubalk--1` staat, en `initReelRotatie` waar `data-reel-rotatie` staat.

| Sjabloon-id | Notatie / inhoud |
|-------------|------------------|
| `menubalk-1` | R1 `geen` · `menubalk--1` · `40 × --xw` |
| `geen-leeg` | `geen` · leeg · hoogte `--g01-rij-inhoud-h` |
| `geen-gecentreerd` | `geen` · blok `900 × --xw` gecentreerd |
| `geen-footer` | voet `geen` · `min-height 100 × --xw` |
| `stapel-288-700` | `stapel(288, 12, 700)` · lege kolommen |
| `stapel-480-480` | `stapel(480, 20, 480)` in `.stapel-wrap` |
| `collectie-span` | `geen` · `collectie(2, 200, 33, …)` volle breedte |
| `stapel-collectie` | `stapel(320, 12, 668)` · cel2 `collectie-kolom__kop` + collectie 4×2 |
| `headsection-reels` | `geen` `.headsection` + `stapel(288,12,700)` in `.reels` · hero op rij · reel links · zie **REELS.md** |
| `podium-parallax` | `.podium--parallax` + `data-parallax-beeld` · lange inhoud in vulling · **`PARALLAX.md`** |
| `menu-per-sectie` | iframe → `menu-per-sectie-demo.html` · logo/naam/nav · `--rij-*` · **`MENU-PER-SECTIE.md`** |
| `menu-nav-onafhankelijk` | logobalk alleen (geen menu) · **`MENU-PER-SECTIE.md`** |
| `menu-nav-alleen` | menubalk alleen (geen logo) · **`MENU-PER-SECTIE.md`** |
| `menu-nav-gelaagd` | logobalk + menubalk over elkaar · **`MENU-PER-SECTIE.md`** |
| `menu-nav-glas` | menubalk Lumberjack glas-fonts · **`TYPOGRAFIE.md`** |
| `glas-knop` | Milton `.btn-1` + donker glas · mil × `--xw` · **`TYPOGRAFIE.md`** |
| `lettertypen` | Anoxic SC / Lumberjack / Anoxic Light · teksteffecten · **`TYPOGRAFIE.md`** |
| `typografie` | Overzicht glas-knop + lettertypen · **`TYPOGRAFIE.md`** |
| `font-generator` | Font lab: `fonts/manifest.json`, params per rij, export CSS/JSON · iframe → `font-generator.html` |

Hash in URL: `#menubalk-1` enz. opent hetzelfde sjabloon.

**Modulaire feature-lijst** (dependsOn, bestanden per feature, webshop-blokken): **`features.json`** · `scripts/features-registry.js`.

#### Patroon: headsection + reels (samenvatting)

Volledige specificatie: **`REELS.md`**. Niet verzinnen buiten die doc en deze regels.

| Onderdeel | Regel |
|-----------|--------|
| Headsection | Eigen rij `geen` (`.headsection`), géén stapel-raster in dezelfde gridshell |
| Reels-rij | Wrapper `.reels` → één `gridshell--g01` (+ optioneel `gridshell--reels`) |
| Hero | **`background-image` op het gridshell** (inline, pad t.o.v. HTML-pagina); kolommen transparant; **niet** hero per kolom |
| Geen `url()` in CSS-var voor hero | `var(--reels-hero)` in stylesheet lost pad t.o.v. `scripts/` op → gebroken image |
| Linker kolom | `.reel-kolom` + `reel.js`; video’s uit `multimedia/reels/` + `manifest.json` |
| Rechter kolom | `.kolom--gallery` (leeg, galerij of vlak) |
| Portrait | Hele **cel** gallery **boven** hele **cel** reel; KB-hoogtes omgewisseld (§7.2); zie `standaard.css` onder `.reels` |

---

### 7.2 Kolommen in rijen — stapel-schaling (`.kolom`)

De kolom-schaal geldt **alleen** voor inhoudscellen die in het raster als **kolom in een rij** zijn ontworpen (class `kolom`, eventueel `kolom--menu` / `kolom--gallery`). Voorbeeld: `G01R02K01` (menu) en `G01R02K02` (gallery) in `methodiek/index.html`.

**Geen kolom** = gewone podium-schaal, zoals voorheen: `--fh`, `--xw`, `--yh` (en waar nodig `--fh-presentatie`). Voorbeeld: de koprij / menubalk (`kop-cel`, `G01R01`) — géén class `kolom`, géén `--k-fh`. Flex en andere layout **buiten** zo’n kolomcel: ook §7, geen `--k-*`.

Dat is **geen tweede schaalsysteem**: één `:root`, één set stage-tokens; binnen `.kolom` worden afgeleide tokens `--k-fh` en `--k-xw` gebruikt in plaats van `--fh` / `--xw` op maten in die cel. Flex binnen een `.kolom` is alleen structuur; maten blijven `--k-*`.

#### Ontwerp-raster (mil)

- Podiuminhoud breedte: `--podium-mil` (1000). Kolombreedtes **KB** + **gap**-mil in de notatie (`stapel(320, 12, 668)`); in CSS alleen KB als kolomtrack, gap als **`gap`** (horizontaal = verticaal).
- Per kolom: vaste `--kol-land-w: KB` (landscape-ontwerpbreedte). Inhoudsrij hoogte in mil: standaard `--g01-rij-inhoud-h: 400` (× `--xw`); menubalk en footer eigen hoogte.

#### Tekst en spacing in `.kolom`

Op de cel `.kolom`:

| Token | Betekenis |
|-------|-----------|
| `--kol-deel` | `KB / podium-mil` |
| `--k-fh` | `calc(var(--fh) * var(--kol-deel) * var(--kol-n) / 20)` |
| `--k-xw` | `calc(var(--xw) * var(--kol-deel) * var(--kol-n) / 20)` |
| `--kol-n` | Tune-knop in `:root` (demo: `100`) |

- Binnen `.kolom`: margins, padding, `font-size` via `calc(var(--k-fh) * …)` en `calc(var(--k-xw) * …)`, **geen** `em` voor layout.
- **Landscape en portrait:** dezelfde formule op `--k-fh` / `--k-xw`. Tekst en spacing schalen naar de **ontwerp-KB** van die kolom, niet naar de fysieke celbreedte na stapelen (`1000/KB` niet op `--k-fh` / `--k-xw`).
- Paneel in een kolom: geen globale `.paneel`-padding (`--cel-pad`); alleen `.paneel.kolom` met `--k-xw` (zie `standaard.css`).

#### Stapelen (portrait)

- Grid: één kolom (`minmax(0, 1fr)`); kolommen onder elkaar.
- **Rijhoogtes** van inhoudsblokken compenseren de stapeling: per kolom `inhoud-h × --stapel-context-mil / KB` in `calc(var(--xw) * …)` (menu en gallery elk met eigen KB). Uitzondering: **collectie in gallery-kolom** → gallery-rij `auto` (§7.1).
- Scroll: op `.podium__vulling` (`overflow-y: auto`), niet op `body`. Gridshell mag `height: auto` / `min-height: 100%` zodat de rijen hun natuurlijke hoogte houden.
- Fysiek is de cel dan breed `1000` mil; **typografie en `--k-*` blijven KB-geschaald**. Bredte gebruik je voor layout (meer gallery-kolommen, scrollruimte).

`--kol-w-act` (portrait: `podium-mil`) is voor raster/ruimte waar nodig, niet om `--k-fh` / `--k-xw` op te blazen.

#### Gallery-kolom: structuur

Geen tekst als flex-kind **boven** de Pinterest-gallery (flex + masonry botst). Patroon uit de demo:

```
.gallery-kolom.kolom
  .gallery-kolom__kop     ← label, hints, status (flex: 0 0 auto)
  .gallery-kolom__lijst  ← alleen .gallery[data-hoogte="beeld"]; scroll hier (landscape)
```

- `--gallery-tegel-min`, `--gallery-kolommen-min` / `max`: **niet** per shop of kolom overschrijven (§2).
- `--gallery-gap` in een gallery-kolom mag wel via `--k-xw` van die kolom (demo: `kolom--gallery`).

#### Verboden in kolom-context

- Typografie in `.kolom` met kale `--fh` / `--xw` terwijl de rest van de cel `--k-*` gebruikt (koprij uitgezonderd: die is geen kolom).
- Tekst of paneel-kop in dezelfde flex-kolom als `data-hoogte="beeld"` zonder aparte `__kop`-div.
- Oriëntatie-specifieke **inhouds**-schaal (`w_act/KB`, `× 1000/KB` op `--k-fh` / `--k-xw`, of handmatig portrait-only groter) naast de vaste `--kol-deel`-formule.

### 7.3 Site-CSS: indeling per podiumrij

Alle site-eigen opmaak staat in **één** bestand per site, bijvoorbeeld `websites/camporosas/scripts/campo.css`. Doel: snel inlezen en gericht wijzigen. Gedeelde bestanden (`standaard.css`, `cam.css`, `cat-*.css`, `voorlees.css`, en `dataroles.css` dat de illustrator schrijft) vallen hier **buiten**: die blijven los en worden niet in de site-CSS gekopieerd.

**Volgorde in het bestand = volgorde op de pagina:**

1. **Kopblok** — inhoudsopgave van de blokken, verwijzing naar de schaalmethodiek, contrasttabel.
2. **GLOBAAL** — `@font-face`, `:root`-variabelen (kleuren, lijn, hoek), pagina-achtergrond, gedeelde hoogtes (zoals `--menubalk-h`).
3. **BOUWSTENEN** — wat meerdere rijen delen: rij-opbouw, kleurvarianten (licht/donker/foto), glaspaneel, knop.
4. **MENUBALK (MN)**.
5. **PR1 … PRn** — één blok per podiumrij, in de volgorde van `index.php`.
6. **FOOTER (FT)**.

**Regels:**

- **Substructuur binnen elk blok:** sub-kopjes genummerd `a, b, c …` (bijv. `7a`, `7b`), altijd in deze volgorde van soort; wat een blok niet heeft, sla je over:
  1. **variabelen / kleuren** — eigen custom properties van dat blok
  2. **opbouw** — rij-container, breedte, binnenmarge, raster
  3. **onderdelen** — kop, tekst, kaarten, beelden, velden …
  4. **toestanden** — `:hover`, `:focus-visible`, `:disabled`, foutmeldingen (horen ze bij één onderdeel, dan direct bij dat onderdeel)
  5. **schermvormen** — `@media` (staand scherm, liggende telefoon), altijd het **laatste** sub-kopje
- **Toelichting:** onder elk hoofdkader één of twee zinnen over wat de rij is; onder elk sub-kopje een regel `→ …` die zegt wát je daar aanpast (bijv. `→ Foto wisselen: pas de url() aan.`). Uitleg is voor de mens die de site onderhoudt: kort, in het Nederlands, geen herhaling van de code.
- Elk hoofdblok begint met een kader-commentaar met nummer, rij-id en korte naam:
  ```css
  /* ==========================================================================
   * 6. PR3 — PARTICULIER (bruidswerk / rouwwerk) — variant foto (2d)
   * ========================================================================== */
  ```
  Onderdelen binnen een blok:
  ```css
  /* ---------- 6b. kaarten (bruidswerk, rouwwerk) ----------
     → Raster van twee kolommen; elke kaart is een glaspaneel (2d) met kop, tekst en knop. */
  ```
- De `@media`-regels van een blok (staand scherm, liggende telefoon) staan **in dat blok**, direct na de basisregels die ze overschrijven. Geen verzamelblok "staand scherm" onderaan.
- Rij-ids en tekst-ids blijven gelijk aan `index.php` (`PR3`, `MN-`, `FT-`), zodat zoeken op een id direct het CSS-blok vindt.
- Het site-CSS-bestand laadt als **laatste** stylesheet (na `dataroles.css` en `voorlees.css`), buiten het `@examples-css`-blok, zodat de illustrator het niet herschrijft.
- Schaal volgens `css-methodiek.txt` (`--xw` / `--yh` / `--fh`, lettergrootte `calc(var(--fh) * k)`).
- Nieuwe rij = nieuw blok op de juiste plek in de volgorde, en de inhoudsopgave in het kopblok bijwerken. Verhoog `?v=` in `index.php`.
- Wat meerdere rijen delen staat in BOUWSTENEN; een afwijking voor één rij hoort in het blok van die rij, niet als uitzondering in de bouwsteen.
- Herordenen mag het gedrag niet veranderen: vergelijk na een verschuiving de berekende stijlen (of screenshots) vóór en na, op breed, laptop, telefoon staand en telefoon liggend.

---

## 8. Website bouwen

1. Kopieer podium + `scripts/standaard.css` + `kern` + `spiegel.js` + `pwa.js` + `manifest.webmanifest` + `sw.js` + `icons/` (of `cp -a backbone`).
2. Startpagina: `initSpiegel()` en `initPwa()` (standaard). Zelfde spiegel op elke andere podium-pagina (`webshop`, `examples`, …); manifest + `theme-color` in `<head>` van elke podium-pagina.
3. Kies een bestaand gridshell-patroon (`gridshell--g01`, nest `g02`, of `gridshell--shop`).
4. Rij-module uit opdracht (§7.1). Kop/voet: `geen`. Stapel: cellen `kolom` + §7.2.
5. Menu: gewone links. **Koprij:** `menubalk--1` (§7.1). **Lange scroll met secties:** menu-per-sectie-patroon (`MENU-PER-SECTIE.md`), niet beide verwarren zonder ontwerpkeuze. Winkel erbij = link naar `webshop.html`. Winkel niet = die link niet.
6. Gallery op de site: `initGallery` op `[data-gallery]`. Hoogte via token of `data-hoogte`.
7. Bedenk daarna of *deze* site extra nodig heeft (andere info op de tegel, ander pad, andere toon) — binnen tokens, niet ernaast.

### Gallery (externe module `galerij`)

Alle `[data-gallery]`-bakken (site-galerij en winkel-landing) delen **hetzelfde tegelprofiel** bij landing: §8 + `standaard.css`. **Variabel**: tegelinhoud en gedrag na klik (galerij vs §9). Zie §7.1.

| `data-hoogte` | Gedrag |
|---------------|--------|
| `verhouding` | CSS-grid, `--gallery-spoor`, `--gallery-verhouding` |
| `beeld` | Pinterest: `column-width: var(--gallery-tegel-min)`; `column-count: var(--gallery-kolommen-max)`; `column-gap: var(--gallery-gap)` |

Tokens (niet in de shop overriden): `--gallery-tegel-min: 160px`, `--gallery-kolommen-min: 2`, `--gallery-kolommen-max: 6` (vanaf 2000px: 8). Auto-fit op de **celbreedte**.

`data-info`: weglaten = geen infovlak. `onder` = prijs, naam, regel onder de foto (webshop). `over` = over de foto.

Tegelkinderen: `width: 100%`, `min-width: 0`. Foto volgt de kolom, niet andersom.

---

## 9. Webshop (optioneel of los)

Neem de map `webshop/` plus `webshop.html`. Start: `shop.js`.

Volgorde: overlay → catalogus laden → mandje → categorie “alles” → gallery. Terug van betalen: `?betaling=terug&bestelling=`.

### 9.1 Catalogus

Bron: **kassa-sqlite** (§6): `webshop=1` én niet-lege `webshop_titel`, plus map `artikelen/{code}/`. Browser: eerst `php/webshop.php?doen=catalogus`, anders `artikelen/catalogus.json` (export van diezelfde query, geen tweede catalogus).

| Kassa (`product`) | Map `{code}/` (alleen presentatie) |
|-------------------|-------------------------------------|
| `code` = product-id = mapnaam | `{code}.png` (of jpg/webp) = tegel + eerste modal-foto |
| `webshop_titel`, `webshop_omschr` | overige foto’s = wisselaar |
| `price_incl` → `prijsCent` (geheel) | `info.txt` = platte tekst in de modal (v1; structuur volgt later) |

Niet `product.label` als titel. Code: `^[A-Za-z0-9][A-Za-z0-9._-]*$`. JSON-fallback bouwen: `php webshop/php/catalogus.php`.

### 9.2 Gallery in de winkel

Bak: `data-module="webshop"` `data-hoogte="beeld"` `data-info="onder"`. Zelfde kolom-CSS als de homepage. **Niet aan sleutelen.**

Klik: product → modal. Partner → `window.open(url)`. Geen hover-open.

### 9.3 Partners

Geen producten. `partners/{id}/gold.txt` of `platina.txt` (regel 1 naam, 2 promo, 3 `http(s)://`-url). Achtergrond: `partners/gold.png` of `platina.png`.

Tegel: inner div `.partner-tegel` = kolombreedte (`width: 100%`, `max-width: 100%`, `overflow: hidden`, `contain: inline-size`). Tekstlaag `position: absolute` over de plaquette. Titel: uppercase, `crystal.ttf`, één regel, passend met `transform: scale` (layoutbreedte ongewijzigd). Promo: uppercase, `anoxic.ttf`, mag wrappen. Geen `.gallery__info`, geen modal.

Mengen: hoogstens één keer, nooit eerste tegel, nooit twee partners achter elkaar.

### 9.4 Overlay / productmodal (v1-stand)

Eén overlay-blad in het podium, onder de kop. Soort `product` of `mandje`. Esc + dim sluiten.

Productmodal (niet full-bleed): glas, dubbele violet neon-rand inset, X rechtsboven in het kader, [In mandje] rechtsonder in het kader. Groot scherm: beeld | tekst met kolomgap. Klein: onder elkaar. Wisselaar met boven- en onderrand.

**Volgende uitwerking (niet in v1 afmaken tenzij gevraagd):** rijkere artikelinfo in de modal.

### 9.5 Mandje en betalen

`localStorage["webshop-mandje"]` = `[{ id, aantal }]` (1–99). Client toont som; server herberekent.

`POST doen=betaling`: `{ naam, email, regels: [{ id, aantal }] }` met kassa-`code` als `id`. Serverprijs uit sqlite. Antwoord: `checkoutUrl`. Terug: `doen=status`. Bij `paid` mandje legen.

Zonder PHP of Mollie-key: catalogus + mandje werken; afrekenen toont een fout. Webhook alleen bij `https://`. Weborder nog niet als kassa-bon schrijven (§6.4).

---

## 10. Content als bestanden — geen anti-rip-includes

**Idee:** inhoud leeft in kleine bestanden (of mappen) die een renderer inleest. Dat is goed. **Niet** hetzelfde als PHP-includes met een eigen extensie om “rippen” te voorkomen.

### 10.1 Wanneer bestanden-als-content (doen)

| Situatie | Voorbeeld |
|----------|-----------|
| Publieke, herhaalbare items | `artikelen/{code}/`, `partners/{id}/gold.txt` |
| Site moet zonder PHP te bekijken zijn | `catalogus.json` als fallback |
| Redacteur wijzigt tekst zonder in JS te zitten | `info.txt`, drie regels partnertekst |
| Eén map = één ding | artikelcode = mapnaam = product-id |

De browser of PHP **leest** die bestanden (of een JSON die PHP ervan maakt). De vorm van de tegel staat in een module, niet in elk contentbestand.

### 10.2 Wanneer PHP-include + afgeschermde map (alleen dit)

Alleen voor wat **niet** in de browser hoort:

- geheimen (`config.php`, API-keys)
- sqlite, order-JSON
- serverlogica (prijs, betaling)

Die bestanden: **niet** via HTTP (`.htaccess` deny, of buiten de webroot). Unix-rechten strak mag, als extra op de machine — niet als vervanging van HTTP-blokkade.

Gewone `.php` die andere `.php` include is normaal. Geen eigen extensie nodig.

### 10.3 Wanneer niet (niet doen)

- Map met `.scrd` / `.txt`-scripts in de webroot “zodat view-source maar één include toont”. De bezoeker ziet toch de gerenderde HTML, CSS, JS en foto’s; dat is de site.
- Eigen extensie in de webroot: de server voert `.php` uit, maar dient `.scrd` vaak als **brontekst** uit. Dat is een lek, geen slot.
- Lage maprechten als bescherming tegen kopiëren van een openbare galerij of winkel. Dat beschermt de bron niet tegen scrape, en de look niet tegen nabouwen.
- Content die de winkel of gallery in de browser tekent, via PHP-echo de pagina in duwen “voor beveiliging”. Dat botst met clientside-eerst en met de JSON-fallback.

**Kort:** bestanden = content of geheim. Includes = servercode. Niet gebruiken om de architectuur te verbergen.

---

## 11. Class-modules: content opbouwen

**Idee:** één type weet hoe één ding eruitziet; een lijst/bestand zegt welke exemplaren er zijn. Dat mag, als de class een **renderer** is, geen bijwerking in de constructor.

### 11.1 Vorm

- Constructor (of factory) bewaart gegevens (`img`, `naam`, `target`, …).
- `html()` / `teken(bak)` levert markup of DOM. **Niet** `echo` in `__construct`.
- Eén verantwoordelijkheid; kopblok + regel in `modules.md`.

In de browser is dezelfde greep een ES-module (`initGallery`, `laadWebshop`, `openProduct`): data in, DOM uit.

### 11.2 Wanneer op de server (PHP-class)

| Wel | Niet |
|-----|------|
| Output die de client niet mag verzinnen: orderbevestiging, mail, catalogus-JSON uit sqlite | Publieke gallery- of winkeltegels (dat doet JS) |
| HTML die alleen de server mag kennen | Constructor die meteen de pagina volschrijft |
| Herhaalde servermarkup (factuurregel) | Tweede templatesysteem naast de podium-HTML |

### 11.3 Wanneer in de browser (JS-module)

Publieke UI: tegels, modal, mandje, partners, navigatie. Data uit JSON of `fetch`. Tekenen in de module. Pagina-HTML is de schil (podium + lege bakken).

### 11.4 Wanneer helemaal niet

- Eén uniek blok: gewone HTML in de pagina, geen class.
- Alleen om “OOP te doen”.
- Autoload die de klassenaam negeert en altijd hetzelfde bestand laadt.

Referentie van het oude experiment: `gallery/` (`ImgDisplay`, paginabestanden). Overgenomen wordt het **patroon** (data + renderer), niet de echo-constructor en niet de `.scrd`-schil.

---

## 12. Servergrens

Alleen `webshop/php/`:

| `doen` | Wie |
|--------|-----|
| `catalogus` | GET JSON uit sqlite + mappen |
| `betaling` | POST, prijzen serverzijdig, Mollie |
| `webhook` | Mollie → orderstatus |
| `status` | GET na redirect |

Geen PDO-SQLite vereist: `sqlite3 -json` CLI. Config: `config.voorbeeld.php` → `config.php` (niet in git): `mollie_key` en `sqlite` **pad naar de kassa-database**. Of env `MOLLIE_API_KEY`. Sqlite niet via de browser.

---

## 13. Stappenplan nieuwe site

1. Doel van *deze* site in één zin: wat de bezoeker moet kunnen. Niet starten met “de demo nadoen”.
2. **Kopieer backbone:** `cd methodiek/websites && cp -a ../backbone <naam> && rm -r <naam>/modules` (nooit over een bestaande map). Bestaande site herstarten (voorbeeld Campo Rosas): `mv camporosas camporosas_oud && cp -a ../backbone camporosas && rm -r camporosas/modules`. Test met `php -S` in die map — URL `/` → **`index.php`**. Podium + `standaard.css` + `kern` + `spiegel.js` + `pwa.js`; `initSpiegel()` / `initPwa()` / `initI18n()` op home. Pas `manifest.webmanifest` + iconen aan. Geen tweede schaal.
3. **Modules alleen op verzoek:** galerij en webshop komen niet mee met de backbone-kopie. Wil de klant er een, installeer die dan via de illustrator (§13.1). Geen module = niets doen; de site werkt zonder.
4. **i18n:** map `websites/<naam>/i18n/` komt mee uit backbone. Sheets: `home|galerij|webshop.<taal>.html`. Tekst-Id: **`MN-`** / **`PR#-`** / **`FT-`**. INFO = home-menupaneel (geen aparte sheet). `PR#-` doornummeren site-breed (landing + INFO). Runtime: `<module>.<taal>.json` + `text.<taal>.json` op `div.tekst-div` (`id` / `data-tekst-for`). Zie `backbone/LEESMIJ.txt`.
5. **Fonts:** controleer `multimedia/fonts/` (uit backbone). Illustrator-catalogus leest die map; leeg → `methodiek/fonts/`.
6. Home-gridshell naar voorbeeld `methodiek/index.html` (in **`websites/<naam>/index.php`**), via examples of handmatig; cellen vullen.
7. Bezoekerspad: home → (winkel) → tegel → modal → mandje → betalen. Schrap wat dit pad niet dient.
8. Webshop toch gewenst? Installeer de module (§13.1). Sqlite = kassa-database (§6), in de data-map.
9. Content: mappen/JSON (§10), niet PHP-includes als anti-rip. Artikelmap-namen = kassa-`code`.
10. Herhaalde vormen: JS-module of PHP-renderer (§11), geen echo-constructor.
11. Waar de demo tekortschiet voor dit doel: betere, eenvoudiger oplossing voorstellen of bouwen (§4), zonder §2 te breken.
12. `modules.md` bijwerken.
13. Test als bezoeker: smal/breed, klik, mandje, zonder PHP (JSON-fallback), Esc/sluiten. Controleer dat getoonde artikelen en prijzen uit de kassa-sqlite komen.


### 13.1 Module later toevoegen (galerij, webshop)

Bron: `backbone/modules/<naam>/module.json`. Een module wordt een gewone map in de siteroot, precies zoals hij later op het klantdomein staat: `<site>/galerij/` + `galerij.html`, `<site>/webshop/` + `webshop.html`. Dit werkt bij een nieuwe én bij een bestaande site.

1. Start lokaal: `cd WebDesign && php -S localhost:8877 tools/dev-router.php`, open de illustrator.
2. Kies de site, dan in de sjabloonlijst groep **Modules** → Galerij of Webshop → **Toevoegen**.
3. De illustrator zet: code (`galerij/`, `galerij.html`, …) in de siteroot; startinhoud alleen als die ontbreekt; data (sqlite, items) in de data-map **buiten** de webroot (`WebDesign/data/<site>/`, op de server `<klant>/data/` naast public_html); ontbrekende gedeelde scripts; alleen de `.nl.`- en `.template.`-taalbladen; de menulink naast HOME in `index.php` (backup in `.historie/<site>/`). Registratie: `<data-map>/modules.json`.
4. Controleer de menulink en test de modulepagina.
5. Publiceren: `dist` neemt `galerij/` en `webshop/` gewoon mee. Upload de data-map apart (eenmalig; daarna nooit overschrijven).

Nieuwe versie van een module: **Bijwerken** (handmatig aangepaste bestanden → melding, `forceer` met backup). Weg ermee: **Verwijderen** (code + menulink naar `.historie/<site>/modules-verwijderd/`; data-map en taalbladen blijven staan).

---

## 14. Controle voor opleveren

- [ ] Home importeert `webshop/shop.js` niet.
- [ ] Winkel weglaten = site ongewijzigd bruikbaar.
- [ ] Rij `stapel` / `geen` gescheiden van cel-inhoud; **collectie** alleen in een cel, geen eigen rij-grid.
- [ ] `stapel`: som ≤ 1000; `collectie`-lijst: som ≤ host-cel (mil); flex centreren indien kleiner; **`gap`** H = V, geen gap-cel.
- [ ] Koprij / `geen`: `--fh` / `--xw`; kolommen in stapel: `--k-fh` / `--k-xw` via `KB/1000`, geen `1000/KB` op type.
- [ ] **Letterbox-spiegel:** `initSpiegel()` op elke podium-pagina; lege letterbox-divs in het skelet; geen handmatige “passende” letterbox-kleur i.p.v. spiegel (`SPIEGEL.md`).
- [ ] **PWA:** `manifest.webmanifest`, `sw.js`, iconen; `initPwa()` in `app.js`; `theme-color` + manifest-link in `<head>` (`PWA.md`).
- [ ] Portrait: scroll op `.podium__vulling`; gallery-tekst in `gallery-kolom__kop`, niet in de masonry-flex.
- [ ] **Collectie:** flex-wrap; landscape vast `k`, portrait max. 2 kolommen; beeld `aspect-ratio: 3/4`; optioneel `collectie-kolom__kop`.
- [ ] **`stapel` som < 1000:** `.stapel-wrap` + `--stapel-context-mil` / `--stapel-rand-mil`; gap via `--g01-gap-mil`.
- [ ] **Kop/voet:** `menubalk--1` (`40×--xw`) of andere `geen`-rij; footer niet verwarren met vaste `--g01-rij-inhoud-h`.
- [ ] **Menu per sectie:** sticky binnen sectie, één `is-up`, scroll op `.podium__vulling`, `inert` wanneer verborgen (`MENU-PER-SECTIE.md`).
- [ ] **Typografie/glas-knop:** fonts uit `fonts-proef/` + rol uit **TYPOGRAFIE.md**; Milton-knop = donker glas + scherp vlak/glow-lagen (`glas-knop.css`).
- [ ] `--xw` / `--yh` / `--fh` / gallery-kolomtokens niet in de shop overruled.
- [ ] Beeld-gallery: kolommen vullen de cel; geen witstrook rechts door `max-content`.
- [ ] Partnertekst blijft in de tegeldiv.
- [ ] Client stuurt geen prijs; serverprijs uit kassa-sqlite.
- [ ] Geen eigen producttabel; `code` = kassa-`product.code`; titel = `webshop_titel` (niet `label`).
- [ ] Speler/partituur (§1.1): geen geldende prijs/rechten/geheimen in JS; UI niet onnodig via PHP.
- [ ] Geen `.scrd` / “verborgen” includes in de webroot als beveiliging.
- [ ] Geheimen en sqlite niet via HTTP.
- [ ] Renderers echoën niet in de constructor.
- [ ] `standaard.css?v=` opgehoogd.
- [ ] Site-CSS volgens §7.3: globaal bovenaan, per podiumrij in paginavolgorde met commentaarkop, inhoudsopgave actueel.
- [ ] Reels: hero **inline** op gridshell; manifest actueel; portrait = hele gallery-cel boven hele reel-cel (`REELS.md`).
- [ ] Het pad van de bezoeker is kort en op telefoon bruikbaar.
- [ ] Afwijkingen van de demo zijn bewust en dienen ontwerp of gebruik.

---

## 15. Open in v1

- Gestructureerde artikelinfo in de productmodal (nu `info.txt`).
- Mollie `config.php` op de echte host; `sqlite` naar de live kassa-database.
- Home-knop in de shop bij volledig losstaande winkel.
- Weborder boeken als kassa-bon; voorraad (`stock` / `web_drempel`); debiteur koppelen.

*Werkinstructie v1.10 — AI-bouwregel voor website + optionele webshop, compatible met de kassa-sqlite. Stand `methodiek/` 29 nov 2026. Speler/partituur §1.1; letterbox-spiegel (`SPIEGEL.md`); typografie/glas-knop (`TYPOGRAFIE.md`).*
