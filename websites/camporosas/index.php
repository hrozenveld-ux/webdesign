<?php /* Zonder rewrite/dev-router (kale php -S): toch per pagina renderen. Niet weghalen. */ if (!defined('TAAL_SJABLOON')) { require __DIR__ . '/scripts/pagina-zelf.php'; } ?>
<!DOCTYPE html>
<html lang="nl">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title id="HD-titel">Campo Rosas</title>
    <meta name="description" id="HD-omschrijving" content="Zijdebloemen voor thuis, bedrijf en bijzondere momenten">
    <!-- Titel en omschrijving per pagina (scripts/taal-render.php zet ze in de paginatitel en de description). -->
    <meta name="pagina-titel" data-pagina="bruidswerk" id="HD-titel-bruidswerk" content="Bruidswerk | Campo Rosas">
    <meta name="pagina-omschrijving" data-pagina="bruidswerk" id="HD-omschrijving-bruidswerk" content="Bruidsboeket, corsages en tafelstukken van zijdebloemen, te huur of te koop">
    <meta name="pagina-titel" data-pagina="rouwwerk" id="HD-titel-rouwwerk" content="Rouwwerk | Campo Rosas">
    <meta name="pagina-omschrijving" data-pagina="rouwwerk" id="HD-omschrijving-rouwwerk" content="Rouwstukken en rouwboeketten van zijdebloemen, met rust en zorg gemaakt">
    <meta name="pagina-titel" data-pagina="abonnementen" id="HD-titel-abonnementen" content="Abonnementen | Campo Rosas">
    <meta name="pagina-omschrijving" data-pagina="abonnementen" id="HD-omschrijving-abonnementen" content="Elke maand een nieuw bloemstuk van zijde voor je bedrijf, geplaatst en gewisseld door Campo Rosas">
    <meta name="pagina-titel" data-pagina="over" id="HD-titel-over" content="Over ons | Campo Rosas">
    <meta name="pagina-omschrijving" data-pagina="over" id="HD-omschrijving-over" content="Wie Campo Rosas is en hoe wij zijdebloemen maken">
    <meta name="pagina-titel" data-pagina="contact" id="HD-titel-contact" content="Contact | Campo Rosas">
    <meta name="pagina-omschrijving" data-pagina="contact" id="HD-omschrijving-contact" content="Maak een afspraak of stel je vraag aan Campo Rosas in Oude Pekela">
    <meta name="pagina-titel" data-pagina="webshop" id="HD-titel-webshop" content="Webshop | Campo Rosas">
    <meta name="pagina-omschrijving" data-pagina="webshop" id="HD-omschrijving-webshop" content="De webshop van Campo Rosas opent binnenkort">
    <link rel="manifest" href="manifest.webmanifest">
    <meta name="theme-color" content="#f0e8e0">
    <link rel="apple-touch-icon" href="icons/icon-192.png">
    <!-- @examples-cat-start -->
    <meta name="cat-preset" content="kristal">
    <!-- @examples-cat-end -->
    <!-- @examples-css-start -->
    <link rel="stylesheet" href="scripts/standaard.css?v=1797030000">
    <link rel="stylesheet" href="scripts/cam.css?v=1796281860">
    <link rel="stylesheet" href="scripts/cat-text.css?v=2">
    <link rel="stylesheet" href="scripts/cat-svg.css?v=1">
    <link rel="stylesheet" href="scripts/dataroles.css?v=1797256515">
<!-- @examples-css-end -->
    <link rel="stylesheet" href="scripts/voorlees.css?v=3">
    <!-- site-eigen opmaak (globaal → menubalk → PR1…PR7 → footer); laadt als laatste -->
    <link rel="stylesheet" href="scripts/campo.css?v=16">
</head>
  <body>
    <a class="skiplink" href="#PR1"><span id="MN-naar-inhoud" data-role="txt" class="tekst-div">Naar de inhoud</span></a>
<div id="cat-svg-defs" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
    <filter id="cat-svg-glow" x="-35%" y="-35%" width="170%" height="170%" color-interpolation-filters="sRGB">
      <fegaussianblur in="SourceAlpha" stddeviation="0.8" result="blur"></fegaussianblur>
      <feflood flood-color="#e8f4ff" flood-opacity="0.55" result="flo"></feflood>
      <fecomposite in="flo" in2="blur" operator="in" result="glow"></fecomposite>
      <femerge>
        <femergenode in="glow"></femergenode>
        <femergenode in="SourceGraphic"></femergenode>
      </femerge>
    </filter>
    <filter id="cat-svg-prisma" x="-45%" y="-45%" width="190%" height="190%" color-interpolation-filters="sRGB">
      <fegaussianblur in="SourceGraphic" stddeviation="0.35" result="b"></fegaussianblur>
      <feoffset in="b" dx="-0.6" dy="0" result="offR"></feoffset>
      <feflood flood-color="#ff6eb4" flood-opacity="0.45" result="cR"></feflood>
      <fecomposite in="cR" in2="offR" operator="in" result="chR"></fecomposite>
      <feoffset in="b" dx="0.6" dy="0" result="offB"></feoffset>
      <feflood flood-color="#6ec8ff" flood-opacity="0.5" result="cB"></feflood>
      <fecomposite in="cB" in2="offB" operator="in" result="chB"></fecomposite>
      <femerge>
        <femergenode in="chR"></femergenode>
        <femergenode in="chB"></femergenode>
        <femergenode in="SourceGraphic"></femergenode>
      </femerge>
    </filter>
    <filter id="cat-svg-spark-soft" x="-40%" y="-50%" width="180%" height="200%" color-interpolation-filters="sRGB">
      <fegaussianblur in="SourceGraphic" stddeviation="0.28" result="blur"></fegaussianblur>
      <fecomponenttransfer in="blur" result="boost">
        <fefunca type="linear" slope="1.15" intercept="-0.08"></fefunca>
      </fecomponenttransfer>
      <femerge>
        <femergenode in="boost"></femergenode>
        <femergenode in="SourceGraphic"></femergenode>
      </femerge>
    </filter>
    <filter id="cat-svg-float" x="-40%" y="-60%" width="180%" height="220%" color-interpolation-filters="sRGB">
      <fegaussianblur in="SourceAlpha" stddeviation="0.5" result="blur"></fegaussianblur>
      <feoffset in="blur" dx="0" dy="0.6" result="off"></feoffset>
      <feflood flood-color="#000000" flood-opacity="0.25" result="col"></feflood>
      <fecomposite in="col" in2="off" operator="in" result="shadow"></fecomposite>
      <femerge>
        <femergenode in="shadow"></femergenode>
        <femergenode in="SourceGraphic"></femergenode>
      </femerge>
    </filter>
    <filter id="cat-svg-lift-blur" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB">
      <fegaussianblur in="SourceGraphic" stddeviation="0.45"></fegaussianblur>
    </filter>
    <filter id="cat-svg-glint" x="-120%" y="-120%" width="340%" height="340%" color-interpolation-filters="sRGB">
      <fedropshadow dx="0" dy="-0.35" stddeviation="0.22" flood-color="#ffffff" flood-opacity="0.92"></fedropshadow>
      <fedropshadow dx="0" dy="0.35" stddeviation="0.22" flood-color="#ffffff" flood-opacity="0.92"></fedropshadow>
      <fedropshadow dx="-0.35" dy="0" stddeviation="0.22" flood-color="#d2ebff" flood-opacity="0.88"></fedropshadow>
      <fedropshadow dx="0.35" dy="0" stddeviation="0.22" flood-color="#d2ebff" flood-opacity="0.88"></fedropshadow>
      <fedropshadow dx="-0.24" dy="-0.24" stddeviation="0.12" flood-color="#ffffff" flood-opacity="0.55"></fedropshadow>
      <fedropshadow dx="0.24" dy="0.24" stddeviation="0.12" flood-color="#ffffff" flood-opacity="0.55"></fedropshadow>
      <fedropshadow dx="0" dy="0" stddeviation="2.2" flood-color="#ffffff" flood-opacity="0.48" result="halo"></fedropshadow>
      <femerge>
        <femergenode in="halo"></femergenode>
        <femergenode in="SourceGraphic"></femergenode>
      </femerge>
    </filter>
  </defs></svg></div>
    <div class="podium">
      <div></div>
      <div class="podium__midden">
        <div></div>
        <main class="podium__vulling">
          <header class="menubalk--1 menubalk--campo" data-aria-id="AR-hoofdmenu" aria-label="Hoofdmenu">
            <div class="menubalk__binnen">
              <a class="menubalk__merk" href="#PR1">
                <span class="menubalk__logo menubalk__beeld">
                  <img src="multimedia/menu/logo-taupe.png" width="160" height="160" alt="">
                </span>
                <span class="menubalk__naam menubalk__beeld">
                  <img src="multimedia/menu/titel-fuchsia.png" width="640" height="102" alt="Campo Rosas" id="MN-merk-alt" data-role="menu">
                </span>
              </a>
              <nav class="menubalk__nav menubalk__nav--rij" data-aria-id="AR-hoofdnavigatie" aria-label="Hoofdnavigatie">
                <a href="#PR1"><span id="MN-home" class="tekst-div" data-role="menu">Home</span></a>
                <a href="webshop/" data-pagina-link="webshop"><span id="MN-webshop" class="tekst-div" data-role="menu">Webshop</span></a>
                <!-- Koppen Particulier/Zakelijk/Info verwijzen nergens naar: ze klappen alleen open. -->
                <div class="menubalk__groep menubalk__groep--has-sub">
                  <button type="button" class="menubalk__knop">
                    <span id="MN-particulier" class="tekst-div" data-role="menu">Particulier</span>
                  </button>
                  <ul class="menubalk__sub" data-aria-id="AR-particulier" aria-label="Particulier">
                    <li>
                      <a href="bruidswerk/" data-pagina-link="bruidswerk"><span id="MN-bruidswerk" class="tekst-div" data-role="menu">Bruidswerk</span></a>
                    </li>
                    <li>
                      <a href="rouwwerk/" data-pagina-link="rouwwerk"><span id="MN-rouwwerk" class="tekst-div" data-role="menu">Rouwwerk</span></a>
                    </li>
                  </ul>
                </div>
                <div class="menubalk__groep menubalk__groep--has-sub">
                  <button type="button" class="menubalk__knop">
                    <span id="MN-zakelijk" class="tekst-div" data-role="menu">Zakelijk</span>
                  </button>
                  <ul class="menubalk__sub" data-aria-id="AR-zakelijk" aria-label="Zakelijk">
                    <li>
                      <a href="abonnementen/" data-pagina-link="abonnementen"><span id="MN-abonnementen" class="tekst-div" data-role="menu">Abonnementen</span></a>
                    </li>
                  </ul>
                </div>
                <div class="menubalk__groep menubalk__groep--has-sub menubalk__groep--info">
                  <button type="button" class="menubalk__knop">
                    <span id="MN-info" class="tekst-div" data-role="menu">Info</span>
                  </button>
                  <ul class="menubalk__sub" data-aria-id="AR-info" aria-label="Info">
                    <li>
                      <a href="contact/" data-pagina-link="contact"><span id="MN-contact" class="tekst-div" data-role="menu">Contact</span></a>
                    </li>
                    <li>
                      <a href="over/" data-pagina-link="over"><span id="MN-over" class="tekst-div" data-role="menu">Over</span></a>
                    </li>
                    <li>
                      <a href="toegankelijkheid.html"><span id="MN-toegankelijkheid" class="tekst-div" data-role="menu">Toegankelijkheid</span></a>
                    </li>
                  </ul>
                </div>
                <span class="menubalk__talen" data-talen></span>
              </nav>
              <div class="menubalk__mobiel">
                <button type="button" class="menubalk__hamburger" aria-expanded="false" aria-controls="menubalk-paneel-campo" data-aria-id="AR-menu-openen" aria-label="Menu openen">
                  <span></span>
                  <span></span>
                  <span></span>
                </button>
              </div>
            </div>
            <div id="menubalk-paneel-campo" class="menubalk__paneel" hidden>
              <a href="#PR1"><span class="tekst-div" data-tekst-for="MN-home" data-role="menu">Home</span></a>
              <a href="webshop/" data-pagina-link="webshop"><span class="tekst-div" data-tekst-for="MN-webshop" data-role="menu">Webshop</span></a>
              <button type="button" class="menubalk__knop" aria-expanded="false" aria-controls="menubalk-mob-particulier">
                <span class="tekst-div" data-tekst-for="MN-particulier" data-role="menu">Particulier</span>
              </button>
              <ul class="menubalk__sub-mob" id="menubalk-mob-particulier" hidden>
                <li>
                  <a href="bruidswerk/" data-pagina-link="bruidswerk"><span class="tekst-div" data-tekst-for="MN-bruidswerk" data-role="menu">Bruidswerk</span></a>
                </li>
                <li>
                  <a href="rouwwerk/" data-pagina-link="rouwwerk"><span class="tekst-div" data-tekst-for="MN-rouwwerk" data-role="menu">Rouwwerk</span></a>
                </li>
              </ul>
              <button type="button" class="menubalk__knop" aria-expanded="false" aria-controls="menubalk-mob-zakelijk">
                <span class="tekst-div" data-tekst-for="MN-zakelijk" data-role="menu">Zakelijk</span>
              </button>
              <ul class="menubalk__sub-mob" id="menubalk-mob-zakelijk" hidden>
                <li>
                  <a href="abonnementen/" data-pagina-link="abonnementen"><span class="tekst-div" data-tekst-for="MN-abonnementen" data-role="menu">Abonnementen</span></a>
                </li>
              </ul>
              <button type="button" class="menubalk__knop menubalk__knop--info-mob" aria-expanded="false" aria-controls="menubalk-mob-info">
                <span class="tekst-div" data-tekst-for="MN-info" data-role="menu">Info</span>
              </button>
              <ul class="menubalk__sub-mob" id="menubalk-mob-info" hidden>
                <li>
                  <a href="contact/" data-pagina-link="contact"><span class="tekst-div" data-tekst-for="MN-contact" data-role="menu">Contact</span></a>
                </li>
                <li>
                  <a href="over/" data-pagina-link="over"><span class="tekst-div" data-tekst-for="MN-over" data-role="menu">Over</span></a>
                </li>
                <li>
                  <a href="toegankelijkheid.html"><span class="tekst-div" data-tekst-for="MN-toegankelijkheid" data-role="menu">Toegankelijkheid</span></a>
                </li>
              </ul>
              <span class="menubalk__talen" data-talen></span>
            </div>
          </header>
          <!-- Voorleesknop (scripts/voorlees.js): eerst tikken, dan leest elke tekst zichzelf voor. -->
          <button type="button" class="voorlees-knop" data-voorlees-knop>
            <span class="voorlees-knop__icoon" aria-hidden="true">🔊</span>
            <span id="VL-welkom" data-voorlees-als="uit" data-role="txt" class="tekst-div">Welkom, klik op een tekst om deze te beluisteren</span>
            <span id="VL-uit" data-voorlees-als="aan" hidden data-role="txt" class="tekst-div">Voorlezen staat aan. Klik hier om te stoppen</span>
          </button>
          <!-- Vaste hero — buiten inject; examples/illustrator overschrijft dit niet. -->
          <div class="geen-leeg" id="PR1" tabindex="-1" data-pagina="home" data-podium-hero data-podium-hero-beelden="multimedia/images/hero1.webp,multimedia/images/hero2.png,multimedia/images/hero3.png" style="--hero-inset-mil: 0; --hero-rand-mil: 10; --hero-rand-kleur: #ffffff; --hero-veil-dekking: 0.35; --hero-veil-gradient: #ffffff; --hero-blur-mil: 0; --hero-wissel-ms: 8000; --hero-fade-ms: 1800" role="region" data-aria-id="AR-hero" aria-label="Welkom bij Campo Rosas">
            <div class="hero-paneel hero-paneel--0 is-zichtbaar" data-hero-paneel>
              <h1 class="hero-paneel__glas hero-paneel__tagline">
                <span id="PR1-tagline" class="tekst-div" data-role="ptxt">Zijdebloemen voor thuis, bedrijf en bijzondere momenten</span>
              </h1>
              <p class="hero-paneel__glas hero-paneel__extra" data-hero-blok="1">
                <span id="PR1-links-1" class="tekst-div" data-role="ptxt">Zijde met karakter
Voor de dag die je nooit vergeet
Sfeer zonder zorgen
Details die de ruimte maken</span>
              </p>
              <p class="hero-paneel__glas hero-paneel__extra" data-hero-blok="2">
                <span id="PR1-rechts-1" class="tekst-div" data-role="ptxt">Wij verhuren boeketten, maar wij verkopen ze ook.
Bekijk onze collecties en de abonnementen.
Maak eventueel een afspraak en kom langs.</span>
              </p>
            </div>
            <!-- Pauzeknop (scripts/hero.js, WCAG 2.2.2): alleen zichtbaar als de beelden wisselen. -->
            <button type="button" class="hero-pauze" data-hero-pauze hidden>
              <span class="hero-pauze__icoon" data-hero-pauze-als="loopt" aria-hidden="true">⏸</span>
              <span class="hero-pauze__icoon" data-hero-pauze-als="pauze" aria-hidden="true" hidden>▶</span>
              <span id="PR1-pauze" data-hero-pauze-als="loopt" data-role="txt" class="tekst-div">Beelden pauzeren</span>
              <span id="PR1-verder" data-hero-pauze-als="pauze" hidden data-role="txt" class="tekst-div">Beelden afspelen</span>
            </button>
          </div>

<!-- PR11: reels links (eigen 9:16-video's, wisselen automatisch) + verkooptekst rechts. Direct onder de hero.
     Reels toevoegen: zet de .mp4-bestanden in multimedia/reels/ en zet de namen, met komma's ertussen, in
     data-reel-beelden hieronder (zie multimedia/reels/LEESMIJ.txt). Leeg = het posterbeeld staat er als plaatshouder. -->
<section id="PR11" data-pagina="home" class="rij rij--licht rij--reels" aria-labelledby="PR11-kop">
              <div class="rij__binnen reels__binnen">
              <div class="reels" data-reels data-reel-beelden="multimedia/reels/pexels-boeket-schikken.mp4,multimedia/reels/pexels-vaas-gerbera.mp4">
                <div class="reels__vlak">
                  <img class="reels__poster" src="multimedia/images/collectie/tuinboeket.webp" width="683" height="512" alt="" loading="lazy" decoding="async">
                  <video class="reels__video" muted playsinline preload="none" hidden aria-label="Korte video uit het atelier van Campo Rosas"></video>
                  <!-- Iconen óp de video: geluid (standaard uit) en pauze (WCAG 2.2.2). Ook tikken op de video pauzeert.
                       De tekst in de knoppen is visueel verborgen, maar blijft de knopnaam voor schermlezers. -->
                  <div class="reels__iconen" hidden>
                    <button type="button" class="reels__icoonknop" data-reels-pauze>
                      <svg class="reels__svg" data-reels-als="loopt" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
                      <svg class="reels__svg" data-reels-als="pauze" hidden viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z"/></svg>
                      <span id="PR11-pauze" data-reels-als="loopt" data-role="txt" class="tekst-div reels__naam">Video pauzeren</span>
                      <span id="PR11-verder" data-reels-als="pauze" hidden data-role="txt" class="tekst-div reels__naam">Video afspelen</span>
                    </button>
                    <button type="button" class="reels__icoonknop" data-reels-geluid>
                      <svg class="reels__svg" data-reels-geluid-als="uit" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                      <svg class="reels__svg" data-reels-geluid-als="aan" hidden viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                      <span id="PR11-geluid-aan" data-reels-geluid-als="uit" data-role="txt" class="tekst-div reels__naam">Geluid aanzetten</span>
                      <span id="PR11-geluid-uit" data-reels-geluid-als="aan" hidden data-role="txt" class="tekst-div reels__naam">Geluid uitzetten</span>
                    </button>
                  </div>
                </div>
                <!-- Tijdelijk: rechtenvrije Pexels-video's (verse bloemen) tot de eigen reels er zijn. Daarna deze regel weghalen. -->
                <p class="reels__bron"><span id="PR11-bron" class="tekst-div" data-role="txt">Voorlopige sfeerbeelden via Pexels</span></p>
              </div>
              <div class="reels__tekst">
                <p class="rij__boven"><span id="PR11-boven" class="tekst-div" data-role="sub">Zijdebloemen uit Oude Pekela</span></p>
                <h2 class="rij__kop"><span id="PR11-kop" class="tekst-div" data-role="kop">Bloemen die blijven</span></h2>
                <p class="rij__lead"><span id="PR11-lead" class="tekst-div" data-role="txt">Een boeket van zijde ziet er na maanden nog net zo mooi uit als op de eerste dag. Koop het voor thuis, huur het voor je trouwdag of feest, of laat het elke maand wisselen in je bedrijf.</span></p>
                <ul class="reels__punten">
                  <li><span id="PR11-p1" class="tekst-div" data-role="txt">Met de hand gemaakt, in jouw kleuren</span></li>
                  <li><span id="PR11-p2" class="tekst-div" data-role="txt">Geen water, geen verwelken, geen pollen</span></li>
                  <li><span id="PR11-p3" class="tekst-div" data-role="txt">Huren of kopen, ook met een passende vaas</span></li>
                </ul>
                <p class="rij__actie rij__actie--rij">
                  <a class="campo-knop" data-knop="oudroze" href="#PR5"><span id="PR11-knop-collectie" class="tekst-div">Bekijk de collectie</span></a>
                  <a class="campo-knop" data-knop="mauve" href="contact/" data-pagina-link="contact"><span id="PR11-knop-afspraak" class="tekst-div">Maak een afspraak</span></a>
                </p>
              </div>
              </div>
            </section>

<div id="PR2" data-pagina="home" class="geen-gecentreerd pr2" style="width: calc(var(--xw) * 900); max-width: 100%; margin-inline: auto; align-self: center; --rij-h-mil: 400; height: calc(var(--xw) * 400); min-height: calc(var(--xw) * 400);">
              <div class="rij__binnen pr2__binnen">
              <div class="pr2__kopblok">
                <p class="pr2__boven">
                  <span id="PR2-boven" class="tekst-div" data-role="sub">Voor bedrijven</span>
                </p>
                <h2 class="pr2__kop">
                  <span id="PR2-kop" class="tekst-div" data-role="kop">Bloemstukken die meebewegen met jullie ruimte</span>
                </h2>
                <p class="pr2__lead">
                  <span id="PR2-lead" class="tekst-div" data-role="txt">Camporosas verhuurt zijden bloemstukken per abonnement. Elke maand wisselen we — zonder omkijken voor jullie.</span>
                </p>
              </div>
              <hr class="pr2__lijn">
              <div class="pr2__stappen">
                <div class="pr2__stap">
                  <p class="pr2__nr"><span id="PR2-s1-nr" class="tekst-div" data-role="mtxt">01</span></p>
                  <h3 class="pr2__stapkop">
                    <span id="PR2-s1-kop" class="tekst-div" data-role="ttl">Aanvragen</span>
                  </h3>
                  <p class="pr2__staptekst">
                    <span id="PR2-s1-txt" class="tekst-div" data-role="txt">Kies een abonnement dat past bij jullie locaties en budget.</span>
                  </p>
                </div>
                <div class="pr2__stap">
                  <p class="pr2__nr"><span id="PR2-s2-nr" class="tekst-div" data-role="mtxt">02</span></p>
                  <h3 class="pr2__stapkop">
                    <span id="PR2-s2-kop" class="tekst-div" data-role="ttl">Plaatsen</span>
                  </h3>
                  <p class="pr2__staptekst">
                    <span id="PR2-s2-txt" class="tekst-div" data-role="txt">Wij leveren het eerste bloemstuk en zetten het stijlvol neer.</span>
                  </p>
                </div>
                <div class="pr2__stap">
                  <p class="pr2__nr"><span id="PR2-s3-nr" class="tekst-div" data-role="mtxt">03</span></p>
                  <h3 class="pr2__stapkop">
                    <span id="PR2-s3-kop" class="tekst-div" data-role="ttl">Wisselen</span>
                  </h3>
                  <p class="pr2__staptekst">
                    <span id="PR2-s3-txt" class="tekst-div" data-role="txt">Elke maand een nieuwe compositie. Het vorige stuk nemen we mee.</span>
                  </p>
                </div>
              </div>
              <p class="pr2__actie">
                <a style="margin-top: calc(var(--xw) * 25);" class="pr2__knop campo-knop" data-knop="oudroze" href="abonnementen/" data-pagina-link="abonnementen">
                  <span id="PR2-knop" class="tekst-div">Bekijk abonnementen</span>
                </a>
              </p>
              </div>
            </div>

<!-- PR4–PR7: rijen in de stijl van PR1/PR2 (opmaak: scripts/campo.css, knoppen: data-knop).
     PR3 (bruidswerk/rouwwerk) is vervallen: die staan alleen op hun eigen pagina (PR8, PR9).
     PR4 = pagina abonnementen/, PR6 = pagina over/, PR7 = pagina contact/. Teksten zijn voorlopig: pas ze aan in de nl-sheet. -->
<section id="PR4" data-pagina="abonnementen" class="rij rij--licht rij--pagina" aria-labelledby="PR4-kop">
              <div class="rij__binnen">
              <div class="rij__kopblok">
                <p class="rij__boven"><span id="PR4-boven" class="tekst-div" data-role="sub">Abonnementen</span></p>
                <h1 class="rij__kop"><span id="PR4-kop" class="tekst-div" data-role="kop">Elke maand een nieuw bloemstuk</span></h1>
                <p class="rij__lead"><span id="PR4-lead" class="tekst-div" data-role="txt">Kies de grootte en het aantal plekken. Wij plaatsen, wisselen en nemen het vorige stuk weer mee.</span></p>
              </div>
              <ul class="rij__plannen">
                <li class="rij__plan">
                  <h3 class="rij__kaartkop"><span id="PR4-p1-kop" class="tekst-div" data-role="sub">Klein</span></h3>
                  <p class="rij__tekst"><span id="PR4-p1-txt" class="tekst-div" data-role="txt">Eén bloemstuk voor een balie, tafel of vensterbank.</span></p>
                </li>
                <li class="rij__plan">
                  <h3 class="rij__kaartkop"><span id="PR4-p2-kop" class="tekst-div" data-role="sub">Middel</span></h3>
                  <p class="rij__tekst"><span id="PR4-p2-txt" class="tekst-div" data-role="txt">Twee tot drie stukken voor ontvangst, vergaderruimte en kantine.</span></p>
                </li>
                <li class="rij__plan">
                  <h3 class="rij__kaartkop"><span id="PR4-p3-kop" class="tekst-div" data-role="sub">Op maat</span></h3>
                  <p class="rij__tekst"><span id="PR4-p3-txt" class="tekst-div" data-role="txt">Meerdere locaties of een eigen huisstijl. Wij maken een voorstel.</span></p>
                </li>
              </ul>
              <p class="rij__noot"><span id="PR4-noot" class="tekst-div" data-role="txt">Prijzen op aanvraag, afhankelijk van grootte en aantal.</span></p>
              <p class="rij__actie"><a class="campo-knop" data-knop="mauve" href="contact/" data-pagina-link="contact"><span id="PR4-knop" class="tekst-div">Vraag een voorstel aan</span></a></p>
              </div>
            </section>

<section id="PR5" data-pagina="home" class="rij rij--licht" aria-labelledby="PR5-kop">
              <div class="rij__binnen">
              <div class="rij__kopblok">
                <p class="rij__boven"><span id="PR5-boven" class="tekst-div" data-role="sub">Collectie</span></p>
                <h2 class="rij__kop"><span id="PR5-kop" class="tekst-div" data-role="kop">Een greep uit ons werk</span></h2>
              </div>
              <!-- Vier collecties als wegwijzer naar hun eigen pagina. Maatwerk krijgt later een link naar de galerij. -->
              <ul class="collectie collectie--vier">
                <li class="collectie__item"><a class="collectie__link" href="bruidswerk/" data-pagina-link="bruidswerk"><figure><img src="multimedia/images/collectie/tafelstuk-buiten.webp" width="800" height="600" alt="" loading="lazy" decoding="async"><figcaption><span id="PR5-c1" class="tekst-div" data-role="sub">Bruidswerk</span></figcaption></figure></a></li>
                <li class="collectie__item"><a class="collectie__link" href="rouwwerk/" data-pagina-link="rouwwerk"><figure><img src="multimedia/images/collectie/orchidee-goud.webp" width="432" height="324" alt="" loading="lazy" decoding="async"><figcaption><span id="PR5-c2" class="tekst-div" data-role="sub">Rouwwerk</span></figcaption></figure></a></li>
                <li class="collectie__item"><figure><img src="multimedia/images/collectie/pioen-lelie.webp" width="456" height="342" alt="" loading="lazy" decoding="async"><figcaption><span id="PR5-c3" class="tekst-div" data-role="sub">Maatwerk</span></figcaption></figure></li>
                <li class="collectie__item"><a class="collectie__link" href="webshop/" data-pagina-link="webshop"><figure><img src="multimedia/images/collectie/zomerboeket.webp" width="456" height="342" alt="" loading="lazy" decoding="async"><figcaption><span id="PR5-c4" class="tekst-div" data-role="sub">Webshop</span></figcaption></figure></a></li>
              </ul>
              <p class="rij__actie"><a class="campo-knop" data-knop="pruim" href="contact/" data-pagina-link="contact"><span id="PR5-knop" class="tekst-div">Maak een afspraak</span></a></p>
              </div>
            </section>

<section id="PR6" data-pagina="over" class="rij rij--foto rij--over rij--pagina" style="--glas-dekking: 0.7; --glas-blur-mil: 3; --rij-veil-kleur: #ffffff; --rij-veil-dekking: 0.35; --rij-rand-mil: 0; --rij-rand-kleur: #ffffff" aria-labelledby="PR6-kop">
              <div class="rij__binnen">
              <div style="background-color: rgb(255 240 240 / 0.65);" class="rij__paneel rij__kopblok">
                <p class="rij__boven"><span id="PR6-boven" class="tekst-div" data-role="sub">Over Campo Rosas</span></p>
                <h1 class="rij__kop"><span id="PR6-kop" class="tekst-div" data-role="kop">Zijde met karakter</span></h1>
                <p class="rij__lead"><span id="PR6-txt" class="tekst-div" data-role="txt">Campo Rosas maakt bloemstukken van zijde, met de hand en met oog voor kleur en ruimte. Omdat we stukken verhuren en opnieuw gebruiken, gaat er weinig verloren.</span></p>
                <p class="rij__actie"><a class="campo-knop" data-knop="eucalyptus" href="contact/" data-pagina-link="contact"><span id="PR6-knop" class="tekst-div">Kom kennismaken</span></a></p>
              </div>
              </div>
            </section>

<!-- PR8–PR10: eigen pagina's (data-pagina), foto + glaspanelen zoals PR3/hero (geen donkere vlakken). Alleen te zien op /bruidswerk/, /rouwwerk/ en /webshop/;
     scripts/taal-render.php laat ze op alle andere pagina's weg. Teksten voorlopig (nl-sheet). -->
<section id="PR8" data-pagina="bruidswerk" class="rij rij--foto rij--pagina rij--bruidswerk" style="--glas-dekking: 0.7; --glas-blur-mil: 3; --rij-veil-kleur: #e6f0f8; --rij-veil-dekking: 0.55; --rij-veil-dekking-tekst: 0.95; --rij-rand-mil: 0; --rij-rand-kleur: #ffffff" aria-labelledby="PR8-kop">
              <!-- Tijdschriftstijl: tekst los op de waas (geen panelen); linksonder een filmstrip naar de galerij. -->
              <div class="rij__binnen blad blad--links">
              <div class="blad__tekst">
                <div class="rij__kopblok">
                  <p class="rij__boven"><span id="PR8-boven" class="tekst-div" data-role="sub">Particulier</span></p>
                  <h1 class="rij__kop"><span id="PR8-kop" class="tekst-div" data-role="kop">Bruidswerk</span></h1>
                  <p class="rij__lead"><span id="PR8-lead" class="tekst-div" data-role="txt">Bruidsboeket, corsages en tafelstukken in jullie kleuren. Te huur of te koop, en na de trouwdag nog net zo mooi.</span></p>
                </div>
                <ul class="blad__lijst">
                  <li class="blad__item">
                    <h2 class="blad__kop"><span id="PR8-k1-kop" class="tekst-div" data-role="sub">Bruidsboeket</span></h2>
                    <p class="rij__tekst"><span id="PR8-k1-txt" class="tekst-div" data-role="txt">Een boeket dat past bij de jurk en bij jullie kleuren. Het verwelkt niet, ook niet op een lange dag.</span></p>
                  </li>
                  <li class="blad__item">
                    <h2 class="blad__kop"><span id="PR8-k2-kop" class="tekst-div" data-role="sub">Corsages</span></h2>
                    <p class="rij__tekst"><span id="PR8-k2-txt" class="tekst-div" data-role="txt">Voor de bruidegom, de getuigen en de ouders, in dezelfde stijl als het boeket.</span></p>
                  </li>
                  <li class="blad__item">
                    <h2 class="blad__kop"><span id="PR8-k3-kop" class="tekst-div" data-role="sub">Tafel en locatie</span></h2>
                    <p class="rij__tekst"><span id="PR8-k3-txt" class="tekst-div" data-role="txt">Tafelstukken en decoratie voor de ceremonie en het feest.</span></p>
                  </li>
                  <li class="blad__item">
                    <h2 class="blad__kop"><span id="PR8-huur-kop" class="tekst-div" data-role="sub">Huren of kopen</span></h2>
                    <p class="rij__tekst"><span id="PR8-huur-txt" class="tekst-div" data-role="txt">Huur je bloemen voor één dag, of koop ze en bewaar ze als herinnering. We bespreken samen wat het beste past.</span></p>
                  </li>
                </ul>
                <p class="rij__actie"><a class="campo-knop" data-knop="oudroze" href="contact/" data-pagina-link="contact"><span id="PR8-knop" class="tekst-div">Plan een afspraak</span></a></p>
                <!-- Filmstrip: illustratief (eigen beelden uit multimedia/images/collectie/), statisch.
                     href = galerij.html van de galerij-module; werkt zodra die module is toegevoegd. -->
                <a class="filmstrip" href="galerij.html">
                  <span class="filmstrip__label"><span id="PR8-galerij" class="tekst-div" data-role="txt">Bekijk de galerij voor inspiratie</span></span>
                  <span class="filmstrip__band"><img class="filmstrip__beeld" src="multimedia/images/collectie/tuinboeket.webp" alt="" loading="lazy" decoding="async"><img class="filmstrip__beeld" src="multimedia/images/collectie/avondtafel.webp" alt="" loading="lazy" decoding="async"><img class="filmstrip__beeld" src="multimedia/images/collectie/pioen-lelie.webp" alt="" loading="lazy" decoding="async"><img class="filmstrip__beeld" src="multimedia/images/collectie/zomerboeket.webp" alt="" loading="lazy" decoding="async"><img class="filmstrip__beeld" src="multimedia/images/collectie/tafelstuk-buiten.webp" alt="" loading="lazy" decoding="async"><img class="filmstrip__beeld" src="multimedia/images/collectie/orchidee-goud.webp" alt="" loading="lazy" decoding="async"></span>
                </a>
              </div>
              </div>
            </section>

<section id="PR9" data-pagina="rouwwerk" class="rij rij--foto rij--pagina rij--rouwwerk" style="--glas-dekking: 0.7; --glas-blur-mil: 3; --rij-veil-kleur: #e6f0f8; --rij-veil-dekking: 0.55; --rij-veil-dekking-tekst: 0.95; --rij-rand-mil: 0; --rij-rand-kleur: #ffffff" aria-labelledby="PR9-kop">
              <!-- Tijdschriftstijl: tekst los op de waas (geen panelen), rechts de scheve galerij-kaart. -->
              <div class="rij__binnen blad">
              <div class="blad__tekst">
                <div class="rij__kopblok">
                  <p class="rij__boven"><span id="PR9-boven" class="tekst-div" data-role="sub">Particulier</span></p>
                  <h1 class="rij__kop"><span id="PR9-kop" class="tekst-div" data-role="kop">Rouwwerk</span></h1>
                  <p class="rij__lead"><span id="PR9-lead" class="tekst-div" data-role="txt">Een blijvend bloemstuk, met rust en zorg gemaakt. Wij denken met u mee over vorm, kleur en tekst.</span></p>
                </div>
                <ul class="blad__lijst">
                  <li class="blad__item">
                    <h2 class="blad__kop"><span id="PR9-k1-kop" class="tekst-div" data-role="sub">Rouwstuk</span></h2>
                    <p class="rij__tekst"><span id="PR9-k1-txt" class="tekst-div" data-role="txt">Een bloemstuk voor op of bij de kist, in kleuren die passen bij wie u herdenkt.</span></p>
                  </li>
                  <li class="blad__item">
                    <h2 class="blad__kop"><span id="PR9-k2-kop" class="tekst-div" data-role="sub">Rouwboeket</span></h2>
                    <p class="rij__tekst"><span id="PR9-k2-txt" class="tekst-div" data-role="txt">Een boeket om mee te geven of neer te leggen.</span></p>
                  </li>
                  <li class="blad__item">
                    <h2 class="blad__kop"><span id="PR9-k3-kop" class="tekst-div" data-role="sub">Blijvende herinnering</span></h2>
                    <p class="rij__tekst"><span id="PR9-k3-txt" class="tekst-div" data-role="txt">Zijden bloemen blijven mooi. Na de uitvaart kunt u het bloemstuk mee naar huis nemen.</span></p>
                  </li>
                  <li class="blad__item">
                    <h2 class="blad__kop"><span id="PR9-rust-kop" class="tekst-div" data-role="sub">In alle rust</span></h2>
                    <p class="rij__tekst"><span id="PR9-rust-txt" class="tekst-div" data-role="txt">U hoeft nog niet alles te weten. Neem contact op, dan denken wij met u mee.</span></p>
                  </li>
                </ul>
                <p class="rij__actie"><a class="campo-knop" data-knop="mauve" href="contact/" data-pagina-link="contact"><span id="PR9-knop" class="tekst-div">Neem contact op</span></a></p>
              </div>
              <!-- Galerij-kaart: illustratieve momentopname (multimedia/images/galerij-snapshot.webp, eigen beelden).
                   href = galerij.html van de galerij-module; werkt zodra die module is toegevoegd. -->
              <a class="galerij-kaart" href="galerij.html">
                <span class="galerij-kaart__vel"><img class="galerij-kaart__beeld" src="multimedia/images/galerij-snapshot.webp" width="1200" height="860" alt="" loading="lazy" decoding="async"></span>
                <span class="galerij-kaart__label"><span id="PR9-galerij" class="tekst-div" data-role="txt">Bekijk onze galerij</span></span>
              </a>
              </div>
            </section>

<section id="PR10" data-pagina="webshop" class="rij rij--foto rij--pagina rij--webshop" style="--glas-dekking: 0.7; --glas-blur-mil: 3; --rij-veil-kleur: #ffffff; --rij-veil-dekking: 0.35; --rij-rand-mil: 0; --rij-rand-kleur: #ffffff" aria-labelledby="PR10-kop">
              <div class="rij__binnen">
              <div style="background-color: rgb(255 240 240 / 0.65);" class="rij__paneel rij__kopblok">
                <p class="rij__boven"><span id="PR10-boven" class="tekst-div" data-role="sub">Webshop</span></p>
                <h1 class="rij__kop"><span id="PR10-kop" class="tekst-div" data-role="kop">De webshop opent binnenkort</span></h1>
                <p class="rij__lead"><span id="PR10-lead" class="tekst-div" data-role="txt">Wil je nu al iets kopen of huren? Neem contact met ons op, dan helpen we je graag.</span></p>
              </div>
              <p class="rij__actie"><a class="campo-knop" data-knop="pruim" href="contact/" data-pagina-link="contact"><span id="PR10-knop" class="tekst-div">Neem contact op</span></a></p>
              </div>
            </section>

<section id="PR7" data-pagina="contact" class="rij rij--licht rij--pagina" aria-labelledby="PR7-kop">
              <div class="rij__binnen">
              <div class="rij__kopblok">
                <p class="rij__boven"><span id="PR7-boven" class="tekst-div" data-role="sub">Contact</span></p>
                <h1 class="rij__kop"><span id="PR7-kop" class="tekst-div" data-role="kop">Kom langs of stel je vraag</span></h1>
                <p class="rij__lead"><span id="PR7-lead" class="tekst-div" data-role="txt">Bel, mail, stuur een WhatsApp-bericht of gebruik het formulier. Een afspraak in het atelier kan ook.</span></p>
              </div>
              <!-- Vul vóór publicatie de [plaatshouders] in de href's in (zelfde gegevens als de footer). -->
              <p class="rij__actie rij__actie--rij">
                <a class="campo-knop" data-knop="leisteen" href="mailto:f.rozenveld.86@outlook.com"><span id="PR7-mail" class="tekst-div">Mail ons</span></a>
                <a class="campo-knop" data-knop="kaneel" href="tel:+31624271431"><span id="PR7-bel" class="tekst-div">Bel ons</span></a>
                <a class="campo-knop" data-knop="taupe" href="https://wa.me/31624271431" rel="noopener"><span id="PR7-whatsapp" class="tekst-div">WhatsApp</span></a>
              </p>
              <!-- Contactformulier (scripts/contact.js → php/contact.php). Alleen naam, e-mail en bericht;
                   het bericht gaat per e-mail naar Campo Rosas en wordt niet op de website bewaard. -->
              <form class="contact" data-contact novalidate aria-labelledby="PR7-form-kop">
                <h3 class="rij__kaartkop contact__kop"><span id="PR7-form-kop" class="tekst-div" data-role="sub">Of stuur ons een bericht</span></h3>
                <p class="contact__uitleg"><span id="PR7-form-uitleg" class="tekst-div" data-role="txt">Alle velden zijn verplicht.</span></p>
                <div class="contact__veld">
                  <label for="contact-naam"><span id="PR7-form-naam" class="tekst-div" data-role="txt">Naam</span></label>
                  <input id="contact-naam" name="naam" type="text" autocomplete="name" required minlength="2" maxlength="80" aria-describedby="contact-naam-fout">
                  <p class="contact__fout" id="contact-naam-fout" hidden><span id="PR7-fout-naam" class="tekst-div" data-role="txt">Vul je naam in (minimaal 2 tekens).</span></p>
                </div>
                <div class="contact__veld">
                  <label for="contact-email"><span id="PR7-form-email" class="tekst-div" data-role="txt">E-mailadres</span></label>
                  <input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="254" aria-describedby="contact-email-fout">
                  <p class="contact__fout" id="contact-email-fout" hidden><span id="PR7-fout-email" class="tekst-div" data-role="txt">Vul een geldig e-mailadres in, bijvoorbeeld naam@voorbeeld.nl.</span></p>
                </div>
                <div class="contact__veld">
                  <label for="contact-bericht"><span id="PR7-form-bericht" class="tekst-div" data-role="txt">Je bericht</span></label>
                  <textarea id="contact-bericht" name="bericht" rows="6" required minlength="10" maxlength="3000" aria-describedby="contact-bericht-fout"></textarea>
                  <p class="contact__fout" id="contact-bericht-fout" hidden><span id="PR7-fout-bericht" class="tekst-div" data-role="txt">Schrijf een bericht van minimaal 10 tekens.</span></p>
                </div>
                <!-- Honeypot: onzichtbaar voor mensen en schermlezers; bots vullen het in. -->
                <div class="contact__hp" aria-hidden="true">
                  <label for="contact-website">Website</label>
                  <input id="contact-website" name="website" type="text" tabindex="-1" autocomplete="off">
                </div>
                <p class="contact__privacy"><span id="PR7-form-privacy" class="tekst-div" data-role="txt">We gebruiken je gegevens alleen om je vraag te beantwoorden. Je bericht gaat per e-mail naar ons en wordt niet op de website bewaard.</span> <a href="privacy.html"><span id="PR7-form-privacylink" class="tekst-div" data-role="txt">Lees de privacyverklaring</span></a></p>
                <p class="rij__actie"><button type="submit" class="campo-knop" data-knop="bes"><span id="PR7-form-knop" class="tekst-div">Verstuur bericht</span></button></p>
                <div class="contact__melding" role="alert" data-contact-alert></div>
                <div class="contact__melding contact__melding--ok" role="status" tabindex="-1" data-contact-status></div>
                <!-- Teksten voor contact.js (via i18n vertaalbaar, nooit zichtbaar als bron). -->
                <div hidden>
                  <span id="PR7-msg-velden" class="tekst-div" data-role="txt" data-contact-msg="velden">Controleer de gemarkeerde velden.</span>
                  <span id="PR7-msg-bezig" class="tekst-div" data-role="txt" data-contact-msg="bezig">Je bericht wordt verstuurd…</span>
                  <span id="PR7-msg-ok" class="tekst-div" data-role="txt" data-contact-msg="ok">Dank je wel! Je bericht is verstuurd. We reageren zo snel mogelijk.</span>
                  <span id="PR7-msg-vaak" class="tekst-div" data-role="txt" data-contact-msg="vaak">Je hebt al een paar berichten gestuurd. Probeer het over een uur opnieuw, of bel ons.</span>
                  <span id="PR7-msg-stuk" class="tekst-div" data-role="txt" data-contact-msg="stuk">Versturen lukt nu niet. Bel of WhatsApp ons op 06 24 27 14 31.</span>
                </div>
              </form>
              </div>
            </section>

<!-- @inject-hier -->

          <!-- Footer: wettelijk verplichte bedrijfsgegevens (KvK, adres, contact) en juridische pagina's.
               Vul de [plaatshouders] in vóór publicatie. -->
          <footer class="geen-footer site-voet" data-aria-id="AR-voet" aria-label="Bedrijfsgegevens">
            <div class="geen-footer__binnen">
              <div class="geen-footer__blok">
                <p><span id="FT-naam" class="tekst-div" data-role="txt">Campo Rosas</span></p>
                <p><span id="FT-adres" class="tekst-div" data-role="txt">Industrieweg-West 4-B21, 9665 PX Oude Pekela</span></p>
                <p><span id="FT-contact" class="tekst-div" data-role="txt">f.rozenveld.86@outlook.com · 06 24 27 14 31</span></p>
              </div>
              <div class="geen-footer__blok">
                <p><span id="FT-kvk" class="tekst-div" data-role="txt">KvK [nummer] · btw-id [nummer]</span></p>
                <p><span id="FT-colofon" class="tekst-div" data-role="txt" data-vertaal="nee">Lettertype Anita NL: aangepaste versie (2026) van Anita semi-square door Gustavo Paz L., licentie CC BY-SA 4.0</span></p>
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
    <script type="module" src="scripts/app.js?v=6"></script>
    <script type="module" src="scripts/voorlees.js?v=3"></script>
    <script type="module" src="scripts/contact.js?v=2"></script>
    <script type="module" src="scripts/campo-reels.js?v=2"></script>
  </body>
</html>
