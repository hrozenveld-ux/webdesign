# Juridische check backbone + camporosas (11-12-2026)

**Status.** Dit is een inventarisatie, geen juridisch advies. Ik heb de code en de bestanden van het project bekeken en de regels nagezocht bij openbare bronnen (KvK, Ondernemersplein, ACM, Microsoft). Ik heb nog niets aangepast.

**Labels.**
- [F] = vastgesteld in de code of de bestanden.
- [B] = volgens de genoemde bron.
- [A] = aanname of inschatting van mij.

**Ernst.**
- 🔴 = nu onwettig, of een direct risico op een claim.
- 🟠 = verplicht zodra de webwinkel live gaat.
- 🟢 = in orde, of alleen netjes om te doen.

---

## 1. Fontlicenties: 🔴 het grootste risico

**Wat er online gaat [F].** Alles wat in de webroot staat is te downloaden, ook fonts die geen enkele pagina gebruikt. Het risico zit dus niet alleen in het *gebruik*, maar ook in het *verspreiden* van bestanden.

**Fonts die camporosas echt laadt [F]**

| Font | Waar | Licentie (uit het bestand zelf) | Oordeel |
|---|---|---|---|
| Calibri / Calibri bold | campo-menu.css, dataroles.css (mtxt) | Microsoft, meegeleverd met Windows/Office | 🔴 Volgens Microsofts font-FAQ mogen fonts die met Windows of Office meekomen niet op een server worden gezet voor webgebruik. Een weblicentie loopt via Monotype. [B] |
| Anoxic, Ibiza Crystal | standaard.css (webshop-partnertegels) | "Personal use only" (deFharo, Billy Argel) | 🔴 Commercieel gebruik vraagt een betaalde licentie. |
| Anita semi-square | dataroles.css (ptxt) | CC BY-SA 4.0 | 🟠 Gebruik mag, maar met naamsvermelding (Gustavo Paz L.). BY-SA kan ook gelden voor afgeleide fontbestanden. Zet een regel in een colofon of de broncode. |
| Wence | campo-hero.css, dataroles.css | Creative Fabrica, "All rights reserved" | ❓ Mag alleen met een Creative Fabrica-licentie die webgebruik dekt. Heb je die gekocht? |

**Wel in de webroot, niet gebruikt [F]** (een greep uit camporosas en de backbone):
- **Personal use / demo:** CF The Rock Personal Use, Chemian Demo, TypoWriter Shaky Demo, Milton One Bold ("free for personal use only"), Red Thinker (deFharo), Platsten Demo, Stainy PersonalUseOnly.
- **Commercieel, zonder licentiebewijs in het project:** Serifique (MyFonts-EULA), MIB, Shady Lady, Georgia Bold Italic (Microsoft).
- **Vrij en in orde:** Foglihten (SIL OFL), Expletus Sans, Cinzel, Cormorant, Lusitana, Fenix, Neuton, Philosopher (Google Fonts, OFL) en Liberation (OFL). Zelf hosten mag; houd het OFL-bestand erbij.

**Voorstel**
1. Vervang Calibri door een vrije lookalike: **Carlito** (OFL, metrisch gelijk aan Calibri, dus de opmaak verschuift niet).
2. Vervang de partnerfonts Anoxic en Ibiza Crystal door een OFL-font, of koop de licenties.
3. Ga bij Wence na of er een licentie is.
4. Haal alle ongebruikte fonts uit de webroot van de sites. Ze blijven in de illustrator (lokaal, niet gepubliceerd).
   - Dit sluit aan op het publicatiefilter voor dist/ dat je "voor later" had staan: dat filter zou alleen fonts met een licentiebestand meenemen.
5. Leg per font een `LICENTIE.txt` vast (bron, licentie, factuur), zodat je het bij een klant kunt aantonen.

## 2. AVG en privacy

**In orde [F]**
- Geen Google Fonts, analytics, trackers of embeds van derden. 🟢
- localStorage wordt alleen gebruikt voor het mandje en de voorleesvoorkeur. Dat is functioneel, dus er is geen cookiebanner nodig. [B, Telecommunicatiewet art. 11.7a: alleen voor strikt noodzakelijke opslag] 🟢
- Bestellingen (naam, e-mail) staan buiten de webroot, in de data-map. 🟢

**Ontbreekt**
- **Privacyverklaring** 🟠, verplicht zodra je persoonsgegevens verwerkt (AVG art. 13). Daarin moet staan:
  - wie de verantwoordelijke is;
  - welke gegevens (naam, e-mail, bestelling, IP in serverlogs);
  - het doel en de grondslag (uitvoering van de overeenkomst);
  - hoe lang je de gegevens bewaart (fiscaal 7 jaar voor de administratie);
  - wie de ontvangers zijn (Mollie, de hostingpartij);
  - de rechten van de klant;
  - dat de klant kan klagen bij de Autoriteit Persoonsgegevens.
- **Bewaartermijn in de code** 🟠: bestellingen worden nu voor altijd bewaard [F]. Voorstel: maak een bewaartermijn instelbaar in config.php.
- **Verwerkersovereenkomst met de hostingpartij** 🟠. Bij Mollie zijn de rollen vastgelegd in hun eigen voorwaarden; controleer die per klant. [A]
- **Contactformulier**: er is er nu geen. Komt er wel een, dan geldt hetzelfde.

## 3. Webwinkelregels (consumentenrecht)

| Eis | Nu | Ernst |
|---|---|---|
| Bedrijfsgegevens op de site: naam, adres, KvK-nummer, btw-id, e-mail en telefoon [B, ACM] | camporosas heeft geen footer; de backbone heeft plaatshouders | 🔴 Verplicht voor elke zakelijke site, ook zonder webwinkel |
| Bestelknop met tekst als "Bestelling met betalingsverplichting" of "Nu betalen" [B] | De knop heet "Afrekenen" [F] | 🟠 Zonder duidelijke knop kan de consument de koop aanvechten |
| Prijzen inclusief btw, verzendkosten vóór de bestelling | Prijs staat er; btw-vermelding en verzendkosten ontbreken [F] | 🟠 |
| Afleveradres | Wordt niet gevraagd [F] | 🟠 Functioneel gat: hoe lever je dan? |
| Informatie over het herroepingsrecht (14 dagen) en het modelformulier | Ontbreekt | 🟠 |
| **Herroepingsknop**, verplicht sinds 19 juni 2026 [B, KvK/Ondernemersplein]: online in twee stappen herroepen, met een ontvangstbevestiging | Ontbreekt | 🟠 Nieuw, en snel vergeten |
| Orderbevestiging op een duurzame drager (e-mail) | De code verstuurt geen e-mail [F] | 🟠 |
| Algemene voorwaarden vóór de bestelling beschikbaar | Ontbreken | 🟠 (verplicht als je ze gebruikt; bijna altijd nodig) |
| Link naar het EU-ODR-platform | Niet nodig: vervallen per 20 juli 2025 [B] | 🟢 Niet meer toevoegen |
| Toegankelijkheid (EAA) | Gebouwd, zie WCAG-AUDIT §I | 🟢 |

## 4. Voorstel voor de backbone (na jouw akkoord)

1. **Fonts:**
   - Carlito in plaats van Calibri;
   - ongebruikte en niet-gelicentieerde fonts uit de sites;
   - een `LICENTIE.txt` per font;
   - een naamsvermelding voor Anita.
2. **Footer in de backbone en camporosas:**
   - bedrijfsgegevens met plaatshouders (FT-…);
   - links naar Privacy, Algemene voorwaarden, Retourneren/herroepen en Toegankelijkheid.
3. **Sjabloonpagina's:** `privacy.html`, `voorwaarden.html` en `herroepen.html`, in dezelfde stijl als toegankelijkheid.html, met [PLAATSHOUDERS]. De juridische tekst zelf laat je per klant controleren, of je gebruikt de modellen van Thuiswinkel.org of de KvK.
4. **Webshop 1.3.0:**
   - de knop "Bestellen en betalen";
   - de vermelding "incl. btw" met verzendkosten;
   - een afleveradres;
   - een vinkje voor de akkoordverklaring met link naar de voorwaarden;
   - een orderbevestiging per e-mail;
   - een herroepingsfunctie (formulier in twee stappen plus een bevestigingsmail);
   - een instelbare bewaartermijn.

## 5. Uitgevoerd (11-12-2026, keuze "Alles uit §4, fonts eerst")

Backup van alle gewijzigde bestanden: `.historie/juridisch-20261211/`.

- **Fonts.** 30 fonts zonder weblicentie zijn uit de webroots gehaald en staan in `WebDesign/fonts-zonder-weblicentie/` (alleen proef in de illustrator). De overzet weigert die fonts met een 422-melding.
  - Calibri is vervangen door Carlito (zelfde maten) en Wence door Andika.
  - De webshop-partners gebruiken nu Cinzel Decorative en Josefin Sans.
  - Primer Print (CC0) is teruggezet.
  - Er staat een `LICENTIE.txt` per fontmap.
  - Het volledige overzicht staat in `FONT-POOL.md`.
  - De Anita-alternatieven Aldrich, Tomorrow, Quantico, Chakra Petch en Electrolize (alle OFL) staan in de fontmappen, zodat je ze kunt bekijken.
- **PR2-boven** is roze #c80263.
- **Footer** (camporosas + backbone): naam, adres, contact, KvK/btw, colofon met naamsvermelding voor Anita, en links naar privacy, voorwaarden, herroepen en toegankelijkheid. De **[plaatshouders] moeten nog worden ingevuld**.
- **Sjabloonpagina's** `privacy.html`, `voorwaarden.html` (CONCEPT, laten toetsen) en `herroepen.html`. Die laatste heeft de herroepknop (2 stappen), het formulier, een bevestiging met datum, tijd en kenmerk, en het modelformulier. Script: `scripts/herroepen.js`. Zonder webshop valt het terug op mail.
- **Webshop 1.3.0**:
  - afleveradres verplicht;
  - akkoord met voorwaarden;
  - knop "Bestellen en betalen";
  - subtotaal, verzendkosten en totaal inclusief btw;
  - orderbevestiging per mail (één keer);
  - endpoint `herroepen`, met bevestiging aan de klant en een kopie aan de winkel;
  - bewaartermijn voor opruimen (`bewaar_dagen`).
  
  Nieuwe instellingen in `config.php`: `winkel_naam`, `verzendkosten_cent`, `gratis_vanaf_cent`, `mail_van`, `mail_winkel` en `bewaar_dagen`. Zonder `mail_van` wordt geen mail verstuurd.
- **Getest:**
  - axe (WCAG 2.1 AA) geeft 0 meldingen op home NL/EN, privacy, voorwaarden, herroepen, toegankelijkheid en backbone, op desktop en mobiel;
  - geen 404's en geen fontfouten;
  - herroep- en bestelflow werken, de mail is via een stub gecontroleerd.
  
  Mollie kon hier niet worden getest.
- **Nog open:**
  - plaatshouders invullen;
  - voorwaarden laten toetsen;
  - geïnstalleerde sites bijwerken naar webshop 1.3.0;
  - EN-teksten voor FT-/AR-;
  - `dist/` en `convert/` bevatten nog fonts zonder weblicentie (publicatiefilter);
  - de kristal-config en `fontart-slot.css` verwijzen naar een niet-bestaande map `../fonts-proef/` (oud en onschuldig, maar opruimen).
