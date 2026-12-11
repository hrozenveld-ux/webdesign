<?php
require_once __DIR__ . '/bootstrap.php';
$pageTitle = 'Contact';
$currentPage = 'contact';

$sent = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $db->insert('messages', [
        'name' => $_POST['name'] ?? '',
        'email' => $_POST['email'] ?? '',
        'phone' => $_POST['phone'] ?? '',
        'company' => $_POST['company'] ?? '',
        'subject' => $_POST['subject'] ?? 'Contactformulier',
        'message' => $_POST['message'] ?? '',
        'is_read' => false,
    ]);
    $sent = true;
}

include __DIR__ . '/views/header.php';
?>

<div class="page-header">
    <div class="container">
        <div class="overline">Contact</div>
        <h1>Neem contact op</h1>
        <p>Vraag over abonnement, collectie of een vrijblijvende kennismaking? We horen het graag.</p>
    </div>
</div>

<section class="section">
    <div class="container">
        <div class="feature-section">
            <div class="feature-text">
                <div class="overline">Gegevens</div>
                <h2><?= e($settings['company_name'] ?? SITE_NAME) ?></h2>
                <p style="margin-bottom:8px"><?= e($settings['address'] ?? '') ?><br><?= e($settings['postal_code'] ?? '') ?> <?= e($settings['city'] ?? '') ?></p>
                <p style="margin-bottom:8px"><a href="mailto:<?= e($settings['email'] ?? '') ?>"><?= e($settings['email'] ?? '') ?></a></p>
                <p style="margin-bottom:8px"><a href="tel:<?= e($settings['phone'] ?? '') ?>"><?= e($settings['phone'] ?? '') ?></a></p>
                <?php if (!empty($settings['instagram'])): ?>
                    <p><a href="https://instagram.com/<?= e(ltrim($settings['instagram'], '@')) ?>" target="_blank" rel="noopener"><?= e($settings['instagram']) ?></a></p>
                <?php endif; ?>
            </div>
            <div class="admin-card">
                <?php if ($sent): ?>
                    <div class="alert alert-success">Bedankt! We nemen zo snel mogelijk contact op.</div>
                <?php endif; ?>
                <h3>Stuur een bericht</h3>
                <form method="post">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Naam *</label>
                            <input type="text" name="name" required>
                        </div>
                        <div class="form-group">
                            <label>Bedrijf</label>
                            <input type="text" name="company">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>E-mail *</label>
                            <input type="email" name="email" required>
                        </div>
                        <div class="form-group">
                            <label>Telefoon</label>
                            <input type="tel" name="phone">
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Onderwerp</label>
                        <input type="text" name="subject" placeholder="Abonnement, collectie, afspraak…">
                    </div>
                    <div class="form-group">
                        <label>Bericht *</label>
                        <textarea name="message" required></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary btn-block">Verstuur</button>
                </form>
            </div>
        </div>
    </div>
</section>

<?php include __DIR__ . '/views/footer.php'; ?>
