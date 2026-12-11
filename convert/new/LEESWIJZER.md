# Leeswijzer

Open `index.html` (via de webserver: `/methodiek/`). Winkel: `webshop.html` (menu → Winkel).

## Mappen

```
methodiek/
  scripts/                 gedeeld (clientside)
    standaard.css
    app.js
    kern/  gallery/
  webshop/                 module
    webshop.js
    producten.js
    partners.js            beeld, geen info-div
    shop.js                winkelpagina
    overlay.js             modal (dim, Esc)
    product.js             product-modal
    mandje.js              localStorage + badge
    img/                   gold.png, platina.png (+ fonts)
    php/                   betaling (Mollie), webhook, status
  schermen/
```

Afhankelijkheden: pagina → webshop → gallery → kern. PHP niet in `scripts/`.

## Canvas = podium

`--xw`, `--yh` en `--fh` komen van `--stage-w` / `--stage-h`.

## Kolommen stapelen (portrait)

Het podium is altijd `1000 × --xw` breed (`--xw = stage-w × 0.001`).

**Landscape (ontwerp):** elke kolom heeft een breedte in kale eenheden, bv. `--kol-land-n: 300` → breedte `300 × --xw`, hoogte `--kol-land-h` (bv. `800 × --yh`).

**Portrait (telefoon):** elke kolom — één voor één, ongeacht hoeveel er naast elkaar stonden — wordt **`1000 × --xw`** breed:

| | Landscape | Portrait |
|---|-----------|----------|
| Breedte | `land-n × --xw` | `1000 × --xw` |
| Schaal | `1` | `1000 / land-n` |
| Hoogte | `land-h` | `land-h × schaal` |

Voorbeeld centerrij 1: kolom 1 is `300` → schaal `1000/300`; kolom 2 is `456` (`binnen − 300 − gap`) → schaal `1000/456`. Beide worden `1000 × --xw` breed; hoogtes houden de landscape-ratio.

Content in de kolom gebruikt `--k-xw` / `--k-yh` / `--k-fh` (= podiumtokens × `--kol-s`).

## Gallery-hoogte (parameter bovenaan CSS)

```css
--gallery-hoogte: verhouding; /* of: beeld */
--gallery-verhouding: 8 / 5;
```

| waarde | tegelhoogte |
|--------|-------------|
| `verhouding` | volgt `--gallery-verhouding` t.o.v. de breedte |
| `beeld` | volgt de foto; rangschikking als Pinterest (`column-width`) |

Per gallery anders: `data-hoogte="beeld"` of `data-hoogte="verhouding"` op die `.gallery`. Zonder attribuut geldt `--gallery-hoogte`.

`.gallery__info` is optioneel: alleen als de gallery `data-info="onder"` of `data-info="over"` heeft. Zonder dat attribuut geen infovlak.

| `data-info` | waar |
|-------------|------|
| `onder` | onder de foto (webshop) |
| `over` | over de foto heen (sfeer) |

Uiterlijk via tokens: `--gallery-info-pad`, `--gallery-info-bg`, `--gallery-info-kleur`, en de `--gallery-info-over-*` varianten. Op één gallery overschrijven: `style="--gallery-info-bg: …"` op die `.gallery`.

Meerdere galleries: elk `[data-gallery]` is een eigen instantie. Een module zoals de winkel zet `data-module="webshop"` en hergebruikt dezelfde gallery.

## Clientside eerst

Alles wat de browser mag zien en doen, draait in `scripts/`. De server (`php/`) alleen voor wat je niet toevertrouwt: inloggen, bestelling, voorraad, prijsbevestiging.

De winkel is een eigen podium-pagina (`webshop.html`). Catalogus: `webshop/producten.js` (`prijsCent`, `categorie`). Groot scherm: categorieën links. Klein scherm (max 900px): knoppenbalk onderaan, horizontaal scrollen. Kop: home terug naar `index.html`, mandje-icoon.

Productinfo is een **modal** (niet full-bleed): groot scherm smaller dan het podium, openen met klik. Esc of dim sluit. Partners: `webshop/partners.js` (geen `data-info`, geen modal).

Afrekenen: de browser stuurt alleen `{ id, aantal }` plus naam en e-mail. Prijzen komen uit `webshop/php/catalogus.php`. Mollie hosted checkout via `webshop/php/webshop.php?doen=betaling`. API-key in `config.php` (kopie van `config.voorbeeld.php`) of `MOLLIE_API_KEY`. Zonder PHP of key blijft catalogus + mandje werken; afrekenen toont een fout.

## Kolommen

`--gallery-tegel-min` / `--gallery-kolommen-min` / `--gallery-kolommen-max` — auto-fit op de **celbreedte**.
