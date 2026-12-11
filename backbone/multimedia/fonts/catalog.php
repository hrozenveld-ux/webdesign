<?php
/**
 * Font lab — automatische lijst van .ttf/.otf/.woff(2) in methodiek/fonts/
 * GET → JSON { "fonts": [ ... ] }
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$dir = __DIR__;
$allowed = ['ttf', 'otf', 'woff', 'woff2'];
$fonts = [];

foreach (scandir($dir) ?: [] as $name) {
    if ($name === '.' || $name === '..') {
        continue;
    }
    $path = $dir . DIRECTORY_SEPARATOR . $name;
    if (!is_file($path)) {
        continue;
    }
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    if (!in_array($ext, $allowed, true)) {
        continue;
    }

    $base = pathinfo($name, PATHINFO_FILENAME);
    $id = slug_id($base);
    $fonts[] = [
        'id' => $id,
        'label' => label_from_base($base),
        'family' => lab_family($base, $id),
        'file' => $name,
        'weight' => 400,
        'style' => 'normal',
    ];
}

usort($fonts, static fn ($a, $b) => strcasecmp($a['label'], $b['label']));

echo json_encode(['fonts' => $fonts], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

function slug_id(string $base): string
{
    $s = strtolower($base);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? $s;
    $s = trim($s, '-');
    return $s !== '' ? $s : 'font';
}

function label_from_base(string $base): string
{
    $s = str_replace(['_', '-'], ' ', $base);
    $s = preg_replace('/\s+/', ' ', $s) ?? $s;
    return trim($s);
}

function lab_family(string $base, string $id): string
{
    $clean = preg_replace('/[^a-zA-Z0-9]/', '', $base) ?? '';
    if ($clean === '') {
        $clean = str_replace('-', '', $id);
    }
    $clean = ucfirst(strtolower(substr($clean, 0, 32)));
    return 'Lab' . $clean;
}