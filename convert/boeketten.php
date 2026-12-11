<?php
require_once __DIR__ . '/bootstrap.php';
$pageTitle = 'Collectie';
$currentPage = 'boeketten';

$filter = $_GET['filter'] ?? 'all';
$products = $db->all('products');

if ($filter === 'rent') {
    $products = array_filter($products, fn($p) => !empty($p['is_rentable']));
} elseif ($filter === 'buy') {
    $products = array_filter($products, fn($p) => !empty($p['is_sellable']));
}
usort($products, fn($a, $b) => ($a['sort_order'] ?? 0) <=> ($b['sort_order'] ?? 0));

$blingOn = !empty($settings['bling_enabled']);

include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Camporosas</div>
        <h1>Collectie</h1>
        <p>Zijden bloemstukken om te huren of te kopen. Kies wat bij jullie ruimte past.</p>
    </div>
</div>

<section class="section-sm">
    <div class="container">
        <div class="filter-bar">
            <a href="<?= REL_BASE ?>boeketten.php" class="btn btn-sm <?= $filter === 'all' ? 'btn-primary' : 'btn-outline' ?>">Alles</a>
            <a href="<?= REL_BASE ?>boeketten.php?filter=rent" class="btn btn-sm <?= $filter === 'rent' ? 'btn-primary' : 'btn-outline' ?>">Te huur</a>
            <a href="<?= REL_BASE ?>boeketten.php?filter=buy" class="btn btn-sm <?= $filter === 'buy' ? 'btn-primary' : 'btn-outline' ?>">Te koop</a>
        </div>

        <?php if (empty($products)): ?>
            <div class="empty-state">
                <h3>Geen bloemstukken gevonden</h3>
                <p>Probeer een ander filter of neem contact op.</p>
            </div>
        <?php else: ?>
            <div class="product-grid">
                <?php foreach ($products as $product): ?>
                    <div class="product-card">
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
                            <p class="product-card-desc"><?= e($product['size'] ?? '') ?></p>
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
        <?php endif; ?>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
