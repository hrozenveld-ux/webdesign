<?php
declare(strict_types=1);

/* ============================================================
 * tools/dev-router — router voor de lokale PHP-server vanuit WebDesign/
 * gebruik:   cd WebDesign && php -S localhost:8080 tools/dev-router.php
 * doel:      php -S kent geen .htaccess. Zonder router zijn data/ (databases,
 *            bestellingen, sleutels) en .historie/ (backups) via de browser op te vragen.
 *            Deze router weigert die paden; al het andere serveert php -S zoals altijd.
 *            Daarnaast: taal-URL's (/<site>/en/) via scripts/taal-render.php (fase 4).
 * ============================================================ */

$pad = rawurldecode((string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH));
$pad = '/' . ltrim(str_replace('\\', '/', $pad), '/');

$geweigerd = [
    '#/\.(?!well-known/)#',                         // dotfiles en -mappen (.historie, .htaccess, .git, …)
    '#^/data(/|$)#',                                // data-mappen van sites
    '#^/(?:backbone/)?modules/[^/]+/data(/|$)#',    // startdata van modules (backbone/modules/)
    '#\.(sqlite3?|db|bak|tmp|log|zip)$#i',          // databases, backups, archieven
    '#/php/config\.php$#',                          // sleutels (horen in de data-map)
];
foreach ($geweigerd as $re) {
    if (preg_match($re, $pad)) {
        http_response_code(404);
        header('Content-Type: text/plain; charset=utf-8');
        echo "Niet beschikbaar (dev-router).\n";
        return true;
    }
}
/* ---------- Content-Security-Policy (zelfde als backbone/.htaccess en nginx-voorbeeld) ----------
 * Alleen op sitepagina's (websites/<site>/ en backbone/); niet op de illustrator en de
 * taalbladen/beheerpagina's (alleen lokaal, worden in productie geweigerd).
 * Lokaal zonder upgrade-insecure-requests (http://localhost). Uitzetten: DEV_CSP=uit.
 */
const DEV_CSP = "default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; "
    . "img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; "
    . "worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; "
    . "frame-ancestors 'self'";
$cspAan = strtolower((string) getenv('DEV_CSP')) !== 'uit';
$isSitePagina = (bool) preg_match('#^/(?:websites/[a-z0-9_-]+|backbone)(?:/|$)#', $pad)
    && !preg_match('#/i18n/[^/]+\.html$|/galerij/beheer\.html$#', $pad);
if ($cspAan && $isSitePagina) {
    header('Content-Security-Policy: ' . DEV_CSP);
    // php -S stuurt bij statische bestanden geen headers uit de router mee: .html zelf serveren.
    if (preg_match('#\.html$#', $pad)) {
        $htmlBestand = realpath(dirname(__DIR__) . $pad);
        if ($htmlBestand !== false && is_file($htmlBestand) && str_starts_with($htmlBestand, dirname(__DIR__) . '/')) {
            header('Content-Type: text/html; charset=utf-8');
            readfile($htmlBestand);
            return true;
        }
    }
}

/* ---------- Taal-URL's (fase 4), zelfde regels als .htaccess / nginx ----------
 * /websites/<site>/        → <site>/scripts/taal-render.php?taal=nl
 * /websites/<site>/en/     → idem ?taal=en  (/en zonder slash → 301)
 * /websites/<site>/en/<statisch bestand> → bestand uit de sitewortel (vangnet)
 * Ook voor /backbone/. Alleen als de site scripts/taal-render.php heeft.
 */
$wortel = dirname(__DIR__);
if (preg_match('#^/((?:websites/[a-z0-9_-]+)|backbone)(?:/(index\.php)?|/([a-z]{2})(/.*)?)?$#', $pad, $tm)) {
    $siteMap = $wortel . '/' . $tm[1];
    $render = $siteMap . '/scripts/taal-render.php';
    $taal = $tm[3] ?? '';
    $rest = $tm[4] ?? null;
    $sitePad = '/' . $tm[1] . '/';
    if (is_file($render)) {
        if ($taal === '' && !str_ends_with($pad, '/' . $tm[1])) {
            $_GET['taal'] = 'nl';
            $_SERVER['SCRIPT_NAME'] = $sitePad . 'scripts/taal-render.php';
            require $render;
            return true;
        }
        if ($taal !== '' && !is_dir($siteMap . '/' . $taal)) {
            if ($rest === null) {
                header('Location: ' . $sitePad . $taal . '/', true, 301);
                return true;
            }
            if ($rest === '/' || $rest === '/index.php') {
                $_GET['taal'] = $taal;
                $_SERVER['SCRIPT_NAME'] = $sitePad . 'scripts/taal-render.php';
                require $render;
                return true;
            }
            $statisch = '#^/(?!\.|.*/\.)(.+\.(css|js|mjs|json|webmanifest|png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf|mp4|webm|mp3))$#i';
            $bestand = preg_match($statisch, $rest, $sm) ? realpath($siteMap . '/' . $sm[1]) : false;
            $siteEcht = realpath($siteMap);
            if ($bestand !== false && $siteEcht !== false && is_file($bestand) && str_starts_with($bestand, $siteEcht . '/')) {
                $mime = [
                    'css' => 'text/css', 'js' => 'text/javascript', 'mjs' => 'text/javascript',
                    'json' => 'application/json', 'webmanifest' => 'application/manifest+json',
                    'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'webp' => 'image/webp',
                    'avif' => 'image/avif', 'gif' => 'image/gif', 'svg' => 'image/svg+xml', 'ico' => 'image/x-icon',
                    'woff' => 'font/woff', 'woff2' => 'font/woff2', 'ttf' => 'font/ttf', 'otf' => 'font/otf',
                    'mp4' => 'video/mp4', 'webm' => 'video/webm', 'mp3' => 'audio/mpeg',
                ][strtolower($sm[2])] ?? 'application/octet-stream';
                header('Content-Type: ' . $mime);
                header('Content-Length: ' . (string) filesize($bestand));
                readfile($bestand);
                return true;
            }
            http_response_code(404);
            header('Content-Type: text/plain; charset=utf-8');
            echo "Niet gevonden (dev-router, taal-URL).\n";
            return true;
        }
    }
}

return false; // php -S serveert het bestand / voert de .php uit
