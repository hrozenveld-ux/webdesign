<?php
require_once __DIR__ . '/bootstrap.php';
$pageTitle = 'Winkelmandje';
$currentPage = 'boeketten';

// Update hoeveelheid
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    if ($_POST['action'] === 'update' && isset($_POST['index'], $_POST['qty'])) {
        $idx = (int)$_POST['index'];
        $qty = max(1, (int)$_POST['qty']);
        if (isset($_SESSION['cart'][$idx])) {
            $_SESSION['cart'][$idx]['qty'] = $qty;
        }
    } elseif ($_POST['action'] === 'remove' && isset($_POST['index'])) {
        $idx = (int)$_POST['index'];
        if (isset($_SESSION['cart'][$idx])) {
            array_splice($_SESSION['cart'], $idx, 1);
        }
    } elseif ($_POST['action'] === 'clear') {
        $_SESSION['cart'] = [];
    }
    redirect('/winkelmandje.php');
}

$cart = $_SESSION['cart'] ?? [];
$subtotal = 0;
foreach ($cart as $item) {
    $subtotal += ($item['price'] ?? 0) * ($item['qty'] ?? 1);
}
$shipping = shippingCost($subtotal);
$total = $subtotal + $shipping;

include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Jouw selectie</div>
        <h1>Winkelmandje</h1>
    </div>
</div>

<section class="section">
    <div class="container">
        <?php if (empty($cart)): ?>
            <div class="empty-state">
                <div style="font-size:4rem;color:var(--mauve-light)">🛍️</div>
                <h3>Je winkelmandje is leeg</h3>
                <p>Ontdek onze handgebonden boeketten en voeg je favorieten toe.</p>
                <a href="<?= REL_BASE ?>boeketten.php" class="btn btn-primary mt-3">Bekijk boeketten</a>
            </div>
        <?php else: ?>
            <div class="cart-layout">
                <div>
                    <table class="cart-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Prijs</th>
                                <th>Aantal</th>
                                <th>Subtotaal</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($cart as $idx => $item): ?>
                                <tr>
                                    <td>
                                        <div class="cart-item-name"><?= e($item['name'] ?? '') ?></div>
                                        <div class="cart-item-desc"><?= e($item['type'] === 'rent' ? 'Verhuur' : 'Koop') ?></div>
                                    </td>
                                    <td><?= money($item['price'] ?? 0) ?></td>
                                    <td>
                                        <form method="post" style="display:flex;align-items:center;gap:4px">
                                            <input type="hidden" name="action" value="update">
                                            <input type="hidden" name="index" value="<?= $idx ?>">
                                            <input type="number" name="qty" value="<?= $item['qty'] ?? 1 ?>" min="1" style="width:60px;padding:6px" onchange="this.form.submit()">
                                        </form>
                                    </td>
                                    <td><strong><?= money(($item['price'] ?? 0) * ($item['qty'] ?? 1)) ?></strong></td>
                                    <td>
                                        <form method="post" style="display:inline">
                                            <input type="hidden" name="action" value="remove">
                                            <input type="hidden" name="index" value="<?= $idx ?>">
                                            <button type="submit" style="background:none;border:none;cursor:pointer;color:var(--brown-muted);font-size:1.2rem" title="Verwijderen">✕</button>
                                        </form>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                    <form method="post" class="mt-3">
                        <input type="hidden" name="action" value="clear">
                        <button type="submit" class="btn btn-outline btn-sm">Mandje legen</button>
                    </form>
                </div>
                <div class="cart-summary">
                    <h3>Samenvatting</h3>
                    <div class="summary-row"><span>Subtotaal</span><span><?= money($subtotal) ?></span></div>
                    <div class="summary-row"><span>Verzendkosten</span><span><?= $shipping > 0 ? money($shipping) : 'Gratis' ?></span></div>
                    <?php if ($shipping > 0): ?>
                        <div class="summary-row" style="font-size:.82rem;color:var(--brown-muted)">
                            <span>Nog <?= money(FREE_SHIPPING_FROM - $subtotal) ?> voor gratis verzending</span>
                        </div>
                    <?php endif; ?>
                    <div class="summary-row total"><span>Totaal</span><span><?= money($total) ?></span></div>
                    <a href="<?= REL_BASE ?>afrekenen.php" class="btn btn-primary btn-block mt-3">Afrekenen</a>
                    <a href="<?= REL_BASE ?>boeketten.php" class="btn btn-outline btn-block mt-2">Verder winkelen</a>
                </div>
            </div>
        <?php endif; ?>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
