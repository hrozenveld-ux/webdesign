# Fontpool — wat mag op een website? (11 december 2026)

Alle 73 fontbestanden in WebDesign zijn bekeken. Per font is de licentie gelezen die in het bestand zelf staat (de name-tabel: copyright, licentie, licentie-URL). Waar die tekst ontbrak of onduidelijk was, is online gezocht. De bronnen staan onderaan.

**Kort.** Gebruik op een website betekent dat je het fontbestand verspreidt naar elke bezoeker. Een licentie moet dat dus expliciet toestaan. "Free for personal use", "demo" en "freeware" zonder voorwaarden staan dat **niet** toe voor een bedrijfssite. OFL 1.1, Apache 2.0, MIT en CC0 staan het wel toe.

Legenda:
- **Groen**: vrij voor web en commercieel gebruik.
- **Geel**: vrij, maar met naamsvermelding.
- **Oranje**: waarschijnlijk vrij, maar niet bewezen vanuit het bestand zelf.
- **Rood**: niet gebruiken op een website.

## 1. Groen — mag (basis voor de nieuwe pool)

| Font | Licentie | Waar nu |
|---|---|---|
| Carlito Regular/Bold (vervangt Calibri, zelfde maten) | OFL 1.1 | backbone, camporosas (nieuw) |
| Andika Regular (vervangt Wence) | OFL 1.1 | backbone, camporosas (nieuw) |
| Cinzel Decorative Bold, Josefin Sans (partners webshop) | OFL 1.1 | modules/webshop (nieuw) |
| Cinzel | OFL 1.1 | backbone |
| Cormorant Upright | OFL 1.1 | backbone |
| Expletus Sans (+ italic, variabel) | OFL 1.1 | backbone, camporosas |
| Fenix | OFL 1.1 | backbone |
| Foglihten No03 | OFL 1.1 | backbone, camporosas, convert |
| Hack Bold | MIT + Bitstream Vera | backbone |
| Liberation Serif Italic | OFL 1.1 | backbone |
| Lusitana | OFL 1.1 | backbone |
| Neuton | OFL 1.1 | backbone |
| Philosopher | OFL 1.1 | backbone |
| **Primer Print** (Ray Larabie) | **CC0, publiek domein** | backbone, **teruggezet**: het stond bij de verwijderde fonts, dat was te streng |

## 2. Geel — mag, met naamsvermelding

| Font | Licentie | Let op |
|---|---|---|
| Anita semi-square (Gustavo Paz L.) | CC BY-SA 4.0 | De naamsvermelding staat al in de colofon van de footer. Een ingekorte of gewijzigde versie (bijvoorbeeld woff2-subset) valt ook onder CC BY-SA. **Technisch probleem: Anita mist ë ï ö â ê ô û à è ’ – —.** Een woord als "ideeën" valt dan terug op een ander font (zie §5). |

## 3. Oranje — waarschijnlijk vrij, eerst de officiële licentie ophalen

> 11-12-2026: Lumberjack en Epyval op verzoek van Hendrik helemaal verwijderd (naar `.historie/verwijderd-fonts-20261211/`).

| Font | Wat bekend is | Advies |
|---|---|---|
| Lumberjack (Kalinin & Lemonad) | Het bestand zegt alleen "All rights reserved". Twee fontsites noemen het OFL 1.1 (localfonts.eu, online-fonts.com). | Pas gebruiken met een OFL-tekst van de makers zelf. Staat nu buiten de webroot. |
| Epyval (Apostrophic Labs) | Licentie van de makers: gratis "in any context", maar niet verkopen en geen gewijzigde versie heruitgeven. | Waarschijnlijk toegestaan, maar alleen het **ongewijzigde** bestand (geen subset of woff2). Staat nu buiten de webroot. |
| Nauert (convert/) | 1001fonts: "Free for commercial use". Webgebruik wordt niet genoemd. | Twijfel. Alleen gebruiken na het lezen van de FFC-licentietekst. |

## 4. Rood — niet op een website

| Font | Waarom |
|---|---|
| Calibri, Calibri Bold, Georgia Bold Italic | Microsoft: alleen binnen Microsoft-producten. Zelf hosten op het web mag niet. |
| Anoxic Light, Anoxic SC, "Anoxic-Normal" (is eigenlijk Red Thinker), Red Thinker | deFharo: "Personal use only (FFP)". Een commerciële licentie is te koop. |
| CF The Rock Personal Use, Milton One Bold, Stainy | Staat in het bestand: alleen persoonlijk gebruik. |
| Wence | "Grátis para uso pessoal". Commercieel via Fontspring. |
| Chemian Demo, Platsten Demo, TypoWriter Shaky Demo | Demoversies, rechten voorbehouden. |
| Anaphora Stencil (book + extrabold) | Zetafonts-EULA voor individuele gebruikers. |
| Ibiza Crystal Personal Use | Persoonlijk gebruik (Billy Argel). |
| Serifiqo 4F Free Capitals | Persoonlijk gebruik. Commercieel via MyFonts. |
| Augustus Beveled | Commercieel gebruik alleen na betaling en schriftelijke toestemming. |
| Waya | Persoonlijk gebruik. |
| Vanchrome | Desktop-EULA staat commercieel gebruik toe, maar **webembedding vraagt een aparte licentie**. |
| Monument (Dieter Steffmann) | Steffmann-fonts: alleen niet-commercieel gebruik. |
| DS-Digital, MeninBlue (MIB), Shady Lady | "All rights reserved", geen gebruiksrecht gevonden. |
| GlassBlocks | Alleen het woord "freeware", zonder voorwaarden. Te mager. |
| Designer, Modern Planner | Geen maker en geen licentie in het bestand. Herkomst onbekend. |

Deze fonts staan in `WebDesign/fonts-zonder-weblicentie/`, buiten elke webroot. De illustrator toont ze als "(alleen proef, geen weblicentie)" en de overzet naar een site weigert ze.

**Buiten de scope, wel gezien:** `convert/public/fonts`, `convert/new/webshop/partners` en `dist/output/methodiek-demo/webshop/partners` bevatten nog Anoxic, Ibiza Crystal, Platsten, Serifiqo, Waya, Vanchrome en Augustus. `dist/` is publicatie-uitvoer. Neem dat mee bij het publicatiefilter.

## 5. Vrije alternatieven voor wat eruit ging

| Weg | OFL-alternatief | Status |
|---|---|---|
| Calibri | Carlito (zelfde maten) | ingebouwd |
| Wence | Andika | ingebouwd |
| Ibiza Crystal / Anoxic (partners) | Cinzel Decorative / Josefin Sans | ingebouwd |
| Georgia | Gelasio (zelfde maten als Georgia) | voorstel |
| DS-Digital | DSEG7 (OFL, 7-segment) | voorstel |
| TypoWriter Shaky | Special Elite (Apache 2.0) | voorstel |
| Anaphora Stencil | Big Shoulders Stencil of Stardos Stencil (OFL) | voorstel |

### Anita semi-square: legaal, maar er zijn betere opties

Anita mag gewoon met naamsvermelding. Het echte probleem is de ontbrekende Nederlandse tekens. De vergelijking staat in `anita-alternatieven.png`, met de tekst "Campo Rosas · ideeën – café 2026". Getest zijn Oxanium, Chakra Petch, Saira, Exo 2, Aldrich, Jura, Quantico, Tomorrow, Electrolize en Michroma. Deze komen het dichtst bij:

1. **Aldrich** (OFL): het meest gelijk. Breed, vierkant-afgerond, en ook geen variabele dikte. Eén gewicht.
2. **Tomorrow Medium** (OFL): zelfde karakter, iets smaller, met negen gewichten. Handig voor kop en tekst in één familie.
3. **Quantico** (OFL): iets lichter en rustiger. Heeft ook bold en italic.

Alle drie hebben alle Nederlandse tekens (ë ï ö ’ – — €). Ze zijn **niet** ingebouwd: kiezen is aan Hendrik.

### Anita NL: Anita zelf aangevuld (testversie, 11-12-2026)

CC BY-SA 4.0 staat aanpassen toe. Voorwaarden:
- het resultaat valt onder dezelfde licentie;
- Gustavo Paz L. blijft genoemd;
- er staat bij dat het font is aangepast.

Een nieuwe naam is niet verplicht. Die heb ik toch gegeven (**Anita NL Semi-square**), zodat het nooit met het origineel wordt verward.

Toegevoegd, alles opgebouwd uit tekens die Anita al had (de trema uit ü, de accenten uit é, ` en ^, de tilde uit ñ):
- à â ä ã è ê ë ì î ï ò ô ö õ ù û, met de hoofdletters;
- de puntloze ı;
- ’ en ‘ (uit de komma);
- – en — (uit het koppelteken);
- … (drie punten).

Voor en na: `anita-nl-voor-na.png`. Bouwscript: `tools/eenmalig/anita-nl-bouw.py`. Het font laadt foutloos in Chrome. Het origineel staat er ongewijzigd naast.

Beperkingen:
- Anita zet de trema heel dicht op de letter. Dat doet het origineel bij ü ook; ik heb die stijl aangehouden.
- Nieuwe tekens hebben geen kerning.
- ’ en ‘ zien er hetzelfde uit (schuine streep, net als de komma van Anita).

Gebruik in de footer-colofon bijvoorbeeld: "Lettertype Anita NL, aangepast naar Anita semi-square van Gustavo Paz L., CC BY-SA 4.0".

## Bronnen

- De name-tabellen van de bestanden zelf, gelezen met fontTools.
- Microsoft font-FAQ en Font redistribution FAQ (Calibri, Georgia).
- deFharo, Product usage agreement FFP.
- Apostrophic Labs-licentie: data.gpo.zugaina.org/argent-server/licenses/ApostrophicLabs
- Fedora-wiki, "Dieter Steffmann fonts": alleen niet-commercieel.
- 1001fonts: Vanchrome (Typodermic Desktop EULA, embedding apart) en Nauert (FFC).
- fontspace.com: Augustus Beveled. befonts.com: Serifiqo 4F. fonttoolbox.com: Waya.
- localfonts.eu en online-fonts.com: Lumberjack (OFL 1.1).
- Google Fonts-repository (github.com/google/fonts): alle OFL-alternatieven.
