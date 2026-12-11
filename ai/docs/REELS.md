# Headsection + reels — technische beschrijving

**Doel:** referentiepatroon voor een landingsrij met **hero-achtergrond op de hele stapelrij**, een **reel-kolom** (video’s) en een **tweede kolom** (gallery of vlak). Live sjabloon: `examples.html` → `#headsection-reels`.

**Geen npm, geen build.** ES-module `scripts/reel.js` voor rotatie. Styling in `scripts/standaard.css`.

---

## 1. Wat is het (in één zin)?

Twee podium-onderdelen op elkaar:

| Onderdeel | Notatie | In de demo |
|-----------|---------|------------|
| **Headsection** | rij `geen` | `.headsection` (nu leeg; later kop/tekst) |
| **Reels-rij** | `stapel(288, 12, 700)` in wrapper `.reels` | Stapel + hero + reel links + rechter kolom |

De **webshop** is hier **niet** aanwezig; dit is een **intern + multimedia**-patroon, los van `gallery.js` / kassa.

---

## 2. HTML-skelet (productie of kopie uit sjabloon)

```html
<div class="headsection">
  <!-- optioneel: menubalk, titel, vlak — zelfde §7-schaal, geen kolom -->
</div>
<div class="reels">
  <div
    class="gridshell gridshell--g01 gridshell--reels"
    style="
      --g01-kol-menu-w: 288;
      --g01-kol-gal-w: 700;
      background-image: url('multimedia/hero1.jpg');
    "
  >
    <aside class="cel kolom kolom--menu reel-kolom">
      <div class="reel">
        <div class="reel__vlak">
          <video
            class="reel__video"
            data-reel-rotatie
            playsinline
            muted
            autoplay
            controls
            aria-label="Reel"
          ></video>
        </div>
      </div>
    </aside>
    <div class="cel kolom kolom--gallery">
      <!-- galerij, vlak, collectie — opdrachtafhankelijk -->
    </div>
  </div>
</div>
```

Start op pagina’s met reel:

```html
<script type="module" src="scripts/reel.js"></script>
<!-- of een app-module die initReelRotatie(document) aanroept -->
```

Op **`examples.html`** roept `examples.js` na elk sjabloonwissel `initReelRotatie(#voorbeeld-inhoud)` aan.

---

## 3. Hero-achtergrond — alleen op de **rij**, niet op kolommen

| Wel | Niet |
|-----|------|
| `background-image` op **`.reels .gridshell--g01`** (de stapel-rij) | Achtergrond per `.cel.kolom` |
| `background-size: cover`, `background-position: center` in CSS | `--reels-hero: url(...)` in een custom property die **alleen** in `standaard.css` via `var()` wordt gebruikt |

**Waarom geen `--reels-hero` + `var()` in CSS?**  
Een `url()` in een custom property die in het **stylesheet** wordt uitgelezen, wordt t.o.v. **`scripts/standaard.css`** opgelost (`scripts/multimedia/...` → 404). Gebruik daarom **inline** op het gridshell:

`background-image: url('multimedia/hero1.jpg');`

Pad is **t.o.v. de HTML-pagina** (bv. `methodiek/examples.html` → `methodiek/multimedia/hero1.jpg`).

CSS-fallback (zonder inline image): `url(../multimedia/hero1.jpg)` in `standaard.css` (t.o.v. `scripts/`).

Kolommen: **transparant** (`.reels .gridshell--g01 > .cel.kolom { background-color: transparent }`), zodat de hero door beide cellen loopt. Rand van `.cel` blijft zichtbaar tenzij opdracht anders.

---

## 4. Reel-video (linker kolom in landscape)

| Regel | Implementatie |
|-------|----------------|
| Hoogte | **88%** van de **rijhoogte** (`--reel-h-deel: 0.88` op `.reel`) |
| Breedte | **auto** (beeldverhouding video), `max-width: 100%` |
| Letterbox | **Geen** zwarte balken in het element: `background: transparent`, geen geforceerde breedte |
| Centrering | `.reel-kolom` + `.reel` als flex, gecentreerd |
| Markup | Video in `.reel__vlak` (kader = exact beeldvlak voor fade) |

---

## 5. Rotatie tussen video’s (`reel.js`)

| Onderdeel | Pad / gedrag |
|-----------|----------------|
| Bestanden | `multimedia/reels/*.mp4` |
| Lijst | `multimedia/reels/manifest.json` → `{ "bestanden": ["a.mp4", "b.mp4", ...] }` |
| Volgorde | Arrayvolgorde in manifest; browser leest **geen** mappen zelf uit |
| Wissel | Na `ended` → volgende; na laatste → opnieuw vanaf eerste |
| Eén bestand | `loop` op video |
| Fade | Donker overlay op `.reel__vlak` (`--reel-fade-kleur: rgba(51, 51, 51, 0.33)`, `--reel-fade-ms: 280`); **niet** over hele kolom |
| Video-`src` | Zet `reel.js` via `import.meta.url` → `multimedia/reels/` |

Nieuwe reel: bestand in map + naam in `manifest.json`.

---

## 6. Portrait vs landscape (stapel §7.2)

| Orientatie | Kolommen | Volgorde |
|------------|----------|----------|
| **Landscape** | Links **288** mil (reel), rechts **700** mil | DOM-volgorde |
| **Portrait** | Eén kolom, **twee rijen** met eigen KB-hoogte | **Rechter cel (`kolom--gallery`) rij 1**, **reel-kolom rij 2** |

Belangrijk: niet alleen inhoud omdraaien — de **hele `.cel.kolom`** (kader + inhoud) staat in de grid-rij, met `align-self: stretch` en `min-height` volgens KB (override op globale portrait-regel `height: auto` op `.cel.kolom`).

Klassen: wrapper `.reels`, optioneel modifier `gridshell--reels` op het gridshell.

---

## 7. Bestanden

| Bestand | Rol |
|---------|-----|
| `scripts/reel.js` | `initReelRotatie(root)` |
| `scripts/examples.js` | Sjabloon `headsection-reels` in `SJABLONEN` |
| `scripts/standaard.css` | `.reels`, `.reel`, `.reel__vlak`, portrait-regels |
| `multimedia/hero1.jpg` | Demo-hero (vervangbaar per site) |
| `multimedia/reels/` | Video’s + `manifest.json` |
| `examples.html` | Keuzelijst + live preview + Code-modal |

Register: **`modules.md`**.

---

## 8. Checklist voor een AI

- [ ] Hero: **inline** `background-image` op gridshell, pad t.o.v. pagina.
- [ ] Geen witte kolomvlakken; hero is **rij-niveau**.
- [ ] Reel: `data-reel-rotatie`, `initReelRotatie` na injectie in DOM.
- [ ] Manifest bijgewerkt bij nieuwe mp4’s.
- [ ] Portrait: gallery-cel **boven** reel-cel; beide volle celhoogte.
- [ ] Geen tweede schaal, geen `vw`/`%` layout op grid-kinderen (§2 WERKINSTRUCTIE).
- [ ] `standaard.css?v=` verhogen bij CSS-wijziging.

---

*Reels-doc · bij WERKINSTRUCTIE v1.6 · stand `methodiek/` 26 nov 2026.*