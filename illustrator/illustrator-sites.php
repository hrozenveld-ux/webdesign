<?php
declare(strict_types=1);

/**
 * Illustrator — projectkeuze (#website).
 * Alleen submappen van methodiek/websites/ met index.php of index.html.
 * Geen examples-apply / examples API.
 *
 * GET → { ok, sites: [{ id, label }] }
 */

header('Content-Type: application/json; charset=utf-8');


require_once __DIR__ . '/scripts/dev-veilig.php';
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Alleen GET']);
    exit;
}

$methodiekRoot = realpath(__DIR__);
$websitesRoot = $methodiekRoot !== false
    ? $methodiekRoot . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'websites'
    : false;

if ($websitesRoot === false || !is_dir($websitesRoot)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'websites/ ontbreekt']);
    exit;
}

$skip = ['.', '..', 'LEESMIJ.txt'];
$sites = [];

foreach (scandir($websitesRoot) ?: [] as $name) {
    if (in_array($name, $skip, true)) {
        continue;
    }
    if ($name === '' || str_starts_with($name, '.')) {
        continue;
    }
    $path = $websitesRoot . DIRECTORY_SEPARATOR . $name;
    if (!is_dir($path)) {
        continue;
    }
    $hasIndex = is_file($path . DIRECTORY_SEPARATOR . 'index.php')
        || is_file($path . DIRECTORY_SEPARATOR . 'index.html');
    if (!$hasIndex) {
        continue;
    }
    $sites[] = ['id' => $name, 'label' => $name];
}

usort($sites, static fn ($a, $b) => strcmp($a['id'], $b['id']));

echo json_encode(['ok' => true, 'sites' => $sites], JSON_UNESCAPED_UNICODE);
