<?php
require_once __DIR__ . '/bootstrap.php';
$auth->requireAdmin();

$pageTitle = 'Dashboard';
$adminPage = 'dashboard';

$orderCount = $db->count('orders');
$subCount = count(array_filter($db->all('subscriptions'), fn($s) => ($s['status'] ?? '') === 'active'));
$productCount = $db->count('products');
$pendingOrders = count(array_filter($db->all('orders'), fn($o) => ($o['status'] ?? '') === 'pending'));
$pendingSubs = count(array_filter($db->all('subscriptions'), fn($s) => ($s['status'] ?? '') === 'pending'));
$openPayments = count(array_filter($db->all('orders'), fn($o) => ($o['payment_status'] ?? 'open') === 'open' && ($o['status'] ?? '') !== 'cancelled'));
$unreadMessages = count(array_filter($db->all('messages'), fn($m) => empty($m['is_read'])));

// Omzet
$orders = $db->all('orders');
$revenue = 0;
foreach ($orders as $order) {
    if (($order['status'] ?? '') !== 'cancelled') {
        $revenue += $order['total'] ?? 0;
    }
}
// Abonnement omzet
$activeSubs = array_filter($db->all('subscriptions'), fn($s) => ($s['status'] ?? '') === 'active');
$subRevenue = 0;
foreach ($activeSubs as $sub) {
    $plan = $db->find('subscription_plans', $sub['plan_id'] ?? 0);
    $subRevenue += $plan['price_per_month'] ?? 0;
}

include __DIR__ . '/header.php';
?>

<h1>Dashboard</h1>

<?php if ($flash = flash()): ?><div class="alert alert-success"><?= e($flash) ?></div><?php endif; ?>

<div class="stat-cards">
    <div class="stat-card">
        <div class="stat-label">Bestellingen</div>
        <div class="stat-value"><?= $orderCount ?></div>
        <?php if ($pendingOrders > 0): ?><div style="font-size:.8rem;color:var(--brown-muted)"><?= $pendingOrders ?> wachtend</div><?php endif; ?>
    </div>
    <div class="stat-card">
        <div class="stat-label">Actieve abonnementen</div>
        <div class="stat-value"><?= $subCount ?></div>
        <?php if ($pendingSubs > 0): ?><div style="font-size:.8rem;color:var(--brown-muted)"><?= $pendingSubs ?> in afwachting</div><?php endif; ?>
    </div>
    <div class="stat-card">
        <div class="stat-label">Openstaande betalingen</div>
        <div class="stat-value"><?= $openPayments ?></div>
    </div>
    <div class="stat-card">
        <div class="stat-label">Bloemstukken</div>
        <div class="stat-value"><?= $productCount ?></div>
    </div>
</div>

<div class="admin-card">
    <h3>Omzet overzicht</h3>
    <div class="summary-row total"><span>Bestellingen omzet</span><span><?= money($revenue) ?></span></div>
    <div class="summary-row"><span>Abonnementen (maandelijks terugkerend)</span><span><?= money($subRevenue) ?></span></div>
    <div class="summary-row total"><span>Totaal (eenmalig + terugkerend/mnd)</span><span><?= money($revenue + $subRevenue) ?></span></div>
</div>

<?php if ($pendingOrders > 0 || $pendingSubs > 0 || $unreadMessages > 0): ?>
<div class="admin-card">
    <h3>Actie vereist</h3>
    <?php if ($pendingOrders > 0): ?><p>📋 <a href="<?= REL_BASE ?>admin/orders.php"><?= $pendingOrders ?> bestelling(en) wachten op verwerking</a></p><?php endif; ?>
    <?php if ($pendingSubs > 0): ?><p>🔄 <a href="<?= REL_BASE ?>admin/subscriptions.php"><?= $pendingSubs ?> abonnement(s) wachten op goedkeuring</a></p><?php endif; ?>
    <?php if ($unreadMessages > 0): ?><p>✉ <a href="<?= REL_BASE ?>admin/messages.php"><?= $unreadMessages ?> ongelezen bericht(en)</a></p><?php endif; ?>
</div>
<?php endif; ?>

<div class="admin-card">
    <h3>Recente bestellingen</h3>
    <?php
    $recentOrders = array_slice(array_reverse($db->all('orders')), 0, 5);
    if (empty($recentOrders)): ?>
        <p style="color:var(--brown-muted)">Nog geen bestellingen.</p>
    <?php else: ?>
        <table class="admin-table">
            <thead><tr><th>Code</th><th>Klant</th><th>Datum</th><th>Totaal</th><th>Status</th></tr></thead>
            <tbody>
                <?php foreach ($recentOrders as $order): ?>
                    <tr>
                        <td><strong><?= e($order['order_code'] ?? '') ?></strong></td>
                        <td><?= e($order['name'] ?? '') ?></td>
                        <td><?= dutchDate($order['created_at'] ?? '') ?></td>
                        <td><?= money($order['total'] ?? 0) ?></td>
                        <td><span class="badge badge-<?= e($order['status'] ?? 'pending') ?>"><?= e($order['status'] ?? 'pending') ?></span></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    <?php endif; ?>
</div>

<?php include __DIR__ . '/footer.php'; ?>
