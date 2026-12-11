<?php /** Gedeelde header — Camporosas */ ?>
<!DOCTYPE html>
<html lang="nl" data-theme="violet">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <meta name="theme-color" content="#E8E0D5">
    <title><?= e($pageTitle ?? $settings['company_name'] ?? SITE_NAME) ?> — <?= e($settings['tagline'] ?? SITE_TAGLINE) ?></title>
    <meta name="description" content="<?= e($pageDescription ?? 'Camporosas verhuurt en verkoopt zijden bloemstukken voor bedrijven. Maandelijks wisselen via abonnement.') ?>">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,550;9..144,600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= asset('/public/css/style.css') ?>">
    <style>
        :root {
            --overlay-hero-opacity: <?= number_format((float)($settings['overlay_hero_opacity'] ?? 0.22), 2, '.', '') ?>;
            --theme-bar-h: 0px;
        }
    </style>
</head>
<body>

<header class="header">
    <div class="container">
        <div class="logo-wrap">
            <a href="<?= REL_BASE ?>" class="logo logo--split">
                <img class="logo-img logo-img--mark" src="<?= asset('/img/Logo/gouden-rozembleem.png') ?>" alt="" width="1024" height="992" aria-hidden="true">
                <span class="logo-copy">
                    <img class="logo-img logo-img--wordmark" src="<?= asset('/img/Logo/logotitel.png') ?>" alt="Campo Rosas — uw partner in zijden bloemen!" width="1024" height="233">
                </span>
            </a>
        </div>
        <nav class="nav" id="mainNav" aria-label="Hoofdmenu">
            <a href="<?= REL_BASE ?>" class="nav-top <?= ($currentPage ?? '') === 'home' ? 'active' : '' ?>">Home</a>
            <a href="<?= REL_BASE ?>demo-shop.php" class="nav-top nav-webshop <?= ($currentPage ?? '') === 'webshop' ? 'active' : '' ?>">Webshop</a>
            <div class="nav-item">
                <button type="button" class="nav-parent nav-top" aria-expanded="false" aria-haspopup="true">Particulier</button>
                <div class="nav-sub" role="menu">
                    <a href="<?= REL_BASE ?>contact.php?onderwerp=bruidswerk" role="menuitem">Bruidswerk</a>
                    <a href="<?= REL_BASE ?>contact.php?onderwerp=rouwwerk" role="menuitem">Rouwwerk</a>
                </div>
            </div>
            <div class="nav-item">
                <button type="button" class="nav-parent nav-top" aria-expanded="false" aria-haspopup="true">Zakelijk</button>
                <div class="nav-sub" role="menu">
                    <a href="<?= REL_BASE ?>abonnementen.php" role="menuitem"<?= ($currentPage ?? '') === 'abonnementen' ? ' class="active"' : '' ?>>Abonnementen</a>
                    <a href="<?= REL_BASE ?>contact.php?onderwerp=op-maat" role="menuitem">Op maat</a>
                </div>
            </div>
            <div class="nav-item">
                <button type="button" class="nav-parent nav-top" aria-expanded="false" aria-haspopup="true">Info</button>
                <div class="nav-sub" role="menu">
                    <a href="<?= REL_BASE ?>contact.php" role="menuitem"<?= ($currentPage ?? '') === 'contact' ? ' class="active"' : '' ?>>Contact</a>
                    <a href="<?= REL_BASE ?>over.php" role="menuitem"<?= ($currentPage ?? '') === 'over' ? ' class="active"' : '' ?>>Over</a>
                    <a href="<?= REL_BASE ?>boeketten.php" role="menuitem"<?= ($currentPage ?? '') === 'boeketten' ? ' class="active"' : '' ?>>Portfolio</a>
                </div>
            </div>
        </nav>
        <div class="header-tools">
            <a href="<?= REL_BASE ?>demo-shop.php" class="header-webshop">Webshop</a>
            <button class="menu-toggle" type="button" onclick="document.getElementById('mainNav').classList.toggle('open')" aria-label="Menu">☰</button>
        </div>
    </div>
</header>
