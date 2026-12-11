<?php
/** @var string $menuBase */
$menuBase = $menuBase ?? '';
$e = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
?>
<div class="centerkol-hero-paneel">
  <div class="hero-tekst">
    <p class="hero-tekst__overline">Zakelijk · Zijden bloemen</p>
    <h1 class="hero-tekst__titel">
      <span class="hero-tekst__accent">Niet zomaar bloemen.</span>
      Een doorlopend statement.
    </h1>
    <p class="home-intro hero-tekst__sub">
      Voor ontvangsten en vergaderruimtes die luxe uitstralen — zonder dagelijks onderhoud.
      Wij plaatsen, wisselen maandelijks en halen op.
    </p>
    <section class="stappen hero-tekst__stappen" aria-label="Voordelen">
      <div class="stap"><strong>01</strong> Elke maand een nieuwe compositie op jullie locatie.</div>
      <div class="stap"><strong>02</strong> Zijde: altijd verzorgd beeld, geen water of pollen.</div>
      <div class="stap"><strong>03</strong> Één abonnement voor meerdere vestigingen.</div>
    </section>
    <div class="hero-tekst__acties">
      <a class="knop" href="<?= $e($menuBase) ?>abonnementen.php">Plan een abonnement</a>
      <a class="hero-tekst__link" href="<?= $e($menuBase) ?>webshop.php">Bekijk de collectie</a>
    </div>
    <p class="cel__hint hero-tekst__voet">Handgemaakt · Maandelijks wisselen · Voor bedrijven</p>
  </div>
</div>