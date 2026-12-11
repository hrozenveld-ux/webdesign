<?php
/**
 * Illustrator — notities per website, vastgelegd in websites/<site>/notities.txt
 * GET  ?site=<id>          → JSON { ok, notities } (bestand ontbreekt → lege string)
 * POST { site, notities }  → JSON { ok, bytes } wegschrijven
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');


require_once __DIR__ . '/scripts/dev-veilig.php';
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();

/** @return array{site: string, root: string|false} */
function illustrator_notities_site(): array
{
    $site = trim((string) ($_GET['site'] ?? ''));
    /* POST: site staat in de JSON-body, niet in de query string. */
    if ($site === '' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
        $raw = (string) file_get_contents('php://input');
        $data = json_decode($raw, true);
        $site = trim((string) (is_array($data) ? ($data['site'] ?? '') : ''));
    }
    if ($site === '' || !preg_match('/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/', $site)) {
        return ['site' => '', 'root' => false];
    }
    $websitesRoot = realpath(__DIR__ . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'websites');
    $siteRoot = $websitesRoot !== false
        ? realpath($websitesRoot . DIRECTORY_SEPARATOR . $site)
        : false;
    if (
        $websitesRoot === false
        || $siteRoot === false
        || !str_starts_with($siteRoot, $websitesRoot . DIRECTORY_SEPARATOR)
        || !is_dir($siteRoot)
    ) {
        return ['site' => $site, 'root' => false];
    }
    return ['site' => $site, 'root' => $siteRoot];
}

$nota = illustrator_notities_site();
if ($nota['root'] === false) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'Site niet gevonden.']);
    exit;
}

$bestand = $nota['root'] . DIRECTORY_SEPARATOR . 'notities.txt';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $tekst = is_file($bestand) ? (string) file_get_contents($bestand) : '';
    echo json_encode(['ok' => true, 'notities' => $tekst], JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Alleen GET of POST']);
    exit;
}

$raw = (string) file_get_contents('php://input');
$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige JSON.']);
    exit;
}
$notities = (string) ($data['notities'] ?? '');
if (strlen($notities) > 256 * 1024) {
    http_response_code(413);
    echo json_encode(['ok' => false, 'error' => 'Notities te groot (max 256 kB).']);
    exit;
}

$bytes = file_put_contents($bestand, $notities);
if ($bytes === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'notities.txt schrijven mislukt']);
    exit;
}

echo json_encode(['ok' => true, 'bytes' => $bytes], JSON_UNESCAPED_UNICODE);
