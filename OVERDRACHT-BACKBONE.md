# Overdracht: verbeteringen van camporosas naar de backbone

Dit bestand is bedoeld voor het werk in het project "WebDesign". Daar wordt `backbone/` bijgewerkt, het basissjabloon voor nieuwe websites.
Alle paden zijn relatief aan de WebDesign-map (de root van deze repo).
De bron is steeds `websites/camporosas/`, de site waar het al werkt en getest is.

## Principes (gelden overal)

1. **Tekstopmaak komt alleen uit `data-role`.**
   - Lettertype, grootte, gewicht, kleur, spatiëring, hoofdletters en regelhoogte staan in `scripts/dataroles.css`.
   - Site-CSS (bijvoorbeeld `campo.css`) zet nooit een rolkleur of font per rij of paneel. Contrast regel je met het vlak eronder, niet met de tekstkleur.
2. **Knoppen zijn uniform via knopstijlen.**
   - Een knop draagt `data-knop="<naam>"`. Zijn tekst, vlak, rand, hoek, ruimte, minimale maat, hover en focus komen uit één `@knop`-blok in `scripts/dataroles.css`.
   - Je stelt dit niet per knop in en ook niet in de site-CSS.
3. **Schaal met `--xw` / `--yh` / `--fh`** uit `scripts/standaard.css`.
   - Gebruik geen losse px, behalve voor haarlijnen of als ondergrens voor toegankelijkheid. Een voorbeeld van zo'n ondergrens is de knophoogte `max(calc(var(--xw) * 35), 1.5rem)`.
4. **De illustrator schrijft de blokken.** Handwerk mag. Het blok heeft een `#hash`, en daaraan ziet de illustrator dat er met de hand is gewerkt. Dan vraagt hij of je wilt samenvoegen of overschrijven.

## Wat moet er naar de backbone

### 1. `dataroles.css` met basisregels (PR 24, en deze PR)
- **Bron:** `websites/camporosas/scripts/dataroles.css`
- **Doel:** `backbone/scripts/dataroles.css` (nieuw). Neem alleen de basisblokken over, geen site-rollen:
  - `/* @role-basis */ … /* @role-basis-end */`. Dit is het vangnet `:where([data-role])`. Een rol zonder eigen blok erft dan niets van zijn plek.
  - `/* @knop-basis */ … /* @knop-basis-end */`. Dit is het vangnet `:where([data-knop])` met vorm, minimale aanraakmaat en disabled. Ook de regel `:root [data-knop] [data-role]` hoort erbij: tekst in een knop volgt de knopstijl, ook als die tekst nog een data-role heeft.
  - Eventueel één neutrale knopstijl `primair` als startpunt. Die kun je maken met het illustratorpaneel **Knopstijl**, met `+ nieuwe knopstijl`.
- **In `backbone/index.php`:** voeg `<link rel="stylesheet" href="scripts/dataroles.css">` toe als laatste stylesheet. De illustrator ververst daarna zelf de `?v=`.
- **Let op:** de illustrator (`illustrator/scripts/examples-apply.php`, functies `datarole_zorg_voor_basis` en `knop_zorg_voor_basis`) zet de basisblokken er ook zelf in bij de eerste overzet. Overnemen in de backbone is dus vooral om meteen een correcte start te hebben.

### 2. Geen rol-overrides in de site-CSS (PR 23 en PR 24)
- In camporosas zijn alle regels weggehaald die `[data-role=…]` of `.tekst-div` per rij of paneel herkleurden of een ander font gaven. Bekijk `git show 1035a33 c0361e4 -- websites/camporosas/scripts/campo.css`.
- **Backbone:** controleer `backbone/scripts/campo-hero.css`, `backbone/scripts/campo-menu.css` en andere site-CSS op selectors met `[data-role` of `.tekst-div` die `color`, `font-*`, `letter-spacing` of `text-transform` zetten, en haal die weg. Uitzondering: de rol `menu`, die door de menubalk wordt gestuurd. Zie de uitzondering in `@role-basis`.

### 3. Knopstijlen (deze PR)
- **Markup:** `<a class="…" data-knop="primair" href="…"><span id="PR3-…-knop" class="tekst-div">Tekst</span></a>`.
  - Het span heeft geen `data-role` nodig. Het tekst-id (`PR<n>-…`) blijft wel nodig voor vertalen, voorlezen en "Tekst opslaan".
  - Echte `<a>` of `<button>` gebruiken, nooit een `div` met een klik-handler.
- **Site-CSS:** daar staat geen knopopmaak meer. In camporosas is `campo.css` §2e leeg en blijft `campo-knop` alleen als haakje voor layout. Haal in de backbone `.knop`-vlak- en kleurregels weg zodra de backbone-knoppen `data-knop` krijgen.
- **Stijlen per ondergrond:** gebruik een aparte stijl, bijvoorbeeld `primair` (glas, volgt het glas van de rij) en `op-licht` (dekkend). Laat de knop niet automatisch reageren op `.rij--licht`.
- **Illustrator:** het paneel **Knopstijl** schrijft het `@knop`-blok en wijst stijlen toe aan knoppen (`knop-toewijzen`). Er is ook een contrastindicator: tekst/vlak ≥ 4,5:1, hover ≥ 4,5:1 en focusring ≥ 3:1.
- **Webshop:** `backbone/modules/webshop/webshop/mandje.js` gebruikte zelf `data-knop="min|plus|weg"`. Dat heet nu `data-stap`, omdat het anders botste met de knopstijlen. Is de webshop elders gekopieerd, pas het daar ook aan.

### 4. Voorlezen (`voorlees.js` / `voorlees.css`, deze PR)
- **Al gedaan:** `backbone/scripts/voorlees.js` en `backbone/scripts/voorlees.css` (bron, zie `tools/sync-manifest.json`) zijn gelijk aan die van camporosas.
- **Nog te doen in de backbone:** inhaken in `backbone/index.php`. Neem het knopblok `[data-voorlees-knop]` met de `VL-welkom`/`VL-uit`-teksten over uit `websites/camporosas/index.php`, en de `<link>` naar `voorlees.css`. Zorg dat `voorlees.js` geladen wordt, net als in camporosas.
- **Gedrag:**
  - Voorlezen staat standaard uit. Het gaat alleen aan als iemand zelf op de voorleesknop drukt, en die keuze wordt onthouden in `localStorage`.
  - Teksten lezen voor bij een klik of tik.
  - Knoppen lezen voor als de muis er 400 ms op blijft staan, of als je ze op een aanraakscherm 500 ms vasthoudt. Een klik voert alleen de actie uit.
  - Toetsenbordfocus (`:focus-visible`) leest voor. Escape stopt.
- **Schermlezers:** de voorleesknop krijgt bewust **geen** `aria-pressed`. Zijn zichtbare tekst wisselt al ("Welkom …" ↔ "… klik om te stoppen"), en allebei tegelijk is verwarrend. Een schermlezer kan niet gedetecteerd worden, dus "standaard uit" is de bescherming.

### 5. Glas, sluier en rand per rij (PR 20 en PR 21)
- **Tokens in de site-CSS:**
  - `--<site>-glas-rgb`, `--<site>-glas-dekking` (≥ 0,7 voor AA op een witte sluier) en `--<site>-glas-blur-mil`. Zie `campo.css` §1b.
  - Panelen gebruiken `rgb(var(--…-glas-rgb) / var(--glas-dekking, var(--…-glas-dekking)))`.
- **Per rij:** de illustrator zet `--glas-dekking` en `--glas-blur-mil` in de `style` van de rij. Bij fotorijen zet hij ook `--rij-veil-kleur`, `--rij-veil-dekking`, `--rij-rand-mil` en `--rij-rand-kleur`. Zie `campo.css` §2d, en `illustrator/scripts/illustrator-rij-glas.js`.
- **Backbone:** neem dit patroon over in de backbone-variant van de rij- en paneel-CSS, met neutrale tokennamen. Knopstijlen met "volgt het glas van de rij" gebruiken dezelfde `--glas-dekking` en `--glas-blur-mil`.

## Volgorde voor het WebDesign-project
1. Doe eerst `git pull` op main (na het mergen van deze PR).
2. Daarna `php tools/sync-scripts.php`. Dat is de controle, en die meldt nu "Alles in het manifest is gelijk". `voorlees.*` gaat van backbone naar de sites, en `dataroles.css` staat niet in het manifest, omdat die per site verschilt.
3. Stap 1 tot en met 5 hierboven in `backbone/`.
4. Controleer met `backbone/OPLEVERCHECK.md` en het contrast in de illustrator.
