<?php
declare(strict_types=1);

/**
 * Schrijf sheet-export → websites/<site>/i18n/<module>.<lang>.json
 * en text.<lang>.json (= samenvoeging van alle module-bestanden van die taal).
 * Alleen de brontaal (nl) mag tekst/data-role terugschrijven in index.php;
 * andere talen raken de markup nooit aan.
 * POST JSON: { site, lang, module?, map: { id: { role?, text } }, patch? }
 *
 * Site-root: map waarin scripts/ staat (websites/<naam> of backbone), relatief aan de sheet.
 * Backups: <WebDesign>/.historie/<site>/ (buiten de webroot).
 */

const I18N_BRONTAAL = 'nl';
const I18N_MODULES = ['home', 'galerij', 'webshop'];

require_once __DIR__ . '/dev-veilig.php';
require_once __DIR__ . '/i18n-markup.php';

header('Content-Type: application/json; charset=utf-8');
dev_guard();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    dev_fout(405, 'POST vereist');
}

$methodiekRoot = realpath(dirname(__DIR__, 3));
if ($methodiekRoot === false || !is_dir($methodiekRoot . DIRECTORY_SEPARATOR . 'websites')) {
    $methodiekRoot = realpath(dirname(__DIR__, 2));
}
$websitesRoot = $methodiekRoot !== false
    ? $methodiekRoot . DIRECTORY_SEPARATOR . 'websites'
    : false;
if ($methodiekRoot === false || $websitesRoot === false || !is_dir($websitesRoot)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'websites/ ontbreekt']);
    exit;
}

$raw = file_get_contents('php://input') ?: '';
$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige JSON']);
    exit;
}

$site = strtolower(trim((string) ($data['site'] ?? '')));
$site = preg_replace('/[^a-z0-9_-]/', '', $site) ?? '';
if ($site === '') {
    // Geen site in URL (php -S in de site-map zelf): gebruik de lokale mapnaam.
    $localRoot = realpath(dirname(__DIR__));
    $site = $localRoot !== false ? strtolower(basename($localRoot)) : '';
}
if ($site === '' || !preg_match('/^[a-z0-9]/', $site) || strlen($site) > 48) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Kies een geldige website']);
    exit;
}

$lang = strtolower(trim((string) ($data['lang'] ?? '')));
if (!preg_match('/^[a-z]{2}(-[a-z0-9]+)?$/', $lang)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige taalcode']);
    exit;
}

$module = strtolower(trim((string) ($data['module'] ?? 'home')));
if (!in_array($module, I18N_MODULES, true)) {
    $module = 'home';
}

$map = $data['map'] ?? null;
if (!is_array($map)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'map ontbreekt']);
    exit;
}

$clean = [];
foreach ($map as $id => $entry) {
    $id = trim((string) $id);
    if ($id === '' || !preg_match('/^[A-Za-z0-9_.:-]+$/', $id)) {
        continue;
    }
    if (is_string($entry)) {
        $clean[$id] = ['text' => $entry];
        continue;
    }
    if (!is_array($entry)) {
        continue;
    }
    $row = [];
    if (isset($entry['role']) && is_string($entry['role']) && trim($entry['role']) !== '') {
        $row['role'] = trim($entry['role']);
    }
    $row['text'] = isset($entry['text']) ? (string) $entry['text'] : '';
    $clean[$id] = $row;
}

$localSiteRoot = realpath(dirname(__DIR__));
$localId = $localSiteRoot !== false ? strtolower(basename($localSiteRoot)) : '';
$realSite = false;
if (
    $localSiteRoot !== false
    && is_dir($localSiteRoot . DIRECTORY_SEPARATOR . 'i18n')
    && $site === $localId
) {
    $realSite = $localSiteRoot;
} elseif ($websitesRoot !== false && is_dir($websitesRoot)) {
    $siteRoot = $websitesRoot . DIRECTORY_SEPARATOR . $site;
    $candidate = realpath($siteRoot);
    $realWeb = realpath($websitesRoot);
    if (
        $candidate !== false
        && $realWeb !== false
        && str_starts_with($candidate, $realWeb . DIRECTORY_SEPARATOR)
    ) {
        $realSite = $candidate;
    }
}
if ($realSite === false) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'Site niet gevonden']);
    exit;
}

$i18nDir = $realSite . DIRECTORY_SEPARATOR . 'i18n';
if (!is_dir($i18nDir) && !mkdir($i18nDir, 0775, true) && !is_dir($i18nDir)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Kan i18n/ niet aanmaken']);
    exit;
}

$historieMap = $methodiekRoot . DIRECTORY_SEPARATOR . '.historie' . DIRECTORY_SEPARATOR . $site;

function write_i18n_json(string $path, array $clean, string $historieMap): bool
{
    $json = json_encode($clean, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        return false;
    }
    return dev_schrijf($path, $json . "\n", $historieMap);
}

$modulePath = $i18nDir . DIRECTORY_SEPARATOR . $module . '.' . $lang . '.json';
if (!write_i18n_json($modulePath, $clean, $historieMap)) {
    dev_fout(500, 'Schrijven module-JSON mislukt (of backup niet mogelijk)');
}

// text.<lang>.json = samenvoeging van ALLE modules van deze taal (runtime leest alleen dit bestand).
// Zo wist een galerij-export nooit meer de home-teksten.
$textMap = [];
foreach (I18N_MODULES as $mod) {
    $p = $i18nDir . DIRECTORY_SEPARATOR . $mod . '.' . $lang . '.json';
    if (!is_file($p)) {
        continue;
    }
    $deel = json_decode((string) file_get_contents($p), true);
    if (is_array($deel)) {
        $textMap = array_merge($textMap, $deel);
    }
}
$textPath = $i18nDir . DIRECTORY_SEPARATOR . 'text.' . $lang . '.json';
$textOk = write_i18n_json($textPath, $textMap, $historieMap);

/** @return list<string> */
function markup_targets(string $realSite, string $module): array
{
    if ($module === 'galerij') {
        return array_values(array_filter([
            $realSite . '/galerij.html',
            $realSite . '/galerij.php',
        ], 'is_file'));
    }
    if ($module === 'webshop') {
        return array_values(array_filter([
            $realSite . '/webshop.html',
            $realSite . '/webshop.php',
        ], 'is_file'));
    }
    return array_values(array_filter([
        $realSite . '/index.php',
        $realSite . '/index.html',
    ], 'is_file'));
}

/**
 * Zet de teksten in een markup-bestand (alleen brontaal) en schrijft met backup.
 * @param array<string, array{role?: string, text: string}> $clean
 */
function patch_markup_file(string $path, array $clean, string $historieMap): int
{
    $html = file_get_contents($path);
    if ($html === false || $html === '') {
        return 0;
    }
    [$html, $n] = i18n_pas_toe($html, $clean);
    if ($n < 1) {
        return 0;
    }
    if (!dev_schrijf($path, $html, $historieMap)) {
        return 0;
    }
    return $n;
}

$patched = 0;
$warning = null;
// Alleen de brontaal schrijft terug naar de markup; andere talen nooit (ook niet op verzoek).
$doPatch = $lang === I18N_BRONTAAL && !empty($data['patch']);
if ($doPatch) {
    try {
        foreach (markup_targets($realSite, $module) as $file) {
            $patched += patch_markup_file($file, $clean, $historieMap);
        }
    } catch (Throwable $e) {
        $warning = 'JSON opgeslagen. Tekst in de pagina bijwerken mislukt.';
    }
}

echo json_encode([
    'ok' => true,
    'path' => 'websites/' . $site . '/i18n/' . $module . '.' . $lang . '.json',
    'textPath' => 'websites/' . $site . '/i18n/text.' . $lang . '.json',
    'count' => count($clean),
    'patched' => $patched,
    'patchAllowed' => $lang === I18N_BRONTAAL,
    'textOk' => $textOk,
    'warning' => $warning ?? ($textOk ? null : 'text.' . $lang . '.json schrijven mislukt'),
]);
