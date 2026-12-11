<?php
$pwaRoot = defined('REL_BASE') ? REL_BASE : '';
?>
    <script type="module" src="<?= htmlspecialchars($pwaRoot, ENT_QUOTES, 'UTF-8') ?>scripts/pwa-boot.js"></script>