<?php
declare(strict_types=1);

/* ============================================================
 * scripts/pagina-zelf — index.php rendert zichzelf als homepage
 * aanroep:   alleen vanuit de eerste regel van index.php, als die NIET via
 *            scripts/taal-render.php loopt (kale `php -S` zonder dev-router,
 *            Apache zonder mod_rewrite). Met rewrite/dev-router doet de renderer dit al.
 * doel:      ook dan toont / alleen de homepage (data-pagina="home") en niet alle
 *            pagina's tegelijk. ?alles=1 = werkweergave (illustrator, taalblad).
 * werking:   output buffer om index.php; aan het eind gaat de HTML door
 *            taal_render_html() (zelfde filter, kop en links als de renderer).
 *            Staat de php-regel (na een illustrator-bewerking) ná de doctype, dan is die
 *            al verstuurd: de dubbele doctype uit de renderer gaat er dan af.
 * ============================================================ */

define('TAAL_SJABLOON', true);
define('TAAL_RENDER_BIBLIOTHEEK', true);
require __DIR__ . '/taal-render.php';

$paginaZelfAlles = (string) ($_GET['alles'] ?? '') === '1';
ob_start(static function (string $html) use ($paginaZelfAlles): string {
    $metDoctype = (bool) preg_match('/^\s*<!DOCTYPE/i', $html);
    try {
        $uit = taal_render_html(dirname(__DIR__), $metDoctype ? $html : "<!DOCTYPE html>\n" . $html, TAAL_BRON, $paginaZelfAlles ? '' : 'home');
    } catch (Throwable $e) {
        error_log('pagina-zelf: ' . $e->getMessage());
        return $html;   // liever alles tonen dan niets
    }
    return $metDoctype ? $uit : (string) preg_replace('/^\s*<!DOCTYPE[^>]*>\s*/i', '', $uit, 1);
});
