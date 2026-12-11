<?php
/**
 * Configuratie — alles binnen /new
 */

define('SITE_NAME', 'Camporosas');
define('SITE_TAGLINE', 'Zijden bloemstukken voor bedrijven');
define('CURRENCY', '€');

$docRoot = rtrim(str_replace('\\', '/', $_SERVER['DOCUMENT_ROOT'] ?? ''), '/');
$siteDir = str_replace('\\', '/', __DIR__);
$base = ($docRoot !== '' && str_starts_with($siteDir, $docRoot)) ? substr($siteDir, strlen($docRoot)) : '';
define('BASE_PATH', rtrim($base, '/'));

$scriptDir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));
if ($scriptDir === BASE_PATH || $scriptDir === '/') {
    define('REL_BASE', '');
} else {
    $below = BASE_PATH !== '' ? substr($scriptDir, strlen(BASE_PATH)) : $scriptDir;
    $below = trim($below, '/');
    $depth = $below === '' ? 0 : substr_count($below, '/') + 1;
    define('REL_BASE', str_repeat('../', $depth));
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'localhost';
define('SITE_URL', $scheme . '://' . $host . BASE_PATH);

define('ROOT_DIR', __DIR__);
define('DATA_DIR', __DIR__ . '/data');

define('SESSION_NAME', 'camporosas_new_session');

define('DEBUG', true);
if (DEBUG) {
    error_reporting(E_ALL);
    ini_set('display_errors', '1');
} else {
    error_reporting(0);
    ini_set('display_errors', '0');
}