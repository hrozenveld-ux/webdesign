<?php
/**
 * Illustrator — stylesheets van websites/<site>/scripts/ (alleen paden, ook niet-gelinkte
 * zoals campo-menu.css) zodat de illustrator site-opmaak kan uitlezen.
 * GET ?site=<id> → JSON { ok, css: ["scripts/x.css", …] }
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');


require_once __DIR__ . '/scripts/dev-veilig.php';
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();

$site = trim((string) ($_GET['site'] ?? ''));
if ($site === '' || !preg_match('/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/', $site)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige of ontbrekende site.']);
    exit;
}

$websitesRoot = realpath(__DIR__ . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'websites');
$siteRoot = $websitesRoot !== false ? realpath($websitesRoot . DIRECTORY_SEPARATOR . $site) : false;
if (
    $websitesRoot === false
    || $siteRoot === false
    || !str_starts_with($siteRoot, $websitesRoot . DIRECTORY_SEPARATOR)
    || !is_dir($siteRoot)
) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'Site niet gevonden.']);
    exit;
}

$css = [];
$dir = $siteRoot . DIRECTORY_SEPARATOR . 'scripts';
foreach (is_dir($dir) ? (scandir($dir) ?: []) : [] as $name) {
    if (preg_match('/^[A-Za-z0-9._-]+\.css$/', $name) && is_file($dir . DIRECTORY_SEPARATOR . $name)) {
        $css[] = 'scripts/' . $name;
    }
}
sort($css);

echo json_encode(['ok' => true, 'css' => $css], JSON_UNESCAPED_SLASHES);
