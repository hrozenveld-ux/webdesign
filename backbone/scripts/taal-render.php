<?php
declare(strict_types=1);

/* ============================================================
 * scripts/taal-render — server-side vertaling + URL per taal (fase 4)
 * aanroep:   via rewrite (.htaccess / nginx / tools/dev-router.php), nooit met een pad:
 *              /            → ?taal=nl  (brontaal, index.php ongewijzigd + kop/wisselaar)
 *              /en/         → ?taal=en  (index.php + i18n/text.en.json)
 * doel:      index.php blijft het enige (Nederlandse) sjabloon. Per taal:
 *              - teksten per id uit i18n/text.<taal>.json (zelfde logica als i18n-export,
 *                ontbrekend id → Nederlands blijft staan)
 *              - <html lang>, data-i18n-server, hreflang + canonical
 *              - relatieve URL's met ../ (geen <base>: dat breekt #ankers)
 *              - taalwisselaar: elementen met data-talen worden gevuld
 * veilig:    taal alleen ^[a-z]{2}$ én i18n/text.<taal>.json moet bestaan; geen padparameter.
 *            Absolute URL's: SITE_URL (env) of een gecontroleerde Host-header.
 *            Fout tijdens renderen → de gewone index.php (de site blijft altijd bereikbaar).
 * INDEX
 *   taal_talen / taal_basis / taal_prefix_urls / taal_kop / taal_wisselaar / render
 * ============================================================ */

require_once __DIR__ . '/i18n-markup.php';

const TAAL_BRON = 'nl';
/** Naam van elke taal in die taal zelf (voorleessoftware leest anders "E N"). */
const TAAL_NAMEN = [
    'nl' => 'Nederlands', 'en' => 'English', 'de' => 'Deutsch', 'fr' => 'Français',
    'es' => 'Español', 'it' => 'Italiano', 'pt' => 'Português', 'pl' => 'Polski', 'tr' => 'Türkçe', 'ar' => 'العربية',
];

$siteRoot = dirname(__DIR__);
$sjabloon = $siteRoot . '/index.php';

/** Beschikbare talen: brontaal + elke i18n/text.<xx>.json. @return list<string> */
function taal_talen(string $siteRoot): array
{
    $talen = [TAAL_BRON];
    foreach (glob($siteRoot . '/i18n/text.*.json') ?: [] as $p) {
        if (preg_match('/^text\.([a-z]{2})\.json$/', basename($p), $m) && $m[1] !== TAAL_BRON) {
            $talen[] = $m[1];
        }
    }
    return $talen;
}

/** Sjabloon uitvoeren zoals de webserver dat zou doen (PHP in index.php blijft PHP, nooit broncode). */
function taal_sjabloon(string $pad): string
{
    ob_start();
    try {
        include $pad;
    } finally {
        $html = (string) ob_get_clean();
    }
    return $html;
}

/**
 * Absolute basis-URL van de site (eindigt op /), of '' als die niet betrouwbaar te bepalen is.
 * SITE_URL (bv. https://www.camporosas.nl/) wint; anders scheme + Host + pad vóór /<taal>/.
 */
function taal_basis(string $taal): string
{
    $env = getenv('SITE_URL');
    if (is_string($env) && preg_match('#^https?://[^/\s"<>]+(/[^\s"<>]*)?$#', $env)) {
        return rtrim($env, '/') . '/';
    }
    $host = (string) ($_SERVER['HTTP_HOST'] ?? '');
    if (!preg_match('/^[a-z0-9.-]+(:\d{1,5})?$/i', $host) && !preg_match('/^\[[0-9a-f:]+\](:\d{1,5})?$/i', $host)) {
        return '';
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' && in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true));
    $pad = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
    $pad = $taal === TAAL_BRON
        ? (string) preg_replace('#[^/]*$#', '', $pad)                       // /…/index.php → /…/
        : (string) preg_replace('#/' . $taal . '(/.*)?$#', '/', $pad);      // /…/en/… → /…/
    if (!preg_match('#^/[A-Za-z0-9._~/-]*$#', $pad)) {
        return '';
    }
    return ($https ? 'https' : 'http') . '://' . strtolower($host) . $pad;
}

/** URL van een taalversie: absoluut als dat kan, anders relatief vanaf de huidige taal. */
function taal_url(string $doel, string $huidig, string $basis): string
{
    $pad = $doel === TAAL_BRON ? '' : $doel . '/';
    if ($basis !== '') {
        return $basis . $pad;
    }
    $terug = $huidig === TAAL_BRON ? '' : '../';
    return ($terug . $pad) !== '' ? $terug . $pad : './';
}

/** Is dit een relatieve URL die vanuit /<taal>/ een ../ nodig heeft? */
function taal_is_relatief(string $u): bool
{
    $u = trim($u);
    return $u !== ''
        && !preg_match('#^(?:[a-z][a-z0-9+.-]*:|//|/|\#|\?)#i', $u)
        && !str_starts_with($u, '{');
}

/** Relatieve URL's in attributen, inline styles en <style>-blokken met $prefix (bv. ../) laten beginnen. */
function taal_prefix_urls(string $html, string $prefix): string
{
    $pre = static fn (string $u): string => taal_is_relatief($u) ? $prefix . ltrim($u) : $u;
    $css = static function (string $s) use ($pre): string {
        return (string) preg_replace_callback(
            '/url\(\s*(["\']?)([^"\')]+)\1\s*\)/i',
            static fn (array $m): string => 'url(' . $m[1] . $pre($m[2]) . $m[1] . ')',
            $s,
        );
    };
    // Enkelvoudige URL-attributen.
    $html = (string) preg_replace_callback(
        '/(\s(?:src|href|poster|action|data-src|xlink:href)=")([^"]*)(")/i',
        static fn (array $m): string => $m[1] . $pre($m[2]) . $m[3],
        $html,
    );
    // Lijsten: srcset ("a.webp 1x, b.webp 2x") en data-…-beelden ("a.webp,b.png").
    $html = (string) preg_replace_callback(
        '/(\s(?:srcset|data-[a-z0-9-]*beelden)=")([^"]*)(")/i',
        static function (array $m) use ($pre): string {
            $delen = array_map(static function (string $d) use ($pre): string {
                $t = ltrim($d);
                $lead = substr($d, 0, strlen($d) - strlen($t));
                return $lead . $pre($t);
            }, explode(',', $m[2]));
            return $m[1] . implode(',', $delen) . $m[3];
        },
        $html,
    );
    // CSS: style="…url(…)…" en <style>…</style>.
    $html = (string) preg_replace_callback('/(\sstyle=")([^"]*)(")/i', static fn (array $m): string => $m[1] . $css($m[2]) . $m[3], $html);
    $html = (string) preg_replace_callback('/(<style\b[^>]*>)(.*?)(<\/style>)/is', static fn (array $m): string => $m[1] . $css($m[2]) . $m[3], $html);
    return $html;
}

/** hreflang + canonical (+ x-default = brontaal). */
function taal_kop(array $talen, string $huidig, string $basis): string
{
    $e = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $r = ["    <!-- @talen (taal-render.php, niet bewerken) -->"];
    if ($basis !== '') {
        $r[] = '    <link rel="canonical" href="' . $e(taal_url($huidig, $huidig, $basis)) . '">';
    }
    foreach ($talen as $t) {
        $r[] = '    <link rel="alternate" hreflang="' . $t . '" href="' . $e(taal_url($t, $huidig, $basis)) . '">';
    }
    $r[] = '    <link rel="alternate" hreflang="x-default" href="' . $e(taal_url(TAAL_BRON, $huidig, $basis)) . '">';
    return implode("\n", $r) . "\n";
}

/** Inhoud voor elk element met data-talen: een link per andere taal (taalcode in eigen taal). */
function taal_wisselaar(string $html, array $talen, string $huidig, string $basis): string
{
    $links = '';
    foreach ($talen as $t) {
        if ($t === $huidig) {
            continue;
        }
        $links .= '<a href="' . htmlspecialchars(taal_url($t, $huidig, $basis), ENT_QUOTES, 'UTF-8') . '"'
            . ' hreflang="' . $t . '" lang="' . $t . '" class="taalkeuze__link" data-taal="' . $t . '"'
            // Toegankelijke naam begint met de zichtbare tekst (WCAG 2.5.3), daarna de taalnaam.
            . ' aria-label="' . strtoupper($t) . (isset(TAAL_NAMEN[$t]) ? ', ' . TAAL_NAMEN[$t] : '') . '">'
            . '<span class="tekst-div">' . strtoupper($t) . '</span></a>';
    }
    if ($links === '' || !preg_match_all('/<([a-z][a-z0-9-]*)\b[^>]*\sdata-talen\b[^>]*>/i', $html, $ms, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
        return $html;
    }
    $vervang = [];
    foreach ($ms as $m) {
        $eind = $m[0][1] + strlen($m[0][0]);
        $sluit = i18n_sluit_bereik($html, $eind, strtolower($m[1][0]));
        if ($sluit !== null) {
            $vervang[] = [$eind, $sluit[0]];
        }
    }
    foreach (array_reverse($vervang) as [$van, $tot]) {
        $html = substr($html, 0, $van) . $links . substr($html, $tot);
    }
    return $html;
}

/**
 * lang="<brontaal>" op elementen waarvan het id (nog) geen vertaling heeft.
 * @param list<string> $ids
 */
function taal_markeer_bron(string $html, array $ids): string
{
    foreach ($ids as $id) {
        if (!is_string($id) || !preg_match('/^[A-Za-z0-9_.:-]+$/', $id) || str_starts_with($id, 'HD-') || str_starts_with($id, 'AR-')) {
            continue; // <title>/<meta> en aria-labels: lang-attribuut zegt daar niets
        }
        $q = preg_quote($id, '/');
        $html = (string) preg_replace_callback(
            '/<(?!meta\b|title\b)[a-zA-Z][\w:-]*\b[^>]*(?:(?<![\w-])id="' . $q . '"|(?<![\w-])data-tekst-for="' . $q . '")[^>]*>/',
            static fn (array $m): string => preg_match('/(?<![\w-])lang="/', $m[0])
                ? $m[0]
                : (string) preg_replace('/\s*(\/?)>$/', ' lang="' . TAAL_BRON . '"$1>', $m[0], 1),
            $html,
        );
    }
    return $html;
}

/**
 * Ids van elementen met data-vertaal="nee" (juridische regels zoals de colofon): die tonen in
 * elke taal de actuele brontekst, zodat een verouderde vertaling nooit een onjuiste
 * naamsvermelding of licentie laat zien.
 * @return list<string>
 */
function taal_vaste_ids(string $html): array
{
    $ids = [];
    if (preg_match_all('/<[a-zA-Z][\w:-]*\b[^>]*(?<![\w-])data-vertaal="nee"[^>]*>/i', $html, $tags)) {
        foreach ($tags[0] as $tag) {
            if (preg_match('/(?<![\w-])(?:id|data-tekst-for|data-aria-id)="([A-Za-z0-9_.:-]+)"/', $tag, $m)) {
                $ids[] = $m[1];
            }
        }
    }
    return array_values(array_unique($ids));
}

/** @return array<string, mixed> */
function taal_map(string $siteRoot, string $taal): array
{
    $map = json_decode((string) @file_get_contents($siteRoot . '/i18n/text.' . $taal . '.json'), true);
    if (!is_array($map)) {
        return [];
    }
    // data-role = opmaak en komt alleen uit index.php; een vertaling past nooit de rol aan.
    foreach ($map as $id => $row) {
        if (is_array($row)) {
            unset($map[$id]['role']);
        }
    }
    return $map;
}

function taal_render(string $siteRoot, string $sjabloon, string $taal): string
{
    $talen = taal_talen($siteRoot);
    $html = taal_sjabloon($sjabloon);
    $basis = taal_basis($taal);

    if ($taal !== TAAL_BRON) {
        $map = taal_map($siteRoot, $taal);
        // data-vertaal="nee": vertaling negeren → brontekst blijft staan (en krijgt lang="nl").
        foreach (taal_vaste_ids($html) as $vast) {
            unset($map[$vast]);
        }
        [$html] = i18n_pas_toe($html, $map);
        // Nog niet vertaald → blijft Nederlands; lang="nl" zodat schermlezers en de voorleesknop
        // die tekst met een Nederlandse stem lezen (en niet Nederlands met een Engels accent).
        $html = taal_markeer_bron($html, array_keys(array_diff_key(taal_map($siteRoot, TAAL_BRON), $map)));
        $html = taal_prefix_urls($html, '../');
    }
    $html = (string) preg_replace_callback('/<html\b([^>]*)>/i', static function (array $m) use ($taal): string {
        $rest = (string) preg_replace('/\s(?:lang|data-i18n-server)="[^"]*"/i', '', $m[1]);
        return '<html lang="' . $taal . '" data-i18n-server="' . $taal . '"' . $rest . '>';
    }, $html, 1);
    $html = taal_wisselaar($html, $talen, $taal, $basis);
    $html = (string) preg_replace('/<\/head>/i', dev_repl(taal_kop($talen, $taal, $basis)) . '</head>', $html, 1);
    return $html;
}

/* ---------- verzoek ---------- */

$taal = (string) ($_GET['taal'] ?? TAAL_BRON);
if (!preg_match('/^[a-z]{2}$/', $taal) || !in_array($taal, taal_talen($siteRoot), true)) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Deze taal bestaat (nog) niet.\n";
    return;
}

try {
    $uit = taal_render($siteRoot, $sjabloon, $taal);
} catch (Throwable $e) {
    error_log('taal-render: ' . $e->getMessage());
    if ($taal !== TAAL_BRON) {
        header('Location: ../', true, 302);  // liever Nederlands dan een kapotte pagina
        return;
    }
    $uit = taal_sjabloon($sjabloon);
}
header('Content-Type: text/html; charset=utf-8');
header('Content-Language: ' . $taal);
header('Vary: Accept-Encoding');
echo $uit;
