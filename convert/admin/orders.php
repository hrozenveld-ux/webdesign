<?php
require_once __DIR__ . '/bootstrap.php';
$auth->requireAdmin();

$pageTitle = 'Bestellingen beheren';
$adminPage = 'orders';

// Status bijwerken
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $orderId = (int)($_POST['order_id'] ?? 0);
    $newStatus = $_POST['status'] ?? '';
    if ($db->find('orders', $orderId)) {
        $db->update('orders', $orderId, ['status' => $newStatus]);
        setFlash('Bestelling bijgewerkt.');
    }
    redirect('/admin/orders.php');
}

$orders = $db->all('orders');
usort($orders, fn($a, $b) => strcmp($b['created_at'] ?? '', $a['created_at'] ?? ''));

include __DIR__ . '/header.php';
?>

<h1>Bestellingen</h1>
<?php if ($flash = flash()): ?><div class="alert alert-success"><?= e($flash) ?></div><?php endif; ?>

<?php if (empty($orders)): ?>
    <div class="admin-card"><p style="color:var(--brown-muted)">Nog geen bestellingen.</p></div>
<?php else: ?>
    <table class="admin-table">
        <thead><tr><th>Code</th><th>Klant</th><th>Producten</th><th>Totaal</th><th>Betaling</th><th>Datum</th><th>Status</th><th>Actie</th></tr></thead>
        <tbody>
            <?php foreach ($orders as $order):
                $pay = $order['payment_status'] ?? 'open'; ?>
                <tr>
                    <td><strong><?= e($order['order_code'] ?? '') ?></strong></td>
                    <td>
                        <strong><?= e($order['name'] ?? '') ?></strong><br>
                        <span style="font-size:.8rem;color:var(--brown-muted)"><?= e($order['email'] ?? '') ?></span><br>
                        <span style="font-size:.8rem;color:var(--brown-muted)"><?= e($order['address'] ?? '') ?>, <?= e($order['postal_code'] ?? '') ?> <?= e($order['city'] ?? '') ?></span>
                    </td>
                    <td style="font-size:.82rem">
                        <?php foreach (($order['items'] ?? []) as $item): ?>
                            <?= e($item['name']) ?> ×<?= $item['qty'] ?><br>
                        <?php endforeach; ?>
                    </td>
                    <td><strong><?= money($order['total'] ?? 0) ?></strong></td>
                    <td><span class="badge badge-<?= e($pay) ?>"><?= e($pay) ?></span></td>
                    <td style="font-size:.82rem"><?= dutchDate($order['created_at'] ?? '') ?></td>
                    <td><span class="badge badge-<?= e($order['status'] ?? 'pending') ?>"><?= e($order['status'] ?? 'pending') ?></span></td>
                    <td>
                        <form method="post" style="display:flex;gap:4px;align-items:center">
                            <input type="hidden" name="order_id" value="<?= $order['id'] ?>">
                            <select name="status" onchange="this.form.submit()" style="padding:4px 8px;font-size:.82rem">
                                <option value="pending" <?= ($order['status'] ?? '') === 'pending' ? 'selected' : '' ?>>In afwachting</option>
                                <option value="confirmed" <?= ($order['status'] ?? '') === 'confirmed' ? 'selected' : '' ?>>Bevestigd</option>
                                <option value="shipped" <?= ($order['status'] ?? '') === 'shipped' ? 'selected' : '' ?>>Verzonden</option>
                                <option value="completed" <?= ($order['status'] ?? '') === 'completed' ? 'selected' : '' ?>>Voltooid</option>
                                <option value="cancelled" <?= ($order['status'] ?? '') === 'cancelled' ? 'selected' : '' ?>>Geannuleerd</option>
                            </select>
                        </form>
                    </td>
                </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

<?php include __DIR__ . '/footer.php'; ?>
