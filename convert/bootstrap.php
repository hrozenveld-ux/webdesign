<?php
/**
 * Gedeeld bootstrap-bestand. Include dit bovenaan elke pagina.
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/lib/Database.php';
require_once __DIR__ . '/lib/Auth.php';
require_once __DIR__ . '/lib/helpers.php';
require_once __DIR__ . '/lib/Mollie.php';

// HTML niet agressief cachen — CSS/JS krijgen versie via asset()
if (!headers_sent()) {
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');
}

$db = new Database(DATA_DIR);
$auth = new Auth($db);
$settings = $db->firstWhere('settings', 'id', 1) ?: [];
$categories = $db->all('categories');
usort($categories, fn($a, $b) => ($a['sort_order'] ?? 0) <=> ($b['sort_order'] ?? 0));

// Bling defaults (aanpasbaar via admin)
if (!isset($settings['bling_enabled'])) {
    $settings['bling_enabled'] = true;
}
if (!isset($settings['overlay_hero_opacity'])) {
    $settings['overlay_hero_opacity'] = 0.22;
}

// Winkelmandje teller
$cartCount = 0;
if (isset($_SESSION['cart']) && is_array($_SESSION['cart'])) {
    foreach ($_SESSION['cart'] as $item) {
        $cartCount += $item['qty'] ?? 0;
    }
}
