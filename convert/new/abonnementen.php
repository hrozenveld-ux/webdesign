<?php
require_once __DIR__ . '/bootstrap.php';
$currentPage = 'abonnementen';
$menuBase = '';

$plans = $db->all('subscription_plans');
usort($plans, fn($a, $b) => ($a['sort_order'] ?? 0) <=> ($b['sort_order'] ?? 0));

function euroPlan(?float $n): string
{
    return '€' . number_format((float) $n, 2, ',', '.');
}

ob_start();
?>
<div class="info-cel">
  <h2 class="home-intro pagina-titel">Abonnement voor bedrijven</h2>
  <p class="cel__hint">Elke maand een nieuw zijden bloemstuk — wij wisselen, jullie genieten.</p>
  <section class="stappen" aria-label="Zo werkt het">
    <div class="stap"><strong>01</strong> Kies een plan dat bij jullie past.</div>
    <div class="stap"><strong>02</strong> We plannen de eerste plaatsing en regelen betaling (Mollie volgt in deze versie).</div>
    <div class="stap"><strong>03</strong> Wij plaatsen en wisselen op schema.</div>
  </section>
<?php foreach ($plans as $plan): ?>
  <div class="stap stap-plan">
    <strong><?= htmlspecialchars($plan['name'] ?? '', ENT_QUOTES, 'UTF-8') ?></strong>
    <?= htmlspecialchars($plan['description'] ?? '', ENT_QUOTES, 'UTF-8') ?>
    <p class="stap-plan__prijs">
      <?= euroPlan((float) ($plan['price_per_month'] ?? 0)) ?> / maand
      <?php if (!empty($plan['is_popular'])): ?> · populair<?php endif; ?>
    </p>
  </div>
<?php endforeach; ?>
  <p class="cel__hint abonnement-cta"><a href="contact.php">Neem contact op</a> voor een vrijblijvende aanvraag — vermeld gewenst plan in je bericht.</p>
</div>
<?php
$centerrijInhoud[1]['kol1'] = ob_get_clean();
$centerrijInhoud[1]['kol2'] = '<div class="gallery" data-gallery data-hoogte="beeld" aria-label="Plannen"></div>';
?>
<!doctype html>
<html lang="nl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
<?php include __DIR__ . '/includes/pwa-head.php'; ?>
    <title>Abonnement — Camporosas</title>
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