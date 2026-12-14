<?php
/**
 * Illustrator — notities per website, vastgelegd in websites/<site>/notities.txt
 * GET  ?site=<id>               → JSON { ok, notities, rev } (bestand ontbreekt → "" en rev 0)
 * POST { site, notities, rev }  → JSON { ok, bytes, rev } atomair wegschrijven
 *
 * rev = oplopend volgnummer van de client (ms-tijdstempel). De server bewaart
 * de laatst geschreven rev in websites/<site>/.notities.rev en weigert een
 * POST met een lagere rev (409, conflict: true). Zo kan een oudere opslag
 * die later binnenkomt (bv. keepalive bij afsluiten) nooit een nieuwere
 * overschrijven. POST zonder rev wordt geaccepteerd (oude clients).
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
$revBestand = $nota['root'] . DIRECTORY_SEPARATOR . '.notities.rev';

/** @param resource|null $fh — open rev-bestand (onder lock), of null = los lezen */
function illustrator_notities_rev(string $revBestand, $fh = null): int
{
    if ($fh !== null) {
        rewind($fh);
        $raw = (string) stream_get_contents($fh);
    } else {
        $raw = is_file($revBestand) ? (string) @file_get_contents($revBestand) : '';
    }
    return ctype_digit(trim($raw)) ? (int) trim($raw) : 0;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $tekst = is_file($bestand) ? (string) file_get_contents($bestand) : '';
    echo json_encode(
        ['ok' => true, 'notities' => $tekst, 'rev' => illustrator_notities_rev($revBestand)],
        JSON_UNESCAPED_UNICODE
    );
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

$rev = $data['rev'] ?? null;
if ($rev !== null && (!is_int($rev) || $rev < 0)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige rev.']);
    exit;
}

/* Lock op het rev-bestand: vergelijken + schrijven is één ondeelbare stap,
 * ook als de webserver verzoeken parallel afhandelt. */
$fh = @fopen($revBestand, 'c+');
if ($fh === false || !flock($fh, LOCK_EX)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => '.notities.rev niet te openen']);
    exit;
}
$opgeslagenRev = illustrator_notities_rev($revBestand, $fh);
if ($rev !== null && $rev < $opgeslagenRev) {
    flock($fh, LOCK_UN);
    fclose($fh);
    http_response_code(409);
    echo json_encode([
        'ok' => false,
        'conflict' => true,
        'rev' => $opgeslagenRev,
        'error' => 'Er is al een nieuwere versie opgeslagen.',
    ]);
    exit;
}

if (trim($notities) === '') {
    /* Bewust leeggemaakt. dev_schrijf weigert (terecht, als vangnet) een gevuld
     * bestand leeg te overschrijven; een ontbrekend bestand betekent hier "". */
    $gelukt = !is_file($bestand) || @unlink($bestand);
} else {
    /* Atomair: tijdelijk bestand in dezelfde map → rename (zie dev-veilig.php). */
    $gelukt = dev_schrijf($bestand, $notities);
}
if (!$gelukt) {
    flock($fh, LOCK_UN);
    fclose($fh);
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'notities.txt schrijven mislukt']);
    exit;
}

$nieuweRev = max($opgeslagenRev, $rev ?? 0);
ftruncate($fh, 0);
rewind($fh);
fwrite($fh, (string) $nieuweRev);
fflush($fh);
flock($fh, LOCK_UN);
fclose($fh);

echo json_encode(['ok' => true, 'bytes' => strlen($notities), 'rev' => $nieuweRev], JSON_UNESCAPED_UNICODE);
