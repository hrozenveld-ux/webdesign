<?php
require_once __DIR__ . '/bootstrap.php';
$auth->requireAdmin();

$pageTitle = 'Instellingen';
$adminPage = 'settings';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? 'save_settings';

    if ($action === 'save_settings') {
        $db->update('settings', 1, [
            'company_name' => $_POST['company_name'] ?? '',
            'tagline' => $_POST['tagline'] ?? '',
            'email' => $_POST['email'] ?? '',
            'phone' => $_POST['phone'] ?? '',
            'address' => $_POST['address'] ?? '',
            'postal_code' => $_POST['postal_code'] ?? '',
            'city' => $_POST['city'] ?? '',
            'instagram' => $_POST['instagram'] ?? '',
            'tiktok' => $_POST['tiktok'] ?? '',
            'about_text' => $_POST['about_text'] ?? '',
            'hero_title' => $_POST['hero_title'] ?? '',
            'hero_subtitle' => $_POST['hero_subtitle'] ?? '',
            'bling_enabled' => !empty($_POST['bling_enabled']),
            'overlay_hero_opacity' => max(0, min(1, (float)str_replace(',', '.', $_POST['overlay_hero_opacity'] ?? '0.22'))),
            'hero_pos_1' => max(0, min(100, (float)str_replace(',', '.', $_POST['hero_pos_1'] ?? '50'))),
            'hero_pos_2' => max(0, min(100, (float)str_replace(',', '.', $_POST['hero_pos_2'] ?? '50'))),
            'hero_pos_3' => max(0, min(100, (float)str_replace(',', '.', $_POST['hero_pos_3'] ?? '50'))),
        ]);
        setFlash('Instellingen opgeslagen.');
        redirect('/admin/settings.php');
    } elseif ($action === 'change_password') {
        $current = $_POST['current_password'] ?? '';
        $new = $_POST['new_password'] ?? '';
        $admin = $db->firstWhere('admin_users', 'id', $_SESSION['admin_id']);
        if ($admin && password_verify($current, $admin['password'])) {
            if (strlen($new) >= 6) {
                $db->update('admin_users', $admin['id'], ['password' => password_hash($new, PASSWORD_DEFAULT)]);
                setFlash('Wachtwoord gewijzigd.');
            } else {
                setFlash('Wachtwoord moet minimaal 6 tekens zijn.', 'error');
            }
        } else {
            setFlash('Huidig wachtwoord is onjuist.', 'error');
        }
        redirect('/admin/settings.php');
    }
}

$s = $db->firstWhere('settings', 'id', 1) ?: [];
include __DIR__ . '/header.php';
?>

<h1>Instellingen</h1>
<?php if ($flash = flash()): ?><div class="alert alert-success"><?= e($flash) ?></div><?php endif; ?>
<?php if ($flash = flash('error')): ?><div class="alert alert-error"><?= e($flash) ?></div><?php endif; ?>

<div class="admin-card">
    <h3>Bedrijfsgegevens</h3>
    <form method="post">
        <input type="hidden" name="action" value="save_settings">
        <div class="form-row">
            <div class="form-group">
                <label>Bedrijfsnaam</label>
                <input type="text" name="company_name" value="<?= e($s['company_name'] ?? '') ?>">
            </div>
            <div class="form-group">
                <label>Tagline</label>
                <input type="text" name="tagline" value="<?= e($s['tagline'] ?? '') ?>">
            </div>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>E-mailadres</label>
                <input type="email" name="email" value="<?= e($s['email'] ?? '') ?>">
            </div>
            <div class="form-group">
                <label>Telefoon</label>
                <input type="tel" name="phone" value="<?= e($s['phone'] ?? '') ?>">
            </div>
        </div>
        <div class="form-group">
            <label>Adres</label>
            <input type="text" name="address" value="<?= e($s['address'] ?? '') ?>">
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Postcode</label>
                <input type="text" name="postal_code" value="<?= e($s['postal_code'] ?? '') ?>">
            </div>
            <div class="form-group">
                <label>Plaats</label>
                <input type="text" name="city" value="<?= e($s['city'] ?? '') ?>">
            </div>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Instagram (bijv. @camporosas)</label>
                <input type="text" name="instagram" value="<?= e($s['instagram'] ?? '') ?>">
            </div>
            <div class="form-group">
                <label>TikTok</label>
                <input type="text" name="tiktok" value="<?= e($s['tiktok'] ?? '') ?>">
            </div>
        </div>

        <h4 style="margin-top:24px;margin-bottom:12px">Homepage</h4>
        <div class="form-group">
            <label>Hero titel</label>
            <input type="text" name="hero_title" value="<?= e($s['hero_title'] ?? '') ?>">
        </div>
        <div class="form-group">
            <label>Hero ondertitel</label>
            <textarea name="hero_subtitle" style="min-height:60px"><?= e($s['hero_subtitle'] ?? '') ?></textarea>
        </div>
        <div class="form-group">
            <label>Over-ons tekst</label>
            <textarea name="about_text"><?= e($s['about_text'] ?? '') ?></textarea>
        </div>
        <h4 style="margin-top:24px;margin-bottom:8px">Hero beeldpositie (horizontaal)</h4>
        <p style="font-size:.85rem;color:var(--brown-muted);margin-bottom:12px">0 = links, 50 = midden, 100 = rechts. Op de homepage kun je ook slepen; standaard voor alle bezoekers stel je hier in.</p>
        <div class="form-row">
            <div class="form-group">
                <label>Afbeelding 1 — <?= e($s['hero_pos_1'] ?? '50') ?>%</label>
                <input type="range" name="hero_pos_1" min="0" max="100" step="1" value="<?= e($s['hero_pos_1'] ?? '50') ?>">
            </div>
            <div class="form-group">
                <label>Afbeelding 2 — <?= e($s['hero_pos_2'] ?? '50') ?>%</label>
                <input type="range" name="hero_pos_2" min="0" max="100" step="1" value="<?= e($s['hero_pos_2'] ?? '50') ?>">
            </div>
        </div>
        <div class="form-group">
            <label>Afbeelding 3 — <?= e($s['hero_pos_3'] ?? '50') ?>%</label>
            <input type="range" name="hero_pos_3" min="0" max="100" step="1" value="<?= e($s['hero_pos_3'] ?? '50') ?>" style="max-width:320px">
        </div>

        <h4 style="margin-top:24px;margin-bottom:12px">Bling / overlays</h4>
        <div class="form-group">
            <label style="display:flex;align-items:center;gap:8px;font-weight:500">
                <input type="checkbox" name="bling_enabled" value="1" <?= !empty($s['bling_enabled']) || !isset($s['bling_enabled']) ? 'checked' : '' ?>>
                Bling-overlays aanzetten
            </label>
        </div>
        <div class="form-group">
            <label>Hero overlay sterkte (0 = uit, 1 = maximaal)</label>
            <input type="number" name="overlay_hero_opacity" min="0" max="1" step="0.05" value="<?= e($s['overlay_hero_opacity'] ?? '0.22') ?>">
        </div>

        <h4 style="margin-top:24px;margin-bottom:12px">Mollie</h4>
        <div class="alert alert-info">
            API-key en profile-id staan in <code>config.php</code> (<code>MOLLIE_API_KEY</code>, <code>MOLLIE_PROFILE_ID</code>).
            Vul <code>lib/Mollie.php</code> in met de SDK. Webhook: <code><?= e(MOLLIE_WEBHOOK_URL) ?></code>
            — Status nu: <strong><?= Mollie::isConfigured() ? 'geconfigureerd' : 'nog niet gekoppeld' ?></strong>
        </div>

        <button type="submit" class="btn btn-primary">Opslaan</button>
    </form>
</div>

<div class="admin-card" style="max-width:480px">
    <h3>Wachtwoord wijzigen</h3>
    <form method="post">
        <input type="hidden" name="action" value="change_password">
        <div class="form-group">
            <label>Huidig wachtwoord</label>
            <input type="password" name="current_password" required>
        </div>
        <div class="form-group">
            <label>Nieuw wachtwoord (min. 6 tekens)</label>
            <input type="password" name="new_password" required minlength="6">
        </div>
        <button type="submit" class="btn btn-brown">Wachtwoord wijzigen</button>
    </form>
</div>

<?php include __DIR__ . '/footer.php'; ?>
