<?php
require_once __DIR__ . '/bootstrap.php';
$pageTitle = $settings['company_name'] ?? SITE_NAME;
$currentPage = 'home';

$products = $db->all('products');
$featured = array_filter($products, fn($p) => !empty($p['featured']));
usort($featured, fn($a, $b) => ($a['sort_order'] ?? 0) <=> ($b['sort_order'] ?? 0));
$featured = array_slice($featured, 0, 4);
if (count($featured) < 3) {
    $featured = array_slice($products, 0, 4);
}

$blingOn = !empty($settings['bling_enabled']);
$heroPos = [
    (float)($settings['hero_pos_1'] ?? 50),
    (float)($settings['hero_pos_2'] ?? 50),
    (float)($settings['hero_pos_3'] ?? 50),
];

include __DIR__ . '/views/header.php';
?>

<!-- Hero -->
<section class="hero <?= $blingOn ? 'bling-on' : '' ?>" id="hero">
    <div class="hero-slides" aria-hidden="true">
        <?php for ($i = 1; $i <= 3; $i++):
            $pos = max(0, min(100, $heroPos[$i - 1])); ?>
            <div class="hero-slide <?= $i === 1 ? 'is-active' : '' ?>"
                 data-slide="<?= $i - 1 ?>"
                 data-pos="<?= $pos ?>"
                 style="background-image:url('<?= MULTIMEDIA_URL ?>/hero<?= $i ?>.png');background-position:<?= $pos ?>% center"></div>
        <?php endfor; ?>
    </div>
    <?php if ($blingOn): ?><div class="overlay-foil"></div><?php endif; ?>
    <div class="hero-content overlay-glass">
        <div class="overline">Een stijlvol boeket. Elke maand opnieuw.</div>
        <h1><?= e($settings['hero_title'] ?? 'Niet zomaar bloemen. Een doorlopend statement.') ?></h1>
        <p><?= e($settings['hero_subtitle'] ?? 'Voor ruimtes die aandacht verdienen.') ?></p>
    </div>
    <div class="hero-dots" role="tablist" aria-label="Hero afbeeldingen">
        <button type="button" class="is-active" aria-label="Afbeelding 1" data-hero-dot="0"></button>
        <button type="button" aria-label="Afbeelding 2" data-hero-dot="1"></button>
        <button type="button" aria-label="Afbeelding 3" data-hero-dot="2"></button>
    </div>
</section>

<!-- Voor bedrijven -->
<section class="section">
    <div class="container">
        <div class="section-header reveal">
            <div class="overline">Voor bedrijven</div>
            <h2>Bloemstukken die meebewegen met jullie ruimte</h2>
            <p>Camporosas verhuurt zijden bloemstukken per abonnement. Elke maand wisselen we — zonder omkijken voor jullie.</p>
        </div>
        <hr class="hairline mb-3">
        <div class="steps reveal">
            <div class="step">
                <div class="step-num">01</div>
                <h3>Aanvragen</h3>
                <p>Kies een abonnement dat past bij jullie locaties en budget.</p>
            </div>
            <div class="step">
                <div class="step-num">02</div>
                <h3>Plaatsen</h3>
                <p>Wij leveren het eerste bloemstuk en zetten het stijlvol neer.</p>
            </div>
            <div class="step">
                <div class="step-num">03</div>
                <h3>Wisselen</h3>
                <p>Elke maand een nieuwe compositie. Het vorige stuk nemen we mee.</p>
            </div>
        </div>
        <div class="mt-4 reveal">
            <a href="<?= REL_BASE ?>abonnementen.php" class="btn btn-primary">Bekijk abonnementen</a>
        </div>
    </div>
</section>

<!-- Uit de collectie -->
<section class="section" style="background:var(--cream)">
    <div class="container">
        <div class="section-header reveal">
            <div class="overline">Collectie</div>
            <h2>Uitgelichte bloemstukken</h2>
            <p>Te huur via abonnement, of te koop wanneer je een stuk permanent wilt houden.</p>
        </div>
        <div class="product-grid cols-4">
            <?php foreach ($featured as $product): ?>
                <div class="product-card reveal">
                    <a href="<?= REL_BASE ?>boeket.php?id=<?= e($product['id']) ?>">
                        <div class="product-card-image">
                            <?php if ($blingOn): ?><div class="overlay-foil"></div><?php endif; ?>
                            <?php if (!empty($product['image'])): ?>
                                <img src="<?= image_url($product['image']) ?>" alt="<?= e($product['name']) ?>">
                            <?php else: ?>
                                <span class="product-card-placeholder">✿</span>
                            <?php endif; ?>
                        </div>
                    </a>
                    <div class="product-card-body">
                        <h3><?= e($product['name']) ?></h3>
                        <div class="product-card-price">
                            <?php if (!empty($product['is_rentable']) && !empty($product['rental_price'])): ?>
                                <span class="rental">Huur vanaf <?= money($product['rental_price']) ?>/mnd</span>
                            <?php endif; ?>
                            <?php if (!empty($product['is_sellable'])): ?>
                                <?= money($product['price']) ?>
                            <?php endif; ?>
                        </div>
                        <a href="<?= REL_BASE ?>boeket.php?id=<?= e($product['id']) ?>" class="product-card-link">Bekijk →</a>
                    </div>
                </div>
            <?php endforeach; ?>
        </div>
        <div class="text-center mt-4 reveal">
            <a href="<?= REL_BASE ?>boeketten.php" class="btn btn-outline">Hele collectie</a>
        </div>
    </div>
</section>

<!-- Contactstrook -->
<section class="section">
    <div class="container">
        <div class="contact-strip reveal">
            <div>
                <div class="overline" style="color:var(--bling)">Kennismaken</div>
                <h2>Klaar voor een frisse uitstraling?</h2>
                <p>Vertel ons over jullie ruimte. We denken graag mee over abonnement of aankoop.</p>
            </div>
            <a href="<?= REL_BASE ?>contact.php" class="btn btn-bling">Neem contact op</a>
        </div>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
