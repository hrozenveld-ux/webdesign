<?php
require_once __DIR__ . '/bootstrap.php';

if (isset($_GET['logout'])) {
    $auth->adminLogout();
    redirect('/admin/login.php');
}

if ($auth->isAdmin()) {
    redirect('/admin/index.php');
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($auth->adminLogin($_POST['username'] ?? '', $_POST['password'] ?? '')) {
        redirect('/admin/index.php');
    } else {
        $error = 'Onjuiste gebruikersnaam of wachtwoord.';
    }
}
?>
<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Beheer inloggen — <?= e($settings['company_name'] ?? SITE_NAME) ?></title>
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= asset('/public/css/style.css') ?>">
</head>
<body>
<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--cream);padding:24px">
    <div class="admin-card" style="width:100%;max-width:380px">
        <div style="text-align:center;margin-bottom:24px">
            <div class="logo" style="font-size:1.6rem"><?= e($settings['company_name'] ?? SITE_NAME) ?> <span>✿</span></div>
            <div class="overline" style="margin-top:8px">Beheerpaneel</div>
        </div>
        <?php if ($error): ?><div class="alert alert-error"><?= e($error) ?></div><?php endif; ?>
        <form method="post">
            <div class="form-group"><label>Gebruikersnaam</label><input type="text" name="username" required autofocus></div>
            <div class="form-group"><label>Wachtwoord</label><input type="password" name="password" required></div>
            <button class="btn btn-primary btn-block">Inloggen</button>
        </form>
        <p class="mt-2" style="font-size:.8rem;color:var(--brown-muted);text-align:center">
            Standaard: admin / admin123 (wijzig dit na installatie)
        </p>
    </div>
</div>
</body>
</html>
