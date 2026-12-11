<?php
declare(strict_types=1);

/* ============================================================
 * module:    sync-scripts (alleen CLI)
 * doel:      gedeelde scripts identiek houden volgens tools/sync-manifest.json
 * gebruik:   php tools/sync-scripts.php              → alleen controleren (verandert niets)
 *            php tools/sync-scripts.php --toepassen  → afwijkende kopieën vervangen door de bron
 *                                                      (oude versie eerst naar .historie/sync/)
 * uitvoer:   per bestand: = gelijk · ≠ wijkt af · + ontbreekt · ! bron ontbreekt
 *            daarna (ter info) welke gelijknamige bestanden buiten het manifest verschillen
 * ============================================================ */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Alleen via de command line.\n");
}

$root = realpath(__DIR__ . '/..');
$manifest = json_decode((string) file_get_contents(__DIR__ . '/sync-manifest.json'), true);
if (!$root || !is_array($manifest)) {
    fwrite(STDERR, "sync-manifest.json onleesbaar\n");
    exit(2);
}
require_once $root . '/illustrator/scripts/dev-veilig.php';

$toepassen = in_array('--toepassen', $argv, true);
$historie = $root . '/.historie/sync';

/** @return list<string> mappen (glob relatief aan root), zonder de bron zelf */
function mappen(string $root, string $patroon): array
{
    $uit = [];
    foreach (glob($root . '/' . $patroon, GLOB_ONLYDIR) ?: [] as $d) {
        $uit[] = substr($d, strlen($root) + 1);
    }
    sort($uit);
    return $uit;
}

$afwijkend = 0;
$bijgewerkt = 0;
foreach ($manifest['groepen'] ?? [] as $g) {
    echo "\n== {$g['naam']}  (bron: {$g['bron']})\n";
    $doelen = [];
    foreach ($g['doelen'] as $p) {
        foreach (mappen($root, $p) as $d) {
            if ($d !== $g['bron']) {
                $doelen[] = $d;
            }
        }
    }
    foreach ($g['bestanden'] as $b) {
        $bron = "$root/{$g['bron']}/$b";
        if (!is_file($bron)) {
            echo "  ! $b ontbreekt in de bron\n";
            $afwijkend++;
            continue;
        }
        $hash = sha1_file($bron);
        foreach ($doelen as $d) {
            $doel = "$root/$d/$b";
            $teken = !is_file($doel) ? '+' : (sha1_file($doel) === $hash ? '=' : '≠');
            if ($teken === '=') {
                continue;
            }
            $afwijkend++;
            $actie = '';
            if ($toepassen) {
                $map = $historie . '/' . str_replace('/', '__', $d);
                $ok = dev_schrijf($doel, (string) file_get_contents($bron), is_file($doel) ? $map : null, 10);
                $actie = $ok ? '  → bijgewerkt' : '  → MISLUKT';
                $bijgewerkt += $ok ? 1 : 0;
            }
            echo "  $teken $d/$b$actie\n";
        }
    }
}

foreach ($manifest['rapporteer_verschillen'] ?? [] as $r) {
    $beheerd = [];
    foreach ($manifest['groepen'] ?? [] as $g) {
        foreach ($g['bestanden'] as $b) {
            $beheerd[$b] = true;
        }
    }
    foreach (mappen($root, $r['b']) as $bDir) {
        $lijst = [];
        foreach (glob("$root/{$r['a']}/*.*") ?: [] as $fa) {
            $naam = basename($fa);
            $fb = "$root/$bDir/$naam";
            if (!is_file($fb) || sha1_file($fa) === sha1_file($fb)) {
                continue;
            }
            $lijst[] = $naam;
        }
        if ($lijst) {
            echo "\n-- ter info: {$r['a']} ↔ $bDir verschillen (" . count($lijst) . "):\n   " . implode(', ', $lijst) . "\n";
        }
    }
}

echo "\n" . ($afwijkend === 0
    ? "Alles in het manifest is gelijk.\n"
    : ($toepassen ? "$bijgewerkt van $afwijkend bijgewerkt.\n" : "$afwijkend afwijking(en). Draai met --toepassen om ze te herstellen.\n"));
exit($afwijkend > 0 && !$toepassen ? 1 : 0);
