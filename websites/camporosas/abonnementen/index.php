<?php
declare(strict_types=1);
/* Pagina /abonnementen/ — geen eigen inhoud: dit is het sjabloon ../index.php, gefilterd op
 * data-pagina="abonnementen" door ../scripts/taal-render.php. Zo werkt de pagina ook zonder
 * rewrite of dev-router (bv. kale `php -S`). Inhoud bewerken: in index.php (illustrator, nl-sheet). */
// Zonder slash (/abonnementen) kloppen de relatieve paden niet: eerst doorsturen.
$paginaPad = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
if (!str_ends_with($paginaPad, '/') && !str_ends_with($paginaPad, '/index.php')) {
    header('Location: ' . $paginaPad . '/', true, 301);
    return;
}
$_GET['taal'] = 'nl';
$_GET['pagina'] = 'abonnementen';
$_SERVER['QUERY_STRING'] = 'taal=nl&pagina=abonnementen';
require dirname(__DIR__) . '/scripts/taal-render.php';
