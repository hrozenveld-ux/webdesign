# Methodiek: parameters bovenaan, componenten simpel

Bedoeld voor `docs/methodiek.md`. Deel A geldt voor elke techniek, deel B is de CSS-uitwerking (jouw schaaltechniek), deel C bevat de tekst voor `conventies.md` en `werkwijze.mdc`.

---

## Deel A. Algemene kern (alle technieken)

1. **Eén plek voor maten.** Alle waarden die je ooit wilt bijstellen staan bovenaan het bestand, in logische groepen. Niet verspreid over componenten.
2. **Vaste volgorde van groepen**, van basis naar afgeleid: canvas, eenheden, knoppen die je zelf draait, basismaten, layout, componentmaten, varianten (breakpoints).
3. **Componenten bevatten geen tunebare getallen.** Ze lezen alleen namen. Hairlines (1px) en structurele waarden (0, 1) zijn de uitzondering, anders krijg je poespas.
4. **Afgeleiden worden berekend, niet herhaald.** Een gap of kolombreedte komt uit het budget, niet uit een tweede getal dat gelijk moet blijven.
5. **Varianten overschrijven alleen waarden**, in één blok. Componentregels worden nooit gedupliceerd per variant.
6. **Weinig patronen, geen abstracties "voor later".** Een pagina kiest een bestaand patroon in plaats van eigen opmaak te schrijven.
7. **Commentaar:** alleen indexmarkeringen en een kopblok, volgens `docs/conventies.md`.

**Andere technieken (Python en dergelijke):** de principes 1 t/m 6 gelden onveranderd. Zet de parameters in één module (bijvoorbeeld `parameters.py`), gegroepeerd in dezelfde volgorde, en laat de rest van de code alleen daaruit importeren. De schaaltechniek zelf (viewport-eenheden) is CSS-specifiek. Voor een GUI-bibliotheek moet de vertaling per bibliotheek apart worden bedacht.

---

## Deel B. CSS-uitwerking

### B1. De techniek in het kort
- **Canvas:** `--sw`/`--sh` = `100dvw`/`100dvh`, safe-area apart.
- **Eenheden:** `--xw` = 0,1% breedte, `--yh` = 0,1% hoogte, `--fh` = 2,4% hoogte × `--ui-scale`.
- **Geen `%` op flex/grid-kinderen.** N% breedte is `calc(var(--xw) * N * 10)`. Enige uitzondering: één `%`-kolom in een tabel met `table-layout: fixed`.
- **Verdeling:** breedte, horizontale padding en radius in `--xw`. Lettergrootte, verticale padding en knophoogte in `--fh`. Layouthoogtes in `--yh` of `--werk-h`.
- **Breakpoints:** de eenheden blijven gelijk, alleen layout-tokens veranderen.

### B2. Parameterkop (sjabloon bovenaan het CSS-bestand)

```css
/* ===== PARAMETERS =====
 * 1 canvas | 2 eenheden | 3 knoppen | 4 basismaten | 5 layout | 6 componentmaten | 7 breakpoints
 */
:root {
  /* 1 CANVAS */
  --sw: 100dvw;
  --sh: 100dvh;
  --safe-t: env(safe-area-inset-top, 0px);
  --safe-r: env(safe-area-inset-right, 0px);
  --safe-b: env(safe-area-inset-bottom, 0px);
  --safe-l: env(safe-area-inset-left, 0px);

  /* 2 EENHEDEN */
  --xw: calc(var(--sw) * 0.001);
  --yh: calc(var(--sh) * 0.001);
  --fh: calc(var(--sh) * 0.024 * var(--ui-scale));

  /* 3 KNOPPEN (hier draai je zelf) */
  --ui-scale: 1;
  --btn-h-factor: 1;

  /* 4 BASISMATEN */
  --control-h: calc(var(--fh) * 2.75 * var(--btn-h-factor));
  --kop-pad-v: calc(var(--fh) * 0.45);
  --kop-h: calc(var(--kop-pad-v) * 2 + var(--control-h) + 2px);

  /* 5 LAYOUT */
  --werk-w: calc(var(--sw) - var(--safe-l) - var(--safe-r));
  --beschik-h: calc(var(--sh) - var(--safe-t) - var(--safe-b) - var(--kop-h));
  --kolom-a: calc(var(--xw) * 720);
  --kolom-b: calc(var(--xw) * 240);
  --layout-gap: calc((var(--werk-w) - var(--kolom-a) - var(--kolom-b)) / 3);

  /* 6 COMPONENTMATEN */
  --sub-gap: calc(var(--fh) * 0.65);
  --regel-pad-v: calc(var(--fh) * 0.22);
}

/* 7 BREAKPOINTS: alleen waarden overschrijven */
@media (min-width: 901px) {
  :root { --btn-h-factor: 0.8; }
}
@media (max-width: 900px) {
  :root { --layout-gap: calc(var(--xw) * 16); }
}
```

De waarden zijn overgenomen uit je e-kassa-document. Pas ze per project aan, de structuur blijft.

**Eén controlepunt:** volgens mijn kennis worden afgeleide tokens (zoals `--control-h`) vanzelf opnieuw berekend als je hun invoer (`--btn-h-factor`) overschrijft op **hetzelfde element**, hier `:root`. Overschrijf je de invoer op een kindelement terwijl de afgeleide op `:root` staat, dan krijgt het kind de al uitgerekende waarde. Dat verklaart waarschijnlijk waarom je oude document "herbereken afgeleiden" zegt. Test dit één keer in je browser voordat je erop vertrouwt.

### B3. Layoutpatronen (een pagina kiest er één)

```css
.pagina { display: grid; width: var(--werk-w); margin: 0 auto; min-height: 0; box-sizing: border-box; }

.pagina--1k { grid-template-columns: var(--layout-gap) minmax(0, 1fr) var(--layout-gap); }
.pagina--2k { grid-template-columns: var(--layout-gap) var(--kolom-a) var(--layout-gap) var(--kolom-b) var(--layout-gap); }

.kol-a { grid-column: 2; }
.kol-b { grid-column: 4; }

/* paneel: kop, scrollbare lijst, voet */
.paneel { display: flex; flex-direction: column; overflow: hidden; }
.paneel__kop, .paneel__voet { flex: 0 0 auto; }
.paneel__lijst { flex: 1 1 0; min-height: 0; overflow-y: auto; margin: var(--sub-gap) 0; }
```

Uitbreiden met een vierde patroon doe je pas als drie pagina's er echt niet in passen.

### B4. Regels voor componenten
- Tokens voor gedeelde maten staan op het **paneel**, zodat formulier en tabel dezelfde maten lezen.
- Eén token voor de gaps tussen subpanelen (`--sub-gap`), geen losse marges.
- `calc()` met custom properties: nooit `0` zonder eenheid in een som. Gebruik `0px` of `calc(var(--xw) * 0)`.
- Geen `transform` op tabelcellen, geen `rem`/`em` voor layout.

### B5. Open punten om te beslissen
- **Toegankelijkheid.** Tekst op `--fh` volgt de browser-instelling voor grotere letters niet. Voor de kassa prima, voor een gids voor klanten kan een ondergrens (`max()` op `--fh`) of een in te stellen `--ui-scale` nodig zijn.
- **Detailniveau van de kop.** Heeft een maat meer dan één gebruiker nodig, of wil je hem ooit bijstellen? Dan krijgt hij een naam in de kop. Anders blijft hij bij het component staan.

---

## Deel C. Tekst om over te nemen

### C1. Toevoegen aan `docs/conventies.md`

```
# CSS-schaling
- Pas de schaaltechniek altijd toe waar mogelijk. Zie docs/methodiek.md deel B.
- Alle maten die bijgesteld kunnen worden staan in de parameterkop bovenaan het bestand, in de volgorde: canvas, eenheden, knoppen, basismaten, layout, componentmaten, breakpoints.
- Componenten lezen alleen tokens en bevatten geen eigen getallen, behalve 1px-lijnen en structurele 0/1.
- Geen % en geen vh/vw/rem/em op flex- of grid-kinderen. Gebruik --xw, --yh en --fh.
- Breakpoints overschrijven alleen waarden in de kop en dupliceren geen componentregels.
- Een pagina kiest een bestaand layoutpatroon (.pagina--1k, .pagina--2k, .paneel). Schrijf geen eigen paginalayout.
- Voeg een nieuw patroon of token alleen toe na overleg.
```

### C2. Toevoegen aan `.cursor/rules/werkwijze.mdc` (onder "Code")

```
- CSS: volg docs/methodiek.md deel B. Parameters bovenaan het bestand, componenten alleen tokens.
```

Voeg ook `Methodiek en CSS-schaling: docs/methodiek.md` toe aan de index.
