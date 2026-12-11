<?php
declare(strict_types=1);

/**
 * Lab-export → cat-config.{preset}.* (alleen localhost, npm run serve).
 * GET ?action=presets — bestaande preset-slugs
 * POST { slug, json, css }
 */

require_once __DIR__ . '/dev-veilig.php';

header('Content-Type: application/json; charset=utf-8');
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();

$dir = __DIR__;

function normalize_preset_slug(string $raw): string
{
    $s = strtolower(trim($raw));
    $s = preg_replace('/\s+/', '-', $s) ?? '';
    $s = preg_replace('/[^a-z0-9_-]/', '', $s) ?? '';
    if (strlen($s) > 32) {
        $s = substr($s, 0, 32);
    }
    if ($s === '' || !preg_match('/^[a-z0-9]/', $s)) {
        return '';
    }
    return $s;
}

function list_cat_presets(string $dir): array
{
    $presets = [];
    foreach (glob($dir . DIRECTORY_SEPARATOR . 'cat-config.*.json') ?: [] as $path) {
        $base = basename($path);
        if (preg_match('/^cat-config\.([a-z0-9][a-z0-9_-]{0,31})\.json$/i', $base, $m)) {
            $presets[] = strtolower($m[1]);
        }
    }
    $presets = array_values(array_unique($presets));
    sort($presets, SORT_STRING);
    return $presets;
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method === 'GET') {
    $action = $_GET['action'] ?? 'presets';
    if ($action !== 'presets') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Onbekende action']);
        exit;
    }
    echo json_encode(['ok' => true, 'presets' => list_cat_presets($dir)]);
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'POST of GET vereist']);
    exit;
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 600_000) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Body te groot of onleesbaar']);
    exit;
}

$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige JSON-body']);
    exit;
}

$css = $data['css'] ?? '';
$jsonText = $data['json'] ?? '';
$slugRaw = $data['slug'] ?? '';

if (!is_string($css) || !is_string($jsonText) || $jsonText === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Velden css en json (string) vereist']);
    exit;
}

$cfg = json_decode($jsonText, true);
if (!is_array($cfg) || (int) ($cfg['version'] ?? 0) !== 1) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'CAT-config moet version: 1 zijn']);
    exit;
}

if (!is_array($cfg['rows'] ?? null) || count($cfg['rows']) < 1) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'CAT-config.rows mag niet leeg zijn']);
    exit;
}

$slug = normalize_preset_slug(is_string($slugRaw) ? $slugRaw : '');
if ($slug === '') {
    $fallback = $cfg['preset'] ?? '';
    $slug = normalize_preset_slug(is_string($fallback) ? $fallback : '');
}
if ($slug === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Preset-naam vereist (bijv. kristal, glas-menu)']);
    exit;
}

$cfg['preset'] = $slug;
$jsonOut = json_encode($cfg, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . "\n";
$jsOut = "export default " . json_encode($cfg, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . ";\n";
$cssOut = rtrim($css) . "\n";

$base = "cat-config.{$slug}";
$targets = [
    "{$base}.json" => $jsonOut,
    "{$base}.css" => $cssOut,
    "{$base}.js" => $jsOut,
];

$written = [];
foreach ($targets as $name => $content) {
    if (!preg_match('/^cat-config\.[a-z0-9][a-z0-9_-]{0,31}\.(json|css|js)$/', $name)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Interne padfout']);
        exit;
    }
    $path = $dir . DIRECTORY_SEPARATOR . $name;
    $realDir = realpath($dir);
    $realFile = dirname($path);
    if ($realDir === false || $realFile !== $realDir) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Schrijfpad buiten scripts/']);
        exit;
    }
    if (file_put_contents($path, $content, LOCK_EX) === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => "Kon niet schrijven: $name"]);
        exit;
    }
    $written[] = $name;
}

echo json_encode([
    'ok' => true,
    'files' => $written,
    'preset' => $slug,
    'presets' => list_cat_presets($dir),
]);