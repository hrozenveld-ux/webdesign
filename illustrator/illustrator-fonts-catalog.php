<?php
/**
 * Illustrator — lettertypen van websites/<site>/multimedia/fonts/
 * GET ?site=<id> → JSON { ok, source, base, fonts: [ … ] }
 * Geen site of lege map → caller valt terug op methodiek/fonts.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');


require_once __DIR__ . '/scripts/dev-veilig.php';
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Alleen GET']);
    exit;
}

$site = trim((string) ($_GET['site'] ?? ''));
if ($site === '' || !preg_match('/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/', $site)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige of ontbrekende site.']);
    exit;
}

$methodiekRoot = realpath(__DIR__);
$websitesRoot = $methodiekRoot !== false
    ? realpath($methodiekRoot . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'websites')
    : false;
$siteRoot = $websitesRoot !== false
    ? realpath($websitesRoot . DIRECTORY_SEPARATOR . $site)
    : false;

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

$fontsDir = $siteRoot . DIRECTORY_SEPARATOR . 'multimedia' . DIRECTORY_SEPARATOR . 'fonts';
$base = '../websites/' . $site . '/multimedia/fonts';
$allowed = ['ttf', 'otf', 'woff', 'woff2'];
$fonts = [];

if (is_dir($fontsDir)) {
    foreach (scandir($fontsDir) ?: [] as $name) {
        if ($name === '.' || $name === '..') {
            continue;
        }
        $path = $fontsDir . DIRECTORY_SEPARATOR . $name;
        if (!is_file($path)) {
            continue;
        }
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        if (!in_array($ext, $allowed, true)) {
            continue;
        }

        $filenameBase = pathinfo($name, PATHINFO_FILENAME);
        $id = illustrator_fonts_slug_id($filenameBase);
        $fonts[] = [
            'id' => $id,
            'label' => illustrator_fonts_label($filenameBase),
            'family' => illustrator_fonts_family($filenameBase, $id),
            'file' => $name,
            'weight' => 400,
            'style' => 'normal',
        ];
    }
}

// Fonts zonder weblicentie (WebDesign/fonts-zonder-weblicentie/): alleen om lokaal te proberen.
// Absoluut pad vanaf de WebDesign-root (dev-server); de overzet weigert ze.
$proefDir = $methodiekRoot . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'fonts-zonder-weblicentie';
if (is_dir($proefDir)) {
    $alInSite = array_map(static fn ($f) => strtolower($f['file']), $fonts);
    foreach (scandir($proefDir) ?: [] as $name) {
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        if (!in_array($ext, $allowed, true) || !is_file($proefDir . DIRECTORY_SEPARATOR . $name) || in_array(strtolower($name), $alInSite, true)) {
            continue;
        }
        $filenameBase = pathinfo($name, PATHINFO_FILENAME);
        $id = illustrator_fonts_slug_id($filenameBase);
        $fonts[] = [
            'id' => 'proef-' . $id,
            'label' => illustrator_fonts_label($filenameBase) . ' (alleen proef, geen weblicentie)',
            'family' => illustrator_fonts_family($filenameBase, $id),
            'file' => '/fonts-zonder-weblicentie/' . rawurlencode($name),
            'weight' => 400,
            'style' => 'normal',
            'proef' => true,
        ];
    }
}

usort($fonts, static fn ($a, $b) => [(int) ($a['proef'] ?? 0), strtolower($a['label'])] <=> [(int) ($b['proef'] ?? 0), strtolower($b['label'])]);

echo json_encode([
    'ok' => true,
    'source' => 'site',
    'base' => $base,
    'fonts' => $fonts,
], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

function illustrator_fonts_slug_id(string $base): string
{
    $s = strtolower($base);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? $s;
    $s = trim($s, '-');
    return $s !== '' ? $s : 'font';
}

function illustrator_fonts_label(string $base): string
{
    $s = str_replace(['_', '-'], ' ', $base);
    $s = preg_replace('/\s+/', ' ', $s) ?? $s;
    return trim($s);
}

function illustrator_fonts_family(string $base, string $id): string
{
    $clean = preg_replace('/[^a-zA-Z0-9]/', '', $base) ?? '';
    if ($clean === '') {
        $clean = str_replace('-', '', $id);
    }
    $clean = ucfirst(strtolower(substr($clean, 0, 32)));
    return 'Lab' . $clean;
}
