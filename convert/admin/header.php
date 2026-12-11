<?php /** Admin header — compact menu */ ?>
<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($pageTitle ?? 'Beheer') ?> — <?= e($settings['company_name'] ?? SITE_NAME) ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,550;9..144,600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= asset('/public/css/style.css') ?>">
</head>
<body>

<div class="admin-header">
    <div class="container">
        <a href="<?= REL_BASE ?>admin/index.php" class="logo"><?= e($settings['company_name'] ?? SITE_NAME) ?> <span>Beheer</span></a>
        <ul class="admin-nav">
            <li><a href="<?= REL_BASE ?>">↗ Website</a></li>
            <li><?= e($auth->adminName()) ?></li>
            <li><a href="<?= REL_BASE ?>admin/login.php?logout=1">Uitloggen</a></li>
        </ul>
    </div>
</div>

<div class="admin-layout">
    <aside class="admin-sidebar">
        <h4>Menu</h4>
        <ul>
            <li><a href="<?= REL_BASE ?>admin/index.php" class="<?= ($adminPage ?? '') === 'dashboard' ? 'active' : '' ?>">Dashboard</a></li>
            <li><a href="<?= REL_BASE ?>admin/products.php" class="<?= ($adminPage ?? '') === 'products' ? 'active' : '' ?>">Bloemstukken</a></li>
            <li><a href="<?= REL_BASE ?>admin/subscriptions.php" class="<?= ($adminPage ?? '') === 'subscriptions' ? 'active' : '' ?>">Abonnementen</a></li>
            <li><a href="<?= REL_BASE ?>admin/orders.php" class="<?= ($adminPage ?? '') === 'orders' ? 'active' : '' ?>">Bestellingen</a></li>
            <li><a href="<?= REL_BASE ?>admin/messages.php" class="<?= ($adminPage ?? '') === 'messages' ? 'active' : '' ?>">Berichten</a></li>
            <li><a href="<?= REL_BASE ?>admin/settings.php" class="<?= ($adminPage ?? '') === 'settings' ? 'active' : '' ?>">Instellingen</a></li>
        </ul>
    </aside>
    <main class="admin-content">
