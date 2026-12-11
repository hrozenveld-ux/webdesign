<?php
require_once __DIR__ . '/bootstrap.php';
$auth->requireAdmin();

$pageTitle = 'Abonnementen beheren';
$adminPage = 'subscriptions';

// Status bijwerken
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $subId = (int)($_POST['sub_id'] ?? 0);
    $newStatus = $_POST['status'] ?? '';
    $sub = $db->find('subscriptions', $subId);
    if ($sub) {
        $update = ['status' => $newStatus];
        if ($newStatus === 'active' && ($sub['status'] ?? '') !== 'active') {
            $plan = $db->find('subscription_plans', $sub['plan_id'] ?? 0);
            $interval = $plan['swap_interval_months'] ?? 1;
            $update['next_swap_date'] = date('Y-m-d', strtotime("+{$interval} months"));
        }
        $db->update('subscriptions', $subId, $update);
        setFlash('Abonnement bijgewerkt.');
    }
    redirect('/admin/subscriptions.php');
}

$subscriptions = $db->all('subscriptions');
// Nieuwste eerst
usort($subscriptions, fn($a, $b) => strcmp($b['created_at'] ?? '', $a['created_at'] ?? ''));

include __DIR__ . '/header.php';
?>

<h1>Abonnementen</h1>
<?php if ($flash = flash()): ?><div class="alert alert-success"><?= e($flash) ?></div><?php endif; ?>

<?php if (empty($subscriptions)): ?>
    <div class="admin-card"><p style="color:var(--brown-muted)">Nog geen abonnementen.</p></div>
<?php else: ?>
    <table class="admin-table">
        <thead><tr><th>Klant</th><th>Plan</th><th>Start</th><th>Volgende wissel</th><th>Betaling</th><th>Status</th><th>Actie</th></tr></thead>
        <tbody>
            <?php foreach ($subscriptions as $sub):
                $customer = $db->find('customers', $sub['customer_id'] ?? 0);
                $plan = $db->find('subscription_plans', $sub['plan_id'] ?? 0);
                $pay = $sub['payment_status'] ?? 'open'; ?>
                <tr>
                    <td>
                        <strong><?= e($customer['name'] ?? 'Onbekend') ?></strong><br>
                        <span style="font-size:.8rem;color:var(--brown-muted)"><?= e($sub['company'] ?? $customer['company'] ?? '') ?></span><br>
                        <span style="font-size:.8rem;color:var(--brown-muted)"><?= e($customer['email'] ?? '') ?></span>
                    </td>
                    <td><?= e($plan['name'] ?? '-') ?><br><span style="font-size:.8rem;color:var(--brown-muted)"><?= money($plan['price_per_month'] ?? 0) ?>/mnd</span></td>
                    <td><?= dutchDate($sub['start_date'] ?? '') ?></td>
                    <td><?= dutchDate($sub['next_swap_date'] ?? '') ?></td>
                    <td><span class="badge badge-<?= e($pay) ?>"><?= e($pay) ?></span></td>
                    <td><span class="badge badge-<?= e($sub['status'] ?? 'pending') ?>"><?= e($sub['status'] ?? 'pending') ?></span></td>
                    <td>
                        <form method="post" style="display:flex;gap:4px;align-items:center">
                            <input type="hidden" name="sub_id" value="<?= $sub['id'] ?>">
                            <select name="status" onchange="this.form.submit()" style="padding:4px 8px;font-size:.82rem">
                                <option value="pending" <?= ($sub['status'] ?? '') === 'pending' ? 'selected' : '' ?>>In afwachting</option>
                                <option value="active" <?= ($sub['status'] ?? '') === 'active' ? 'selected' : '' ?>>Actief</option>
                                <option value="paused" <?= ($sub['status'] ?? '') === 'paused' ? 'selected' : '' ?>>Gepauzeerd</option>
                                <option value="cancelled" <?= ($sub['status'] ?? '') === 'cancelled' ? 'selected' : '' ?>>Opgezegd</option>
                            </select>
                        </form>
                    </td>
                </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

<?php include __DIR__ . '/footer.php'; ?>
