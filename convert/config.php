<?php
/**
 * Configuratie Camporosas
 */

define('SITE_NAME', 'Camporosas');
define('SITE_TAGLINE', 'Zijden bloemstukken voor bedrijven');
define('CURRENCY', '€');

// Absoluut web-pad (voor SITE_URL / Mollie-webhooks — die moeten absoluut zijn)
$docRoot = rtrim(str_replace('\\', '/', $_SERVER['DOCUMENT_ROOT'] ?? ''), '/');
$siteDir = str_replace('\\', '/', __DIR__);
$base = ($docRoot !== '' && str_starts_with($siteDir, $docRoot)) ? substr($siteDir, strlen($docRoot)) : '';
define('BASE_PATH', rtrim($base, '/'));

// Relatief pad van de huidige pagina naar de site-root.
// Werkt in webroot én in een submap, lokaal én live — geen aanpassingen nodig bij uploaden.
$scriptDir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));
if ($scriptDir === BASE_PATH || $scriptDir === '/') {
    define('REL_BASE', '');
} else {
    $below = BASE_PATH !== '' ? substr($scriptDir, strlen(BASE_PATH)) : $scriptDir;
    $below = trim($below, '/');
    $depth = $below === '' ? 0 : substr_count($below, '/') + 1;
    define('REL_BASE', str_repeat('../', $depth));
}

// Site-URL op basis van huidige request
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'localhost';
define('SITE_URL', $scheme . '://' . $host . BASE_PATH);

// Paden
define('ROOT_DIR', __DIR__);
define('DATA_DIR', __DIR__ . '/data');
define('MULTIMEDIA_DIR', __DIR__ . '/multimedia');
define('MULTIMEDIA_URL', REL_BASE . 'multimedia');
define('UPLOAD_DIR', __DIR__ . '/public/images/uploads');
define('UPLOAD_URL', REL_BASE . 'public/images/uploads');

// Sessie
define('SESSION_NAME', 'camporosas_session');

// Admin (wijzig via adminpaneel)
define('ADMIN_DEFAULT_USER', 'admin');
define('ADMIN_DEFAULT_PASS', 'admin123');

// Abonnement
define('SUBSCRIPTION_SWAP_DAY', 1);

// Verzendkosten (koop)
define('SHIPPING_COST', 6.95);
define('FREE_SHIPPING_FROM', 100);

/*
 * Mollie — vul in wanneer je de API koppelt.
 * Laat leeg tot live; de UI en haakjes staan klaar.
 */
define('MOLLIE_API_KEY', '');          // test_... of live_...
define('MOLLIE_PROFILE_ID', '');
define('MOLLIE_WEBHOOK_URL', SITE_URL . '/mollie-webhook.php');
define('MOLLIE_RETURN_URL', SITE_URL . '/payment-return.php');
define('MOLLIE_ENABLED', MOLLIE_API_KEY !== '');

// Error reporting
define('DEBUG', true);

if (DEBUG) {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
} else {
    error_reporting(0);
    ini_set('display_errors', 0);
}
