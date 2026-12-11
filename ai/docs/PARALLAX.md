# Parallax — podium-achtergrond

**Doel:** echte parallax: de **achtergrondlaag** beweegt op scroll **langzamer** dan de podiuminhoud in `.podium__vulling`. Alleen het podium; geen gallery, geen webshop.

**Module:** `scripts/parallax.js` · styling: `scripts/standaard.css` (`.podium--parallax`).

---

## 1. Activeren

Op de buitenste `.podium`:

```html
<div class="podium podium--parallax" data-parallax-beeld="multimedia/hero1.jpg">
  …
  <div class="podium__vulling">
    <!-- inhoud -->
  </div>
</div>
```

Start:

```html
<script type="module">
  import { initParallax } from "./scripts/parallax.js";
  initParallax();
</script>
```

| Attribuut / token | Betekenis |
|-------------------|-----------|
| `data-parallax-beeld` | Afbeelding, pad **t.o.v. de HTML-pagina** (zoals reels-hero) |
| `--parallax-snelheid` op `.podium--parallax` | Fractie 0–1; default `0.42` — hoger = meer verschuiving |
| `--parallax-veil` | Overlay op de bg (leesbaarheid) |

`prefers-reduced-motion: reduce`: geen `transform`, vaste achtergrond.

---

## 2. Scroll

- Scroll zit op **`.podium__vulling`** (niet `window`).
- Met `.podium--parallax` scrollt de vulling in **landscape en portrait** als de inhoud hoger is dan de stage.
- JS luistert naar `scrollTop` van die vulling en zet alleen `transform` op `.podium__parallax-bg` (decoratie, §2 WERKINSTRUCTIE).

---

## 3. Inhoud over de laag

Directe kinderen van `.podium__vulling` (behalve de bg-laag) krijgen `position: relative; z-index: 1`. Gebruik semi-transparante rijen (glas) als je het beeld wilt laten doorschijnen — zie sjabloon `podium-parallax` op `examples.html`.

---

## 4. Voorbeeld

`examples.html` → sjabloon **Podium parallax** (`#podium-parallax`). `examples.js` zet `podium--parallax` en roept `initParallax()` aan.

Register: `modules.md`.