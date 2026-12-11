<?php
require_once __DIR__ . '/bootstrap.php';
$currentPage = 'boeketten';

$id = (int)($_GET['id'] ?? 0);
$product = $db->find('products', $id);

if (!$product) {
    redirect('/boeketten.php');
}

$pageTitle = $product['name'];

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($product['is_sellable'] ?? false)) {
    $qty = max(1, (int)($_POST['qty'] ?? 1));
    if (!isset($_SESSION['cart'])) {
        $_SESSION['cart'] = [];
    }
    $found = false;
    foreach ($_SESSION['cart'] as &$item) {
        if ($item['product_id'] === $product['id'] && ($item['type'] ?? 'buy') === 'buy') {
            $item['qty'] += $qty;
            $found = true;
            break;
        }
    }
    unset($item);
    if (!$found) {
        $_SESSION['cart'][] = [
            'product_id' => $product['id'],
            'name' => $product['name'],
            'price' => $product['price'],
            'qty' => $qty,
            'type' => 'buy',
        ];
    }
    setFlash('Toegevoegd aan je mandje.');
    redirect('/winkelmandje.php');
}

$blingOn = !empty($settings['bling_enabled']);
include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Collectie</div>
        <h1><?= e($product['name']) ?></h1>
    </div>
</div>

<section class="section">
    <div class="container">
        <div class="product-detail">
            <div class="product-detail-image">
                <?php if ($blingOn): ?><div class="overlay-foil"></div><?php endif; ?>
                <?php if (!empty($product['image'])): ?>
                    <img src="<?= image_url($product['image']) ?>" alt="<?= e($product['name']) ?>">
                <?php else: ?>
                    <span class="product-card-placeholder">✿</span>
                <?php endif; ?>
            </div>
            <div class="product-detail-info">
                <div class="product-detail-price">
                    <?php if (!empty($product['is_sellable'])): ?>
                        <?= money($product['price']) ?>
                    <?php endif; ?>
                    <?php if (!empty($product['is_rentable']) && !empty($product['rental_price'])): ?>
                        <span class="rental">Huur vanaf <?= money($product['rental_price']) ?> per maand</span>
                    <?php endif; ?>
                </div>
                <p class="product-detail-desc"><?= e($product['description'] ?? '') ?></p>

                <div class="product-meta">
                    <div class="product-meta-item"><strong>Formaat</strong><?= e($product['size'] ?? '-') ?></div>
                    <div class="product-meta-item"><strong>Stelen</strong><?= e($product['stems'] ?? '-') ?></div>
                    <div class="product-meta-item"><strong>Beschikbaar</strong><?= e($product['stock'] ?? 0) ?></div>
                </div>

                <div class="product-actions">
                    <?php if ($product['is_rentable'] ?? false): ?>
                        <a href="<?= REL_BASE ?>abonnementen.php" class="btn btn-bling overlay-shimmer">Start abonnement</a>
                    <?php endif; ?>
                    <?php if ($product['is_sellable'] ?? false): ?>
                        <form method="post" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
                            <div class="qty-selector">
                                <button type="button" onclick="this.nextElementSibling.stepDown()">−</button>
                                <input type="number" name="qty" value="1" min="1" max="<?= (int)($product['stock'] ?? 99) ?>">
                                <button type="button" onclick="this.previousElementSibling.stepUp()">+</button>
                            </div>
                            <button type="submit" class="btn btn-primary">Koop</button>
                        </form>
                    <?php endif; ?>
                </div>
            </div>
        </div>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
