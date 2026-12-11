<?php
/** Admin bootstrap — bovenaan elke admin pagina includen */
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../lib/Database.php';
require_once __DIR__ . '/../lib/Auth.php';
require_once __DIR__ . '/../lib/helpers.php';

$db = new Database(DATA_DIR);
$auth = new Auth($db);
$settings = $db->firstWhere('settings', 'id', 1) ?: [];
$categories = $db->all('categories');
