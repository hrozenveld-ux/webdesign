<?php
require_once __DIR__ . '/bootstrap.php';
$pageTitle = 'Over Camporosas';
$currentPage = 'over';
include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Camporosas</div>
        <h1>Over ons</h1>
        <p><?= e($settings['tagline'] ?? SITE_TAGLINE) ?></p>
    </div>
</div>

<section class="section">
    <div class="container">
        <div class="feature-section">
            <div class="feature-text">
                <div class="overline">Het verhaal</div>
                <h2>Bloemstukken met character</h2>
                <p><?= e($settings['about_text'] ?? 'Camporosas maakt en verhuurt zijden bloemstukken voor bedrijven die een verzorgde uitstraling willen — zonder dagelijks onderhoud.') ?></p>
                <p>Elk stuk wordt met de hand samengesteld. Via abonnement wisselen we maandelijks tussen jullie locaties; losse stukken zijn ook te koop.</p>
                <a href="<?= REL_BASE ?>abonnementen.php" class="btn btn-primary mt-3">Abonnement</a>
                <a href="<?= REL_BASE ?>contact.php" class="btn btn-outline mt-3" style="margin-left:8px">Contact</a>
            </div>
            <div class="feature-image">
                <?php if (!empty($settings['bling_enabled'])): ?><div class="overlay-foil"></div><?php endif; ?>
            </div>
        </div>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
