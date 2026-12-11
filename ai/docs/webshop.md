# Webshop — technische beschrijving

Eigen podium-pagina binnen dezelfde auto-adapt als de rest van de methodiek. Volgt **speler/partituur** (`WERKINSTRUCTIE.md` §1.1): de browser is de speler (catalogus tonen, gallery, modal, mandje); PHP/sqlite is de partituur (catalogusbron, prijsbevestiging, Mollie).

Openen: `webshop.html` (menu Home → Winkel). Afhankelijkheden: pagina → `webshop/` → `scripts/gallery` → `scripts/kern`. PHP staat niet in `scripts/`.

## 1. Doel en grens

| Speler (browser) | Partituur (server) |
|------------------|--------------------|
| Catalogus tonen, filteren, partners mengen | Sqlite + mappen → JSON |
| Productmodal, wisselaar, info.txt | Prijzen bevestigen (`prijsCent`) |
| Mandje in `localStorage` (alleen id + aantal) | Bestelling + Mollie-checkout |
| Home-knop, categorieën, overlay | Webhook en betaalstatus |

De client mag geen prijs meesturen. Afrekenen stuurt alleen `{ id, aantal }` plus naam en e-mail. Obfuscatie van shop-JS is optionele ruis; deze tabel is de bescherming.

## 2. Bestanden

```
methodiek/
  webshop.html                 pagina (podium + gridshell--shop + overlay)
  scripts/standaard.css        schaal, shop-grid, gallery, modal
  scripts/gallery/gallery.js   tegelwand (hergebruikt)
  webshop/
    shop.js                    start: catalogus, cats, overlay, mandje
    webshop.js                 tegels tekenen + partners mengen
    producten.js               WINKEL, haalCatalogus, euro, productById
    partners.js                mengPartners, pasPartnerTitels
    overlay.js                 dim, Esc, blad
    product.js                 product-modal
    mandje.js                  localStorage, badge, afrekenen
    NL9665BV22.sqlite          broncatalogus (niet via HTTP)
    artikelen/{code}/          foto’s + optioneel info.txt
    artikelen/catalogus.json   fallback zonder PHP
    partners/{id}/gold.txt|platina.txt
    partners/gold.png, platina.png, crystal.ttf, anoxic.ttf
    php/webshop.php            doen=catalogus|betaling|webhook|status
    php/catalogus.php          sqlite + mappen → JSON
    php/config.voorbeeld.php   → kopiëren naar config.php
    php/data/bestellingen/     order-JSON (niet publiek)
```

`.htaccess` weigert `*.sqlite` en `php/config.php`. `php/data/bestellingen/` is afgeschermd.

## 3. Pagina en layout

`webshop.html` is een eigen podium, geen iframe. `--xw` / `--yh` / `--fh` komen van `--stage-w` / `--stage-h` in `standaard.css`.

Gridshell `G01.gridshell--shop`:

| cel | groot scherm | klein scherm (`max-width: 900px`) |
|-----|----------------|-----------------------------------|
| kop | volledige breedte: home, titel, mandje | gelijk |
| categorieën | kolom links, breedte `--shop-cat-w` (`260 × --xw`) | knoppenbalk onderaan, `--shop-cat-h`, horizontaal scrollen |
| galerij | restbreedte | middenrij, volledige breedte |

Overlay (`[data-overlay]`) ligt in `.podium__vulling`, onder de kop, over de winkel. Geen aparte productpagina.

Shop-tokens (niet overschrijven in de shop-grid): `--shop-cat-w`, `--shop-blad-w`, `--shop-cat-h`. Gallery-tokens blijven globaal: `--gallery-tegel-min` (160px), `--gallery-kolommen-min` (2), `--gallery-kolommen-max` (6, vanaf 2000px: 8).

## 4. Startvolgorde

`shop.js`:

1. `initOverlay()`
2. `haalCatalogus()` — PHP, anders JSON
3. `initMandje()` — badge, klik op mand-icoon
4. `toonCat("alles")` — cats tekenen + `laadWebshop`
5. query `?betaling=terug&bestelling=` → `toonTerug`

Categorieklik filtert `WINKEL.producten` op `p.categorie` en tekent de gallery opnieuw (partners opnieuw gemengd).

## 5. Catalogus

### Sqlite

Pad: dezelfde sqlite als het **kassa-systeem**. Demo: `webshop/NL9665BV22.sqlite`. Productie: `config.php` → `sqlite`. De shop is consument van dat schema, geen eigen artikelenbestand. Geen PDO/SQLite3-extensie: `sqlite3 -json` via CLI (`catalogus.php` → `sqliteJson()`).

Relevante velden op `product` (kassa-tabel; `webshop*` is aan die tabel toegevoegd):

| veld | betekenis |
|------|-----------|
| `code` | kassa-artikelnummer = mapnaam = product-`id` (niet omnummeren) |
| `webshop` | `1` = tonen, `0` = alleen kassa |
| `webshop_titel` | naam op tegel en in modal (leeg = overslaan; niet `label` gebruiken) |
| `webshop_omschr` | korte regel onder de naam |
| `price_incl` | kassa-prijs euro → `prijsCent` (`round(price_incl * 100)`) |
| `category_id` | filter; label via kassa-`category` |

Query: `webshop = 1` én niet-lege `webshop_titel`, join `category`, volgorde `sort_order`, titel.

### Artikelmap `webshop/artikelen/{code}/`

| bestand | rol |
|---------|-----|
| `{code}.png` (of jpg/jpeg/webp) | tegel + eerste modal-foto |
| overige `png|jpg|jpeg|webp` | wisselaar (natuurlijke volgorde) |
| `info.txt` | platte tekst in de modal (`product__info`, `white-space: pre-wrap`) |

Geen `info.txt`: `infoTekst` is leeg. Gestructureerde productinfo is nog niet uitgewerkt.

Code moet matchen: `^[A-Za-z0-9][A-Za-z0-9._-]*$`.

### Laden in de browser

`producten.js` `haalCatalogus()`:

1. `GET webshop/php/webshop.php?doen=catalogus`
2. bij fout of geen JSON: `webshop/artikelen/catalogus.json`

JSON-fallback opnieuw bouwen (PHP-CLI):

```
php methodiek/webshop/php/catalogus.php
```

Schrijft `artikelen/catalogus.json`. Nodig voor `python -m http.server` (geen PHP).

Productobject:

```
id, naam, regel, prijsCent, categorie, beeld, beelden[], infoTekst
```

`WINKEL` houdt daarnaast `categorieen` (`alles` + unieke cats) en `partners`.

## 6. Gallery

De winkel hergebruikt `initGallery`. Op de bak: `data-module="webshop"`, `data-hoogte="beeld"`, `data-info="onder"`.

- `beeld`: tegelhoogte volgt de foto; Pinterest via CSS-kolommen (`column-width: --gallery-tegel-min`, `column-count: --gallery-kolommen-max`) op de **celbreedte**.
- `onder`: prijs, naam, regel onder de foto (hoogte volgt de tekst, max. geen vaste 2-regel-clip in CSS).

Tegelklik: `onOpen` in `shop.js`. Partner → `window.open(url)`. Product → `openProduct(id)`. Geen hover-open.

Kolomconventie: `--gallery-tegel-min` / `--gallery-kolommen-min` / `--gallery-kolommen-max` — auto-fit op de cel, niet op de viewport. Inhoud (foto, titel) volgt de kolombreedte; kolommen niet opblazen vanuit `max-content` van tekst.

## 7. Partners

Geen producten. Map `webshop/partners/{id}/` met precies één van:

- `gold.txt` → plaquette `partners/gold.png`
- `platina.txt` → `partners/platina.png`

Tekstbestand, drie regels:

1. bedrijfsnaam  
2. promo  
3. url (`http://` of `https://` verplicht)

Weergave: naam en promo altijd hoofdletters. Naam: `crystal.ttf`, één regel, gecentreerd in de bovenste helft, passend geschaald (`transform: scale`, layoutbreedte ongewijzigd). Promo: `anoxic.ttf`, mag wrappen, onderste helft.

`mengPartners`: elke partner hoogstens één keer, nooit als eerste tegel, nooit twee partners achter elkaar. Plaatsing: na een willekeurig product (Fisher–Yates). Meer partners dan producten: afkappen.

Partnertegel heeft geen `.gallery__info` en opent geen modal.

## 8. Overlay en productmodal

`overlay.js`: één blad. `openOverlay(teken, { soort })` zet `data-soort` (`product` | `mandje`). Sluiten: dim, Esc, sluitknop. Focus terug naar de opener.

Productmodal (`product.js`):

- glas: `--overlay-glas-bg` / blur; op `max-width: 900px` dichter (`rgb(8 4 18 / 0.88)`)
- dubbele violet neon-rand (`::before` buiten, `::after` binnen), inset `--overlay-rand-inset`
- breedte `--shop-blad-w` (`620 × --xw`), niet full-bleed
- groot scherm: beeld | tekst met `--product-kolom-gap`; klein: onder elkaar
- X rechtsboven in het kader (`--product-knop-inset`), rode neon, `z-index: 30`
- [In mandje] rechtsonder in het kader, `z-index: 40`
- wisselaar: minis met boven- en onderrand; klik wisselt `product__foto`

Achtergrond van het podium blurry zolang de overlay `is-open` is.

## 9. Mandje en betalen

Sleutel `localStorage["webshop-mandje"]`: `[{ id, aantal }]`, aantal 1–99. Bij start: regels zonder bekend product weg.

Badge `[data-mandje-aantal]`. Overlay-soort `mandje`: lijst, stepper, totaal (som `prijsCent * aantal` in de client, ter weergave), naam, e-mail, [Afrekenen].

`POST php/webshop.php?doen=betaling`:

```json
{ "naam": "…", "email": "…", "regels": [{ "id": "ZRB-01", "aantal": 2 }] }
```

Server: validatie, prijzen uit sqlite/catalogus, som, order-id (16 hex), JSON in `php/data/bestellingen/{id}.json`, Mollie Payment, antwoord `{ checkoutUrl, bestelling }`. Redirect naar Mollie. Terug: `webshop.html?betaling=terug&bestelling={id}` → `doen=status`. Bij `paid` mandje legen.

Webhook `doen=webhook` alleen als de eigen URL `https://` is (Mollie eist dat). Zonder PHP of zonder key: catalogus + mandje blijven werken; afrekenen toont een fout. `python http.server` geeft POST 501.

Config: `php/config.voorbeeld.php` → `config.php` (`mollie_key`, optioneel `sqlite`) of env `MOLLIE_API_KEY`. `test_…` voor testmodus. `config.php` staat in `.gitignore`.

## 10. Lokaal draaien

| server | catalogus | betalen |
|--------|-----------|---------|
| Apache/PHP | sqlite live via `doen=catalogus` | ja, met key |
| `python -m http.server 8765` | `artikelen/catalogus.json` | nee (“Betalen vraagt PHP op de server.”) |

Sqlite niet via de browser ophalen.

## 11. Bewust open

- Gestructureerde inhoud in de artikelmap (nu alleen `info.txt`).
- Mollie `config.php` op de echte host; sqlite-pad naar de live kassa-database.
- Partner-menging is per tekenronde random; geen vaste volgorde.
- Weborder als kassa-bon; voorraad; debiteur — nog geen contract, niet zelf in `receipt`/`stock` schrijven.
