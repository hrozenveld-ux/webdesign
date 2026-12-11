<?php
require_once __DIR__ . '/bootstrap.php';
$pageTitle = 'Abonnement — Verhuur voor bedrijven';
$currentPage = 'abonnementen';

$plans = $db->all('subscription_plans');
usort($plans, fn($a, $b) => ($a['sort_order'] ?? 0) <=> ($b['sort_order'] ?? 0));

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $auth->isCustomer()) {
    $planId = (int)($_POST['plan_id'] ?? 0);
    $plan = $db->find('subscription_plans', $planId);
    if ($plan) {
        $sub = $db->insert('subscriptions', [
            'customer_id' => $auth->customerId(),
            'plan_id' => $planId,
            'status' => 'pending',
            'payment_status' => 'open',
            'payment_id' => null,
            'mollie_customer_id' => null,
            'mandate_id' => null,
            'start_date' => $_POST['start_date'] ?? date('Y-m-d'),
            'next_swap_date' => date('Y-m-d', strtotime('+' . ($plan['swap_interval_months'] ?? 1) . ' months')),
            'preferred_colors' => $_POST['preferred_colors'] ?? '',
            'delivery_address' => $_POST['delivery_address'] ?? '',
            'company' => $_POST['company'] ?? ($auth->customer()['company'] ?? ''),
            'notes' => $_POST['notes'] ?? '',
        ]);

        $customer = $auth->customer() ?: [];
        $payment = Mollie::createSubscriptionPayment($sub, $plan, $customer);
        if ($payment && !empty($payment['checkout_url'])) {
            $db->update('subscriptions', $sub['id'], [
                'payment_id' => $payment['payment_id'] ?? null,
                'payment_status' => 'open',
            ]);
            redirect($payment['checkout_url']);
        }

        setFlash('Je abonnement is aangevraagd. We nemen contact op voor de eerste levering' . (Mollie::isConfigured() ? '' : ' (Mollie nog niet gekoppeld — betaling volgt later)') . '.');
        redirect('/account.php?tab=abonnementen');
    }
}

include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Verhuur</div>
        <h1>Abonnement voor bedrijven</h1>
        <p>Elke maand een nieuw zijden bloemstuk op kantoor. Wij wisselen, jullie genieten.</p>
    </div>
</div>

<section class="section">
    <div class="container">
        <div class="section-header">
            <div class="overline">Zo werkt het</div>
            <h2>Drie stappen</h2>
        </div>
        <div class="steps">
            <div class="step">
                <div class="step-num">01</div>
                <h3>Kies een plan</h3>
                <p>Maandelijks of minder vaak wisselen — wat bij jullie past.</p>
            </div>
            <div class="step">
                <div class="step-num">02</div>
                <h3>Betaal veilig</h3>
                <p>Via Mollie. Daarna plannen we de eerste plaatsing.</p>
            </div>
            <div class="step">
                <div class="step-num">03</div>
                <h3>Wij wisselen</h3>
                <p>Elke periode een nieuwe compositie. Het oude stuk gaat mee terug.</p>
            </div>
        </div>
    </div>
</section>

<section class="section" style="background:var(--cream)">
    <div class="container">
        <div class="section-header">
            <div class="overline">Plannen</div>
            <h2>Kies jouw abonnement</h2>
            <p>Maandelijks opzegbaar. Inclusief bezorging en wisseling.</p>
        </div>
        <?php if (!Mollie::isConfigured()): ?>
            <div class="alert alert-warn">Betalingen via Mollie worden binnenkort geactiveerd. Je kunt nu al een aanvraag indienen.</div>
        <?php endif; ?>
        <div class="plans-grid">
            <?php foreach ($plans as $plan): ?>
                <div class="plan-card <?= !empty($plan['is_popular']) ? 'popular' : '' ?>">
                    <?php if (!empty($plan['is_popular'])): ?>
                        <span class="popular-badge">Meest gekozen</span>
                    <?php endif; ?>
                    <h3><?= e($plan['name']) ?></h3>
                    <p style="color:var(--brown-muted);font-size:.85rem;min-height:40px"><?= e($plan['description']) ?></p>
                    <div class="plan-price"><?= money($plan['price_per_month']) ?><span class="per">/mnd</span></div>
                    <ul class="plan-features">
                        <li>Wissel elke <?= (int)($plan['swap_interval_months'] ?? 1) ?> maand<?= ((int)($plan['swap_interval_months'] ?? 1)) > 1 ? 'en' : '' ?></li>
                        <li>Oud bloemstuk gratis retour</li>
                        <li>Inclusief bezorging</li>
                        <li>Maandelijks opzegbaar</li>
                    </ul>
                    <?php if ($auth->isCustomer()): ?>
                        <button class="btn btn-bling btn-block overlay-shimmer" type="button" onclick="document.getElementById('subscribe-<?= $plan['id'] ?>').style.display='block'">
                            <?= Mollie::isConfigured() ? 'Betaal & start' : 'Aanvragen' ?>
                        </button>
                        <div id="subscribe-<?= $plan['id'] ?>" style="display:none;margin-top:20px">
                            <form method="post">
                                <input type="hidden" name="plan_id" value="<?= $plan['id'] ?>">
                                <div class="form-group">
                                    <label>Bedrijf</label>
                                    <input type="text" name="company" value="<?= e($auth->customer()['company'] ?? '') ?>" placeholder="Bedrijfsnaam">
                                </div>
                                <div class="form-group">
                                    <label>Startdatum</label>
                                    <input type="date" name="start_date" value="<?= date('Y-m-d') ?>" min="<?= date('Y-m-d') ?>">
                                </div>
                                <div class="form-group">
                                    <label>Bezorgadres *</label>
                                    <input type="text" name="delivery_address" placeholder="Straat, postcode, plaats" required>
                                </div>
                                <div class="form-group">
                                    <label>Opmerkingen</label>
                                    <textarea name="notes" placeholder="Aantal locaties, sfeer, bijzonderheden"></textarea>
                                </div>
                                <button type="submit" class="btn btn-primary btn-block">
                                    <?= Mollie::isConfigured() ? 'Door naar Mollie' : 'Aanvraag versturen' ?>
                                </button>
                            </form>
                        </div>
                    <?php else: ?>
                        <a href="<?= REL_BASE ?>account.php?login=1" class="btn btn-primary btn-block">Log in om te starten</a>
                    <?php endif; ?>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
