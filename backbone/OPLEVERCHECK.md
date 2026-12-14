# Oplevercheck per klantsite

Loop deze lijst af vóór elke nieuwe site live gaat. De backbone regelt de techniek (WCAG 2.1 AA, fonts met licentie, geen trackers, data buiten de webroot, CSP). Wat hieronder staat, hangt af van de klant en kan geen code voor je doen.

Dit bestand wordt niet gepubliceerd (`.md` wordt geweigerd door `.htaccess` en nginx).

## 1. Bedrijfsgegevens (wettelijk verplicht)
- [ ] Footer: alle [plaatshouders] vervangen. Dat zijn bedrijfsnaam, bezoekadres, e-mail en telefoon, KvK-nummer en btw-id.
- [ ] `herroepen.html`: retouradres en termijnen ingevuld.
- [ ] `voorwaarden.html`: levertijden, verzendkosten, vervoerder en uitzonderingen op het herroepingsrecht (bijvoorbeeld maatwerk) ingevuld.
- [ ] Zoek in alle pagina's op `[` en controleer dat er geen plaatshouder is blijven staan.

## 2. Juridische teksten laten toetsen
- [ ] Algemene voorwaarden laten toetsen. Een goede basis zijn de modelvoorwaarden van Thuiswinkel.org (als de klant lid is) of de KvK-voorbeelden.
- [ ] Privacyverklaring: klopt de lijst met gegevens, doelen, bewaartermijnen en verwerkers (hosting, Mollie, mail)?
- [ ] Verwerkersovereenkomst met de hostingpartij afgesloten (AVG art. 28). De meeste hosters hebben er een standaard klaarliggen.
- [ ] Toegankelijkheidsverklaring (`toegankelijkheid.html`): datum, contact en bekende beperkingen bijgewerkt.

## 3. Webshop (als die erin zit)
- [ ] `<data-map>/webshop/config.php` aangemaakt vanuit `config.voorbeeld.php`, met `winkel_naam`, `verzendkosten_cent`, `gratis_vanaf_cent` en `bewaar_dagen`.
- [ ] `mail_van` en `mail_winkel` ingesteld. Zonder `mail_van` gaat er geen orderbevestiging of herroepingsbevestiging uit.
- [ ] Testmail ontvangen, en niet in de spam beland (SPF/DKIM van het afzenderdomein).
- [ ] Mollie: eerst een testbestelling met de test-API-sleutel, daarna één echte bestelling met de live-sleutel (en die terugbetalen).
- [ ] Herroepknop getest: bevestiging ontvangen door klant én winkel.
- [ ] Module is versie 1.3.0 of nieuwer.

## 4. Verkoop naar andere EU-landen?
Alleen nodig als de klant actief verkoopt aan consumenten buiten Nederland.
- [ ] Btw: boven € 10.000 per jaar aan EU-consumenten geldt het btw-tarief van het land van de klant. Aangifte via OSS (Belastingdienst).
- [ ] Taal: voorwaarden, bestelproces en bevestiging ook in de taal van dat land.
- [ ] Duitsland: volledig Impressum (naam, adres, vertegenwoordiger, register, btw-id), bereikbaar met één klik.
- [ ] Geen geoblocking: klanten uit andere EU-landen mogen niet geweigerd of omgeleid worden.

## 5. Techniek en beveiliging
- [ ] HTTPS werkt. `SITE_URL` staat ingesteld (canonical/hreflang).
- [ ] Data-map staat buiten de webroot. Controleer dat `/data/` en `/.historie/` een 404 geven.
- [ ] CSP-header actief (`.htaccess` of nginx). Controleer in de browserconsole dat er geen "Content Security Policy"-meldingen zijn.
- [ ] Externe diensten toegevoegd (kaart, video, analytics)? Voeg dan alleen dat domein toe aan de CSP en werk de privacyverklaring bij. Een tracker of cookie die niet strikt noodzakelijk is, vraagt een cookiebanner.
- [ ] Geen `Archief.zip`, backups of notities in de webroot.

## 6. Fonts
- [ ] Alle fonts in `multimedia/fonts/` staan in `LICENTIE.txt`, met licentie en bron.
- [ ] Fonts met verplichte naamsvermelding (zoals Anita NL, CC BY-SA) staan in de colofon (`FT-colofon`, `data-vertaal="nee"`).

## 7. Toegankelijkheid
- [ ] axe (of Lighthouse) geeft 0 meldingen op alle pagina's, desktop en mobiel.
- [ ] Toetsenbordtest: alles bereikbaar met Tab, focus is zichtbaar en Esc sluit menu's.
- [ ] Test met een echte schermlezer: NVDA (Windows) of Orca (Linux), en VoiceOver op een iPhone.
- [ ] Liefst ook één echte gebruiker met een beperking laten meekijken.
- [ ] Zoom tot 400%: niets valt weg en er is geen horizontaal scrollen.
- [ ] Knopstijlen (illustrator, paneel Knopstijl): de contrastindicator is voor elke stijl groen. Tekst op vlak en hover ≥ 4,5:1, focusring ≥ 3:1. Op lichte rijen een dekkende stijl (zoals `op-licht`), geen glas.
- [ ] Glas per rij: tekst op glaspanelen haalt 4,5:1, ook op de lichtste plek van de foto (glasdekking ≥ 0,7 bij een witte sluier).
- [ ] Geen tekstopmaak in de site-CSS: zoek op `[data-role` en `.tekst-div` met `color`, `font-*`, `letter-spacing` of `text-transform`. Alleen de rol `menu` mag daar.
- [ ] Voorleesknop: staat bij een eerste bezoek uit, gaat aan na een klik, en Esc stopt het voorlezen.

## 8. Vertalingen (als de site meertalig is)
- [ ] Nieuwe teksten vertaald. Het EN-blad meldt "0 nog niet vertaald".
- [ ] Juridische regels met `data-vertaal="nee"` kloppen in het NL-blad.

Opgeleverd op: ____________  Door: ____________  Klant akkoord: ____________
