<?php
/**
 * Prototype: Pinterest-shop met lichte val-animatie (aparte demo, geen productie-shop).
 */
require_once __DIR__ . '/bootstrap.php';

$pageTitle = 'Shop-demo — val & masonry';

$testUrl = REL_BASE . 'img/test/';
$testDir = __DIR__ . '/img/test';
$catSlugs = ['boeketten', 'bloemen', 'vazen', 'decoraties'];

$testFiles = glob($testDir . '/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', GLOB_BRACE) ?: [];
natsort($testFiles);
$testFiles = array_values($testFiles);

$demoTiles = [];
$fileCount = count($testFiles);
foreach ($testFiles as $i => $path) {
    $name = basename($path);
    $bgIndex = $fileCount > 0 ? ($i + 3) % $fileCount : 0;
    $demoTiles[] = [
        'cat' => $catSlugs[$i % count($catSlugs)],
        'fg' => $testUrl . $name,
        'bg' => $testUrl . basename($testFiles[$bgIndex]),
        'alt' => 'Camporosas — ' . preg_replace('/\.[^.]+$/', '', $name),
    ];
}

$demoCategories = [
    ['slug' => 'all', 'label' => 'Alles'],
    ['slug' => 'boeketten', 'label' => 'Boeketten'],
    ['slug' => 'bloemen', 'label' => 'Bloemen'],
    ['slug' => 'vazen', 'label' => 'Vazen'],
    ['slug' => 'decoraties', 'label' => 'Decoraties'],
];

// Gouden partner-plates tussen producten (demo)
$partnerEvery = 4;
$partnerPlates = [
    ['name' => 'Atelier Voorbeeld', 'cta' => 'Ontdek →'],
    ['name' => 'Maison Lumière', 'cta' => 'Bezoek →'],
    ['name' => 'Studio Verde', 'cta' => 'Bekijk →'],
    ['name' => 'Het Ambacht', 'cta' => 'Meer →'],
];
?>
<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($pageTitle) ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,550&family=Manrope:wght@500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= asset('/public/css/demo-shop.css') ?>">
</head>
<body class="shop-demo-page">

<header class="shop-demo-top">
    <a href="<?= REL_BASE ?>" class="shop-demo-top__btn shop-demo-top__btn--home" title="Homepage" aria-label="Homepage">
        <img src="<?= asset('/img/svg/homepage.svg') ?>" alt="" width="24" height="24">
    </a>
    <a href="<?= REL_BASE ?>winkelmandje.php" class="shop-demo-top__btn shop-demo-top__btn--cart" title="Winkelmandje" aria-label="Winkelmandje">
        <img src="<?= asset('/img/svg/cart.svg') ?>" alt="" width="24" height="24">
        <?php if ($cartCount > 0): ?>
            <span class="shop-demo-top__badge"><?= (int) $cartCount ?></span>
        <?php endif; ?>
    </a>
</header>

<div class="shop-demo-layout">
    <main class="shop-demo-gallery-wrap">
        <div class="shop-demo-gallery" id="shopDemoGallery">
            <?php foreach ($demoTiles as $index => $item): ?>
                <article class="tile" data-category="<?= e($item['cat']) ?>">
                    <a class="tile-link" href="#" onclick="return false" aria-label="<?= e($item['alt']) ?>">
                        <span class="tile-wash" aria-hidden="true"></span>
                        <img class="tile-bg" src="<?= e($item['bg']) ?>" alt="" decoding="async" loading="lazy">
                        <img class="tile-fg" src="<?= e($item['fg']) ?>" alt="<?= e($item['alt']) ?>" decoding="async" loading="<?= $index < 6 ? 'eager' : 'lazy' ?>">
                    </a>
                </article>
                <?php if ($index > 0 && ($index + 1) % $partnerEvery === 0):
                    $pi = (int)(($index + 1) / $partnerEvery - 1) % count($partnerPlates);
                    $partner = $partnerPlates[$pi];
                    ?>
                    <article class="tile tile--partner" data-category="all">
                        <a class="tile-link" href="#" onclick="return false">
                            <div class="partner-inner">
                                <div class="partner-label">Partner</div>
                                <div class="partner-name"><?= e($partner['name']) ?></div>
                                <span class="partner-cta"><?= e($partner['cta']) ?></span>
                            </div>
                        </a>
                    </article>
                <?php endif; ?>
            <?php endforeach; ?>
        </div>
    </main>

    <nav class="shop-demo-cats" aria-label="Categorieën">
        <ul id="shopDemoCats">
            <?php foreach ($demoCategories as $i => $cat): ?>
                <li>
                    <button type="button" data-cat="<?= e($cat['slug']) ?>" class="<?= $i === 0 ? 'is-active' : '' ?>">
                        <?= e($cat['label']) ?>
                    </button>
                </li>
            <?php endforeach; ?>
        </ul>
    </nav>
</div>

<script src="<?= asset('/public/js/demo-shop.js') ?>" defer></script>
</body>
</html>