<?php
$currentPage = 'collectie';
$menuBase = '';
$showCart = true;

$centerrijInhoud[1]['kol1'] = '<nav class="cel shop-cats" data-shop-cats aria-label="Categorieën"></nav>';
$centerrijInhoud[1]['kol2'] = '<div class="gallery" data-module="webshop" data-hoogte="beeld" data-info="onder" aria-label="Producten"></div>';
?>
<!doctype html>
<html lang="nl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
<?php include __DIR__ . '/includes/pwa-head.php'; ?>
    <title>Collectie — Camporosas</title>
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
          <div class="overlay" data-overlay hidden>
            <button type="button" class="overlay__dim" data-overlay-dim aria-label="Sluiten"></button>
            <div class="overlay__blad" data-overlay-blad></div>
          </div>
        </div>
        <div></div>
      </div>
      <div></div>
    </div>
    <script type="module" src="webshop/shop.js"></script>
    <script src="scripts/site-nav.js" defer></script>
<?php include __DIR__ . '/includes/pwa-foot.php'; ?>
  </body>
</html>