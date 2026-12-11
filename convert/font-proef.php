<?php
/**
 * Fontproef Sharon Flowers — opent de statische preview in public/.
 */
$dir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
header('Location: ' . ($dir === '' ? '' : $dir) . '/public/sharon-fonts-preview.html', true, 302);
exit;