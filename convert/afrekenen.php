<?php
require_once __DIR__ . '/bootstrap.php';
$pageTitle = 'Afrekenen';
$currentPage = 'boeketten';

$cart = $_SESSION['cart'] ?? [];
if (empty($cart) && empty($_GET['order'])) {
    redirect('/winkelmandje.php');
}

$subtotal = 0;
foreach ($cart as $item) {
    $subtotal += ($item['price'] ?? 0) * ($item['qty'] ?? 1);
}
$shipping = shippingCost($subtotal);
$total = $subtotal + $shipping;

$placed = false;
$placedCode = '';
$paymentPending = false;
$checkoutUrl = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($cart)) {
    $orderCode = generateOrderCode();
    $order = $db->insert('orders', [
        'order_code' => $orderCode,
        'customer_id' => $auth->isCustomer() ? $auth->customerId() : null,
        'name' => $_POST['name'] ?? '',
        'email' => $_POST['email'] ?? '',
        'phone' => $_POST['phone'] ?? '',
        'address' => $_POST['address'] ?? '',
        'postal_code' => $_POST['postal_code'] ?? '',
        'city' => $_POST['city'] ?? '',
        'company' => $_POST['company'] ?? '',
        'items' => $cart,
        'subtotal' => $subtotal,
        'shipping' => $shipping,
        'total' => $total,
        'notes' => $_POST['notes'] ?? '',
        'status' => 'pending',
        'payment_status' => 'open',
        'payment_id' => null,
        'mollie_customer_id' => null,
    ]);

    $payment = Mollie::createPayment($order);
    if ($payment && !empty($payment['checkout_url'])) {
        $db->update('orders', $order['id'], [
            'payment_id' => $payment['payment_id'] ?? null,
            'payment_status' => 'open',
        ]);
        $_SESSION['cart'] = [];
        redirect($payment['checkout_url']);
    }

    // Fallback tot Mollie gekoppeld is
    $_SESSION['cart'] = [];
    $placed = true;
    $placedCode = $orderCode;
    $paymentPending = !Mollie::isConfigured();
}

include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Bestelling</div>
        <h1>Afrekenen</h1>
    </div>
</div>

<section class="section">
    <div class="container">
        <?php if ($placed): ?>
            <div class="empty-state">
                <h3>Bedankt voor je bestelling</h3>
                <p>Bestelcode <strong><?= e($placedCode) ?></strong>.</p>
                <?php if ($paymentPending): ?>
                    <div class="alert alert-warn" style="max-width:480px;margin:16px auto">
                        Mollie is nog niet geconfigureerd. Zodra de API-key in <code>config.php</code> staat, gaat de knop “Betaal veilig via Mollie” live.
                    </div>
                <?php endif; ?>
                <a href="<?= REL_BASE ?>boeketten.php" class="btn btn-primary mt-3">Terug naar collectie</a>
            </div>
        <?php else: ?>
            <div class="cart-layout">
                <div class="admin-card">
                    <h3>Gegevens</h3>
                    <?php $c = $auth->customer(); ?>
                    <form method="post">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Naam *</label>
                                <input type="text" name="name" value="<?= e($c['name'] ?? '') ?>" required>
                            </div>
                            <div class="form-group">
                                <label>Bedrijf</label>
                                <input type="text" name="company" value="<?= e($c['company'] ?? '') ?>">
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>E-mail *</label>
                                <input type="email" name="email" value="<?= e($c['email'] ?? '') ?>" required>
                            </div>
                            <div class="form-group">
                                <label>Telefoon *</label>
                                <input type="tel" name="phone" value="<?= e($c['phone'] ?? '') ?>" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Adres *</label>
                            <input type="text" name="address" value="<?= e($c['address'] ?? '') ?>" required>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Postcode *</label>
                                <input type="text" name="postal_code" value="<?= e($c['postal_code'] ?? '') ?>" required>
                            </div>
                            <div class="form-group">
                                <label>Plaats *</label>
                                <input type="text" name="city" value="<?= e($c['city'] ?? '') ?>" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Opmerkingen</label>
                            <textarea name="notes"></textarea>
                        </div>

                        <div class="payment-box">
                            <button type="submit" class="btn btn-bling btn-block overlay-shimmer">
                                Betaal veilig via Mollie
                            </button>
                            <p>
                                <?php if (Mollie::isConfigured()): ?>
                                    Je wordt doorgestuurd naar de beveiligde betaalomgeving van Mollie (iDEAL, kaart, enz.).
                                <?php else: ?>
                                    Mollie-API volgt nog. De bestelling wordt nu genoteerd; betaling activeer je later via de Mollie-haakjes in <code>lib/Mollie.php</code>.
                                <?php endif; ?>
                            </p>
                        </div>
                    </form>
                </div>
                <div class="cart-summary">
                    <h3>Overzicht</h3>
                    <?php foreach ($cart as $item): ?>
                        <div class="summary-row">
                            <span><?= e($item['name']) ?> ×<?= $item['qty'] ?></span>
                            <span><?= money(($item['price'] ?? 0) * ($item['qty'] ?? 1)) ?></span>
                        </div>
                    <?php endforeach; ?>
                    <div class="summary-row"><span>Subtotaal</span><span><?= money($subtotal) ?></span></div>
                    <div class="summary-row"><span>Verzendkosten</span><span><?= $shipping > 0 ? money($shipping) : 'Gratis' ?></span></div>
                    <div class="summary-row total"><span>Totaal</span><span><?= money($total) ?></span></div>
                </div>
            </div>
        <?php endif; ?>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
