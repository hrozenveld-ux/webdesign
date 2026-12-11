<?php
require_once __DIR__ . '/bootstrap.php';
$currentPage = 'over';
$menuBase = '';
$about = $settings['about_text'] ?? 'Camporosas maakt en verhuurt zijden bloemstukken voor bedrijven die een verzorgde uitstraling willen — zonder dagelijks onderhoud.';

ob_start();
?>
<div class="info-cel">
  <p class="home-intro"><?= htmlspecialchars($about, ENT_QUOTES, 'UTF-8') ?></p>
  <p class="home-intro">Elk stuk wordt met de hand samengesteld. Via abonnement wisselen we maandelijks tussen jullie locaties; losse stukken zijn ook te koop in de collectie.</p>
  <p><a href="abonnementen.php">Abonnement</a> · <a href="contact.php">Contact</a></p>
</div>
<?php
$centerrijInhoud[1]['kol1'] = ob_get_clean();
$centerrijInhoud[1]['kol2'] = '<div class="gallery" data-gallery data-hoogte="beeld" aria-label="Camporosas"></div>';
?>
<!doctype html>
<html lang="nl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
<?php include __DIR__ . '/includes/pwa-head.php'; ?>
    <title>Over Camporosas</title>
    <link rel="stylesheet" href="scripts/standaard.css?v=2" />
    <link rel="stylesheet" href="scripts/camporosas.css?v=32" />
  </head>
  <body>
    <div class="podium">
      <div></div>
      <div class="podium__midden">
        <div></div>
        <div class="podium__vulling middenpaneel">
<?php include __DIR__ . '/includes/menubalk.php'; ?>
<?php include __DIR__ . '/includes/middensectie-open.php'; ?>
<?php include __DIR__ . '/includes/centerrijen-5.php'; ?>
<?php include __DIR__ . '/includes/middensectie-close.php'; ?>
<?php include __DIR__ . '/includes/footersectie.php'; ?>
        </div>
        <div></div>
      </div>
      <div></div>
    </div>
    <script type="module" src="scripts/camporosas-home.js"></script>
    <script src="scripts/site-nav.js" defer></script>
<?php include __DIR__ . '/includes/pwa-foot.php'; ?>
  </body>
</html>