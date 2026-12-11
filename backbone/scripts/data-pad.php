<?php
declare(strict_types=1);

/* ============================================================
 * module:    scripts/data-pad
 * doel:      de data-map van een site vinden, ALTIJD buiten de webroot.
 *            Daar staan databases, bestellingen, sleutels en beheerdata.
 * volgorde:  1. omgeving SITE_DATA_DIR
 *            2. <webroot>/../data              (server: klant/public_html → klant/data)
 *            3. <WebDesign>/data/<site>        (ontwikkeling: websites/<site> → data/<site>)
 * regels:    - een map binnen de webroot wordt geweigerd;
 *            - een map met index.php/index.html (een andere site) wordt overgeslagen;
 *            - niets gevonden → RuntimeException (nooit stil terugvallen op de webroot).
 * exports:   site_data_dir(string $siteRoot, string $sub = '', bool $maak = false): string
 * ============================================================ */

if (!function_exists('site_data_dir')) {
    function site_data_dir(string $siteRoot, string $sub = '', bool $maak = false): string
    {
        $root = realpath($siteRoot);
        if ($root === false) {
            throw new RuntimeException('Webroot niet gevonden.');
        }
        $kandidaten = [];
        $env = getenv('SITE_DATA_DIR');
        if (is_string($env) && $env !== '') {
            $kandidaten[] = $env;
        }
        $kandidaten[] = dirname($root) . DIRECTORY_SEPARATOR . 'data';
        $kandidaten[] = dirname($root, 2) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . basename($root);

        $gevonden = null;
        foreach ($kandidaten as $k) {
            $r = realpath($k);
            if ($r === false || !is_dir($r)) {
                continue;
            }
            if ($r === $root || str_starts_with($r . DIRECTORY_SEPARATOR, $root . DIRECTORY_SEPARATOR)) {
                throw new RuntimeException('Data-map ligt binnen de webroot; geweigerd.');
            }
            if (is_file($r . DIRECTORY_SEPARATOR . 'index.php') || is_file($r . DIRECTORY_SEPARATOR . 'index.html')) {
                continue;
            }
            $gevonden = $r;
            break;
        }
        if ($gevonden === null) {
            throw new RuntimeException('Data-map ontbreekt. Maak <WebDesign>/data/' . basename($root)
                . ' (ontwikkeling) of ../data naast de webroot (server), of zet SITE_DATA_DIR.');
        }

        $sub = trim(str_replace('\\', '/', $sub), '/');
        if ($sub === '') {
            return $gevonden;
        }
        if (str_contains('/' . $sub . '/', '/../') || str_contains($sub, "\0")) {
            throw new RuntimeException('Ongeldig data-subpad.');
        }
        $pad = $gevonden . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $sub);
        if ($maak && !is_dir($pad) && !mkdir($pad, 0750, true) && !is_dir($pad)) {
            throw new RuntimeException('Kan data-map niet maken.');
        }
        return $pad;
    }
}
