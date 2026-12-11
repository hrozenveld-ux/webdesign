<?php
require_once __DIR__ . '/bootstrap.php';
$currentPage = 'contact';
$menuBase = '';

$sent = false;
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    $db->insert('messages', [
        'name' => $_POST['name'] ?? '',
        'email' => $_POST['email'] ?? '',
        'phone' => $_POST['phone'] ?? '',
        'company' => $_POST['company'] ?? '',
        'subject' => $_POST['subject'] ?? 'Contactformulier',
        'message' => $_POST['message'] ?? '',
        'is_read' => false,
    ]);
    $sent = true;
}

$company = $settings['company_name'] ?? SITE_NAME;
$email = $settings['email'] ?? '';
$phone = $settings['phone'] ?? '';
$address = trim(($settings['address'] ?? '') . "\n" . ($settings['postal_code'] ?? '') . ' ' . ($settings['city'] ?? ''));

ob_start();
?>
<div class="info-cel">
  <h2 class="home-intro pagina-titel">Contact</h2>
  <p><strong><?= htmlspecialchars($company, ENT_QUOTES, 'UTF-8') ?></strong></p>
  <p class="home-intro" style="white-space: pre-line"><?= htmlspecialchars($address, ENT_QUOTES, 'UTF-8') ?></p>
  <?php if ($email !== ''): ?>
    <p><a href="mailto:<?= htmlspecialchars($email, ENT_QUOTES, 'UTF-8') ?>"><?= htmlspecialchars($email, ENT_QUOTES, 'UTF-8') ?></a></p>
  <?php endif; ?>
  <?php if ($phone !== ''): ?>
    <p><a href="tel:<?= htmlspecialchars($phone, ENT_QUOTES, 'UTF-8') ?>"><?= htmlspecialchars($phone, ENT_QUOTES, 'UTF-8') ?></a></p>
  <?php endif; ?>
  <?php if ($sent): ?>
    <p class="cel__hint" role="status">Bedankt! We nemen zo snel mogelijk contact op.</p>
  <?php endif; ?>
  <form method="post" class="home-intro contact-formulier">
    <p><label>Naam<br /><input name="name" required /></label></p>
    <p><label>E-mail<br /><input type="email" name="email" required /></label></p>
    <p><label>Telefoon<br /><input name="phone" /></label></p>
    <p><label>Bedrijf<br /><input name="company" /></label></p>
    <p><label>Bericht<br /><textarea name="message" rows="5" required></textarea></label></p>
    <p><button type="submit">Versturen</button></p>
  </form>
</div>
<?php
$centerrijInhoud[1]['kol1'] = ob_get_clean();
$centerrijInhoud[1]['kol2'] = '<div class="gallery" data-gallery data-hoogte="beeld" aria-label="Contact"></div>';
?>
<!doctype html>
<html lang="nl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
<?php include __DIR__ . '/includes/pwa-head.php'; ?>
    <title>Contact — Camporosas</title>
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