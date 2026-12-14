<?php
declare(strict_types=1);

/* ============================================================
 * module:    galerij/php/galerij
 * doel:      GET ?doen=lijst (publiek) · POST opslaan|verwijder|lijst (alleen lokaal beheer)
 * data:      bron = <data-map>/galerij/items.json (buiten de webroot, zie scripts/data-pad.php)
 *            publieke kopie = galerij/data/items.json (alleen bij lokaal opslaan bijgewerkt;
 *            fallback voor hosting zonder PHP). Op de server schrijft niets in de webroot.
 * ============================================================ */

header('Content-Type: application/json; charset=utf-8');

$siteRoot = dirname(__DIR__, 2);
require_once $siteRoot . '/scripts/data-pad.php';

$publiekFile = dirname(__DIR__) . '/data/items.json';
try {
    $dataFile = site_data_dir($siteRoot, 'galerij') . DIRECTORY_SEPARATOR . 'items.json';
} catch (Throwable $e) {
    $dataFile = '';
}

function normalize_id(string $raw): string
{
    $s = strtolower(trim($raw));
    $s = preg_replace('/[^a-z0-9_-]/', '', $s) ?? '';
    if ($s === '' || !preg_match('/^[a-z0-9]/', $s) || strlen($s) > 48) {
        return '';
    }
    return $s;
}

function lees_data(string $path): ?array
{
    if (!is_file($path)) {
        return null;
    }
    $raw = file_get_contents($path);
    if ($raw === false) {
        return null;
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : null;
}

/** Schrijft de bron (data-map) en daarna de publieke kopie; atomair via dev_schrijf. */
function schrijf_data(string $path, array $data): bool
{
    global $publiekFile;
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . "\n";
    foreach ([$path, $publiekFile] as $p) {
        $dir = dirname($p);
        if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) {
            return false;
        }
        if (!dev_schrijf($p, $json)) {
            return false;
        }
    }
    return true;
}

function antwoord_items(array $data): void
{
    echo json_encode([
        'ok' => true,
        'version' => (int) ($data['version'] ?? 1),
        'titel' => $data['titel'] ?? 'Galerij',
        'hoogte' => $data['hoogte'] ?? 'beeld',
        'info' => $data['info'] ?? 'onder',
        'items' => array_values($data['items'] ?? []),
    ]);
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method === 'GET') {
    if (($_GET['doen'] ?? '') !== 'lijst') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'fout' => 'Onbekende GET']);
        exit;
    }
    $data = ($dataFile !== '' ? lees_data($dataFile) : null) ?? lees_data($publiekFile);
    if ($data === null) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'fout' => 'Galerij-data ontbreekt']);
        exit;
    }
    antwoord_items($data);
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'GET of POST']);
    exit;
}

// Beheer: alleen deze computer, same-origin, JSON (zie scripts/dev-veilig.php).
require_once $siteRoot . '/scripts/dev-veilig.php';
dev_guard();
if ($dataFile === '') {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Data-map ontbreekt (zie scripts/data-pad.php).']);
    exit;
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 120_000) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Body te groot']);
    exit;
}
$body = json_decode($raw, true);
if (!is_array($body)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige JSON']);
    exit;
}

$doen = $body['doen'] ?? '';
$data = lees_data($dataFile) ?? lees_data($publiekFile);
if ($data === null) {
    $data = ['version' => 1, 'titel' => 'Galerij', 'hoogte' => 'beeld', 'info' => 'onder', 'items' => []];
}

$items = $data['items'] ?? [];
if (!is_array($items)) {
    $items = [];
}

if ($doen === 'verwijder') {
    $id = normalize_id((string) ($body['id'] ?? ''));
    if ($id === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Ongeldig id']);
        exit;
    }
    $items = array_values(array_filter($items, static fn ($x) => ($x['id'] ?? '') !== $id));
    $data['items'] = $items;
    if (!schrijf_data($dataFile, $data)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Schrijven mislukt']);
        exit;
    }
    echo json_encode(['ok' => true, 'items' => $items]);
    exit;
}

if ($doen === 'opslaan') {
    $item = $body['item'] ?? null;
    if (!is_array($item)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'item vereist']);
        exit;
    }
    $id = normalize_id((string) ($item['id'] ?? ''));
    if ($id === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Ongeldig id']);
        exit;
    }
    $naam = trim((string) ($item['naam'] ?? ''));
    if ($naam === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Naam vereist']);
        exit;
    }
    $nieuw = [
        'id' => $id,
        'naam' => mb_substr($naam, 0, 120),
        'regel' => mb_substr(trim((string) ($item['regel'] ?? '')), 0, 200),
        'beeld' => mb_substr(trim((string) ($item['beeld'] ?? '')), 0, 300),
        'hue' => max(0, min(360, (int) ($item['hue'] ?? 210))),
        'omschrijving' => mb_substr(trim((string) ($item['omschrijving'] ?? '')), 0, 4000),
    ];
    $gevonden = false;
    foreach ($items as $i => $row) {
        if (($row['id'] ?? '') === $id) {
            $items[$i] = $nieuw;
            $gevonden = true;
            break;
        }
    }
    if (!$gevonden) {
        $items[] = $nieuw;
    }
    $data['items'] = array_values($items);
    if (!schrijf_data($dataFile, $data)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Schrijven mislukt']);
        exit;
    }
    echo json_encode(['ok' => true, 'item' => $nieuw, 'items' => $data['items']]);
    exit;
}

if ($doen === 'lijst') {
    antwoord_items($data);
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Onbekende actie']);