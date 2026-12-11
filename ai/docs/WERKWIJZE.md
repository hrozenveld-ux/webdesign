# Werkwijze — optimale opzet (schaling, layout, modules)

Dit document beschrijft **hoe je nieuwe schermen opbouwt** met de schaaltechniek (`--xw` / `--yh` / `--fh`), auto-adapt (podium zonder losse landscape/portrait-pagina’s) en flex alleen waar het past. Het vult `methodiek.md`, `css_scaling.txt` en `auto-adapt-layout/CONVENTIES.md` aan met één praktische route.

**Leesvolgorde voor mens en AI:** `CONVENTIES.md` → `modules.md` → dit bestand → `methodiek.md` (deel B) → alleen de modules die je nodig hebt.

---

## 1. Doel in één zin

Eerst het **hele scherm** indelen met geneste **grids** (declaratief of in HTML/CSS), inhoud in **cel-divs** die de cel vullen; maten en verdeling staan **bovenaan** in `standaard.css`; adaptatie gebeurt via **tokens**, niet via dubbele pagina’s of vw-slices.

---

## 2. Uitgangspunten

| Principe | Concreet |
|----------|----------|
| Eén schaallaag | Alle pagina’s linken `standaard.css`; geen tweede `:root` met `--xw`/`--fh` per scherm. |
| Parameters bovenop, componenten onderop | Tunebare getallen alleen in de parameterkop; component-CSS leest tokens. |
| Geen layout-% op flex/grid-kinderen | N% breedte = `calc(var(--xw) * N * 10)`; N% hoogte = `calc(var(--yh) * N * 10)`. |
| Eén verantwoordelijkheid per bestand | Richtlijn 150–200 regels; anders splitsen en `modules.md` bijwerken. |
| Clientside, geen build | Geen npm/framework tenzij schriftelijk vastgelegd. |
| Weinig patronen | Pagina kiest een bestaand patroon (gridshell, paneel, gallery-tegelwand), schrijft geen eigen layout van nul. |

---

## 3. Mapstructuur (doel)

Houd referentie, productie en experiment gescheiden.

```
WebDesign/
  standaard.css          # canvas, eenheden, layout-basis, @layer
  CONVENTIES.md
  modules.md
  WERKWIJZE.md           # dit document
  methodiek.md           # diepere CSS-uitleg
  css_scaling.txt        # referentie (kassa / uitgebreid)

  schermen/              # echte UI: <scherm_id>.html (+ optioneel .grid, .div)
  js/
    kern/                # dom-helpers, fetch, gedeelde utilities
    <onderdeel>/         # functionele modules (één map per onderdeel)

  referentie/            # demos die je niet in productie mixt
    auto-adapt-layout/   # podium-shell (na opschoning)
    gallery/             # flex-galerij (te migreren naar tokens)
```

**Regel:** wat in `schermen/` staat, volgt `standaard.css` en de naamgeving GxxRxxKxxDxx. Wat in `referentie/` staat, inspireert maar wordt niet gekopieerd zonder bewuste keuze.

De oude visuele editor (root `index.html`, `js/model.js`, …) hoort óf naar `referentie/studio/` óf naar een apart project — niet door elkaar met `schermen/`.

---

## 4. CSS: lagen en volgorde

### 4.1 Vier lagen (altijd in deze volgorde in `standaard.css`)

1. **Canvas** — `--sw`, `--sh`, safe-area.
2. **Eenheden** — `--xw`, `--yh`, `--fh`, `--ui-scale`, optioneel `--rd`, `--hr`.
3. **Layout** — `--werk-w`, `--werk-h`, kolommen, gaps, **podium** (`--stage-w`, `--stage-h`), breakpoint-overrides.
4. **Componenten** — grid-basis, paneel-flex, knoppen; alleen `var(...)`.

Zie `methodiek.md` deel B voor een kop-sjabloon en `css_scaling.txt` voor paneel-flex en tabellen.

### 4.2 Twee soorten `--fh` (bewust benoemen)

| Variant | Formule (voorbeeld) | Gebruik |
|---------|---------------------|---------|
| `--fh` (UI) | `calc(var(--sh) * 0.024 * var(--ui-scale))` | Kassa, formulieren, dichte UI |
| `--fh-presentatie` | apart token, bv. op `--sw` | Gallery, grote titels |

Meng geen impliciete `fh`-definities per pagina. Kies in de parameterkop welke variant een scherm gebruikt.

### 4.3 Pagina-CSS

- Link: `<link rel="stylesheet" href="/standaard.css?v=N">` — verhoog `v` bij wijziging.
- Optioneel: `@layer pagina { ... }` voor schermspecifieke regels die **alleen tokens** overschrijven of layout-patronen toepassen.
- Hairlines: `1px` mag blijven. In `calc()` met custom properties: geen kale `0` zonder eenheid.

---

## 5. Scherm opbouwen: grid → cel → div

### 5.1 Declaratief (`.grid` / `.div`)

Zoals in `css-methodiek.txt`:

- Eén regel per grid: id, parent, parentcel, `[rijen,kolommen]`, HTML-id, naam, totale `xw`/`yh`, rij- en kolommaten (`A` = rest).
- Divs in cellen: **GxxRxxKxxDxx**.

Dit is de **bron van waarheid** voor indeling; HTML/CSS volgt hetzelfde id-patroon.

### 5.2 Gedragsregels (uit CONVENTIES)

- Grid-cel: padding en margin **0**; rand alleen via `--rd` (tijdelijk 1–2px om te debuggen).
- **Binnen een cel:** verticaal stapelen (flex-col of één div-kolom).
- **Naast elkaar in een cel:** nieuw **kind-grid**, geen horizontale flex in de cel (tenzij je dit later bewust opent in CONVENTIES §11).

### 5.3 Inhoud vult de cel

- Kind van een cel: breedte/hoogte **vullen** de toegewezen celruimte (in CSS: `width/height` via fill-token of 100% alleen waar de methodiek dat toestaat — bij voorkeur expliciete `xw`/`yh` op de container).
- Positioneren binnen de cel: **padding/margin** op de div + **align** (horizontaal/verticaal), niet verschuiven met `transform` op tabelcellen of layout-elementen.

### 5.4 Paneel binnen een cel (flex-patroon)

Als een cel een kop, scrollbare lijst en voet heeft:

```css
.paneel { display: flex; flex-direction: column; overflow: hidden; min-height: 0; }
.paneel__kop, .paneel__voet { flex: 0 0 auto; }
.paneel__lijst { flex: 1 1 0; min-height: 0; overflow-y: auto; }
```

Gaps: één token (`--sub-gap`), geen losse margins tussen blokken.

---

## 6. Auto-adapt: podium zonder landscape/portrait-pagina’s

### 6.1 Wat je behoudt

- Buitenste layout: kolommen `minmax(0,1fr) | var(--stage-w) | minmax(0,1fr)` en rijen `minmax(0,1fr) | var(--stage-h) | minmax(0,1fr)`.
- Tokens `--ideal` en `--max` voor gewenste en maximale verhouding van het “podium”.
- `@media (orientation: landscape)` die **alleen** `--stage-w` en `--stage-h` herrekent (korte vs lange zijde).
- **Letterbox-spiegel (standaard in `methodiek/`):** `initSpiegel()` — zichtbare letterbox-randen spiegelen de stage met fade. Geen handmatige letterbox-kleur per site om inhoud te matchen. Zie `methodiek/SPIEGEL.md` en WERKINSTRUCTIE §7.

### 6.2 Wat je niet meer nodig hebt

- Geen aparte `landscape.html` / `portrait.html` voor dezelfde inhoud.
- Geen JavaScript dat op aspect ratio wisselt tussen twee pagina’s in een iframe.
- Geen aparte “passende” letterbox-achtergrondkleur zoeken zolang de spiegel actief is.

**Werkwijze:** één inhouds-URL (of geen iframe: inhoud direct in `.center`). De shell past het podium; de inhoud gebruikt dezelfde `standaard.css` en geneste grids.

### 6.3 Iframe alleen als bewuste keuze

Gebruik een iframe alleen voor echte scheiding (andere app, sandbox). Dan **nog steeds één** inhoudspagina; orientatie wordt door CSS afgehandeld.

### 6.4 Afbakening adaptatie

| Mechanisme | Wanneer |
|------------|---------|
| `--stage-w` / `--stage-h` + orientation | Verhouding scherm / letterbox |
| `spiegel.js` (`initSpiegel`) | Standaard: letterbox toont fade-spiegel van de stage-rand |
| `@media (min-width: …)` op `:root` | Desktop vs mobiel (andere kolommen, `--btn-h-factor`, …) |
| Geen vw-tegels als hoofdmaten | Vervang door `--xw` in tokens |

Twee kanalen zijn genoeg; geen derde laag met herhaalde breakpoint-blokken per component.

---

## 7. Gallery / flex-tegelwand (patroon)

Gebruik dit **binnen een cel-div**, niet als vervanging van gridshell.

- Container: `display: flex; flex-flow: row wrap; justify-content: center; align-content: flex-start;` (of center zoals in de demo).
- Tegelgrootte via tokens, bv. `--gallery-tegel-w: calc(var(--xw) * 220);` en hoogte in dezelfde verhouding (16:10 → hoogte `calc(var(--xw) * 137.5)`).
- Breakpoints: **alleen** in `:root` tokens aanpassen, bv. `--gallery-tegel-w: calc(var(--xw) * 300);` — niet alle `.btn`-regels tripliceren.
- Vervang `--xy` (vw) en vaste `5px`-margins door `calc(var(--xw) * …)` waar het om layout gaat.

Referentie-implementatie staat in `referentie/gallery/` tot migratie klaar is.

---

## 8. JavaScript en modules

1. **ES-modules**, `import`/`export`; geen globale variabelen behalve `window.staat` als je dat patroon houdt.
2. Afhankelijkheden: `pagina → onderdeel → js/kern` (kern importeert nooit uit onderdelen).
3. Elke nieuwe module: regel in `modules.md` (doel, exports, gebruikt).
4. Kopblok + INDEX-markers volgens CONVENTIES §4; uitleg in kop/module-register, niet tussen elke regel code.
5. **`staat.js`:** alleen vluchtige UI-staat (invoer, scroll, tab). Niet koppelen aan portrait/landscape. Zelfde `id`/`name` op één pagina.

---

## 9. Stappenplan per nieuw scherm

1. **Scherm-id** kiezen en bestanden aanmaken: `schermen/<id>.html`, optioneel `<id>.grid`, `<id>.div`.
2. **Indeling** in `.grid`: gridshell 1000×1000 `xw`/`yh` (of werkruimte-minwaarden), sub-grids in cellen waar nodig.
3. **HTML** met ids GxxRxxKxx / Dxx; link `standaard.css`.
4. **Layout-tokens** in `standaard.css` of in `@layer pagina` voor dit scherm — geen losse getallen in componentregels.
5. **Divs** in cellen: vullen, dan padding/align fine-tunen.
6. **Test:** verklein venster (podium), draai orientatie (alleen stage-tokens), breakpoint (layout-tokens).
7. **`modules.md`** bijwerken als er JS bij komt.

---

## 10. Werken met AI

1. Eerst `CONVENTIES.md`, `modules.md`, dit document.
2. Voorstel in woorden vóór grote codewijzigingen (tenzij je expliciet “maak het” vraagt).
3. Alleen gewijzigde bestanden opleveren met pad.
4. Geen nieuwe dependencies/patronen zonder overleg.
5. Aannames en niet-geteste punten benoemen.

Prompt-kern voor layout-taken: *“Volg WERKWIJZE.md: standaard.css-tokens, gridshell, cel vullen, geen landscape/portrait-split.”*

---

## 11. Migratie vanaf huidige workspace (korte checklist)

- [ ] `standaard.css` aanmaken door shell-tokens (auto-adapt) + UI-`--fh` (kassa) samen te voegen en tegenstrijdigheden op te lossen.
- [ ] `referentie/auto-adapt-layout/` zonder iframe-paginawissel; één demopagina in `.center`.
- [ ] Gallery-tegels op `--xw`; breakpoints = token-overrides.
- [ ] Editor naar `referentie/studio/` of apart repo.
- [ ] Eerste echt scherm onder `schermen/` als referentie voor alle volgende.

---

## 12. Vermijden

- Dubbele schaaldefinities per HTML-bestand.
- Landscape/portrait als twee complete pagina’s voor dezelfde UI.
- vw/vh/rem voor **hoofdlayout** van flex/grid-kinderen.
- Grote `@media`-blokken die hele componenten kopiëren.
- Flex horizontaal in een grid-cel zonder kind-grid (tenzij conventie wordt aangepast).
- `transform` om layout uit te lijnen (wel acceptabel voor decoratieve overlay in gallery, niet voor tabel/kolommen).

---

## 13. Verwijzingen

| Onderwerp | Bestand |
|-----------|---------|
| Parameterkop en breakpoints | `methodiek.md` deel B |
| Kassa, flex-paneel, tabellen | `css_scaling.txt` |
| Grid-regels (.grid velden) | `css-methodiek.txt` |
| Naamgeving, map, modules | `auto-adapt-layout/CONVENTIES.md` |
| Moduleregister | `auto-adapt-layout/modules.md` (later projectbreed `modules.md` op root) |
| Commit & push (git) | `GIT.md` |

*Versie: 2026-11-24 — eerste consolidatie na herstart workspace.*