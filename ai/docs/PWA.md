# PWA — standaard op elke klantsite

**Doel:** site **installeerbaar** op telefoon/tablet (icoon op startscherm, eigen venster zonder browserchrome), snellere herlaad van de **speler** (CSS/JS), en `theme-color` in de mobiele UI.

**Status:** **standaardprocedure** op backbone-sites — naast letterbox-spiegel.

**Bestanden:** `manifest.webmanifest` + `sw.js` in **sitewortel** · `scripts/pwa.js` · `icons/icon-192.png`, `icons/icon-512.png`.

---

## 1. Verplicht bij nieuwe site (backbone)

1. Bij kopie `backbone` zitten manifest, `sw.js`, iconen en `pwa.js` al mee.
2. In `<head>` van elke podium-pagina (minimaal home):

```html
<link rel="manifest" href="manifest.webmanifest" />
<meta name="theme-color" content="#1e293b" />
<link rel="apple-touch-icon" href="icons/icon-192.png" />
```

3. In `scripts/app.js` (of pagina-specifieke start):

```js
import { initPwa } from "./pwa.js";
initPwa();
```

4. Pas per klant aan: `name`, `short_name`, `theme_color`, iconen, eventueel `start_url` (`index.php` of `index.html`).

**examples.html → Naar site** kopieert automatisch `manifest.webmanifest`, `sw.js`, `icons/*`, `scripts/pwa.js` en zet `initPwa()` in `app.js` plus manifest-links in `index.php` als die nog ontbreken (`examples-apply.php`).

Service worker werkt alleen op **https** of **localhost** (`php -S`). Op http zonder TLS: registratie wordt stil overgeslagen — de site blijft normaal bruikbaar.

---

## 2. Wat de worker wél en niet cached

| Wel | Niet als offline-bron |
|-----|------------------------|
| Navigatie-fallback (laatste shell) | PHP-catalogus, bestelling, sqlite |
| `scripts/*` (speler) | Dynamische API-responses |
| `manifest.webmanifest` | Grote media (reels, hero) — bewust niet in v1 |

**Speler/partituur (§1.1):** prijzen, voorraad en rechten blijven op de server; de worker vervangt geen partituur.

Bij deploy: verhoog `CACHE` in `sw.js` (bv. `pwa-shell-v2`) als je breaking wijzigingen in precache wilt forceren.

---

## 3. Extra podium-pagina’s

`webshop.html`, `galerij.html`, …: dezelfde `<head>`-regels (manifest + theme-color). Eén `sw.js` op scope `./` dekt de hele map.

`start_url` blijft meestal de home; die pagina is het “app”-startpunt in het OS.

---

## 4. Test

1. `cd websites/<naam> && php -S localhost:8080`
2. DevTools → Application → Manifest + Service workers
3. Mobiel of “Install app” in Chrome/Edge
4. Offline: navigatie kan naar gecachte shell; winkel/galerij-inhoud nog steeds netwerk (verwacht)

---

## 5. Niet doen

- PHP-responses of sqlite als “offline catalogus” in de worker stoppen
- `scope` smaller dan de sitewortel zonder reden
- Service worker op development-only http-host (werkt niet; geen fout voor bezoeker)

*Zie ook WERKINSTRUCTIE §8, `features.json` (`platform-pwa`), `modules.md`.*