<?php
require_once __DIR__ . '/bootstrap.php';
$auth->requireAdmin();

$pageTitle = 'Klanten beheren';
$adminPage = 'customers';

$customers = $db->all('customers');
usort($customers, fn($a, $b) => strcmp($b['created_at'] ?? '', $a['created_at'] ?? ''));

include __DIR__ . '/header.php';
?>

<h1>Klanten</h1>
<?php if ($flash = flash()): ?><div class="alert alert-success"><?= e($flash) ?></div><?php endif; ?>

<?php if (empty($customers)): ?>
    <div class="admin-card"><p style="color:var(--brown-muted)">Nog geen geregistreerde klanten.</p></div>
<?php else: ?>
    <table class="admin-table">
        <thead><tr><th>Naam</th><th>Bedrijf</th><th>Contact</th><th>Adres</th><th>Bestellingen</th><th>Abonnementen</th><th>Lid sinds</th></tr></thead>
        <tbody>
            <?php foreach ($customers as $customer):
                $orderCount = count($db->where('orders', 'customer_id', $customer['id']));
                $subCount = count($db->where('subscriptions', 'customer_id', $customer['id'])); ?>
                <tr>
                    <td><strong><?= e($customer['name'] ?? '') ?></strong></td>
                    <td><?= e($customer['company'] ?? '-') ?></td>
                    <td style="font-size:.82rem">
                        <a href="mailto:<?= e($customer['email'] ?? '') ?>"><?= e($customer['email'] ?? '') ?></a><br>
                        <?= e($customer['phone'] ?? '') ?>
                    </td>
                    <td style="font-size:.82rem">
                        <?= e($customer['address'] ?? '') ?><br>
                        <?= e($customer['postal_code'] ?? '') ?> <?= e($customer['city'] ?? '') ?>
                    </td>
                    <td><?= $orderCount ?></td>
                    <td><?= $subCount ?></td>
                    <td style="font-size:.82rem"><?= dutchDate($customer['created_at'] ?? '') ?></td>
                </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

<?php include __DIR__ . '/footer.php'; ?>
