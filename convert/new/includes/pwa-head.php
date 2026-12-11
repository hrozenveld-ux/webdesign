<?php
/** PWA — zie methodiek/PWA.md */
$pwaRoot = defined('REL_BASE') ? REL_BASE : '';
?>
    <link rel="manifest" href="<?= htmlspecialchars($pwaRoot, ENT_QUOTES, 'UTF-8') ?>manifest.webmanifest" />
    <meta name="theme-color" content="#1e293b" />
    <link rel="apple-touch-icon" href="<?= htmlspecialchars($pwaRoot, ENT_QUOTES, 'UTF-8') ?>icons/icon-192.png" />