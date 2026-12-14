# Onderzoek tekst-/data-role-systeem (backbone · camporosas · i18n · illustrator)

*11 december 2026 · alleen gelezen, geen code gewijzigd*

**Legenda:** **[F]** = feit (in code gezien of getest) · **[A]** = aanname of inschatting

---

## 1. Hoe het nu werkt (dataflow)

Er zijn vier spelers. Drie daarvan **schrijven** naar dezelfde `websites/<site>/index.php`:

| # | Wie | Sleutel | Techniek | Schrijft naar |
|---|-----|---------|----------|---------------|
| A | Jij, met de hand | `id` + `data-role` | editor | index.php |
| B | i18n-sheet (`i18n/home.<taal>.html` → `scripts/i18n-text.js` → `scripts/i18n-export.php`) | **id** | regex | `home.<taal>.json`, `text.<taal>.json`, index.php |
| C | Illustrator (`illustrator-font-role-actions.js` → `examples-apply.php`, `applyMode: font-role-patch`) | **data-role** | DOMDocument (hele pagina opnieuw opgebouwd) | index.php (+ cat-text.css, cat-svg.*, `<style>@font-face`, `#cat-svg-defs`) |
| D | Runtime op de site (`app.js` → `i18n-apply.js`) | id | DOM | alleen in de browser: leest `i18n/text.<taal>.json` |

**Stroom B (sheet):** bij het *openen* haalt de sheet `../index.php` op, verzamelt elementen met `id` of `data-tekst-for` die beginnen met `MN-`, `PR<n>-` of `FT-`, en **schrijft meteen** `home.<taal>.json` en `text.<taal>.json` weg. De knop *Exporteer* doet hetzelfde en patcht daarnaast de tekst per id terug in index.php.

**Stroom C (illustrator):** je kiest een data-role. De tekst wordt gevuld vanuit het *eerste* element met die rol, en het voorbeeld wordt in een shadow-DOM opgemaakt. *SVG-overzet* stuurt de markup van het voorbeeld, een inline style en `@font-face` naar PHP. PHP vervangt dan de inhoud, de class en de style van **alle** elementen met die data-role op de hele site.

**Kernprobleem [F]:** `id` is bedoeld voor inhoud en `data-role` voor stijl, maar de illustrator gebruikt `data-role` óók als adres om inhoud te schrijven. Daarnaast zijn er drie bronnen van waarheid (index.php, `home.<taal>.json`, `text.<taal>.json`), terwijl er maar één index.php is voor alle talen.

---

## 2. Bevindingen

### Kritiek: dataverlies of een site die plat gaat

**K1. Een niet-Nederlandse sheet openen vernietigt de vertalingen [F].**
`i18n-text.js:343-363` (`laadBlad`) roept bij elke paginaload `overschrijfJson(map)` aan met tekst uit index.php, en die tekst is Nederlands. Wie `home.en.html` opent, overschrijft dus `home.en.json` en `text.en.json` met Nederlandse tekst. Er wordt geen backup gemaakt en er komt geen vraag vooraf. (Nu zijn de twee EN-bestanden al niet meer gelijk: in `home.en.json` ontbreekt `PR1-tagline`.)

**K2. Exporteren vanuit de EN-sheet schrijft Engels in index.php [F].**
De export gebruikt `patch: true` (`i18n-text.js:388`, `i18n-export.php:264-275`), en index.php is één bestand voor alle talen. Daarna is het Nederlands uit de markup verdwenen. Bij de volgende keer openen van de NL-sheet wordt `home.nl.json` dus ook Engels (zie K1).

**K3. `text.<taal>.json` wordt per module volledig vervangen [F].**
Zie `i18n-export.php:169-171`, terwijl de kopregel (r.5) "merge" belooft. De runtime leest alleen `text.<taal>.json` (`i18n-apply.js:121`). Exporteer je de galerij-sheet, dan verdwijnen de home-teksten van de live site.

> **Ontwerpbedoeling (bevestigd door Hendrik, 11-12):** opmaak per data-role die site-breed geldt, is de bedoeling. Id's zijn er voor de vindbaarheid en de inhoud. `txt` is de standaardrol, en nieuwe rollen ontstaan door ze in index.php toe te kennen. Alleen de `.nl.`-bestanden worden bewerkt; andere talen blijven ongemoeid tot de site af is. Het probleem bij K4 is dus **niet** dat de opmaak site-breed wordt toegepast, maar dat ook de **tekst** van één element in alle elementen met die rol terechtkomt.

**K4. De illustrator-overzet kopieert naast de opmaak ook de tekst naar elk element met die rol [F].**
`illustrator-font-role-actions.js:158` stuurt bewust `onderdeel: null` mee. `examples-apply.php:507-553` vervangt de inhoud van **elk** element met die rol. In camporosas hebben vier elementen `data-role="ptxt"` (PR1-tagline, PR1-links-1, PR1-rechts-1, PR2-boven). Die krijgen allemaal dezelfde tekst, namelijk die van het eerste element (`illustrator-font-role-select.js:89-91`). Ook gaat dit verloren:
- de bestaande `class` wordt overschreven (`:527`), dus klassen als `rijz rijz--tekst` verdwijnen;
- de bestaande `style` wordt vervangen of verwijderd (`:529-533`), dus bijvoorbeeld `--i: 0` verdwijnt.

**K5. DOMDocument stapelt `<?xml encoding="utf-8" ?>` op en kan de site laten crashen [F, getest].**
`examples-apply.php:487` zet de PI voor de pagina. De opruim-regex op `:567` kijkt alleen naar het begin van het bestand, maar `saveHTML()` zet de doctype vóór de PI. Daardoor komt er bij elke overzet één bij. **In `camporosas/index.php` regel 2 staan er nu 17.**
`php -d short_open_tag=1 -l index.php` geeft *Parse error op regel 2*. In php.ini staat `short_open_tag` standaard uit, maar PHP's eigen standaardwaarde is aan, en sommige hosts zetten het aan **[A]**.
Bijwerkingen die ik ook getest heb:
- `viewBox` wordt `viewbox` en `feGaussianBlur` wordt `fegaussianblur` (zie index.php:29). Browsers corrigeren dit in HTML-modus, maar in losse SVG/XML-bestanden of tools gaat het mis.
- Een teken als `é` wordt `&eacute;`.

**K6. Beveiliging: schrijf-endpoints zijn aan te roepen vanaf andere websites en vanaf het LAN [F/A].**
- De "alleen lokaal"-check accepteert naast 127.0.0.1 óók **alle privé- en gereserveerde IP's** (`i18n-export.php:23-29`; hetzelfde in `examples-apply.php`, `illustrator-sites.php` en `illustrator-site-css.php`). Iedereen in je (wifi-)netwerk kan dus schrijven.
- Er is geen CSRF-bescherming, en `php://input` wordt gelezen ongeacht het Content-Type. Een kwaadaardige site kan een `text/plain`-POST naar `http://localhost:8080/…` sturen. Dat is een *simple request*, dus zonder preflight. Zo kan er willekeurige HTML/JS in index.php komen, want de `innerHtml` van de illustrator wordt ongefilterd ingevoegd. Recente Chrome-versies vragen toestemming voor toegang tot het lokale netwerk ([Chrome: Local Network Access](https://developer.chrome.com/blog/local-network-access)). Of andere browsers dat ook doen, is niet zeker **[A]**.
- Volgens `backbone/LEESMIJ.txt` is elke sitemap een "zelfstandige webroot". Daardoor gaan `scripts/i18n-export.php` en `i18n/*.html` **mee online**. Achter een reverse proxy of container is `REMOTE_ADDR` vaak 127.0.0.1 of een privé-adres, en dan kan iedereen op internet index.php herschrijven **[A, hangt af van je hosting]**.

### Hoog

**H1. De sheet leest SVG/glyph-markup als tekst maal 5 tot 10 [F].**
`slotTekstUitElement` (`i18n-text.js:67`) gebruikt `textContent`. Glyph- en SVG-lagen herhalen de tekst per laag (`cat-glyphs.js:16-20`, `cat-svg.js:344-354`). Na een SVG-overzet levert het openen van de sheet dus "TekstTekstTekst…" op in de JSON, en de runtime zet dat zo op de site.

**H2. De regex-patch van de i18n-export sloopt SVG-markup [F].**
`i18n-export.php:235-239` vervangt de complete inhoud door platte tekst. Bovendien stopt de niet-greedy `.*?</\2>` bij de eerste afsluitende tag met dezelfde naam. Bij geneste `<span>`'s, en dat is precies wat glyph-markup is, ontstaat daardoor kapotte HTML.

**H3. Runtime-i18n op een effect-tekst laat spookteksten achter [F].**
`i18n-apply.js:80-81` werkt alleen de **eerste** spiegellaag bij (`querySelector` in plaats van `querySelectorAll`). De lagen mist, shimmer en glint houden de oude taal.
Daarnaast breekt SVG-`<text>` niet af: een tekst van meerdere regels (PR1-links-1 heeft er 4) wordt één regel. De vaste `viewBox` 1000×72 van crystal snijdt langere vertalingen af.

**H4. Een `$` in de tekst verdwijnt [F, getest].**
De replacement-strings van `preg_replace` worden niet ge-escaped: `patch_between` (`examples-apply.php:254-261`, wordt ook gebruikt voor app.js), `:1323`, `:1325`, `:1498`, en `i18n-export.php:222/224/259`, en de injectie zelf (`examples-apply.php:2178`). Een tekst als "vanaf $10" wordt "vanaf ". In JavaScript-blokken komt `$` veel voor.

**H5. Er bestaan uiteenlopende kopieën van de scripts [F].**
Root `scripts/` en `illustrator/scripts/` verschillen in **26 bestanden**, onder meer `i18n-text.js`, `i18n-export.php`, `text-roles.js`, `cat-svg.js` en `examples-apply.php`.
- Het sync-script haalt de backbone uit root `scripts/`.
- De illustrator kopieert `cat-svg.*` uit `illustrator/scripts/` naar de site en `cat-text.css` uit `backbone/`.
- `illustrator/scripts/i18n-*` is een oude versie die nergens meer gebruikt wordt (die schreef alleen `text.*.json`).

Welke versie uiteindelijk op de site staat, hangt af van de route die je toevallig gebruikt.

**H6. De backbone is niet blanco [F].**
`backbone/index.php` bevat inhoud van Campo Rosas. `backbone/i18n/home.nl.json` en `text.nl.json` bevatten MN-id's van camporosas die in de backbone-markup niet voorkomen. Een nieuwe site begint dus met teksten van een andere klant.

### Middel

**M1. Hoofdletters in data-role [F].** `backbone/index.php:44` heeft `data-role="Bedrijfsnaam"`. De sheet zet rollen om naar kleine letters (`i18n-text.js:15`) en schrijft ze bij export zo terug. CSS-selectors op `data-*` zijn hoofdlettergevoelig, dus de opmaak valt stil weg. De illustrator vergelijkt juist zonder op hoofdletters te letten (`examples-apply.php:500`). Dat is inconsistent.

**M2. Niet-herkende id's [F].** `ID_RE` (`i18n-text.js:21`) kent alleen `MN-`, `PR<n>-` en `FT-`. `hero-kop` en `menu-contact` in de backbone hebben wel een data-role, maar zijn onzichtbaar in de sheet en dus niet te vertalen. De backbone-footer heeft geen `FT-`-id's.

**M3. Te veel inline style, en de schaaltechniek gaat kapot [F].** Elk overgezet element krijgt ongeveer 880 tekens inline style. Daarin worden `--xw`, `--yh` en `--fh` lokaal opnieuw gedefinieerd, staan declaraties dubbel (font-family twee keer) en staat er `font-size: 21.12px` ná `calc(var(--xw) * 11)`. Dat komt uit de px-fallback in `illustrator-font-role-preview.js:250-252`. Zo'n vaste px-waarde doorbreekt jouw schaalbare techniek. `buildFontRoleExportCss` (één CSS-regel per data-role) bestaat al, maar wordt bij de overzet niet gebruikt.

**M4. `@font-face`-blokken stapelen zich op in `<head>` [F].** Zie `examples-apply.php:574-582`. Ze worden alleen ontdubbeld op family-naam en nooit bijgewerkt of opgeruimd. Er staan er nu drie in camporosas.

**M5. Geen backups en geen atomaire writes [F].** index.php wordt zonder backup overschreven, en op `examples-apply.php:1977` zonder `LOCK_EX`. De i18n-export schrijft twee of drie bestanden los van elkaar, en het resultaat van `text.json` wordt genegeerd (`:171`).

**M6. Succes wordt als fout gemeld [F].** `i18n-text.js:392-394`: als er niets gepatcht is, gooit de code een fout, terwijl de JSON wél is geschreven.

**M7. Verouderde paden [F].** Meldingen verwijzen nog naar `methodiek/`. De kopie van `sync-cam-van-methodiek.sh` in camporosas zoekt naar `websites/scripts` en faalt daardoor.

**M8. Runtime-i18n [F/A].** Bezoekers zien eerst Nederlands en daarna springt de tekst om (FOUC). Engels heeft geen eigen URL of `hreflang`, dus zoekmachines indexeren het niet. De taalsleutel deelt `methodiek.speech.lang` met de spraakmodule.

**M9. [A]** In de JSON staat PR1-tagline in HOOFDLETTERS, terwijl de backbone hoofd- en kleine letters gebruikt. Mogelijk is dat via een preview met `text-transform: uppercase` in de tekst terechtgekomen. Dit is niet bewezen.

### Buiten de techniek

- **Licenties [F/A]:** in `multimedia/fonts` staan Calibri (Microsoft, eigendomsrechtelijk, 2×1,6 MB) en meerdere fonts met "PersonalUse" of "Demo" in de naam. Op een commerciële klantensite is dat een juridisch risico voor jóu als bouwer.
- **Toegankelijkheid [A]:** bij crystal staat de hele `<svg>` op `aria-hidden`. Als er daarnaast geen leesbare tekst-node staat, hoort een screenreader niets. Dit moet nog gecontroleerd worden.
- **Ecologie en prestaties:** inline-style-bloat, tekst die per laag 5 tot 10 keer herhaald wordt, en fonts van 1,6 MB zorgen voor onnodig veel bytes bij elk bezoek.

### Niet (diep) onderzocht

Het sjabloon- en inject-pad (`examples-apply.php`, 2357 regels) heb ik alleen op schrijfpatronen gecontroleerd. `convert/` en `dist/` heb ik overgeslagen.

---

## 3. Grondoorzaak in één zin

Drie tools schrijven met **verschillende sleutels** (id of data-role) en **verschillende parsers** (regex of DOMDocument) naar **één** index.php, terwijl er geen enkele bron van waarheid is en index.php tegelijk sjabloon, inhoud én taal is.

---

## 4. Richting: een betere architectuur (gouden regel 2)

1. **Strikte scheiding.**
   - *Structuur* = index.php, met alleen id's, data-roles en eventueel `data-effect`.
   - *Inhoud* = `i18n/<taal>.json`, per id. Dit is de enige bron van waarheid per taal.
   - *Stijl* = een gegenereerd `scripts/roles.css` met één regel per data-role, in `--xw`-eenheden.

   De illustrator schrijft dan nooit meer tekst in de markup.
2. **Laat index.php echt PHP zijn.** Server-side `<?= t('PR1-tagline') ?>` met NL als fallback. Dat geeft geen FOUC, een eigen URL per taal (`/en/` of `?lang=en`) met `hreflang`, en er is geen regex-patching van de markup meer nodig.
3. **Effecten als runtime-decorator.** In plaats van SVG-lagen in de markup te bakken, krijgt het element `data-effect="kristal"`. `cat-svg.js` bouwt de lagen dan bij het laden uit de actuele tekst. Vertaling en effect staan los van elkaar, elke taal krijgt automatisch het effect, en er blijft één toegankelijke tekst-node over met de lagen op `aria-hidden`. Dit lost K4, H1, H2 en H3 tegelijk op.
4. **Dev-tools buiten de webroot.** Alle schrijvende endpoints komen in één `tools/`-map, en een deploy-stap sluit `i18n/*.html` en `*-export.php` uit.
5. **Beveiliging.**
   - Bind `php -S` aan 127.0.0.1.
   - Gebruik een willekeurig token per sessie (in een bestand, verstuurd als header `X-Dev-Token`).
   - Controleer de `Origin`- en `Host`-headers en eis `Content-Type: application/json`.

   Dat sluit CSRF en DNS-rebinding uit.
6. **Eén bron voor de scripts.** Kopieën worden alleen nog via een build- of sync-stap gemaakt, met een hash-controle die afwijkingen meldt.
7. **Een vangnet.** Maak vóór elke write een backup in `.historie/index.<tijd>.php` (laatste N bewaren) en schrijf atomair (temp-bestand en dan `rename`).

---

## 5. Plan van aanpak (op prioriteit)

**Fase 0: schade stoppen (klein, ongeveer één sessie)**
1. Laat de sheet bij het openen niet meer automatisch overschrijven: alleen nog als de JSON ontbreekt, en nooit voor een andere taal dan de brontaal. Een export van een niet-brontaal patcht index.php niet. (K1, K2)
2. Ruim de opgestapelde PI's op en voorkom nieuwe. Maak camporosas/index.php regel 2 schoon. (K5)
3. Backup en atomaire writes in beide schrijvers. (M5)
4. Escape de replacements, of gebruik `preg_replace_callback`. (H4)
5. Voorlopige beveiliging: geen privé-IP's meer toelaten, een token en een Origin-check. Dev-bestanden uit de deploy. (K6)

**Fase 1: consistentie**
6. `text.<taal>.json` wordt een merge van alle modules (of de runtime laadt per module). (K3)
7. Lees alleen de hoofdlaag als tekst (`.fontlab-glyph__vlak` of de eerste `<text>`). Zet in `i18n-apply` álle lagen. (H1, H3)
8. De illustrator-overzet blijft per rol en site-breed, maar zet alleen de opmaak. De eigen tekst van elk element (per id) blijft staan. Bestaande class en style worden samengevoegd in plaats van overschreven. (K4)
9. Normaliseer de schrijfwijze van data-roles op één plek, `text-roles.js`. Breid `ID_RE` uit of maak het configureerbaar. (M1, M2)

**Fase 2: opruimen**
10. Eén scripts-bron met een sync en hash-controle. Verwijder de dode illustrator-i18n-kopie. (H5)
11. Maak de backbone echt blanco. (H6)
12. Stijl-overzet naar `roles.css` met `--xw`-eenheden in plaats van inline px. (M3, M4)

**Fase 3: architectuur (sectie 4)**
13. Server-side i18n, URL's per taal, en de effect-decorator.

**Testen (vanaf fase 0):**
- PHP-CLI-tests met fixtures voor de patch-functies (golden files).
- Een round-trip-test: sheet laden, exporteren en opnieuw laden moet identiek zijn.
- Een test die controleert of `php -l` met `short_open_tag=1` slaagt.

---

## 6. Ontwerpbesluiten (overleg met Hendrik, 11-12)

1. **Rollen en id's.** Een data-role is gedeelde basisopmaak die site-breed geldt (dat is bewust zo). Een tekst-id is de inhoud en maakt die vindbaar. `txt` is de standaardrol. Nieuwe rollen ontstaan door ze in index.php toe te kennen, en de illustrator biedt ze dan aan.
2. **Taal.** Alleen de `.nl.`-bestanden worden bewerkt. Andere talen worden nooit door een tool aangeraakt.
3. **SVG-overzet.** De opmaak is gedeeld, maar elk element houdt de tekst van zijn eigen tekst-id. Hoe dit technisch wordt opgelost is nog open (per id renderen of een runtime-decorator).
4. **`scripts/dataroles.css`.** Eén blok per rol, `[data-role="x"] { … }`, alleen in `var(--xw)`/`var(--fh)`-eenheden, inclusief `@font-face`. Hiermee verdwijnt de inline style uit index.php. Het bestand wordt ná standaard.css en cat-text.css geladen. Wil één element afwijken, dan krijgt het een eigen `#id`-regel.
5. **Handmatig blijven bewerken.** Het bestand is gedeeld tussen Hendrik en de illustrator:
   - de illustrator leest het bestaande blok in als startwaarden;
   - een vingerafdruk in de marker (`/* @role ptxt #hash */`) laat zien of iemand het blok met de hand heeft aangepast; dan kies je samenvoegen, overschrijven of annuleren;
   - vóór elke write wordt een backup gemaakt.

   Teksten en data-roles in index.php raakt de illustrator niet aan.
6. **Injectie.** Er komt één invoegpunt `<!-- @inject-hier -->` dat na een injectie direct **boven** het geïnjecteerde blok staat en dat je met de hand kunt verplaatsen. Het oude marker-paar wordt nog herkend. "Vervang blok" (`replace`) vervalt. Gevolgen:
   - de CAM-logica (`examples-apply.php:2150-2186`) heeft een eigen anker nodig;
   - sectienummering kijkt over de hele pagina.

---

## 7. Status fase 0 (uitgevoerd op 11-12, getest)

- K1 en K2: een niet-nl-sheet schrijft niets bij het openen; exporteren schrijft alleen de eigen JSON en raakt index.php nooit aan (afgedwongen in de server). De nl-sheet werkt de JSON alleen bij als die afwijkt van index.php.
- K3: `text.<taal>.json` is nu de samenvoeging van alle module-bestanden (vervroegd uit fase 1).
- H1 (vervroegd): de sheet leest bij glyph/SVG-markup alleen de hoofdlaag.
- K5: de PI's worden overal verwijderd, ook vóór het parsen. De 17 regels in camporosas/index.php zijn weg (backup in `.historie/`).
- K6: `dev-veilig.php` (`dev_guard`) zit nu in alle schrijvende en lezende endpoints. Een LAN-apparaat mag alleen via `DEV_EXTRA_HOSTS`/`DEV_EXTRA_CLIENTS`.
- M5: backups (laatste 20 per bestand) en atomaire writes via `dev_schrijf`.
- H4: alle dynamische preg_replace-replacements lopen via `dev_repl`.

## 8. Status fase 1 (uitgevoerd op 11-12, getest)

- K4: de overzet blijft per rol en site-breed, maar elk element houdt zijn eigen tekst. De lagen worden gevuld met de tekst van het element zelf, en de brontekst wordt bewaard in `data-tekst`. Eigen klassen (`rijz`) en eigen eigenschappen (`--i`) blijven staan. Schaal-tokens (`--xw`, `--fh` …) worden niet meer per element gezet, en bij dubbele font-size wint de `var(--xw)`-waarde van px. Zonder ext-dom komt er een duidelijke fout in plaats van overschreven tekst.
- H2: de i18n-export zoekt elementen gebalanceerd. Bij glyph/SVG-markup worden alle lagen bijgewerkt (ook de HOOFDLETTER-variant) en blijft de markup staan.
- H3 (deels): `i18n-apply` werkt alle lagen bij. SVG-tekst over meerdere regels en de vaste viewBox blijven een beperking tot fase 3.
- M1: de sheet bewaart de schrijfwijze van data-roles (`Bedrijfsnaam` blijft `Bedrijfsnaam`).
- M2: elk element met een id én een data-role verschijnt in de sheet, ook binnen `<template>`. De sheet meldt elementen met een data-role zonder tekst-id.
- M9, oorzaak gevonden: de preview zet de tekst fysiek in hoofdletters (`illustrator-font-role-cat.js:223/248`). `data-tekst` bewaart nu het origineel.
- Fragment-UTF-8: de payload wordt nu als UTF-8 geparset (voorheen kon `é` als mojibake binnenkomen).

## 9. Status fase 2 (uitgevoerd op 11-12, getest)

- **dataroles.css** (`websites/<site>/scripts/dataroles.css`): één blok per rol, `:root [data-role="x" i] { … }` (wint van gewone site-CSS, verliest van een `#id`-uitzondering; de `i`-vlag maakt de rol hoofdletter-ongevoelig). `@font-face` staat in het blok, met url's die vanuit `scripts/` kloppen. De link komt als laatste stylesheet in `<head>`, met `?v=` voor cache-busting. Inline staan alleen nog eigen eigenschappen (bv. `--i`). Oude `<style id="illustrator-font-role-face-…">` van dezelfde familie worden opgeruimd.
- **Vingerafdruk en conflict:** is het blok met de hand gewijzigd, dan antwoordt de server 409 en vraagt de illustrator *Samenvoegen / Overschrijven / Annuleren*. Bij samenvoegen bepaalt het paneel de hoofdregel en komen jouw toevoegingen in een `/* handmatig */`-regel eronder (die wint). Extra regels in het blok blijven altijd staan, behalve bij overschrijven.
- **In twee richtingen:** de illustrator leest bij een rol ook de lettergrootte (in `--xw`) en de letterafstand (in em) uit de site terug.
- **Rollen** in de illustrator worden getoond in de schrijfwijze uit index.php.
- **Eén scripts-bron:** `tools/sync-manifest.json` + `php tools/sync-scripts.php` (controleren) of `--toepassen` (met backup). De dode i18n-kopieën in `illustrator/scripts/` en `scripts/` staan nu in `.historie/verwijderd/`.
- **Backbone blanco:** neutrale teksten, een logo dat ook echt bestaat, geen hero-beelden van Campo, `FT-`/`MN-`-id's op footer en bedrijfsnaam, rol `bedrijfsnaam`, lege i18n-JSON's.
- **Nog open:** `campo-hero.css`/`campo-menu.css` en de webshop-demodata (bloemen, `shop_name`) zitten nog in de backbone. In camporosas verdwijnen de oude inline styles per rol pas bij de eerstvolgende overzet van die rol. `<!-- @inject-hier -->` is nog niet gebouwd.

## 10. Stap 1 opruimen (11-12, getest)

- Gearchiveerd naar `.historie/archief/20261211-werkplaats/`: root `scripts/`, `index.html`, `examples.html`, `examples-apply.php`, `features.json`, `menu-*-demo.html`, `multimedia-browse.php`, `naar-site-cli.php`, `sw.js`, de dode `illustrator/scripts/{examples,examples-site,examples-multimedia,features-registry}.js` en beide `sync-cam-van-methodiek.sh`.
- `podium-rows.json` verhuisd naar `illustrator/` (bron voor de backbone; meteen is de 404 van de illustrator op `../podium-rows.json` opgelost).
- `illustrator/scripts/` is de enige bron: manifest `illustrator → backbone → sites`, backbone bijgewerkt (9 bestanden, met backup).
- De illustrator overschrijft sitebestanden niet meer stil. Gelijk = niets doen; afwijkend = backup + melding "vervangen (backup in .historie): …".
- `galerij.html`/`webshop.html` blijven tot stap 2 (modules) in de root staan.

## 11. Stap 2 modules + data-map (11-12, getest op kopie)

- **backbone/modules/<naam>/module.json** (sinds 14-12; was modules/) (galerij, webshop): `code` (Bijwerken vervangt, met backup), `inhoud` (alleen als het ontbreekt: beelden, artikelen), `data` (naar de data-map, nooit overschreven), `publiek` (publieke kopie van data, bv. galerij/data/items.json als fallback zonder PHP), `i18n` (alleen `.nl.` + `.template.`, alleen als het ontbreekt), `dev` (niet publiceren — voor stap 3), `vereist` (gedeelde scripts uit illustrator/scripts), `menu`.
- **scripts/data-pad.php** (`site_data_dir`): SITE_DATA_DIR → `<webroot>/../data` (server) → `WebDesign/data/<site>` (ontwikkeling). Weigert een map binnen de webroot, slaat mappen met index.* over, valt nooit stil terug. In het sync-manifest (startset + site-runtime).
- **Webshop**: sqlite, `bestellingen/` (persoonsgegevens) en `config.php` (Mollie-sleutel) in `<data-map>/webshop/`; `sqlite` in config is alleen nog een bestandsnaam.
- **Galerij**: bron `<data-map>/galerij/items.json`; POST via dev_guard (CSRF), atomair schrijven; publieke kopie alleen bij lokaal opslaan → op de server schrijft niets in de webroot.
- **illustrator/illustrator-modules.php**: lijst/status · toevoegen · bijwerken (409 bij handmatig aangepaste bestanden, `forceer` met backup) · verwijderen (code + inhoud → `.historie/<site>/modules-verwijderd/`, data-map en taalbladen blijven). Registratie met hash per bestand in `<data-map>/modules.json`. Menulink na HOME (balk + mobiel paneel, `data-module="<naam>"`), verwijderen haalt alleen die links weg.
- **Illustrator**: groep "Modules" onder in #sjabloon; paneel rechts met status en knoppen; inline bevestiging (geen browserdialoog). De hoofdknop Toevoegen werkt ook (toevoegen of bijwerken).
- Menubalk-sjabloon bevat geen vaste WEBSHOP/GALERIJ-links meer (die gaven dode links zonder module).
- Gearchiveerd: backbone/galerij, backbone/webshop (incl. sqlite), backbone/i18n/galerij.*|webshop.*, root galerij.html|webshop.html → `.historie/archief/20261211-modules/`.
- Open (stap 3): `WebDesign/data/` en `.historie/` liggen binnen de dev-webroot als `php -S` vanuit WebDesign draait → router/.htaccess; publicatiefilter (dev-bestanden, data-map); build.mjs verwijst nog naar webshop/shop.js en examples.js; beheer-icoon op galerij.html is publiek zichtbaar; catalogus vereist het sqlite3-programma (PDO-sqlite zou robuuster zijn op gedeelde hosting).

## 12. Stap 3 beveiliging + PDO (11-12, getest met echte Apache 2.4, nginx 1.24 en php -S)

- **Webshop-catalogus**: PDO-sqlite, alleen-lezen (`SQLITE_OPEN_READONLY` + `PRAGMA query_only`); het sqlite3-programma is alleen nog terugval. Module webshop → v1.1.0 (testte meteen de update-flow).
- **tools/dev-router.php**: `cd WebDesign && php -S localhost:8080 tools/dev-router.php`. Weigert dotfiles/-mappen (.historie), `data/`, `backbone/modules/*/data/`, *.sqlite/.db/.bak/.tmp/.log/.zip, `php/config.php`; ook URL-gecodeerde varianten (%2E, %2F). Startcommando in illustrator en LEESMIJ bijgewerkt.
- **backbone/.htaccess** → websites/*/.htaccess (sync-manifest groep "site-beveiliging"): geen mapindex; headers nosniff, Referrer-Policy, X-Frame-Options SAMEORIGIN, Permissions-Policy; weigert dotfiles (behalve .well-known), databases/backups/zip/md, LEESMIJ/clone/notities, i18n/*.html, scripts/*.php, galerij/beheer.*, php/config*.php en catalogus.php. Publiek blijft: index.php, i18n/*.json, galerij.php/webshop.php, assets, robots.txt.
- **tools/nginx-site.conf.voorbeeld**: dezelfde regels voor nginx.
- Gevonden: websites/camporosas/Archief.zip stond in de webroot (nu geweigerd; beter verwijderen of buiten de webroot).
- Bewust niet gedaan: Content-Security-Policy (inline styles/scripts in index.php zouden breken; eerst report-only meten); publicatiefilter in build.mjs/dist (buiten scope, apart beslissen).

## 13. @inject-hier + migratie inline rolstijlen (11-12, getest op kopie + Chrome)

- **`<!-- @inject-hier -->`** (examples-apply.php): één invoegpunt; een nieuw blok komt direct **onder** de marker, de marker staat dus boven het laatst geïnjecteerde blok. Gevolg: zonder verplaatsen komt elk volgend blok bóven het vorige. Precies één marker vereist (0 of 2+ → duidelijke foutmelding). Oud markerpaar wordt automatisch omgezet (marker op de plek van -end; bestaande inhoud blijft). "Vervang blok" (`replace`) vervallen. CAM: rijen worden secties met nummering over de hele pagina; een nieuw CAM-sjabloon vervangt het bestaande. De vaste hero wordt alleen nog bijgewerkt, niet meer automatisch aangemaakt. Voorbeeld (JS + PHP) toont de marker als invoegvak.
- Omgezet: backbone/index.php en websites/camporosas/index.php (backup in .historie).
- **Gevonden + opgelost (ernstig, bestond al):** de regex die dubbele `<link>`-regels vóór `@examples-css-start` weghaalt liep bij een volle head vast op de backtrack-limiet → `preg_replace` gaf null → **index.php werd leeg geschreven** (reproduceerbaar op een backbone-site). Nu possessief (`++`). Twee vangnetten: de injectie schrijft niet als `</html>` verdwijnt, en `dev_schrijf` weigert een gevuld bestand leeg te overschrijven (alle kopieën via sync).
- **Migratie camporosas** (tools/eenmalig/migreer-inline-rolstijlen.php): inline styles van ptxt (4) en mtxt (3) + 3 `@font-face`-`<style>`-tags uit de head → `scripts/dataroles.css` (zelfde blokformaat/hash als de illustrator). ptxt was niet uniform: PR1-tagline/links/rechts (Anita, licht) vormen het blok; **#PR2-boven** (Calibri, bruin, groter) staat als aparte regel onder "afwijkend per element". Chrome-vergelijking voor/na op 1920×1080, 1280×800 en 390×844: 0 verschillen in berekende stijl.
- **Eigen regressie uit fase 1 hersteld:** bij dubbele font-size won `calc(var(--xw)*n)` van de px-waarde. In de browser en in het illustrator-voorbeeld wint de laatste (px). Gevolg was dat tekst na een overzet op mobiel ~5× kleiner werd dan getoond (bv. 21px → 4px). Nu weer: laatste declaratie wint.
- Ontwerpvraag (open): rol-lettergroottes zijn nu vaste px (schalen niet mee); andere teksten (menu) schalen gematigd. Hoort bij een keuze voor --fh/clamp-schaling per rol.

## 14. Lettergrootte op --fh + fase 3 (meerregelige SVG, lange vertalingen) (11-12, getest in Chrome + PHP-CLI)

- **Schaalmethodiek (staande regel van Hendrik):** rol-lettergrootte is op de site altijd `calc(var(--fh) * k)`, nooit px of clamp. Nieuw `font-role-schaal.js` (1 --fh = 13,5 --xw bij 16:9). Slider toont "Fontgrootte (× --fh)"; intern blijft mil × --xw (CAT/--lab-fh). Overzet (`styleAttr`) stuurt font-size en letter-spacing in --fh; terugleesfunctie meet --fh. Bijvangst: TDZ-fout in de props-slider (`min` vóór declaratie) hersteld.
- camporosas `dataroles.css`: ptxt `calc(var(--fh) * 0.815)`, mtxt `calc(var(--fh) * 1.926)` (= 21,12 / 49,92 px op 1920×1080; mobiel nu 16,5 / 39 px, net als het menu). Regel `#PR2-boven` verwijderd (Hendrik: alle panelen = ptxt). **Let op:** ptxt-kleur rgb(240,232,224) is gelijk aan de achtergrond van PR2 → PR2-boven is daar onzichtbaar.
- **Fase 3 – SVG meerregelig/lange vertalingen:**
  - `cat-glyphs.js`: `tekstRegels`, `svgRegels` (\n → `<tspan x dy="1.2em">`). Gebruikt in glas-SVG (`cat-svg.js`) en kristal (`cat-crystal.js`; viewBox geschat uit regels/lengte i.p.v. vast 1000×72).
  - Nieuw `tekst-effect.js` (site + illustrator): `zetTekstInLagen` (alle lagen incl. SVG, schrijfwijze per laag, animaties blijven), `pasSvgTekstAan` (viewBox uit getBBox; hoogte in em zodat 1 tekstgrootte = 1em van de rol), `initTekstEffecten` (nu, na fonts, ResizeObserver). i18n-apply gebruikt het; illustrator-voorbeeld ook.
  - PHP: overzet (`font_role_vervang_tekst`) en i18n-export (`i18n_nieuwe_inhoud`) vervangen SVG-`<text>` als geheel, met `<tspan>`'s; `$` blijft heel.
  - `cat-svg.css`: svg-fontgrootte `1em` (de oude `calc(px × px)` was ongeldig).
  - Test: 2→3 regels en een lange kristalvertaling: niets afgesneden, hoofdletters per laag behouden, viewBox groeit mee.
- Niet gedaan (bewust): server-side i18n met URL per taal (§4.2) en `data-effect`-attribuut-architectuur; de huidige oplossing werkt met de bestaande gebakken lagen.

## 15. Fase 4: server-side vertaling + URL per taal (11-12, ontwerp → GEBOUWD, zie §16)

### 15.1 Huidige situatie [F]
- `camporosas/index.php` bevat geen PHP: het is pure HTML met Nederlandse tekst. Er staat geen meta description in en `<title>` heeft geen id.
- Vertaling gebeurt alleen in de browser: `i18n-apply.js` laadt `i18n/text.<taal>.json` (27 id's, `{role, text}`). De taal komt uit localStorage (`methodiek.speech.lang`). Er is geen taalwisselaar op de site.
- Gevolg: zoekmachines, linkvoorbeelden (WhatsApp/LinkedIn) en bezoekers zonder JS zien alleen Nederlands. Een Engelse pagina kun je niet delen via een link. Bij een wissel van NL naar EN flitst de NL-tekst eerst even.
- PWA: manifest `lang: nl`, `start_url ./index.php`; `sw.js` cachet `./index.php`. Assets zijn relatief (`scripts/…`, `multimedia/…`) en ankers zijn `#PR1` enz.

### 15.2 Ontwerp (aanbeveling)
1. **NL blijft precies zoals het is.** `index.php` blijft het enige sjabloon dat de illustrator, sheet en export bewerken. Er komen geen PHP-tags in de markup, omdat DOMDocument die zou verminken en dan alle tools moeten worden aangepast.
2. **Elke andere taal krijgt een eigen URL: `/en/`.** Een rewrite `^en/(.*)` → `scripts/taal-render.php?taal=en`. De renderer:
   - leest `index.php` als tekst en past `text.en.json` server-side toe met een PHP-versie van de i18n-apply-logica: id, `data-tekst-for`, alle lagen, en SVG via de bestaande helpers `font_role_zet_svg_tekst`/`tekst_regels_norm`, zodat het resultaat gelijk is aan dat van de browser;
   - zet `<html lang="en">`;
   - laat relatieve URL's werken via een `../`-prefix op src/href. Er komt geen `<base>`, want dat breekt `#PR1`-ankers;
   - voegt `hreflang` (nl, en, x-default) en `canonical` toe;
   - valt per ontbrekend id terug op NL. Een halve vertaling is dus nooit een kapotte pagina;
   - accepteert alleen talen waarvoor `text.<taal>.json` bestaat. Er gaat geen pad uit de URL naar het bestandssysteem, en `taal` moet voldoen aan `^[a-z]{2}$`;
   - rendert per verzoek (enkele ms). Een cache met mtime-sleutel komt alleen als metingen daarom vragen.
3. **De NL-pagina krijgt hreflang-links** in een markerblok `<!-- @talen -->`. i18n-export schrijft dat bij elke nl-export, op basis van de aanwezige `text.*.json`. Dat is de enige wijziging aan index.php.
4. **Runtime:** de renderer zet `data-i18n-server="en"` op `<html>`. i18n-apply slaat dan het ophalen van de JSON over en doet alleen nog de SVG-passing (`initTekstEffecten`). De JSON-runtime blijft bestaan als terugvaloptie voor hosting zonder PHP/rewrite.
5. **Serverregels:** `.htaccess` (via sync-manifest), het nginx-voorbeeld en de dev-router krijgen de `/<taal>/`-regel. Data/.historie blijven geweigerd.

### 15.3 Gevolgen voor de bestaande lagen
- Sheet/export: geen inhoudelijke wijziging. NL patcht index.php en andere talen schrijven alleen JSON (afspraak uit fase 0 blijft staan). Alleen de `@talen`-marker komt erbij.
- Illustrator/overzet/dataroles.css: geen wijziging. Opmaak zit in CSS en geldt voor elke taal.
- tekst-effect.js: blijft nodig voor viewBox-passing, ook op server-gerenderde pagina's.
- `data-effect`-architectuur: niet nodig voor fase 4, blijft uitgesteld.

### 15.4 Randgevallen en risico's
- **`<title>` en meta description**: krijgen een id (bv. `HD-titel`, `HD-omschrijving`) zodat de sheet ze meeneemt. Zonder description is fase 4 voor SEO maar half werk.
- **aria-labels zonder id** ("Menu openen", "Hoofdnavigatie"): voor screenreaders blijven die nu Nederlands. Voorstel: `data-aria-for`/id-conventie, apart en klein. Toegankelijkheid weegt hier zwaarder dan SEO: een Engelstalige blinde bezoeker hoort nu Nederlands.
- **Strings in JS** (meldingen, knoppen die door scripts worden gemaakt): vallen buiten dit ontwerp. Eerst inventariseren.
- **PWA**: `/en/` buiten de service worker laten (network-first) of een eigen manifest geven. Het eenvoudigste is: sw cachet `/en/` niet.
- **Modules** galerij/webshop zijn `.html`-pagina's. Dezelfde renderer kan ze aan, maar dat is een aparte scope.
- **Dubbele inhoud**: canonical + hreflang voorkomen dat Google NL en EN als duplicaat ziet.
- **Automatische taalomleiding** op Accept-Language: afgeraden. Het is slecht voor crawlers (Googlebot spreekt Engels), verwarrend voor gedeelde links, en het neemt de bezoeker de keuze af.

### 15.5 Keuzes voor Hendrik (met aanbeveling)
1. URL-schema: **`/en/`** (aanbevolen) of `?lang=en` (zwakker voor SEO) of een subdomein `en.` (meer DNS/certificaatwerk, geen voordeel op deze schaal).
2. Automatische omleiding op browsertaal: **nee** (aanbevolen). Een subtiele suggestiebalk kan later.
3. Scope eerst: **alleen home** (aanbevolen), daarna galerij/webshop.
4. JSON-runtime als terugvaloptie behouden: **ja** (aanbevolen).
5. Taalwisselaar in het menu: **ja, een tekstlink "EN"/"NL"** (aanbevolen, geen vlaggetjes: een vlag is een land, geen taal) die naar de andere URL gaat. Je kent de plek zelf toe in index.php met een id, zoals bij de rest.
6. `<title>` + meta description een id geven en meenemen: **ja** (aanbevolen).

### 15.6 Bouwvolgorde (na akkoord)
1. PHP-port van de apply-logica + `taal-render.php` + unit-test (zelfde uitkomst als de browser, vergeleken in Chrome).
2. Rewrite-regels Apache/nginx/dev-router + padaanvaltests.
3. `@talen`-marker in i18n-export, hreflang/canonical.
4. Runtime-vlag `data-i18n-server`, sw-uitzondering.
5. Taalwisselaar + title/description-id's (na jouw toekenning).

## 16. Fase 4 gebouwd (11-12, getest met php -S/dev-router, Apache 2.4 + mod_php, nginx 1.24 + php-fpm, Chrome)

Keuzes (Hendrik): `/en/`, geen automatische omleiding, eerst home, JSON-runtime blijft als terugval, taalwisselaar als tekstlink, `<title>`/description met id.

**Afwijking van §15 (bewust):** geen `@talen`-marker die i18n-export in index.php schrijft. Ook de NL-pagina gaat via de renderer (`/` en `/index.php` → `taal-render.php?taal=nl`). Daardoor: hreflang/canonical altijd absoluut en juist per domein (Google wil volledige URL's; een statisch bestand kent het domein niet), en index.php wordt nooit beschreven voor talen. index.php zelf blijft het pure sjabloon.

- `scripts/i18n-markup.php` (nieuw): de patch-logica uit i18n-export als pure functie `i18n_pas_toe($html, $map)`. Export en renderer delen dus exact dezelfde logica (lagen, SVG-tspans, `$`-veilig). Nieuw: `<meta id>` → `content`; `<title>` krijgt geen data-role.
- `scripts/taal-render.php` (nieuw): voert index.php uit met output-buffering (PHP-code wordt nooit als broncode uitgeleverd), past `text.<taal>.json` toe, zet `<html lang data-i18n-server>`, prefixt relatieve URL's met `../` (src/href/srcset/poster/action, `data-*-beelden`, `url()` in style en `<style>`), voegt canonical + hreflang (+x-default) toe, vult `[data-talen]`. Taal alleen `^[a-z]{2}$` én bestaand JSON-bestand; anders 404. Fout bij renderen → NL (302 naar `../`). Basis-URL: env `SITE_URL`, anders gecontroleerde Host-header.
- `i18n-apply.js`: met `data-i18n-server` geen JSON ophalen en niet luisteren naar opgeslagen taalvoorkeur (geen automatische omleiding); `setI18nLang()` navigeert naar de hreflang-URL. `<meta>` ondersteund.
- `i18n-text.js` (blad): prefix `HD-` → sectie "Kop" bovenaan; meta leest `content`.
- `pwa.js`: service worker altijd vanaf de sitewortel (anders kreeg `/en/` een eigen sw). `sw.js` v3: bezochte pagina's (ook `/en/`) offline bewaard. `cat-config.js`: podium-foto's op een taal-URL relatief aan de sitewortel.
- Serverregels: `.htaccess` (mod_rewrite, `END`; `/en` → 301 `/en/` via `%{REQUEST_URI}`, werkt ook in een submap), nginx-voorbeeld (regexen met `{}` tussen aanhalingstekens; benoemde capture `$taal`, want `rewrite ^` wist `$1`), dev-router. Vangnet: statische bestandstypen onder `/en/` → sitewortel; nooit PHP, data of verborgen bestanden.
- camporosas/index.php: `HD-titel`, nieuwe `HD-omschrijving` (tekst uit het manifest, controleren!), twee `<span class="menubalk__talen" data-talen>` (desktopmenu + mobiel paneel). Geen nieuwe CSS: de link erft de menuopmaak. backbone/index.php: HD-id's.
- Tests: alle routes op 3 servers (200/301/404 zoals verwacht; o.a. `/en/scripts/i18n-export.php`, `/en/.htaccess`, `/en/i18n/home.en.html`, `/de/`, `?taal=../../etc` → 404). Chrome NL/EN × desktop/mobiel: 0 kapotte verzoeken (alleen `/favicon.ico` van de dev-server), geen JS-fouten, geen JSON-fetch, één service worker op de sitewortel, hero en podium-foto's laden zonder omweg. Taalwisselaar zichtbaar in menu en paneel; klik NL → `/`. nl-export patcht title/meta (`$10` heel), EN valt per id terug op NL.

Open: Engelse tekst voor HD-titel/HD-omschrijving en AR- (via de EN-sheet), galerij/webshop via de renderer, `<link rel="icon">`, manifest `start_url` is NL voor iedereen.

### 16.1 Vertaalbare aria-labels (11-12, getest)
- Mechanisme: `data-aria-id="AR-…"` op het element; de tekst van dat id wordt de `aria-label` (geen inhoud, geen data-role). Werkt in de renderer, de nl-export (patch index.php) en de JSON-runtime.
- Blad: sectie "Voorleesteksten voor schermlezers (AR-)" onderaan; tekst komt uit `aria-label`.
- camporosas: 7 labels gekoppeld (AR-hoofdmenu, -hoofdnavigatie, -particulier, -zakelijk, -info, -menu-openen, -hero); alleen `text.nl.json`/`home.nl.json` aangevuld. Overweeg "Hero" te vervangen door iets betekenisvols voor een luisteraar (bv. "Welkom").
- Test (kopie): /en/ met test-EN-map → labels vertaald, ontbrekende blijven NL, `$` heel; nl-export roundtrip zet aria-label zonder data-role; runtime-fallback idem.

## 17. Voorleesfunctie (11-12, getest in Chrome met spraak-stub)
- `scripts/voorlees.js` + `voorlees.css` (bron backbone/scripts, sync naar sites). Knop `[data-voorlees-knop]` vast linksonder; teksten `VL-welkom` / `VL-uit` (blad-sectie VL-). Eerste tik: welkomstzin + modus aan; daarna leest een tik op een tekst-id (MN-/PR<n>-/FT-/VL-, data-tekst-for, id+data-role) die tekst voor; links blijven werken; toetsenbordfocus leest links/knoppen voor; Esc stopt; nogmaals de knop = uit. Modus blijft bewaard (localStorage). Niets klinkt vanzelf. Geen spraak in de browser → knop verborgen.
- Taal per element: de renderer zet `lang="nl"` op teksten die op /en/ nog niet vertaald zijn; de voorleesstem volgt dat (geen Nederlands met Engelse stem). Ook schermlezers profiteren.
- CSS volgens --fh-methodiek; kleuren als `--voorlees-*`-variabelen.
- camporosas: knop na de menubalk, css/js-link buiten de illustrator-markers; AR-hero = "Welkom bij Campo Rosas"; alleen .nl.-JSON aangevuld.

## 18. Planning na fase 5 (Hendrik, 11-12)
Terugkomen ná fase 5: de resterende WCAG-punten (zie WCAG-AUDIT.md §A–C en §H) en een juridische check (AVG, regels voor webwinkels, fontlicenties).

## 19. Fase 5: effecten als runtime-decorator (11-12, GEBOUWD en getest, zie §19.5)

**Interpretatie.** In het oorspronkelijke plan (§4.3, §5 punt 13) staat nog één architectuurpunt open: de effect-decorator. Server-side i18n en URL's per taal zijn fase 4 geworden. Fase 5 is dus wat overblijft: effecten (glyph, sier, kristal, svg) worden niet meer in de markup gebakken, maar bij het laden opgebouwd uit de actuele tekst.

### 19.1 Huidige situatie [F]
- De illustrator-overzet stuurt de *voorbeeld-HTML* (`previewInnerHtml`, met alle SVG- en glyph-lagen) naar `examples-apply.php`. Die zet de lagen in elk element met die rol, met per element de eigen tekst (fase 1).
- Gevolgen:
  - **Lagen vertalen en voorlezen.** De vertaling moet laag voor laag vervangen worden (fase 3: tspans, viewBox, hoofdletters per laag). De schermlezer en de voorleesknop hebben `data-tekst` nodig om niet elke laag te lezen.
  - **Index.php wordt zwaar.** Hij wordt groot en lastig met de hand te bewerken, terwijl je die handmatige controle juist wilt houden.
  - **Een parameter aanpassen** (gloed, prisma, …) betekent opnieuw overzetten voor elk element.
- camporosas heeft op dit moment **geen** gebakken lagen (0 `fontlab-`-elementen). Een migratie is daar dus risicoloos.

### 19.2 Ontwerp (aanbeveling)
1. **Markup blijft platte tekst:** `<span id="PR1-tagline" data-role="ptxt">Tekst</span>`. De overzet schrijft nooit meer lagen in index.php.
2. **Het effect hoort bij de rol.** Het staat in het eigen blok van die rol in `dataroles.css`, als custom properties:
   ```css
   /* @role ptxt #hash */
   :root [data-role="ptxt" i] { font-family: …; font-size: calc(var(--fh) * 0.815);
     --effect: kristal; --effect-gloed: 1.6; --effect-prisma: 0.4; … }
   ```
   Eén bestand, met de hand te bewerken, en de hash-detectie uit fase 2 werkt gewoon door.
3. **Runtime-decorator** (uitbreiding van `tekst-effect.js`):
   - leest per `[data-role]` de berekende `--effect` met zijn parameters;
   - bouwt de lagen met de bestaande builders (`cat-svg.js`, `cat-crystal.js`, `cat-glyphs.js`);
   - **na** de i18n, en opnieuw bij een taalwissel of resize.
4. **Toegankelijkheid.**
   - De originele tekst blijft één echte tekst-node, visueel verborgen maar leesbaar voor schermlezers.
   - Alle lagen krijgen `aria-hidden="true"`.
   - De voorleesknop, de vertaling en zoekmachines zien gewoon de tekst.
   - `prefers-reduced-motion` zet de shimmer en sparkle uit.
5. **Illustrator-voorbeeld = dezelfde runtime.** Eén codepad. Wat je in de illustrator ziet, is wat de site doet.
6. **Opruimen.** Veel van de laagbewuste vervangcode in i18n-export, taal-render, i18n-apply en de overzet wordt overbodig. Die blijft voorlopig staan als vangnet voor oude gebakken markup.
7. **Zonder JS** staat er gewoon tekst met de rolopmaak (lettertype, kleur, grootte). Dat is netjes en leesbaar.

### 19.3 Keuzes voor Hendrik (met aanbeveling)
1. **Waar staat het effect?** **In `dataroles.css` als `--effect-*`** (aanbevolen: één plek, handmatig bewerkbaar). Alternatief: een apart `dataroles-effect.json`.
2. **Per element afwijken?** Een element met `data-effect="geen"` (of een ander effect) overschrijft de rol: **ja** (aanbevolen, klein). Of nee, strikt alleen per rol.
3. **Oude gebakken markup.** **Automatisch terugzetten naar platte tekst** bij de eerstvolgende overzet, met backup (aanbevolen). Of laten staan.
4. **Wissel van tekst naar effect bij het laden.** De platte tekst staat er een paar milliseconden voordat het effect verschijnt. **Laten zien met een korte fade** (aanbevolen: geen onzichtbare tekst, goed voor LCP/SEO). Of verbergen tot het effect klaar is: geen flits, maar de tekst is onzichtbaar als JS faalt.
5. **Scope.** **Alle vier de effecten** (glyph, sier, kristal, svg) in één keer (aanbevolen: dezelfde builders). Of eerst alleen kristal als proef.

### 19.4 Bouwvolgorde (na akkoord)
1. Decorator in `tekst-effect.js` + leesbare tekst-node + reduced-motion. Test op een kopie met alle vier de effecten, in NL en EN, en met de voorleesknop.
2. Overzet: `examples-apply.php` schrijft `--effect-*` in het rolblok in plaats van lagen in index.php. `illustrator-font-role-actions.js` stuurt parameters in plaats van HTML.
3. Het illustrator-voorbeeld via dezelfde runtime.
4. Migratie van gebakken markup naar platte tekst (backup).
5. Hertest: overzet, i18n-export, `/en/`, voorlezen, axe, Chrome-screenshots voor en na.

### 19.5 Gebouwd en getest (11-12)
Hendrik koos "bouwen zoals aanbevolen".

**Wat er nu is**
- `illustrator/scripts/effect-decorator.js` is de enige bouwer. De illustrator-preview en de site gebruiken hem allebei.
  - Hij leest het effect per rol uit `dataroles.css` (`--effect`, `--effect-hoofdletters`, `--effect-metaal`, `--effect-mods`, `--effect-g-0…5`, `--effect-kleur`).
  - Per element kan `data-effect="geen|glyph|svg|crystal|sier"` dat overschrijven.
- Opbouw per element:
  - één verborgen-maar-leesbare `.effect-tekst`;
  - de lagen met `aria-hidden="true"`;
  - een fade van 0,25 s, die vervalt bij reduced-motion (dan ook geen SMIL);
  - `data-tekst` voor voorlezen en vertaling.
- De overzet schrijft alleen nog opmaak plus `--effect-*` naar `dataroles.css`. In `index.php` blijft platte tekst staan.
- `tools/eenmalig/lagen-naar-tekst.php` zet oude gebakken lagen terug naar tekst, met backup. De dry run op camporosas en backbone vond niets.
- De sync-groep "effect-runtime" verspreidt de runtime: illustrator/scripts → backbone → sites.

**Hertest** (kopie, php -S plus Chrome)
- Alle 4 effecten werken op NL, /en/, mobiel en reduced-motion. `data-effect="geen"` werkt.
- axe WCAG 2.1 AA geeft 0 fouten.
- Geen JS-fouten.
- Voorlezen leest elke tekst één keer: NL met nl-NL, EN met en-GB.
- De illustrator-preview bouwt alle 11 presets via de decorator.
- Een echte overzet via de knop (kop/goud, ptxt/kristal-art):
  - `index.php` houdt platte tekst, ook meerregelig;
  - het rolblok krijgt `--effect-*`.

**Bugs gevonden en opgelost**
1. `/en/` nam de `data-role` uit de Engelse vertaal-JSON over (verouderde rollen: PR2-boven werd "sub", nummers "kop"). Een effect volgt de rol, dus het verkeerde effect verscheen.
   - Oplossing: `taal-render.php` en `i18n-apply.js` laten de rol nu altijd uit `index.php` komen; een vertaling verandert nooit de opmaak.
2. Effectlagen kregen hun lettergrootte uit de lab-variabelen (`--lab-fh`) in plaats van uit de rol. Sier werd daardoor te groot.
   - Oplossing: `.effect-laag` erft lettertype, -grootte en spatiëring van de rol.
3. Kristal werd smaller begrensd (`max-width: 520·xw`, voor de preview-kaart).
   - Oplossing: op de site geldt `max-width: 100%`.
4. De overzet (DOMDocument) schreef emoji als `&#128266;` in `index.php`. Ze worden nu teruggezet naar het teken zelf; entiteiten die al in de bron stonden blijven staan.

**Open punten / let op**
- `text.en.json` bevat letterlijk `’` (dubbel ge-escaped) in "you’ll". Dat is zichtbaar op `/en/`. Het zit in de data, niet in de code; EN-bestanden zijn niet aangeraakt.
- Kristal en SVG breken niet automatisch af (alleen op eigen regeleinden). Op smalle schermen krimpen ze. Voor lange zinnen is glyph of sier beter.
- Effectkleuren komen uit de illustrator. Zonder ingestelde kleuren zijn glyph en svg standaard licht.
- Bij het automatisch testen had de lettertypelijst van de illustrator nog geen opties. In de echte UI kiest Hendrik het lettertype zelf.
