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
| Cinzel Decorative Bold, Josefin Sans (partners webshop) | OFL 1.1 | backbone/modules/webshop |
| Cinzel | OFL 1.1 | backbone |
| Cormorant Upright | OFL 1.1 | backbone |
| Expletus Sans (+ italic, variabel) | OFL 1.1 | backbone, camporosas |
| Fenix | OFL 1.1 | backbone |
| Foglihten No03 | OFL 1.1 | backbone, camporosas, convert |
| Hack Bold | MIT + Bitstream Vera | backbone |
| Liberation Serif Italic | OFL 1.1 | backbone |
| Lusitana | OFL 1.1 | backbone |
| Neuton | OFL 1.1 | backbone |
| Philosopher | OFL 1.1 (gecontroleerd 14-12-2026, OFL-Philosopher.txt) | backbone (v1.000 ttf), camporosas (v2.001 woff2, 4 stijlen) |
| Red Rose (Jaikishan Patel) | OFL 1.1 (gecontroleerd 14-12-2026, OFL-RedRose.txt) | backbone, camporosas (variabel woff2, 300–700) |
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

## 6. Submappen van backbone/multimedia/fonts/ (audit 11-12-2026)

Gecontroleerd: het licentiebestand in elke submap plus de name-tabel (copyright, licentie, licentie-URL, fsType) van een representatief bestand per familie, gelezen met fontTools. Er is niets verwijderd.

### 6.1 Groen: OFL 1.1, mag op klantsites (zelf hosten, commercieel)

| Map | Font | Bewijs |
|---|---|---|
| `aleo/` | Aleo (Alessio Laiso) | `SIL Open Font License.txt` + name-tabel OFL 1.1, RFN "Aleo" |
| `coelacanth/` | Coelacanth (Ben Whitmore) | Name-tabel: OFL 1.1, RFN "Coelacanth". `OFL.txt` toegevoegd op 11-12-2026, letterlijk overgenomen uit de name-tabel van de maker. |
| `ColeoStudioMS33558-1.001/` | Coleo Studio MS33558 (Coleo Studio, 2026) | `OFL.txt` + name-tabel OFL 1.1 |
| `CrimsonPro_Complete/` | Crimson Pro | `License/OFL.txt` + name-tabel |
| `Cubellan_v_0_7/` | Cubellan (Jyrki Ihalainen) | `Cubellan_License_SIL_OFL.txt`, RFN "Cubellan". Bèta 0.7, beperkte tekenset. |
| `Epilogue_Complete/` | Epilogue (Etcetera Type Co) | `License/OFL.txt` + name-tabel. Komt van Fontshare, maar valt onder OFL en **niet** onder FFL. |
| `fira-code/` | Fira Code | `OFL.txt` + name-tabel |
| `JetBrainsMono_Complete/` | JetBrains Mono | `License/OFL.txt` + name-tabel |
| `laverick/` | Laverick (Daniel Pimley) | `LICENCE.txt` + name-tabel, RFN "Laverick" |
| `Literata_Complete/` | Literata (TypeTogether) | `License/OFL.txt` + name-tabel |
| `Lora_Complete/` | Lora (Cyreal) | `License/OFL.txt` + name-tabel, RFN "Lora" |
| `nordica-advanced/` | Nordica Advanced (Robert Jablonski) | `OFL.txt` + name-tabel, RFN "Nordica Advanced" |
| `pinyon-script/` | Pinyon Script (Sorkin Type) | `OFL.txt` + name-tabel, RFN "Pinyon Script" |
| `quattrocento/` | Quattrocento (Pablo Impallari) | `quattrocento-v2/OFL.txt` + name-tabel, RFN "Quattrocento" |
| `RedHatDisplay_Complete/` | Red Hat Display | `License/OFL.txt` + name-tabel |
| `square-grotesk/` | Squarion (Cristiano Sobral, afgeleid van Exo) | `Copying.txt` + name-tabel, OFL 1.1. De RFN is "Exo"; de naam Squarion is dus toegestaan. |

Let op bij een OFL-font met een Reserved Font Name (RFN): een ingekorte of omgezette versie (subset, woff2) mag die naam officieel niet dragen. Geef zo'n afgeleide een eigen naam, of gebruik het ongewijzigde bestand.

### 6.2 Oranje: waarschijnlijk vrij, maar het bewijs is rommelig

> 11-12-2026: Draughtsman A is verwijderd uit de backbone, omdat de licentie niet sluitend te bewijzen was (besluit Hendrik). Terug te halen uit git (commit 532e482).

| Map | Wat bekend is | Advies |
|---|---|---|
| `draughtsman-a/` | De name-tabel bevat een OFL 1.1-tekst ("Copyright (c) 2015, nemat, RFN Draughtsman A"), maar het copyrightveld zegt "Copr. 2019, N. Edward Matavka. All rights reserved." Er ligt geen licentiebestand in de map. Het font staat op fontlibrary.org, dat alleen vrije licenties toelaat. | De OFL-tekst in het font is het standaardsjabloon van FontForge met de plaatshouder "nemat (<URL\|email>)". Online (fontlibrary.org, luc.devroye.org) is geen licentie van de maker zelf te vinden. Daarnaast staan `gost-standard.pdf` (geen font, onbekende rechten) en `__MACOSX/` in de map; die horen hier niet. |

### 6.3 Rood voor de backbone: ITF Free Font License (FFL 2.0, 17-08-2026)

> 11-12-2026: op besluit van Hendrik verwijderd uit de backbone, samen met `Delta/`. Ze zijn terug te halen uit git (commit 774a516, "Startpunt WebDesign (11 dec)").

Mappen: `Boxing_Complete/`, `ClashDisplay_Complete/`, `Rowan_Complete/`, `Synonym_Complete/`, `Tanker_Complete/`, `Zina_Complete/`, `Zodiak_Complete/`. Alle zeven hadden dezelfde `License/FFL.txt` (Indian Type Foundry, via Fontshare).

Wat de FFL 2.0 wel toestaat: commercieel gebruik, en zelf hosten met `@font-face`, maar alleen "for use on **your own** websites and applications".

Waarom dit niet past bij de backbone:
1. **Klantsites zijn niet jouw eigen sites.** §02: "You may not provide the Font Software directly to external designers, agencies, contractors… Any third party wishing to use the Font Software must obtain their own copy directly from Fontshare." Als webbouwer die een font met de backbone meelevert, ben jij precies die partij.
2. **Een selecteerbaar font is verboden.** §02 verbiedt het font aanbieden "as a selectable font for third-party users to create, edit, customize or generate their own content" via een "design tool, template editor or similar service". De illustrator en de app (bedrijvengids/marketingtool) zijn zo'n hulpmiddel.
3. **Wijzigen is verboden**, ook subsetten, omzetten van formaat en het wijzigen van de naam of metadata (§02 en §05). Alleen de officiële bestanden mogen dus gebruikt worden.
4. Indiaas recht, rechtbank in Ahmedabad. Bij misbruik kan ITF de licentie direct beëindigen (§08).

Wel legaal: de klant downloadt het font zelf van fontshare.com en host het op de eigen site. Dan geldt de licentie voor de klant, niet voor jou. Dat hoort per klant te gebeuren, buiten de backbone. Boxing heeft daarnaast fsType 4 ("preview & print").

Stand van gebruik: geen enkel CSS-, JS-, PHP-, JSON- of HTML-bestand buiten deze mappen verwijst naar deze zeven fonts. Verwijderen of verplaatsen breekt dus niets.

### 6.4 Geen font

| Map | Wat het is | Advies |
|---|---|---|
| `Delta/` | Een Linux-applicatiebundel van "Delta", een AI-code-editor (dev.zed.Delta): `install.sh`, gedeelde bibliotheken (`lib/*.so`) en iconen. Het programma (`bin/`) is al weggehaald. | Hoort niet in een fontmap en zou met de site gepubliceerd worden. Verwijderen of buiten de webroot zetten. |

Bron FFL: `License/FFL.txt` in de mappen zelf (versie 2.0). Een eerdere versie (v1.0) staat op github.com/yakoobkhedri/fontshare (Licenses.html).

## 7. Nieuwe fonts van 14-12-2026 (push "Nieuwe fonts backbone")

Gecontroleerd: de name-tabel van elk bestand (copyright, licentie, licentie-URL, fsType), het licentiebestand in de map, en de Nederlandse tekens ë ï ö é è ü ’ ‘ “ ” – — … €. De illustrator leest alleen bestanden die direct in `multimedia/fonts/` staan, en de overzet naar een site gebruikt alleen de bestandsnaam. Daarom is van elk geldig font een **ongewijzigde** woff2 gemaakt, zonder subset, in de hoofdmap. De naam blijft dus gelijk, ook bij een Reserved Font Name. De bronmappen zijn blijven staan.

### 7.1 Groen

| Font | Licentie | NL-tekens | In de illustrator als |
|---|---|---|---|
| Arimo (4 stijlen) | Apache 2.0, fsType 8 | volledig | `Arimo-*.woff2` |
| Ballet (variabel) | OFL 1.1 | volledig | `Ballet-Variable.woff2` |
| Caladea (4 stijlen) | Apache 2.0 | volledig | `Caladea-*.woff2` |
| Caramel | OFL 1.1 | volledig | `Caramel-Regular.woff2` |
| Carattere | OFL 1.1 | volledig | `Carattere-Regular.woff2` |
| Carlito Italic, Bold Italic | OFL 1.1, RFN "Carlito" | volledig | `Carlito-Italic.woff2`, `Carlito-BoldItalic.woff2` |
| Digital Numbers | OFL 1.1 | geen ’ ‘ “ ” – — … € (lcd-cijferfont) | `DigitalNumbers-Regular.woff2` |
| DotMatrix Expanded Italic | OFL 1.1 (name-tabel). `dot_matrix/OFL.txt` noemt per abuis "Tiny5", net als de repository van de maker. `OFL-DotMatrix.txt` heeft de juiste regel. | geen ’ ‘ “ ” – — … € | `DotMatrix-ExpandedItalic.woff2` |
| Fontdiner Swanky | Apache 2.0 | volledig | `FontdinerSwanky-Regular.woff2` |
| Goldman (Regular, Bold) | OFL 1.1 | volledig | `Goldman-*.woff2` |
| Quantico Italic, Bold Italic | OFL 1.1, RFN "Quantico" | volledig | `Quantico-Italic.woff2`, `Quantico-BoldItalic.woff2` |
| Rubik Vinyl | OFL 1.1 (licentieveld leeg, URL en OFL.txt wel) | volledig | `RubikVinyl-Regular.woff2` |
| Science Gothic (variabel) | OFL 1.1 | volledig | `ScienceGothic-Variable.woff2` (880 kB) |
| Slabo 27px | OFL 1.1 | volledig | `Slabo27px-Regular.woff2` |
| Tinos (4 stijlen) | Apache 2.0, fsType 8 | volledig | `Tinos-*.woff2` |
| Vesper Libre (4 gewichten) | OFL 1.1 | volledig | `VesperLibre-*.woff2` |
| Red Rose (bronmap) | OFL 1.1 | volledig | stond er al (PR 11) |

Dubbel: `charm/Ballet/` en `charm/Vesper_Libre/` zijn identiek aan `Ballet/` en `Vesper_Libre/`.

**Opgeruimd door Hendrik (14-12-2026):** `charm/` bestaat niet meer (Carattere en Fontdiner Swanky staan nu direct in de fontsmap, de dubbele Ballet en Vesper Libre zijn weg). `ColeoStudioMS33558-1.001/` en `CrimsonPro_Complete/` zijn verwijderd, net als `JetBrainsMono_Complete/Fonts/WEB/`. De licentiebestanden in de submappen hebben nu de fontnaam in hun bestandsnaam (bijv. `Red_Rose/RedRose-OFL.txt`, `aleo/ALeo SIL Open Font License.txt`, `JetBrainsMono_Complete/Fonts/OTF/JetBrains-OFL.txt`). De tabel hierboven noemt nog de oude bestandsnamen; de actuele staan in `backbone/multimedia/fonts/LICENTIE.txt`. De publicatiebuild herkent een licentiebestand aan OFL, LICENSE of LICENCE in de naam, ergens in de familiemap.

### 7.2 Rood: verplaatst naar `WebDesign/fonts-zonder-weblicentie/` (niet verwijderd)

| Font | Waarom |
|---|---|
| Orpheus Bold (Vasiliy Shishkin) | `Orpheus.txt` zegt alleen "Free for Personal and Commercial Use". Het copyright zegt "All rights reserved" en fsType 4 betekent dat insluiten alleen mag om te bekijken of af te drukken. Er is geen toestemming om het font door te geven of als webfont te gebruiken. Daarnaast ontbreken ë ï ö ’. |
| Samuel Morse | Er staat geen maker, copyright of licentie in het bestand en er is geen licentiebestand. Online is het niet terug te vinden. |

### 7.3 Uit de backbone gehaald door Hendrik (14-12-2026)

`Anita semi square.ttf` (het origineel; Anita NL blijft), `ChakraPetch-SemiBold.ttf`, `coelacanth/`, `Epilogue_Complete/`, `fira-code/`, `Literata_Complete/`, `Lora_Complete/`, `pinyon-script/`, `RedHatDisplay_Complete/`, `square-grotesk/`, de OTF-map van Crimson Pro, en Nordica Advanced op één bestand na. In `manifest.json` zijn de vermeldingen van Anita semi square en Chakra Petch weggehaald. In `websites/camporosas` staan beide nog.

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
- §6: licentiebestanden in de submappen, fontTools-name-tabellen, fontlibrary.org (Draughtsman A, Coelacanth), ctan.org (Coelacanth).
- §7: name-tabellen (fontTools), licentiebestanden in de nieuwe mappen, raw.githubusercontent.com/Gissio/font_DotMatrix (OFL.txt), zoektocht naar Orpheus (shishkin.ru, freeforfonts.com) en Samuel Morse (niets gevonden).
