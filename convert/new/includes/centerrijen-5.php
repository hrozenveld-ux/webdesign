<?php
/**
 * Centersectie: 5 centerrijen, elk 2 kolommen.
 * Vul $centerrijInhoud[1..5] = ['kol1' => html, 'kol2' => html] per pagina.
 * Optioneel $centerrijHero[1..5] = pad naar achtergrondafbeelding.
 * Lege rijen krijgen centerrij--leeg (verborgen tot er content is).
 */
$centerrijInhoud = $centerrijInhoud ?? [];
$centerrijHero = $centerrijHero ?? [];
for ($r = 1; $r <= 5; $r++) {
    $k1 = $centerrijInhoud[$r]['kol1'] ?? '';
    $k2 = $centerrijInhoud[$r]['kol2'] ?? '';
    $leeg = ($k1 === '' && $k2 === '');
    $klassen = 'centerrij centerrij--' . $r;
    if ($leeg) {
        $klassen .= ' centerrij--leeg';
    }
    $heroStyle = '';
    $heroPad = $centerrijHero[$r] ?? '';
    if ($heroPad !== '') {
        $klassen .= ' centerrij--hero';
        $heroUrl = htmlspecialchars($heroPad, ENT_QUOTES, 'UTF-8');
        $heroStyle = ' style="--centerrij-hero: url(\'' . $heroUrl . '\');"'
            . ' data-hero="' . $heroUrl . '"';
    }
    echo '<div class="' . $klassen . '" id="centerrij-' . $r . '"' . $heroStyle . '>';
    echo '<div class="centerkol centerkol--1 cel">' . $k1 . '</div>';
    echo '<div class="centerkol centerkol--2 cel">' . $k2 . '</div>';
    echo '</div>';
}
