# WCAG 2.1 AA-audit backbone + camporosas (11-12-2026)

**Toetskader.** European Accessibility Act. In Nederland is die omgezet in de Implementatiewet toegankelijkheidsvoorschriften, met ACM als toezichthouder op webwinkels. De technische norm is EN 301 549, en die verwijst naar WCAG 2.1 AA. Micro-ondernemingen die diensten leveren (minder dan 10 fte en een omzet of balans van hooguit €2 mln) zijn vrijgesteld.
- Bron: [ACM, e-handelsdiensten](https://www.acm.nl/nl/toegankelijkheid/toegankelijkheid-van-e-handelsdiensten-en-elektronische-communicatiediensten) en [Ondernemersplein](https://ondernemersplein.overheid.nl/wetten-en-regels/regels-voor-digitale-toegankelijkheid/).
- Controleer de grenzen per klant bij ACM of RVO. Dit is geen juridisch advies.

**Methode.**
- **Automatisch:** axe-core 4 op 5 pagina's × 2 viewports: camporosas NL en EN, galerij, webshop en backbone. Lighthouse gebruikt dezelfde axe-regels, dus die heb ik niet apart gedraaid.
- **Handmatig, in Chrome met een script:**
  - tabvolgorde en zichtbare focus;
  - contrast per tekst-id, uitgerekend;
  - `prefers-reduced-motion`;
  - toegankelijkheidsboom (SVG-tekst, alt-teksten, koppen);
  - zoom van 200% en 400%;
  - de webshopformulieren, beoordeeld uit de code.
- **Testomgeving:** een kopie met galerij en webshop geïnstalleerd. De echte site is niet aangeraakt.

**Kanttekening.** Automatische tests vinden ongeveer 30 tot 40% van de problemen. Een test met een echte schermlezer (NVDA of VoiceOver) en een echte gebruiker blijft nodig. Dat heb ik niet gedaan.

---

## A. Kritiek: blokkeert gebruik, harde fout

**A1. Tekst groeit niet mee met browserzoom (1.4.4 Tekst herschalen) [F, gemeten].**
- Gemeten bij zoom 100%, 200% en 400%:
  - de introtekst van PR2 blijft precies 17,6 schermpixels;
  - de menutekst blijft precies 13,7 schermpixels.
- Oorzaak: `--fh` hangt af van de vensterhoogte (`dvh`). Inzoomen maakt het venster in CSS-pixels kleiner, waardoor `--fh` evenredig krimpt.
- Gevolg: slechtzienden kunnen de tekst niet groter maken. Dit is precies de groep voor wie de wet bedoeld is.
- Dit raakt de kern van je schaalmethodiek, en daarom beslis jij de aanpak (zie §E).

**A2. PR2-boven is onzichtbaar, contrast 1,00:1 (1.4.3) [F].**
- De tekstkleur `ptxt` is gelijk aan de achtergrond van PR2.
- Bekend sinds 11-12, je wilde dit later zelf aanpassen. Voor de wet is het een harde fout.

**A3. Te weinig contrast in PR2 (1.4.3) [F].**
- Taupe `rgb(129,117,109)` op `rgb(240,232,224)` haalt 3,69:1. Voor normale tekst is 4,5:1 nodig, voor grote tekst 3:1.
  - Zakt onder de eis: PR2-s1/s2/s3-txt (23,8px op desktop) en PR2-lead op mobiel (20,3px).
  - Haalt de eis (grote tekst): PR2-lead op desktop en de nummers.
- De roze knop `rgb(250,2,124)` met lichte tekst haalt 3,23:1.
  - Vet 20,7px op desktop is goed.
  - Op mobiel wordt de tekst 16,2px, en dan zakt hij onder de eis.
- Voorstel (jouw kleuren, alleen donkerder):
  - taupe `rgb(110,99,93)` geeft 4,8:1;
  - roze `rgb(212,2,105)` geeft 4,3:1 op de lichte achtergrond, en met witte tekst 5,2:1.

## B. Hoog: wet geschonden, met omweg nog bruikbaar

**B1. Geen `<main>` en geen "naar inhoud"-link (2.4.1 Blokken omzeilen, 1.3.1) [F, axe].**
- Een toetsenbordgebruiker moet eerst langs 13 menuonderdelen.
- Oplossing: zet een `<main id="inhoud">` om de rijen en een skiplink die pas verschijnt bij focus.
- Dit geldt ook voor de backbone, dus voor elke nieuwe site.

**B2. Geen `<h1>` (1.3.1, beste praktijk) [F, axe].**
- De hero-tagline "Zijdebloemen voor thuis, …" is in feite de paginatitel.
- Voorstel: maak die tagline een `h1`, of zet er een visueel verborgen `h1` in.

**B3. Webshop: mandje en afrekenen (2.4.3, 4.1.3, 3.3.1) [F, code].**
- Na +, − of "Weg" wordt het mandje opnieuw getekend zonder focus. De toetsenbordgebruiker belandt dan bovenaan de pagina.
- De foutmelding "Vul naam en e-mail in" wordt niet voorgelezen.
  - Er ontbreekt `role="alert"`.
  - Er ontbreekt `aria-invalid` op het lege veld.
  - De focus gaat niet naar het veld.
- Het dialoogvenster heeft `aria-modal`, maar Tab kan eruit weglopen. Er is geen focusval.
- De knoppen "Minder", "Meer" en "Weg" zeggen niet om welk product het gaat. Beter is bijvoorbeeld "Minder Dahliaboeket".
- Wat al goed is:
  - de velden hebben echte labels en `autocomplete`;
  - Esc sluit het venster;
  - de focus keert terug naar waar je was.

**B4. Webshoptegels hebben een te lange of verkeerde naam (2.5.3) [F, axe].**
- Partnerknoppen heten "Partner, Intertoys", maar tonen andere tekst.
- Producttegels lezen alles achter elkaar voor: "€ 27,50DahliaboeketVolle bloemen…".
- Voorstel: geef de knop als naam de productnaam, met de prijs en omschrijving via `aria-describedby`.

**B5. Toegankelijkheidsverklaring ontbreekt [F].**
- De EAA verplicht dienstverleners om informatie over toegankelijkheid te geven.
- Voorstel:
  - een sjabloonpagina in de backbone (`toegankelijkheid.html`, NL en vertaalbaar);
  - inhoud: wat voldoet, wat niet, en een contactadres;
  - een link ernaar in de footer.

## C. Middel

**C1. Desktop INFO-knop zonder `aria-expanded` (4.1.2) [F].** De mobiele versie heeft het wel.

**C2. Submenu's verschijnen bij hover/focus (1.4.13) [A, niet volledig getest].**
- Met het toetsenbord zijn ze bereikbaar, want ze openen bij focus.
- Nog na te gaan: sluiten ze met Esc zonder dat de focus verspringt?

**C3. Logolink heet "Campo Rosas Campo Rosas" [F].** Twee afbeeldingen met dezelfde alt. Geef de tweede `alt=""`.

**C4. Focusrand is de browserstandaard (2.4.7 voldoet; 2.4.11 is pas WCAG 2.2).**
- Op foto's en de roze knop is die rand zwak zichtbaar.
- Voorstel: één eigen `:focus-visible`-stijl in de backbone (kleur en dikte in --fh).

**C5. Backbone: `.podium__vulling` scrollt maar is niet focusbaar (2.1.1) [F, axe].**
- Op een lege backbone kun je dat vlak niet met het toetsenbord scrollen.
- Het verdwijnt waarschijnlijk zodra er inhoud is. Wel met `tabindex="0"` borgen.

**C6. Galerij: `aria-*` op een element zonder rol [F, axe, "nog te beoordelen"].** `.gallery` heeft een aria-attribuut dat daar niet mag.

## D. In orde [F]
- `prefers-reduced-motion`: transities gaan naar 0s, de hero wisselt niet meer, er zijn geen CSS-animaties en geen SMIL op de pagina.
- SVG- en glyphtekst: de schermlezer hoort elke tekst één keer en als echte tekst. De lagen tellen niet dubbel.
- Taal: `<html lang>` per URL. Nog niet vertaalde tekst op /en/ heeft `lang="nl"`.
- Aria-labels zijn vertaalbaar (AR-).
- Afbeeldingen: het logo heeft een alt, en heroafbeeldingen zijn achtergrond, dus decoratief.
- Contrast van de hero-glaspanelen is ongeveer 16:1.
- Voorleesknop: toetsenbord, eigen focusrand, geen automatisch geluid.
- Reflow bij 400%: er verschijnt geen horizontale scrollbalk. Dat komt alleen doordat alles meekrimpt (zie A1).
- Opgelost tijdens de audit: de taalwisselaar heette "English" terwijl er "EN" staat (2.5.3). De naam is nu "EN, English".

## E. Beslissing voor Hendrik: A1 (zoom) binnen jouw methodiek

| Optie | Hoe | Voor | Tegen |
|---|---|---|---|
| **1. Ondergrens in rem (aanbevolen)** | `--fh: max(stage-h × 0.024, 1rem × f)`. Alleen de ondergrens is nieuw, en die volgt browserzoom en de lettergrootte-instelling van de gebruiker | Eén regel in standaard.css; overal blijft `calc(var(--fh) * k)` gelden; het ontwerp blijft gelijk zolang niet ingezoomd wordt | Bij sterk inzoomen verschuift de verhouding tekst/vlak. Daarom eerst testen bij 200% |
| 2. `--ui-scale` als gebruikersknop (A−/A+) | Naast de voorleesknop. Zet `--ui-scale` en onthoudt de keuze | Past 1-op-1 in je methodiek | Voldoet waarschijnlijk niet alleen: 1.4.4 verwacht dat browserzoom of tekstvergroting werkt |
| 3. Combinatie van 1 en 2 | | Meest gebruiksvriendelijk | Meer werk |

Dit is geen clamp. Het is een ondergrens, en technisch de enige manier waarop browserzoom nog effect heeft. Dat valt onder je eigen uitzondering "alleen als het technisch beter is".

## F. Voorgestelde volgorde (na akkoord)
1. A1 (optie 1, eerst op een kopie met screenshots) en A2/A3 (kleuren, alleen in dataroles.css en de campo-css).
2. B1, B2 en B5 in de backbone, zodat elke nieuwe site ze krijgt.
3. B3/B4 in de webshopmodule. Het versienummer gaat omhoog, de illustrator meldt de update.
4. De C-punten.
5. Hertest met axe en het script, en daarna een echte schermlezertest door een mens.

---
## G. Uitgevoerd: A1 zoom (11-12, keuze Hendrik: ondergrens --fh in rem)
- `standaard.css` (illustrator → backbone → camporosas): `--fh: max(podiumschaal, 1rem × --fh-min-rem × --ui-scale)`; `--fh-presentatie` volgt `--fh`. `--fh-min-rem: 1` is instelbaar.
- Gevolg ontdekt bij testen: bij 400% zoom paste de menubalk niet meer. Daarom schakelt het menu nu ook naar de hamburger bij een smal venster (`max-width: 45em`, em volgt zoom); `campo-menu.css` idem.
- Gemeten (schermpixels, desktop 1920×1080): 100% 25,9 → ongewijzigd; 200% 32; 300% 48; 400% 64 (was overal 25,9). Laptop 1366×768 bij 200%: 18,4 → 32. Liggende telefoon: 9,4 css-px → 16 (was te klein).
- Bij 100%: desktop, laptop, telefoon en tablet pixel-identiek aan vóór de wijziging (screenshotvergelijking).
- Restpunt: bij 400% loopt het hero-glaspaneel over de rechterrand (tekst blijft leesbaar).
- Restpunt opgelost (11-12): hero-paneel op 58% gecentreerd kreeg een eigen max-breedte (`campo-hero.css`, `84% − 2,5rem`, met de specificiteit van de bestaande regel). Bij 300/400% zoom valt het paneel nu binnen beeld. Bijvangst: op telefoon en tablet stond het paneel bij 100% al over de rechterrand; ook dat is nu weg (de tagline breekt daar één regel eerder af). Desktop en laptop bij 100%/200%: pixel-identiek.

## H. Planning (Hendrik, 11-12)
Na fase 5 oppakken, niet eerder:
- de resterende harde WCAG-punten: A2/A3 kleuren, B1–B5 (main/skiplink/h1, webshop, verklaring), daarna de C-punten;
- de juridische check: AVG/privacy, regels voor webwinkels en fontlicenties.
Doel: volledige WCAG 2.1 AA als standaard van de backbone, zodat klanten zich nooit zorgen hoeven te maken over onwettelijkheid.

---
## I. Uitgevoerd: overige punten (11-12, akkoord Hendrik "Ja graag")
Backups: `.historie/wcag-rest-20261211/`. Getest op een verse kopie van het project.

| Punt | Wat er nu is | Bestanden |
|---|---|---|
| A2 PR2-boven | **Niet aangepast** (jouw keuze). Voorstel: tekst in `--pr2-roze` (#c80263, 4,75:1), net als het oude ontwerp, of `ptxt` een donkere kleur geven. | — |
| A3 contrast | Taupe → `#6e635d` (4,8:1), roze → `#c80263` (4,75:1), als `--pr2-taupe` / `--pr2-roze`. De nummers (mtxt, grote tekst, 3,7:1) voldeden al. | campo-pr2.css |
| B1 main + skiplink | `.podium__vulling` is nu `<main>`, zonder layoutwijziging (screenshots pixel-identiek). "Naar de inhoud" (`MN-naar-inhoud`) is de eerste link; het doel heeft `tabindex="-1"` (camporosas `#PR1`, backbone `#s2`). | standaard.css, index.php (backbone + site), modules |
| B2 h1 | De hero-tagline is `<h1>`, zonder visueel verschil. | index.php |
| B3 webshop | Mandje: focus blijft op dezelfde knop (of naar de titel als de regel weg is); wijzigingen worden voorgelezen. Foutmelding met `role="alert"`, `aria-invalid` en focus naar het veld; e-mailformaat wordt gecontroleerd. Focusval in het venster. "In mandje" wordt voorgelezen. | mandje.js, overlay.js, product.js (webshop 1.2.0) |
| B4 tegels | Naam = zichtbare tekst met spaties ("€ 27,50 Dahliaboeket Volle bloemen…"), foto `alt=""` als de naam er al staat; partnertegel meldt "(partner, opent in een nieuw venster)". | gallery.js |
| B5 verklaring | `toegankelijkheid.html` in de backbone (sjabloon met [PLAATSHOUDERS]) en ingevuld voor camporosas ("voldoet gedeeltelijk"). Link: camporosas INFO-menu (`MN-toegankelijkheid`), backbone footer (`FT-toegankelijkheid`). | toegankelijkheid.html, standaard.css (`.tekstpagina`) |
| C1/C2 | Submenu-knoppen krijgen `aria-expanded`; Esc sluit een open submenu en zet de focus op de knop; Enter opent weer. | menubalk.js, standaard.css |
| C3 | Logo-afbeelding `alt=""`, de link heet nu één keer "Campo Rosas". | index.php |
| C4 | Eén focusrand voor de hele backbone (donker met lichte halo, in --fh). Eigen focusstijlen van een site winnen. | standaard.css |
| C5 | Opgelost doordat de backbone nu focusbare inhoud heeft (axe: geen melding). | — |
| C6 | `.gallery` heeft `role="group"` (galerij 1.1.0, webshop 1.2.0). | galerij.html, webshop.html |

**Hertest**
- axe (alle regels) geeft 0 fouten op: camporosas NL/EN, backbone, webshop (dicht en met het mandje open), galerij en beide toegankelijkheidspagina's, desktop en mobiel.
- Screenshots tonen alleen de bedoelde verschillen: de PR2-kleuren en de footerlink in de backbone.

**Nog open**
- A2 (jouw keuze).
- EN-teksten voor `MN-naar-inhoud` en `MN-toegankelijkheid`.
- Contactgegevens en reactietermijn in `toegankelijkheid.html`.
- Een test met een echte schermlezer.
- Galerij en webshop staan nog niet op de echte camporosas: installeer ze opnieuw (versie 1.2.0 / 1.1.0) zodra je ze plaatst.
- De camporosas-verklaring noemt de webwinkel. Klopt dat niet bij oplevering, haal die zin dan weg.
