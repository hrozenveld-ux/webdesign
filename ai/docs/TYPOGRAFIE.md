# Typografie & glas-knop

**Doel:** lettertypes en de **donkere glas-knop** (leesbaar over elke achtergrondfoto) vastleggen voor hergebruik.

**Fonts:** `methodiek/fonts-proef/`  
**CSS:** `methodiek/scripts/glas-knop.css` (schaal §7) · menulinks: `cat.css` + `cat-prisma.css` + `cat-config.*` (presets o.a. **kristal**, **kristal-helder**, **kristal-prisma**), scroll/layout: **`cam.js`**; legacy: `glas-menu.css`  
**Demo knop:** `methodiek/font-camporosas-milton.html` (podium + `standaard.css`)  
**Demo menu-fonts:** `methodiek/font-menu-kandidaten.html`  
**Demo sierletter:** `methodiek/font-anoxic-sierletter.html`  
**Sjablonen:** `examples.html` → **glas-knop — Milton** (`#glas-knop`), **lettertypen** (`#lettertypen`), **typografie — overzicht** (`#typografie`) · CSS: `glas-knop.css` + `typografie-demo.css`  
**In de menubalk:** examples-velden Logo / Bedrijf / Menu. **Uit voorbeeld** zet `.txtDisplay` of sierletter in een slot. **fontart.html** → Code → *HTML voor menubalk* (`fontart-slot.css`).

---

## 1. Schaal (verplicht — zelfde methodiek als de rest)

Geen tweede schaalsysteem. Zelfde regels als **WERKINSTRUCTIE §2 / §7**:

| Wel | Niet |
|-----|------|
| Maten in **mil × `--xw`** (ontwerpbreedte podium 1000) | `vw` / `vh` / `rem` op knop-layout |
| Tekstgrootte knop: `calc(var(--xw) * --glas-knop-fh)` (of `--fh` als UI-tekst) | Oude gallery-`--xy: 0.15vw` |
| `--xw` uit `standaard.css` / podium-shell | Eigen `@media (max-width: …)` die de knop herdefinieert |
| Optioneel tokens in `:root` of op `.btn--groot` bijstellen | Landscape/portrait component-duplicaten |

Oorsprong (legacy gallery): breedte `133`, hoogte `40`, font `24`, glow-radii in “xy-eenheden”. Die getallen zijn hier **mil** geworden: `calc(var(--xw) * 133)` enz.

`glas-knop.css` **vereist** dat `--xw` bestaat (pagina laadt `standaard.css` + podium). Zonder podium faalt de schaal bewust — geen stille `vw`-fallback.

Tokens (defaults in `glas-knop.css`):

| Token | Default (mil) | Rol |
|-------|---------------|-----|
| `--glas-knop-w` | 133 | Knopbreedte |
| `--glas-knop-h` | 40 | Knophoogte |
| `--glas-knop-fh` | 24 | Milton `font-size` |
| `--glas-knop-inset` | 8.5 | Inset / buiten-glow |
| `--glas-knop-outline-hover` | 5 | Outline-offset hover |
| `--glas-knop-gloed-*` | 4 … 17 | Soft-shadow radii op `__gloed` |

Klasse **`.btn--groot`**: grotere mil-set op dezelfde `--xw`-basis (geen mediaquery).

---

## 2. Lettertypes — wanneer wat

| Bestand | Familie | Gebruik |
|---------|---------|---------|
| `AnoxicSC-Medium.ttf` | Anoxic SC Medium | **Rijzend menu** — strakke spacing (`letter-spacing: -0.02em`), hoofdletters. **MENU-PER-SECTIE.md** |
| `Lumberjack.otf` | Lumberjack | Titels o.a. **“Miranda & the music boys”** |
| `Anoxic-Light.ttf` | Anoxic Light | **Sierletter** — subtiele verticale 3D; niet voor druk menu |
| `MiltonBold.ttf` | milton | **Glas-knop / display** — `.txtDisplay` |

`@font-face`: zie `glas-knop.css` (milton) en demopagina’s. Pad t.o.v. de HTML-pagina houden.

---

## 3. Tactiek: donkere glas-knop

1. **Transparant genoeg** — foto schemert door (radial donker → transparant).
2. **Donker genoeg** — Milton-letters blijven leesbaar **ongeacht** de achtergrondfoto.
3. Outline / inset wit; hover vergroot outline-offset.

**Scherpte:** twee lagen — gloed los van glyph:

| Laag | Rol |
|------|-----|
| `.txtDisplay__gloed` | `color: transparent` + soft orange/rood `text-shadow` |
| `.txtDisplay__vlak` | scherp `#fff6a9`, geen blur |

### Menubalk — glas-fonts

**Glas-nav:** **Lumberjack** in `glas-menu.css` (meer body voor doorzichtige glyphs). **Rijzen-nav:** Anoxic SC Medium. **Niet** Milton / knop-gloed.

**Kristalhelder (productie-menu):** preset **kristal-helder** gebruikt `catRender: "svg"` — statische `<text>`-lagen in de HTML (`cat-glyphs.js`), styling via `cat-svg.css` + `--lab-*`; SVG-filters in de pagina (geen runtime paint). **CSS-modus** (`catRender: "css"`) blijft lab-alternatief via hol `__vlak` + `__rand`/`__mist`.

**CAT fase 3 — SVG-modus** (lab: *SVG-stroke*): holle fill-strokes + zwevend `cat-svg-float`-filter; zelfde fase-tokens als CSS.

Drie lagen (CSS-modus) — **leeg vlak** (foto door het lichaam) + **rand/mist** = glas (hoofdletters); mil × `--xw`:

```html
<link rel="stylesheet" href="scripts/standaard.css" />
<link rel="stylesheet" href="scripts/glas-menu.css" />
<a href="#s1" class="rijz rijz--glas">
  <span class="menu-glas">
    <span class="menu-glas__mist" aria-hidden="true">Home</span>
    <span class="menu-glas__rand" aria-hidden="true">Home</span>
    <span class="menu-glas__vlak">Home</span>
  </span>
</a>
```

Demo: **`menu-nav-glas-demo.html`** · `examples.html` → **menubalk — glas-fonts**.

---

## 4. Markup

```html
<link rel="stylesheet" href="scripts/standaard.css" />
<link rel="stylesheet" href="scripts/glas-knop.css" />
<!-- … podium-shell … -->
<a href="…" class="btn btn-1">
  <span class="txtDisplay">
    <span class="txtDisplay__gloed" aria-hidden="true">Camporosas</span>
    <span class="txtDisplay__vlak">Camporosas</span>
  </span>
</a>
```

---

## 5. Controle

- [ ] `--xw` aanwezig (podium + `standaard.css`); knopmaten = mil × `--xw`.
- [ ] Geen `vw`-schaal en geen max-width mediaqueries die `.btn` herbouwen.
- [ ] Donker glas + Milton; leesbaar op lichte én donkere foto.
- [ ] Glow-laag gescheiden van scherp vlak.
- [ ] Fontrol klopt (menu / Miranda / sier / knop) — **§2** hierboven.

---

*WERKINSTRUCTIE §0, §2, §7; MENU-PER-SECTIE.md.*
