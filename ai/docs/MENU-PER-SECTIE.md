# Menu per sectie — sticky rijzen

**Doel:** elk schermvullend **sectie**-blok heeft een **eigen kopie** van het hoofdmenu. Het menu **plakt** bovenaan terwijl je in de sectie scrollt en **verdwijnt** wanneer de onderkant van de sectie de menubalk meeneemt. Pas wanneer de volgende sectie **vrijwel volledig** in beeld is, **rijst** het menu daar op uit de achtergrond (of **fadet** in bij omhoog scrollen).

**Referentie-demo:** `methodiek/menu-per-sectie-demo.html` (losse pagina, **geen podium** — sticky werkt met document-scroll).  
**Sjabloon:** `examples.html` → **menu per sectie** (`#menu-per-sectie`) — preview via iframe naar die demo.

**Geplande integratie:** `scripts/menubalk-sectie.js` + CSS in `standaard.css`. Tot die koppeling af is: gedrag en tokens uit de demo overnemen. Sticky faalt vaak in `.podium__vulling` door `overflow` — podium-integratie apart oplossen.

**Niet hetzelfde als** `menubalk--1` (§7.1): die zit in de **koprij** van het gridshell. Menu-per-sectie is voor **lange scroll** met meerdere secties.

---

## 1. HTML

### Sjabloon (één keer; JS clone’t per sectie)

```html
<template id="menu-sjabloon">
  <nav class="menubalk" aria-label="Hoofdmenu" inert>
    <div class="menubalk__binnen">
      <div class="menubalk__merk">
        <div class="menubalk__logo">
          <a href="#s1" class="rijz rijz--beeld" style="--i:0">
            <img src="…" alt="Logo" />
          </a>
        </div>
        <div class="menubalk__naam">
          <!-- tekst óf afbeelding; zelfde rijz-effect -->
          <a href="#s1" class="rijz rijz--tekst" style="--i:0">Bedrijfsnaam</a>
        </div>
      </div>
      <div class="menubalk__nav">
        <ul>
          <li><a href="#s1" class="rijz rijz--tekst" style="--i:0">Home</a></li>
          <!-- … -->
        </ul>
      </div>
    </div>
  </nav>
</template>
```

- Links → sectie-`id`. Per item: **`--i`** (stagger; demo vaak `0`).
- **`inert`** tot het menu opgerezen is.

### Layout menubalk

| Onderdeel | Regel |
|-----------|--------|
| **Hoogte** | Marge boven + **logohoogte**; onderkant logo = onderkant balk |
| **`menubalk__logo`** | `rijz--beeld`; bepaalt hoogte |
| **`menubalk__naam`** | Aparte div, **verticaal gecentreerd**; tekst (`rijz--tekst`) of beeld (`rijz--beeld`); rijst mee |
| **`menubalk__nav`** | Rechts, verticaal gecentreerd over de balkhoogte |
| **Plakken** | Hele `.menubalk`: `position: sticky; top: 0` binnen de sectie |

### Sectie

```html
<section class="sectie" id="s1" style="/* of tokens in CSS op #s1 */">
  <div class="inhoud">…</div>
</section>
```

| Vereiste | Waarom |
|----------|--------|
| `min-height: 100svh` | Sectie als “scherm” voor sticky |
| `position: relative` | Sticky blijft binnen de sectie |
| Rij-tokens op de sectie | Zie §2 |
| Geen overbodige padding-bottom | Onderrand = grens sticky-release |

JS: `sectie.prepend(sjabloon.content.cloneNode(true))` op elke `.sectie`.

---

## 2. Kleuren per podiumrij / sectie

Rij-tokens kleuren de **pagina** (sectie-achtergrond, inhoud). Het **menu** volgt die kleuren niet meer: het blijft leesbaar via een **vaste laag** achter de logobalk plus **schaduw** op tekst en logo (`cam.css`: `--menu-vlak`, `--menu-laag`, `--menu-schaduw`).

| Token | Rol |
|-------|-----|
| `--rij-bg` | Achtergrond van de sectie |
| `--rij-eind` | Optioneel, inhoud/CAT — niet meer de menukleur |
| `--rij-inhoud` | Lopende tekst |
| `--rij-titel` | Koppen |
| `--rij-beeld` | Optionele `background-image` |

---

## 3. CSS — rijzen in twee fasen

### Properties

```css
@property --d { syntax: '<number>'; inherits: true; initial-value: 0; }
@property --k { syntax: '<number>'; inherits: true; initial-value: 0; }
```

| Fase | Wat | Token |
|------|-----|--------|
| 1 | Menu rijst (diepte via `--d`); kleur is vast (`--menu-vlak`) | `--d` 0 → 1 |
| 2 | Laag + schaduw blijven gelijk op elke rij | — |

Tekst: `--menu-vlak` + donkere text-shadow. Beeld: drop-shadow. Achterlaag: `.logobalk::before`.

### Timing-tokens (`:root`)

| Token | Rol |
|-------|-----|
| `--stap` | Diepte per schaduwlaag |
| `--duur` | Rijstijd (`--d`) |
| `--duur-kleur` / `--duur-kleur-vertraging` | Overgang `--k` |
| `--duur-weg` | Wegzakken |
| `--duur-fade` | Fade bij omhoog scrollen |
| `--start` | Vertraging eerste rijzen (daarna JS → `0s`) |
| `--vertraging` | Stagger via `--i` |

### Toestandsklassen (op `.menubalk`)

| Klasse | Gedrag |
|--------|--------|
| *(geen)* | `--d` 0, `opacity: 0` |
| **`is-up`** | Rijzen; vaste kleur + schaduw |
| **`fade`** | Diepte/kleur meteen eind; alleen opacity-fade |
| **`direct`** | Geen transition (reset) |

Hover op `.is-up .rijz`: `--d: .6`. `prefers-reduced-motion: reduce`: geen animatie.

### Schaal

Demo: `clamp` / `rem`. Op een klantsite waar mogelijk `--fh` / `--xw` (§7). Geen layout-`transform` buiten dit decoratieve effect (§2 WERKINSTRUCTIE).

---

## 4. JavaScript — scrolllogica

**Demo:** `window`-scroll (zoals `menu-per-sectie-demo.html`).  
**Podium later:** listener op `.podium__vulling` (zie **PARALLAX.md**); sticky daar eerst valideren.

| Functie | Actie |
|---------|--------|
| **`zetOp(menu, direct)`** | `is-up`; `inert = false`; bij `direct` ook `fade` |
| **`zetNeer(menu)`** | Instant reset + `inert` |
| **`bezet(behalve)`** | Elders al een `is-up`? |

Twee rondes per `requestAnimationFrame`: opruimen → welk menu aan (98%-regel; omlaag = rijzen, omhoog = fade).

---

## 5. Relatie tot architectuur

| | `menubalk--1` | Menu per sectie |
|--|---------------|-----------------|
| Plaats | Kopcel gridshell | Bovenaan **elke** inhoudssectie |
| Scroll | Statisch in rij | Sticky per sectie |
| Motor | `initMenubalk` | demo-inline / gepland `initMenubalkSectie` |
| Hoogte | `--menubalk-h` | Uit logo + marge |

---

## 6. Controle

- [ ] Menu leesbaar op hero én lichte rij (laag + schaduw, geen rij-kleur).
- [ ] Logo + naam + nav-layout zoals §1; naam rijst mee.
- [ ] Max. één menu `is-up`; `inert` wanneer verborgen.
- [ ] Sticky zichtbaar binnen de sectie (demo zonder podium-overflow).
- [ ] `prefers-reduced-motion` gerespecteerd.

---

### Stap: alleen logobalk (zonder nav)

**Logo + bedrijfsnaam** als `.logobalk`: zelfde sticky en rijzen als §1, **zonder** menulinks.

| | Regel |
|--|--------|
| **Hoogte** | Marge boven + logo |
| **Sticky** | `position: sticky; top: 0` binnen de sectie / podiumrij |

Demo: **`menu-nav-onafhankelijk-demo.html`** · **logobalk — zonder menu**.

### Stap: alleen menubalk (zonder logo)

**Navigatielinks** als `.navbalk`: zelfde sticky en rijzen, **zonder** logo/naam.

| | Regel |
|--|--------|
| **Hoogte** | Menu-fonts (+ kleine marge boven), niet logohoogte |
| **Sticky** | `position: sticky; top: 0` binnen de sectie / podiumrij |
| **Layout** | Rechts uitgelijnd (`menubalk__nav`-equivalent) |

Demo: **`menu-nav-alleen-demo.html`** · **menubalk — zonder logo**.

### Gelaagd: logobalk onder + menubalk boven

Combineer de twee stappen: **siblings** in dezelfde sectie, **niet** genest.

| Laag | Klasse | z-index | Hoogte |
|------|--------|---------|--------|
| Onder | `.logobalk` | lager | logo + marge |
| Boven | `.navbalk` | hoger | menu-fonts |

| | Regel |
|--|--------|
| **Sticky** | Elk op de **sectie** / podiumrij, eigen boxhoogte |
| **Overlay** | `margin-top: calc(-0.5 * (var(--logobalk-h) + var(--navbalk-h)))` · nav `top` gecentreerd over logo |
| **Rijzen** | `is-up` op **beide** (zelfde scrolllogica) |

Demo: **`menu-nav-gelaagd-demo.html`** · **logobalk + menubalk gelaagd** (module **`scripts/cam.css`** + **`scripts/cam.js`**).

| Laag | Module | Rol |
|------|--------|-----|
| CAM | `cam.css`, `cam.js` | Sticky siblings, rijzen, sjabloon per sectie |
| CAT | `cat-config.*`, optioneel `cat.css` | Rij-tokens uit lab; glas-glyphs op nav |

`initCam(doc)` · gecombineerd: `initCamCat(doc)` in **`cat-config.js`**. Menu-labels uit **`podium-rows.json`** (`mountCamSjabloon`).

### CAM via examples.html (klantsite)

1. Site uit **backbone** (`index.php`: inject-markers, hero ná `@examples-inject-end`, `cam.css` al gelinkt).
2. **examples.html** → website → **logobalk + menubalk gelaagd** → modus **Toevoegen** → **Naar site**.
3. Markup: `#cam-sjabloon` + `#s1.sectie--hero-kop` in inject; hero blijft erbuiten (beeldvullend + menu overlay).
4. Extra podiumrijen (stapel, collectie) worden **`.sectie` (s2, s3, …)** — eigen menukopie, rijst uit de rij-achtergrond. Footer blijft een voetrij.
5. **Toevoegen** voegt CSS en `app.js`-inits samen (cam blijft).
6. **Drie slots** (examples, boven de hero): **Logo** (bestand uit `multimedia/menu/`), **Bedrijf** (tekst, beeldpad, of HTML), **Menu** (leeg = standaard; `HOME, INFO`; of HTML). HTML uit **fontart.html** (Code → HTML voor menubalk) of **Uit voorbeeld** (glas-knop / lettertypen / typografie). CAM veegt custom HTML niet weg (`data-slot="html"` / `data-menu-labels`). Bewaard in `menu-slots.json`.

Niet: `cp -a backbone` over een bestaande klantsite.

### CAM in een podium-project (veelvoorkomende fouten)

| Check | Waarom |
|-------|--------|
| Pagina via **HTTP** (`npm run serve` / `php -S`), geen `file://` | ES-modules + `fetch(podium-rows.json)` falen anders |
| `<template id="cam-sjabloon">` | Zonder sjabloon mount `cam.js` niets (console: *geen cam-sjabloon*) |
| Secties als `<section class="sectie" id="s1">` **in** `.podium__vulling` | Zonder `.sectie` geen koppel met CAM |
| `cam.css` + (glas) `cat.css` / `cat-config.*` | Alleen `cam.js` zonder CSS → geen sticky/rijzen |
| **Volgorde JS:** `await loadPodiumRows()` → `mountCamSjabloon()` → `initCamCat()` of `initCam()` | Lege `<ul>` of dubbele kopie anders |
| Scroll op **`.podium__vulling`** | `cam.js` luistert daarop als er `.sectie` in zit (niet op `window`) |

Werkende referentie: **`menu-nav-glas-demo.html`** (los document) of kopieer markup + imports naar je site in `methodiek/websites/…`.

Losse referenties: `menu-nav-onafhankelijk-demo.html` (alleen logo), `menu-nav-alleen-demo.html` (alleen nav).

### Menubalk — glas-variant

Nav-links glas: **CAT** (`cat.css` + `cat-config.*` + `.menu-glas`), zie **`menu-nav-glas-demo.html`** en **TYPOGRAFIE.md**. Legacy: `glas-menu.css`.

### Lettertype menu (rijzen-extrusie)

Voorkeur: **Anoxic SC Medium** (`fonts-proef/AnoxicSC-Medium.ttf`), hoofdletters, strakke spacing (`letter-spacing: ≈ -0.02em`). Glas-menu is een **alternatief** voor de nav-laag. Zie **TYPOGRAFIE.md**.

*Zie ook WERKINSTRUCTIE §0 (leeslijst), §7.1 (kaderrijen), §8 (menu), **TYPOGRAFIE.md**.*
