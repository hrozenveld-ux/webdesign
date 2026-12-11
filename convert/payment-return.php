<?php
/**
 * Mollie return-URL — klant landt hier na betaling.
 * Vul status-check in via Mollie::getPaymentStatus() wanneer de API live is.
 */
require_once __DIR__ . '/bootstrap.php';
$pageTitle = 'Betaling';
$currentPage = '';

$orderCode = $_GET['order'] ?? '';
$subId = (int)($_GET['subscription'] ?? 0);
$statusLabel = 'in behandeling';
$message = 'We controleren je betaling. Je ontvangt een bevestiging per e-mail.';

if ($orderCode !== '') {
    $order = $db->firstWhere('orders', 'order_code', $orderCode);
    if ($order) {
        if (!empty($order['payment_id'])) {
            $remote = Mollie::getPaymentStatus($order['payment_id']);
            if ($remote) {
                $mapped = Mollie::mapStatus($remote);
                $db->update('orders', $order['id'], [
                    'payment_status' => $mapped,
                    'status' => $mapped === 'paid' ? 'confirmed' : ($order['status'] ?? 'pending'),
                ]);
                $order['payment_status'] = $mapped;
            }
        }
        $ps = $order['payment_status'] ?? 'open';
        if ($ps === 'paid') {
            $statusLabel = 'gelukt';
            $message = 'Bedankt! Bestelling ' . e($orderCode) . ' is betaald. We gaan aan de slag.';
        } elseif ($ps === 'failed') {
            $statusLabel = 'mislukt';
            $message = 'De betaling is niet gelukt. Je kunt het opnieuw proberen via je account of contact.';
        } else {
            $message = 'Bestelling ' . e($orderCode) . ' staat geregistreerd. Betaalstatus: ' . e($ps) . '.';
        }
    }
}

if ($subId > 0) {
    $sub = $db->find('subscriptions', $subId);
    if ($sub && !empty($sub['payment_id'])) {
        $remote = Mollie::getPaymentStatus($sub['payment_id']);
        if ($remote) {
            $mapped = Mollie::mapStatus($remote);
            $update = ['payment_status' => $mapped];
            if ($mapped === 'paid') {
                $update['status'] = 'active';
            }
            $db->update('subscriptions', $subId, $update);
            $statusLabel = $mapped === 'paid' ? 'gelukt' : $statusLabel;
            $message = $mapped === 'paid'
                ? 'Je abonnement is actief. Welkom bij Camporosas.'
                : 'Abonnementsbetaling status: ' . e($mapped);
        }
    }
}

include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Mollie</div>
        <h1>Betaling <?= e($statusLabel) ?></h1>
        <p><?= $message ?></p>
    </div>
</div>

<section class="section">
    <div class="container" style="text-align:center">
        <a href="<?= REL_BASE ?>account.php" class="btn btn-primary">Naar mijn account</a>
        <a href="<?= REL_BASE ?>" class="btn btn-outline" style="margin-left:8px">Home</a>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
