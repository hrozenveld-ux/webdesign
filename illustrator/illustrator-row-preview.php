<?php
declare(strict_types=1);

/**
 * Illustrator — podiumrij preview: indeling + beelden binnen gekozen onderdeel.
 * GET ?site=&kind=menubalk|rij|footer&id=
 */

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/illustrator-row-preview-extract.php';


require_once __DIR__ . '/scripts/dev-veilig.php';
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();

$siteId = preg_replace('/[^a-zA-Z0-9._-]/', '', (string) ($_GET['site'] ?? ''));
$kind = (string) ($_GET['kind'] ?? '');
$rowId = preg_replace('/[^a-zA-Z0-9._-]/', '', (string) ($_GET['id'] ?? ''));

if ($siteId === '' || !in_array($kind, ['menubalk', 'rij', 'footer'], true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'site en kind vereist']);
    exit;
}

$methodiekRoot = realpath(__DIR__);
$siteRoot = $methodiekRoot !== false
    ? $methodiekRoot . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'websites' . DIRECTORY_SEPARATOR . $siteId
    : false;

if ($siteRoot === false || !is_dir($siteRoot)) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => "Site ontbreekt: $siteId"]);
    exit;
}

$indexPath = is_file($siteRoot . DIRECTORY_SEPARATOR . 'index.php')
    ? $siteRoot . DIRECTORY_SEPARATOR . 'index.php'
    : (is_file($siteRoot . DIRECTORY_SEPARATOR . 'index.html')
        ? $siteRoot . DIRECTORY_SEPARATOR . 'index.html'
        : null);

if ($indexPath === null) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'index ontbreekt']);
    exit;
}

$indexHtml = file_get_contents($indexPath);
if ($indexHtml === false) {
    http_response_code(200);
    echo json_encode([
        'ok' => false,
        'useClientFallback' => true,
        'error' => 'index niet leesbaar',
        'siteBase' => '../websites/' . $siteId . '/',
    ]);
    exit;
}

$siteBase = '../websites/' . $siteId . '/';

try {
    $extracted = row_preview_extract_from_index($indexHtml, $kind, $rowId, $siteBase);
    echo json_encode([
        'ok' => true,
        'html' => $extracted['html'],
        'css' => $extracted['css'],
        'siteBase' => $siteBase,
        'extractor' => 'string',
        'mode' => 'section-layout',
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(200);
    echo json_encode([
        'ok' => false,
        'useClientFallback' => true,
        'error' => 'extract mislukt',
        'siteBase' => $siteBase,
    ]);
}