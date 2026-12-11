# Galerij — optionele module (webshop zonder verkoop)

**Versie 1.1** · december 2026  
**Map:** `methodiek/galerij/` (naast `webshop/`) · **pagina:** `galerij.html`  
**Collectie (intern, geen module):** **COLLECTIE.md**

---

## 1. Positionering

De **galerij** is commercieel en technisch de **zelfde familie als de webshop**:

| | Website (basis) | Galerij (optioneel) | Webshop (optioneel) |
|--|-----------------|---------------------|---------------------|
| **Aanbieding** | Altijd | Meerprijs / los project | Meerprijs / los project |
| **Map** | `scripts/`, backbone (`index.php`) | `galerij/` + `galerij.html` | `webshop/` + `webshop.html` |
| **Tegelwand** | — | `scripts/gallery/gallery.js` (§8) | **Dezelfde** motor |
| **Prijzen** | — | **Nee** | Ja (kassa-sqlite) |
| **Mandje / betalen** | — | **Nee** | Ja |
| **Na klik** | — | Detail-overlay (op maat) | Productmodal → mandje |
| **Beheer** | — | `galerij/beheer.html` + `items.json` | Catalogus/kassa (+ beheer later) |
| **Home laadt module** | **Nee** | **Nee** | **Nee** |

Zo kun je een site **alleen**, **site + galerij**, **site + webshop** of **beide modules** aanbieden — zonder verplichte bundle.

---

## 2. Vs collectie

| Collectie | Galerij-module |
|-----------|----------------|
| Flex in één cel, kop+beeld+info | Pinterest-tegelwand |
| Geen map, geen beheer | `galerij/` + beheer |
| Redactioneel / klein | Portfolio, werkoverzicht, “shop-look” zonder verkoop |

---

## 3. Bestanden

```
methodiek/
  galerij.html
  galerij/
    galerij.js, items.js, overlay.js, galerij.css
    beheer.html, beheer.js
    data/items.json
    items/              optioneel: media
    php/galerij.php
```

**Motor tegels (gedeeld met webshop):** `scripts/gallery/gallery.js` — geen tweede tegelstijl.

---

## 4. Data (`data/items.json`)

Items zoals catalogusregels **zonder** `prijsCent` / mandje-velden: `id`, `naam`, `regel`, `beeld`, `hue`, `omschrijving`.

Zonder PHP: `fetch("galerij/data/items.json")`. Met PHP: beheer lokaal via `galerij/php/galerij.php`.

---

## 5. Autonome site

Kopieer bij “site + galerij”: backbone (**`index.php`**) + `galerij/` + `galerij.html` + `scripts/gallery/`, `spiegel.js`, `standaard.css`. **Geen** `webshop/` nodig. Home-link in menu: `index.php` of `/`.

Omgekeerd: webshop zonder `galerij/` blijft geldig.

---

## 6. Later (niet verplicht nu)

- Beheer op productie achter login.
- Zelfde item-schema als shop (zonder prijskolommen) om tooling te delen.
- Ingebedde galerij-cel op homepage (zelfde `galerij.js`-patroon).

---

*Webshop-diepgang: **webshop.md**. Moduleregister: **modules.md**.*