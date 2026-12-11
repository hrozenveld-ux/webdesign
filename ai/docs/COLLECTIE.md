# Collectie — interne tegelwand in een cel

**Versie 1.0** · december 2026  
**Regels:** `WERKINSTRUCTIE.md` §7.1 · **strook CSS:** `scripts/standaard.css` (`.collectie*`)

---

## 1. Wat is een collectie?

Een **collectie** is een **klein galerijtje op de website**: een raster van tegels **binnen één podium-cel**. Geen eigen module-map, geen Pinterest, geen `initGallery`.

| | Collectie | Galerij (module, later) | Webshop |
|--|-----------|-------------------------|---------|
| **Soort** | Intern (HTML/CSS) | Extern: map `galerij/` naast `webshop/` | Extern: `webshop/` |
| **Layout** | Flex-wrap, vast kolomaantal | Pinterest op celbreedte | Zelfde tegelprofiel als galerij-landing |
| **Motor** | Geen JS verplicht | Eigen module + beheer (later) | `shop.js` + kassa-sqlite |
| **Beheer** | Redactioneel / handmatig in HTML of later lichte JSON | Beheerpagina items (gepland) | Catalogus + beheer (gepland/uitbreiden) |

**Kolomtitel** (optioneel): `.collectie-kolom__kop` staat **boven de hele collectie** (sectietitel in de cel).  
**Per tegel:** titel **boven** het beeld, artikelinfo **eronder** — niet verwarren met de kolomtitel.

---

## 2. Tegelopbouw (norm)

```html
<figure class="collectie__tegel">
  <p class="collectie__kop">Titel van het stuk</p>
  <img class="collectie__beeld" src="multimedia/voorbeeld.jpg" alt="" />
  <!-- of: <span class="collectie__beeld" role="img" aria-label="…"></span> -->
  <p class="collectie__info">Artikelinfo: datum, medium, formaat, …</p>
</figure>
```

| Onderdeel | Class | Plaats |
|-----------|--------|--------|
| Titel | `.collectie__kop` | Boven het beeld |
| Beeld | `.collectie__beeld` | 4:3 (hoogte:breedte) → `aspect-ratio: 3 / 4` |
| Artikelinfo | `.collectie__info` | Onder het beeld, rustiger kleur |

Oude markup met alleen `.collectie__titel` onder het beeld blijft leesbaar (legacy); nieuwe sites gebruiken **kop + info**.

---

## 3. Container

```html
<div class="collectie" style="--collectie-gap-mil: 12; --collectie-k: 4; --collectie-r: 2">
  <!-- figure.collectie__tegel × (k × r) -->
</div>
```

Tokens:

| Token | Betekenis |
|-------|-----------|
| `--collectie-k` | Kolommen landscape |
| `--collectie-r` | Rijen (opdrachtnotatie `r` in `collectie(r, …)`) |
| `--collectie-gap-mil` | Gap in mil × `--k-xw` / `--xw` |

Portrait: max. **2** kolommen (`--collectie-k-actief: min(2, k)`).

Notatie: `collectie(2, 200, 33, 200, …)` — zie **WERKINSTRUCTIE** §7.1 (horizontale som ≤ host-cel in mil).

---

## 4. Plaatsing op het podium

- In een **`.kolom`** (bv. rechter cel bij `stapel(320, 12, 668)`): schaal `--k-*`.
- In een **`cel--span`**: schaal `--fh` / `--xw`.
- **Geen** `[data-gallery]` — dat hoort bij **galerij** / webshop-tegelwand.

Sjablonen: `examples.html` → `collectie-span`, `stapel-collectie`.

---

## 5. Relatie met galerij-module (gepland)

De **galerij** wordt een **aparte map** in de site (en in methodiek: `methodiek/galerij/` naast `methodiek/webshop/`): eigen motor, data en **beheerpagina** (items toevoegen/verwijderen).

Tot die module er is: documentatie en bestaande `scripts/gallery/gallery.js` blijven de **tijdelijke** tegelmotor voor Pinterest-landing (niet hetzelfde als collectie).

Collectie krijgt **geen** verplichte beheerpagina in dat plan; inhoud wordt per site redactioneel aangeleverd of later via licht JSON indien nodig.

---

## 6. Niet doen

- Pinterest / `column-count` in een collectie (gebruik galerij-module).
- Collectie als vervanging van een rij-`stapel`.
- Gallery-tokens (`--gallery-*`) op collectie overschrijven.
- Titel alleen onder het beeld in nieuwe bouw (gebruik kop + info).

---

*Zie ook: **SHOWCASE.md** §2.2 · **GALERIJ.md** (komt met map `galerij/`)*