<?php
declare(strict_types=1);

/* ============================================================
 * tools/eenmalig/lagen-naar-tekst — fase 5: gebakken effectlagen terug naar platte tekst
 * gebruik:   php tools/eenmalig/lagen-naar-tekst.php <site>              (alleen tonen)
 *            php tools/eenmalig/lagen-naar-tekst.php <site> --toepassen  (schrijven, met backup)
 *            <site> = camporosas | backbone
 * doel:      vóór fase 5 zette de illustrator-overzet SVG/glyph-lagen in index.php. Nu bouwt
 *            effect-decorator.js die bij het laden op uit de rol (dataroles.css --effect).
 *            Dit script zet elk element met gebakken lagen terug naar zijn eigen tekst
 *            (data-tekst, of de hoofdlaag). Het effect zelf moet daarna één keer opnieuw
 *            worden overgezet in de illustrator, zodat de rol --effect krijgt.
 *            (De illustrator doet dit ook automatisch per rol bij de eerstvolgende overzet.)
 * ============================================================ */

require_once __DIR__ . '/../../backbone/scripts/i18n-markup.php';

$wortel = dirname(__DIR__, 2);
$site = preg_replace('/[^a-z0-9_-]/', '', strtolower((string) ($argv[1] ?? ''))) ?? '';
$toepassen = in_array('--toepassen', $argv, true);
$map = $site === 'backbone' ? $wortel . '/backbone' : $wortel . '/websites/' . $site;
$pad = $map . '/index.php';
if ($site === '' || !is_file($pad)) {
    fwrite(STDERR, "Gebruik: php tools/eenmalig/lagen-naar-tekst.php <site> [--toepassen]\n");
    exit(1);
}

$html = (string) file_get_contents($pad);
$laagRe = '/class="[^"]*\b(?:fontlab-glyph|fontlab-sier|fontlab-crystal__svg)\b/';
$vervang = [];
if (preg_match_all('/<([a-zA-Z][\w:-]*)\b[^>]*\sdata-role="[^"]*"[^>]*>/', $html, $ms, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
    foreach ($ms as $m) {
        $open = $m[0][0];
        $start = (int) $m[0][1];
        $eind = $start + strlen($open);
        $sluit = i18n_sluit_bereik($html, $eind, strtolower($m[1][0]));
        if ($sluit === null) {
            continue;
        }
        $inner = substr($html, $eind, $sluit[0] - $eind);
        if (!preg_match($laagRe, $inner)) {
            continue;
        }
        $tekst = '';
        if (preg_match('/\bdata-tekst="([^"]*)"/', $open, $dm)) {
            $tekst = html_entity_decode($dm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        } elseif (preg_match('/class="[^"]*\b(?:fontlab-glyph__vlak|fontlab-sier__vlak|fontlab-crystal__body)\b[^"]*"[^>]*>(.*?)<\/(?:span|text)>/is', $inner, $hm)) {
            $tekst = trim(html_entity_decode(strip_tags(str_replace('</tspan>', "\n", $hm[1])), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        }
        if ($tekst === '') {
            fwrite(STDERR, "  ! geen tekst gevonden voor: " . substr($open, 0, 80) . "\n");
            continue;
        }
        $nieuwOpen = (string) preg_replace('/\s(?:data-tekst|data-effect-actief)="[^"]*"/', '', $open);
        $vervang[] = [$start, $sluit[0], $nieuwOpen . htmlspecialchars($tekst, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')];
        $id = preg_match('/\sid="([^"]*)"/', $open, $im) ? $im[1] : '(geen id)';
        echo "  {$id}: " . mb_substr(str_replace("\n", ' / ', $tekst), 0, 60) . "\n";
    }
}

if ($vervang === []) {
    echo "Geen gebakken effectlagen in {$site}/index.php. Niets te doen.\n";
    exit(0);
}
foreach (array_reverse($vervang) as [$van, $tot, $nieuw]) {
    $html = substr($html, 0, $van) . $nieuw . substr($html, $tot);
}
echo count($vervang) . " element(en) terug naar platte tekst.\n";
if (!$toepassen) {
    echo "Proefdraai: er is niets geschreven. Voeg --toepassen toe om te schrijven (met backup).\n";
    exit(0);
}
$historie = $wortel . '/.historie/' . $site;
if (!dev_schrijf($pad, $html, $historie)) {
    fwrite(STDERR, "Schrijven mislukt.\n");
    exit(1);
}
echo "Geschreven. Backup in .historie/{$site}/. Zet de effecten daarna één keer opnieuw over in de illustrator.\n";
