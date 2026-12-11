<?php
require_once __DIR__ . '/bootstrap.php';
$pageTitle = 'Mijn account';
$currentPage = 'account';

$tab = $_GET['tab'] ?? 'orders';
$showLogin = isset($_GET['login']);

// Login / registratie afhandeling
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    if ($action === 'login') {
        if ($auth->customerLogin($_POST['email'] ?? '', $_POST['password'] ?? '')) {
            redirect('/account.php');
        } else {
            setFlash('Onjuist e-mailadres of wachtwoord.', 'error');
        }
    } elseif ($action === 'register') {
        $result = $auth->customerRegister(
            $_POST['name'] ?? '', $_POST['email'] ?? '', $_POST['password'] ?? '',
            $_POST['phone'] ?? '', $_POST['company'] ?? ''
        );
        if ($result['success']) {
            redirect('/account.php');
        } else {
            setFlash($result['error'], 'error');
        }
    } elseif ($action === 'logout') {
        $auth->customerLogout();
        redirect('/');
    } elseif ($action === 'update_profile' && $auth->isCustomer()) {
        $db->update('customers', $auth->customerId(), [
            'name' => $_POST['name'] ?? '',
            'phone' => $_POST['phone'] ?? '',
            'company' => $_POST['company'] ?? '',
            'address' => $_POST['address'] ?? '',
            'postal_code' => $_POST['postal_code'] ?? '',
            'city' => $_POST['city'] ?? '',
        ]);
        setFlash('Gegevens opgeslagen.');
        redirect('/account.php?tab=profiel');
    } elseif ($action === 'cancel_sub' && $auth->isCustomer()) {
        $subId = (int)($_POST['sub_id'] ?? 0);
        $sub = $db->find('subscriptions', $subId);
        if ($sub && ($sub['customer_id'] ?? 0) == $auth->customerId()) {
            $db->update('subscriptions', $subId, ['status' => 'cancelled']);
            setFlash('Abonnement opgezegd. Het loopt door tot het einde van de lopende periode.');
        }
        redirect('/account.php?tab=abonnementen');
    }
}

if (!$auth->isCustomer()) {
    include __DIR__ . '/views/header.php';
    ?>
    <div class="page-header">
        <div class="container">
            <h1>Mijn account</h1>
        </div>
    </div>
    <section class="section">
        <div class="container" style="max-width:480px">
            <?php if ($flash = flash('error')): ?><div class="alert alert-error"><?= e($flash) ?></div><?php endif; ?>
            <div class="admin-card">
                <h3><?= $showLogin ? 'Inloggen' : 'Account aanmaken' ?></h3>
                <?php if ($showLogin): ?>
                    <form method="post">
                        <input type="hidden" name="action" value="login">
                        <div class="form-group"><label>E-mailadres</label><input type="email" name="email" required></div>
                        <div class="form-group"><label>Wachtwoord</label><input type="password" name="password" required></div>
                        <button class="btn btn-primary btn-block">Inloggen</button>
                    </form>
                    <p class="mt-2 text-center" style="font-size:.85rem"><a href="<?= REL_BASE ?>account.php">Nog geen account? Registreer hier</a></p>
                <?php else: ?>
                    <form method="post">
                        <input type="hidden" name="action" value="register">
                        <div class="form-group"><label>Naam *</label><input type="text" name="name" required></div>
                        <div class="form-group"><label>Bedrijf (optioneel)</label><input type="text" name="company"></div>
                        <div class="form-group"><label>E-mailadres *</label><input type="email" name="email" required></div>
                        <div class="form-group"><label>Telefoon</label><input type="tel" name="phone"></div>
                        <div class="form-group"><label>Wachtwoord *</label><input type="password" name="password" required minlength="6"></div>
                        <button class="btn btn-primary btn-block">Account aanmaken</button>
                    </form>
                    <p class="mt-2 text-center" style="font-size:.85rem"><a href="<?= REL_BASE ?>account.php?login=1">Al een account? Log in</a></p>
                <?php endif; ?>
            </div>
        </div>
    </section>
    <?php
    include __DIR__ . '/views/footer.php';
    exit;
}

// Ingelogd: toon account
$customer = $auth->customer();
$orders = $db->where('orders', 'customer_id', $auth->customerId());
$subscriptions = $db->where('subscriptions', 'customer_id', $auth->customerId());

include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Welkom terug</div>
        <h1>Hallo, <?= e($customer['name'] ?? '') ?> 👋</h1>
    </div>
</div>

<section class="section">
    <div class="container">
        <?php if ($flash = flash()): ?><div class="alert alert-success"><?= e($flash) ?></div><?php endif; ?>
        <div class="account-layout">
            <div class="account-sidebar">
                <h3>Mijn account</h3>
                <ul class="account-menu">
                    <li><a href="<?= REL_BASE ?>account.php?tab=orders" class="<?= $tab === 'orders' ? 'active' : '' ?>">Bestellingen</a></li>
                    <li><a href="<?= REL_BASE ?>account.php?tab=abonnementen" class="<?= $tab === 'abonnementen' ? 'active' : '' ?>">Abonnementen</a></li>
                    <li><a href="<?= REL_BASE ?>account.php?tab=profiel" class="<?= $tab === 'profiel' ? 'active' : '' ?>">Profiel</a></li>
                    <li><a href="<?= REL_BASE ?>account.php" onclick="document.getElementById('logoutForm').submit();return false" style="color:var(--brown-muted)">Uitloggen</a></li>
                </ul>
                <form id="logoutForm" method="post"><input type="hidden" name="action" value="logout"></form>
            </div>
            <div class="account-content">
                <?php if ($tab === 'orders'): ?>
                    <h2>Mijn bestellingen</h2>
                    <?php if (empty($orders)): ?>
                        <div class="empty-state"><h3>Nog geen bestellingen</h3><p>Je bestellingen verschijnen hier.</p></div>
                    <?php else: ?>
                        <table class="admin-table">
                            <thead><tr><th>Code</th><th>Datum</th><th>Producten</th><th>Totaal</th><th>Status</th></tr></thead>
                            <tbody>
                                <?php foreach (array_reverse($orders) as $order): ?>
                                    <tr>
                                        <td><strong><?= e($order['order_code'] ?? '') ?></strong></td>
                                        <td><?= dutchDate($order['created_at'] ?? '') ?></td>
                                        <td><?= count($order['items'] ?? []) ?> item(s)</td>
                                        <td><?= money($order['total'] ?? 0) ?></td>
                                        <td><span class="badge badge-<?= e($order['status'] ?? 'pending') ?>"><?= e($order['status'] ?? 'pending') ?></span></td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    <?php endif; ?>

                <?php elseif ($tab === 'abonnementen'): ?>
                    <h2>Mijn abonnementen</h2>
                    <?php if (empty($subscriptions)): ?>
                        <div class="empty-state">
                            <h3>Geen abonnementen</h3>
                            <p>Wil je elke maand een vers boeket op kantoor?</p>
                            <a href="<?= REL_BASE ?>abonnementen.php" class="btn btn-primary mt-3">Bekijk abonnementen</a>
                        </div>
                    <?php else: ?>
                        <?php foreach (array_reverse($subscriptions) as $sub):
                            $plan = $db->find('subscription_plans', $sub['plan_id'] ?? 0); ?>
                            <div class="admin-card">
                                <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:12px">
                                    <div>
                                        <h3><?= e($plan['name'] ?? 'Abonnement') ?></h3>
                                        <p style="color:var(--brown-muted);font-size:.88rem;margin-top:4px">
                                            <?= money($plan['price_per_month'] ?? 0) ?>/mnd — wissel elke <?= $plan['swap_interval_months'] ?? 1 ?> maanden
                                        </p>
                                        <?php if (!empty($sub['preferred_colors'])): ?>
                                            <p style="font-size:.85rem;margin-top:4px">Voorkeur: <?= e($sub['preferred_colors']) ?></p>
                                        <?php endif; ?>
                                        <p style="font-size:.82rem;color:var(--brown-muted);margin-top:4px">
                                            Volgende wisseling: <?= dutchDate($sub['next_swap_date'] ?? '') ?>
                                        </p>
                                    </div>
                                    <div>
                                        <span class="badge badge-<?= e($sub['status'] ?? 'pending') ?>"><?= e($sub['status'] ?? 'pending') ?></span>
                                    </div>
                                </div>
                                <?php if (($sub['status'] ?? '') === 'active'): ?>
                                    <form method="post" class="mt-3" onsubmit="return confirm('Weet je zeker dat je dit abonnement wilt opzeggen?')">
                                        <input type="hidden" name="action" value="cancel_sub">
                                        <input type="hidden" name="sub_id" value="<?= $sub['id'] ?>">
                                        <button class="btn btn-outline btn-sm">Abonnement opzeggen</button>
                                    </form>
                                <?php endif; ?>
                            </div>
                        <?php endforeach; ?>
                    <?php endif; ?>

                <?php elseif ($tab === 'profiel'): ?>
                    <h2>Profielgegevens</h2>
                    <form method="post">
                        <input type="hidden" name="action" value="update_profile">
                        <div class="form-row">
                            <div class="form-group"><label>Naam</label><input type="text" name="name" value="<?= e($customer['name'] ?? '') ?>" required></div>
                            <div class="form-group"><label>Bedrijf</label><input type="text" name="company" value="<?= e($customer['company'] ?? '') ?>"></div>
                        </div>
                        <div class="form-row">
                            <div class="form-group"><label>E-mailadres</label><input type="email" value="<?= e($customer['email'] ?? '') ?>" disabled></div>
                            <div class="form-group"><label>Telefoon</label><input type="tel" name="phone" value="<?= e($customer['phone'] ?? '') ?>"></div>
                        </div>
                        <div class="form-group"><label>Adres</label><input type="text" name="address" value="<?= e($customer['address'] ?? '') ?>"></div>
                        <div class="form-row">
                            <div class="form-group"><label>Postcode</label><input type="text" name="postal_code" value="<?= e($customer['postal_code'] ?? '') ?>"></div>
                            <div class="form-group"><label>Plaats</label><input type="text" name="city" value="<?= e($customer['city'] ?? '') ?>"></div>
                        </div>
                        <button class="btn btn-primary">Gegevens opslaan</button>
                    </form>
                <?php endif; ?>
            </div>
        </div>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
