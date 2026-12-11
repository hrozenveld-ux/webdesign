# Spiegel — letterbox standaard

**Doel:** zichtbare letterbox-randen (links/rechts of boven/onder) tonen een **uitfadende spiegel** van de dichtstbijzijnde stage-rand. Zo hoef je **geen aparte letterbox-achtergrondkleur** per site te zoeken die bij de inhoud past.

**Status:** **standaardprocedure** op elk podium — niet optioneel (anders dan parallax).

**Module:** `scripts/spiegel.js` · styling: `scripts/standaard.css` (`.podium__spiegel*`, tokens `--spiegel-dekking`, `--spiegel-zicht`).

---

## 1. Verplicht op elke podium-pagina

1. HTML-skelet met **lege letterbox-divs** (zie WERKINSTRUCTIE §7) — niet weglaten.
2. `standaard.css` laden.
3. Bij start van de pagina: `initSpiegel()` (home, winkel, examples, …).

```js
import { initSpiegel } from "./scripts/spiegel.js";
initSpiegel();
```

Na zware DOM-wissels in `.podium__vulling` (sjablonen): `refreshSpiegel()`.

`prefers-reduced-motion: reduce`: geen spiegel-frames; vlakke `--letterbox`.

---

## 2. Gedrag

| Situatie | Effect |
|----------|--------|
| Stage vult het scherm | Geen letterbox → geen spiegel-DOM |
| Ruimte links/rechts of boven/onder | Gespiegelde rand + mask-fade naar `--letterbox` |
| Scroll in `.podium__vulling` | Kopieën synchroon (`scrollTop` / `scrollLeft`) |
| Inhoud wijzigt (childList) | Herbouw na debounce |

Letterbox-cellen: `aria-hidden` + `inert`, `pointer-events: none`.

---

## 3. Tokens

| Token | Default | Betekenis |
|-------|---------|-----------|
| `--letterbox` | `#1e293b` | Kleur onder/naast de fade (fallback) |
| `--spiegel-dekking` | `0.6` | Opacity van de spiegel-frame |
| `--spiegel-zicht` | gezet door JS (px) | Mask-lengte = letterbox-diepte |

Niet per pagina een “passende” letterbox-kleur zoeken om de inhoud te matchen — de spiegel doet dat.

---

## 4. Niet doen

- Letterbox-divs uit het skelet halen.
- Eigen solid fill op de letterbox zetten “omdat het er leeg uitziet” zonder spiegel.
- Spiegel uitzetten behalve bij bewuste uitzondering + `prefers-reduced-motion`.
- Interactieve hooks (`data-gallery`, …) in de kopie verwachten — die worden gestript.

---

## 5. Test

Breed of afwijkend viewport (bijv. 2400×900): donkere randen + zichtbare fade-spiegel.  
Console: `document.querySelectorAll('.podium__spiegel-kopie').length` — `0` = geen letterbox; `2` of `4` = actief.

*Zie ook WERKINSTRUCTIE §7 (skelet) en `modules.md`.*
