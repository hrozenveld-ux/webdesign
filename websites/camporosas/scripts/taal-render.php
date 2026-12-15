<?php
declare(strict_types=1);

/* ============================================================
 * scripts/taal-render — server-side vertaling + URL per taal (fase 4)
 * aanroep:   via rewrite (.htaccess / nginx / tools/dev-router.php), nooit met een pad:
 *              /            → ?taal=nl  (brontaal, index.php ongewijzigd + kop/wisselaar)
 *              /en/         → ?taal=en  (index.php + i18n/text.en.json)
 *              /bruidswerk/ → ?taal=nl&pagina=bruidswerk, /en/bruidswerk/ → ?taal=en&pagina=…
 *              / en /index.php → &pagina=home
 *              /index.php?alles=1 → het hele sjabloon (werkweergave voor illustrator en taalblad, noindex)
 * doel:      index.php blijft het enige (Nederlandse) sjabloon. Per taal:
 *              - teksten per id uit i18n/text.<taal>.json (zelfde logica als i18n-export,
 *                ontbrekend id → Nederlands blijft staan)
 *              - <html lang>, data-i18n-server, hreflang + canonical
 *              - relatieve URL's met ../ (geen <base>: dat breekt #ankers)
 *              - taalwisselaar: elementen met data-talen worden gevuld
 *            Per pagina (zie taal_pagina_*):
 *              - data-pagina="home bruidswerk …" op een element = alleen op die pagina('s);
 *                "alle" = overal; zonder data-pagina = overal (menu, footer)
 *              - elementen van andere pagina's worden server-side WEGGELATEN (niet verborgen)
 *              - <meta name="pagina-titel|pagina-omschrijving" data-pagina="x" id="HD-…">
 *                vervangen <title> en <meta name="description"> op pagina x
 *              - href="#id" naar een element dat op deze pagina niet bestaat → home#id
 *              - data-pagina-link="x" → href naar pagina x in de huidige taal (+ aria-current)
 *              - skiplink → eerste element van de pagina; <html data-site-basis> = pad naar
 *                de sitewortel (voor scripts die paden opbouwen)
 * veilig:    taal alleen ^[a-z]{2}$ én i18n/text.<taal>.json moet bestaan; geen padparameter.
 *            Absolute URL's: SITE_URL (env) of een gecontroleerde Host-header.
 *            Fout tijdens renderen → de gewone index.php (de site blijft altijd bereikbaar).
 * INDEX
 *   taal_talen / taal_basis / taal_prefix_urls / taal_kop / taal_wisselaar
 *   taal_pagina_lijst / taal_pagina_filter / taal_pagina_kop / taal_pagina_links / render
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
    if (!defined('TAAL_SJABLOON')) {
        define('TAAL_SJABLOON', true);   // index.php ziet zo dat hij al via de renderer loopt
    }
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
function taal_basis(string $taal, string $pagina = ''): string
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
    $pad = (string) preg_replace('#[^/]*$#', '', $pad);                     // /…/index.php → /…/
    if ($pagina !== '' && $pagina !== 'home') {
        $pad = (string) preg_replace('#/' . preg_quote($pagina, '#') . '/$#', '/', $pad);   // /…/bruidswerk/ → /…/
    }
    if ($taal !== TAAL_BRON) {
        $pad = (string) preg_replace('#/' . $taal . '/$#', '/', $pad);      // /…/en/ → /…/
    }
    if (!preg_match('#^/[A-Za-z0-9._~/-]*$#', $pad)) {
        return '';
    }
    return ($https ? 'https' : 'http') . '://' . strtolower($host) . $pad;
}

/** Aantal mappen tussen de pagina-URL en de sitewortel (/en/bruidswerk/ → 2). */
function taal_diepte(string $taal, string $pagina = ''): int
{
    return ($taal === TAAL_BRON ? 0 : 1) + (($pagina !== '' && $pagina !== 'home') ? 1 : 0);
}

/** URL van een taalversie (van dezelfde pagina): absoluut als dat kan, anders relatief. */
function taal_url(string $doel, string $huidig, string $basis, string $pagina = ''): string
{
    $pad = ($doel === TAAL_BRON ? '' : $doel . '/') . (($pagina !== '' && $pagina !== 'home') ? $pagina . '/' : '');
    if ($basis !== '') {
        return $basis . $pad;
    }
    $terug = str_repeat('../', taal_diepte($huidig, $pagina));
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
function taal_kop(array $talen, string $huidig, string $basis, string $pagina = ''): string
{
    $e = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $r = ["    <!-- @talen (taal-render.php, niet bewerken) -->"];
    if ($basis !== '') {
        $r[] = '    <link rel="canonical" href="' . $e(taal_url($huidig, $huidig, $basis, $pagina)) . '">';
    }
    foreach ($talen as $t) {
        $r[] = '    <link rel="alternate" hreflang="' . $t . '" href="' . $e(taal_url($t, $huidig, $basis, $pagina)) . '">';
    }
    $r[] = '    <link rel="alternate" hreflang="x-default" href="' . $e(taal_url(TAAL_BRON, $huidig, $basis, $pagina)) . '">';
    return implode("\n", $r) . "\n";
}

/** Inhoud voor elk element met data-talen: een link per andere taal (taalcode in eigen taal). */
function taal_wisselaar(string $html, array $talen, string $huidig, string $basis, string $pagina = ''): string
{
    $links = '';
    foreach ($talen as $t) {
        if ($t === $huidig) {
            continue;
        }
        $links .= '<a href="' . htmlspecialchars(taal_url($t, $huidig, $basis, $pagina), ENT_QUOTES, 'UTF-8') . '"'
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

/* ---------- pagina's ---------- */

const TAAL_PAGINA_RE = '/^[a-z][a-z0-9-]{2,30}$/';
const TAAL_LEEG_TAGS = ['meta', 'link', 'img', 'input', 'br', 'hr', 'source', 'area', 'col', 'wbr', 'embed', 'track'];

/** Alle pagina's die het sjabloon kent (waarden van data-pagina, zonder "alle"). @return list<string> */
function taal_pagina_lijst(string $html): array
{
    $paginas = ['home'];
    if (preg_match_all('/\sdata-pagina="([^"]*)"/i', $html, $ms)) {
        foreach ($ms[1] as $lijst) {
            foreach (preg_split('/\s+/', trim($lijst)) ?: [] as $p) {
                if ($p !== 'alle' && preg_match(TAAL_PAGINA_RE, $p)) {
                    $paginas[] = $p;
                }
            }
        }
    }
    return array_values(array_unique($paginas));
}

/** Elementen met data-pagina zonder $pagina (en zonder "alle") weglaten, inclusief inhoud. */
function taal_pagina_filter(string $html, string $pagina): string
{
    $pos = 0;
    $re = '/<([a-zA-Z][\w:-]*)\b[^>]*\sdata-pagina="([^"]*)"[^>]*>/';
    while (preg_match($re, $html, $m, PREG_OFFSET_CAPTURE, $pos)) {
        $start = (int) $m[0][1];
        $eind = $start + strlen($m[0][0]);
        $lijst = preg_split('/\s+/', trim($m[2][0])) ?: [];
        if (in_array($pagina, $lijst, true) || in_array('alle', $lijst, true)) {
            $pos = $eind;
            continue;
        }
        $tag = strtolower($m[1][0]);
        $tot = $eind;
        if (!in_array($tag, TAAL_LEEG_TAGS, true) && !preg_match('/\/\s*>$/', $m[0][0])) {
            $sluit = i18n_sluit_bereik($html, $eind, $tag);
            if ($sluit === null) {
                throw new RuntimeException('data-pagina: geen sluittag voor <' . $tag . '>');
            }
            $tot = $sluit[1];
        }
        // Ook de witregel ervoor weg, zodat er geen gaten in de broncode ontstaan.
        while ($start > 0 && ($html[$start - 1] === ' ' || $html[$start - 1] === "\t")) {
            $start--;
        }
        $html = substr($html, 0, $start) . substr($html, $tot);
        $pos = $start;
    }
    return $html;
}

/** Waarde van <meta name="$naam" …> (na filteren: alleen die van deze pagina), of null. */
function taal_pagina_meta(string $html, string $naam): ?string
{
    if (preg_match('/<meta\b[^>]*\sname="' . preg_quote($naam, '/') . '"[^>]*>/i', $html, $m)
        && preg_match('/\scontent="([^"]*)"/i', $m[0], $c)) {
        return $c[1];
    }
    return null;
}

/** <title> en description van de pagina; de pagina-meta's zelf verdwijnen uit de uitvoer. */
function taal_pagina_kop(string $html, string $pagina): string
{
    if ($pagina !== 'home') {
        $titel = taal_pagina_meta($html, 'pagina-titel');
        $omschrijving = taal_pagina_meta($html, 'pagina-omschrijving');
        if ($titel !== null) {
            $html = (string) preg_replace_callback('/(<title\b[^>]*>).*?(<\/title>)/is', static fn (array $m): string => $m[1] . $titel . $m[2], $html, 1);
        }
        if ($omschrijving !== null) {
            $html = (string) preg_replace_callback(
                '/<meta\b[^>]*\sname="description"[^>]*>/i',
                static fn (array $m): string => (string) preg_replace('/\scontent="[^"]*"/i', ' content="' . str_replace('$', '&#36;', $omschrijving) . '"', $m[0], 1),
                $html,
                1,
            );
        }
    }
    return (string) preg_replace('/[ \t]*<meta\b[^>]*\sname="pagina-(?:titel|omschrijving)"[^>]*>\s*\n?/i', '', $html);
}

/**
 * Links tussen pagina's:
 * - data-pagina-link="x": href naar pagina x in de huidige taal, aria-current="page" op de eigen pagina
 * - href="#id" waarvan het doel op deze pagina niet bestaat → dat anker op home
 * - skiplink → eerste element van deze pagina (met een id)
 */
function taal_pagina_links(string $html, string $taal, string $pagina): string
{
    $terug = $pagina === 'home' ? '' : '../';                                  // naar de taalwortel
    $html = (string) preg_replace_callback(
        '/<a\b[^>]*\sdata-pagina-link="([a-z0-9-]*)"[^>]*>/i',
        static function (array $m) use ($terug, $pagina): string {
            $doel = $m[1] === '' ? 'home' : $m[1];
            $href = $doel === 'home' ? ($terug !== '' ? $terug : './') : $terug . $doel . '/';
            $tag = (string) preg_replace('/\shref="[^"]*"/i', ' href="' . $href . '"', $m[0], 1);
            $tag = (string) preg_replace('/\saria-current="[^"]*"/i', '', $tag);
            return $doel === $pagina ? (string) preg_replace('/<a\b/i', '<a aria-current="page"', $tag, 1) : $tag;
        },
        $html,
    );
    preg_match_all('/\sid="([^"]+)"/', $html, $ids);
    $bestaat = array_flip($ids[1]);
    if ($pagina !== 'home' && preg_match('/<[a-zA-Z][\w:-]*\b[^>]*\sdata-pagina="[^"]*\b' . preg_quote($pagina, '/') . '\b[^"]*"[^>]*\sid="([^"]+)"|<[a-zA-Z][\w:-]*\b[^>]*\sid="([^"]+)"[^>]*\sdata-pagina="[^"]*\b' . preg_quote($pagina, '/') . '\b[^"]*"/i', $html, $eerste)) {
        $start = ($eerste[1] ?? '') !== '' ? $eerste[1] : ($eerste[2] ?? '');
        if ($start !== '') {
            $html = (string) preg_replace('/(<a\b[^>]*\bclass="skiplink"[^>]*\shref=")#[^"]*(")|(<a\b[^>]*\shref=")#[^"]*("[^>]*\bclass="skiplink")/i', '${1}${3}#' . $start . '${2}${4}', $html, 1);
        }
    }
    return (string) preg_replace_callback(
        '/(\shref=")#([A-Za-z][\w:.-]*)(")/',
        static fn (array $m): string => isset($bestaat[$m[2]]) ? $m[0] : $m[1] . ($terug !== '' ? $terug : './') . '#' . $m[2] . $m[3],
        $html,
    );
}

function taal_render(string $siteRoot, string $sjabloon, string $taal, string $pagina = ''): string
{
    return taal_render_html($siteRoot, taal_sjabloon($sjabloon), $taal, $pagina);
}

/** Zelfde als taal_render, maar op al uitgevoerde sjabloon-HTML (scripts/pagina-zelf.php). */
function taal_render_html(string $siteRoot, string $html, string $taal, string $pagina = ''): string
{
    $talen = taal_talen($siteRoot);
    $basis = taal_basis($taal, $pagina);
    if ($pagina !== '') {
        if (!in_array($pagina, taal_pagina_lijst($html), true)) {
            throw new DomainException('onbekende pagina');
        }
        $html = taal_pagina_filter($html, $pagina);
    }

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
    }
    if ($pagina !== '') {
        $html = taal_pagina_kop($html, $pagina);   // na het vertalen: de pagina-meta's zijn dan al vertaald
    }
    $diepte = taal_diepte($taal, $pagina);
    if ($diepte > 0) {
        $html = taal_prefix_urls($html, str_repeat('../', $diepte));
    }
    if ($pagina !== '') {
        $html = taal_pagina_links($html, $taal, $pagina);
    }
    $siteBasis = $diepte > 0 ? str_repeat('../', $diepte) : './';
    $html = (string) preg_replace_callback('/<html\b([^>]*)>/i', static function (array $m) use ($taal, $siteBasis): string {
        $rest = (string) preg_replace('/\s(?:lang|data-i18n-server|data-site-basis)="[^"]*"/i', '', $m[1]);
        return '<html lang="' . $taal . '" data-i18n-server="' . $taal . '" data-site-basis="' . $siteBasis . '"' . $rest . '>';
    }, $html, 1);
    $html = taal_wisselaar($html, $talen, $taal, $basis, $pagina);
    $html = (string) preg_replace('/<\/head>/i', dev_repl(taal_kop($talen, $taal, $basis, $pagina)) . '</head>', $html, 1);
    return $html;
}

/* ---------- verzoek ---------- */

if (defined('TAAL_RENDER_BIBLIOTHEEK')) {
    return;   // alleen de functies (scripts/pagina-zelf.php)
}

/** Eerste waarde van een parameter: die zet de rewrite-regel; een later ?pagina=… van de bezoeker (QSA) telt niet. */
function taal_param(string $naam, string $standaard): string
{
    $qs = (string) ($_SERVER['QUERY_STRING'] ?? '');
    if ($qs !== '' && preg_match('/(?:^|&)' . preg_quote($naam, '/') . '=([^&]*)/', $qs, $m)) {
        return rawurldecode($m[1]);
    }
    return isset($_GET[$naam]) && is_string($_GET[$naam]) ? $_GET[$naam] : $standaard;
}

$taal = taal_param('taal', TAAL_BRON);
$pagina = taal_param('pagina', '');
if ((string) ($_GET['alles'] ?? '') === '1') {
    $pagina = '';   // werkweergave: alle pagina's tegelijk (illustrator, taalblad)
}
if (!preg_match('/^[a-z]{2}$/', $taal) || !in_array($taal, taal_talen($siteRoot), true)
    || ($pagina !== '' && !preg_match(TAAL_PAGINA_RE, $pagina))) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Deze pagina of taal bestaat (nog) niet.\n";
    return;
}

try {
    $uit = taal_render($siteRoot, $sjabloon, $taal, $pagina);
} catch (DomainException $e) {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    $home = str_repeat('../', taal_diepte($taal, $pagina)) . ($taal === TAAL_BRON ? '' : $taal . '/');
    echo '<!doctype html><html lang="' . $taal . '"><meta charset="utf-8"><meta name="robots" content="noindex">'
        . '<title>404</title><p>Deze pagina bestaat niet. <a href="' . ($home !== '' ? $home : './') . '">Naar de homepage</a></p></html>';
    return;
} catch (Throwable $e) {
    error_log('taal-render: ' . $e->getMessage());
    if ($taal !== TAAL_BRON || ($pagina !== '' && $pagina !== 'home')) {
        header('Location: ' . (str_repeat('../', taal_diepte($taal, $pagina)) ?: './'), true, 302);  // liever de Nederlandse home dan een kapotte pagina
        return;
    }
    $uit = taal_sjabloon($sjabloon);
}
header('Content-Type: text/html; charset=utf-8');
header('Content-Language: ' . $taal);
header('Vary: Accept-Encoding');
if ($pagina === '') {
    header('X-Robots-Tag: noindex');   // ?alles=1 = werkweergave met alle pagina's tegelijk
}
echo $uit;
