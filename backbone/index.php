<!doctype html>
<!-- Productie: verwijder dev-tekst in kop-cel; geen links naar methodiek/. Zie LEESMIJ.txt -->
<html lang="nl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title id="HD-titel">Nieuwe site</title>
    <meta name="description" id="HD-omschrijving" content="Korte omschrijving van de site (±150 tekens) voor zoekmachines en linkvoorbeelden." />
    <link rel="manifest" href="manifest.webmanifest" />
    <meta name="theme-color" content="#1e293b" />
    <link rel="apple-touch-icon" href="icons/icon-192.png" />
        <!-- @examples-cat-start -->

    <meta name="cat-preset" content="kristal" />
    
<!-- @examples-cat-end -->
        <!-- @examples-css-start -->
    <link rel="stylesheet" href="scripts/standaard.css?v=1797030000" />
    <link rel="stylesheet" href="scripts/cam.css?v=1797040000" />
    <link rel="stylesheet" href="scripts/cam-demo.css?v=1796454166" />
    <link rel="stylesheet" href="scripts/cat-config.kristal.css?v=1796454166" />
    <link rel="stylesheet" href="scripts/cat.css?v=1796450627" />
    <link rel="stylesheet" href="scripts/cat-prisma.css?v=1796450627" />
    <link rel="stylesheet" href="scripts/cat-svg.css?v=1796450627" />
    <link rel="stylesheet" href="scripts/campo-hero.css?v=11" />
    <link rel="stylesheet" href="scripts/voorlees.css?v=1" />
    <link rel="stylesheet" href="scripts/cat-text.css?v=1" />
<!-- @examples-css-end -->
  </head>
  <body>
    <!-- Skiplink (WCAG 2.4.1): href wijst naar de eerste inhoudsrij na het menu; die rij krijgt tabindex="-1". -->
    <a class="skiplink" href="#s2"><span id="MN-naar-inhoud">Naar de inhoud</span></a>
    <div class="podium">
      <div></div>
      <div class="podium__midden">
        <div></div>
        <main class="podium__vulling">
          <!-- Voorleesknop (scripts/voorlees.js): eerst tikken, dan leest elke tekst zichzelf voor. -->
          <button type="button" class="voorlees-knop" data-voorlees-knop>
            <span class="voorlees-knop__icoon" aria-hidden="true">🔊</span>
            <span id="VL-welkom" data-voorlees-als="uit">Welkom, klik op een tekst om deze te beluisteren</span>
            <span id="VL-uit" data-voorlees-als="aan" hidden>Voorlezen staat aan. Klik hier om te stoppen</span>
          </button>

            

            

            <template id="cam-sjabloon">
  <div class="logobalk" inert>
    <div class="logobalk__binnen">
      <div class="logobalk__logo"><a href="#s1" class="rijz rijz--beeld" style="--i: 0"><img src="icons/icon-192.png" width="160" height="160" alt="Bedrijfsnaam" id="MN-logo-alt" data-role="menu" /></a></div>
      <div class="logobalk__naam"><a href="#s1" class="rijz rijz--tekst" style="--i: 0" id="MN-bedrijfsnaam" data-role="bedrijfsnaam">Bedrijfsnaam</a></div>
    </div>
  </div>
  <nav class="navbalk" aria-label="Hoofdmenu" inert>
    <div class="navbalk__binnen"><ul></ul></div>
  </nav>
</template>
<section class="sectie sectie--hero-kop" id="s1" aria-label="Menu over hero">
  <div class="inhoud"></div>
</section>
<section class="sectie" id="s2" tabindex="-1">
<div class="gridshell gridshell--g01" style="--g01-kol-menu-w: 288; --g01-kol-gal-w: 700">
              <aside class="cel kolom kolom--menu"></aside>
              <div class="cel kolom kolom--gallery"></div>
            </div>
</section>
<!-- @inject-hier -->
          <div class="geen-leeg"
            id="home"
            data-podium-hero
            data-podium-hero-beelden=""
            style="--hero-inset-mil: 0; --hero-rand-mil: 10; --hero-rand-kleur: #ffffff; --hero-veil-dekking: 0.28; --hero-veil-gradient: rgb(255 252 250); --hero-blur-mil: 0; --hero-wissel-ms: 8000; --hero-fade-ms: 1800"
            role="region"
            aria-label="Hero">
            <div class="hero-paneel hero-paneel--0 is-zichtbaar" data-hero-paneel>
              <h1 class="hero-paneel__glas hero-paneel__tagline">
                <span id="PR1-tagline" class="tekst-div" data-role="kop">Tagline van het bedrijf</span>
              </h1>
              <p class="hero-paneel__glas hero-paneel__extra" data-hero-blok="1">
                <span id="PR1-links-1" class="tekst-div" data-role="txt">Korte tekst links
(meerdere regels mogelijk)</span>
              </p>
              <p class="hero-paneel__glas hero-paneel__extra" data-hero-blok="2">
                <span id="PR1-rechts-1" class="tekst-div" data-role="txt">Korte tekst rechts
(meerdere regels mogelijk)</span>
              </p>
            </div>
            <!-- Pauzeknop (scripts/hero.js, WCAG 2.2.2): alleen zichtbaar als de beelden wisselen. -->
            <button type="button" class="hero-pauze" data-hero-pauze hidden>
              <span class="hero-pauze__icoon" data-hero-pauze-als="loopt" aria-hidden="true">⏸</span>
              <span class="hero-pauze__icoon" data-hero-pauze-als="pauze" aria-hidden="true" hidden>▶</span>
              <span id="PR1-pauze" data-hero-pauze-als="loopt">Beelden pauzeren</span>
              <span id="PR1-verder" data-hero-pauze-als="pauze" hidden>Beelden afspelen</span>
            </button>
          </div>

            <section class="sectie" id="s3">
              <div class="inhoud"></div>
            </section>

            <section class="sectie" id="s4">
              <div class="inhoud"></div>
            </section>

            <!-- Footer: wettelijk verplichte bedrijfsgegevens (KvK, adres, contact) en juridische pagina's.
                 Vul de [plaatshouders] in vóór publicatie. -->
            <footer class="geen-footer site-voet" data-aria-id="AR-voet" aria-label="Bedrijfsgegevens">
              <div class="geen-footer__binnen">
                <div class="geen-footer__blok">
                  <p><span id="FT-naam" class="tekst-div" data-role="txt">[Bedrijfsnaam]</span></p>
                  <p><span id="FT-adres" class="tekst-div" data-role="txt">[Straat en huisnummer], [postcode] [plaats]</span></p>
                  <p><span id="FT-contact" class="tekst-div" data-role="txt">[e-mailadres] · [telefoonnummer]</span></p>
                </div>
                <div class="geen-footer__blok">
                  <p><span id="FT-kvk" class="tekst-div" data-role="txt">KvK [nummer] · btw-id [nummer]</span></p>
                  <p><span id="FT-colofon" class="tekst-div" data-role="txt" data-vertaal="nee">[Naamsvermelding lettertypen, zie multimedia/fonts/LICENTIE.txt]</span></p>
                </div>
                <nav class="geen-footer__blok" data-aria-id="AR-voetlinks" aria-label="Voorwaarden en informatie">
                  <ul class="geen-footer__links">
                    <li><a href="privacy.html"><span id="FT-privacy" class="tekst-div" data-role="txt">Privacy</span></a></li>
                    <li><a href="voorwaarden.html"><span id="FT-voorwaarden" class="tekst-div" data-role="txt">Algemene voorwaarden</span></a></li>
                    <li><a href="herroepen.html"><span id="FT-herroepen" class="tekst-div" data-role="txt">Retourneren en herroepen</span></a></li>
                    <li><a href="toegankelijkheid.html"><span id="FT-toegankelijkheid" class="tekst-div" data-role="txt">Toegankelijkheid</span></a></li>
                  </ul>
                </nav>
              </div>
            </footer>

        </main>
        <div></div>
      </div>
      <div></div>
    </div>
    <script type="module" src="scripts/app.js?v=1796622335"></script>
    <script type="module" src="scripts/voorlees.js?v=1"></script>
  </body>
</html>
