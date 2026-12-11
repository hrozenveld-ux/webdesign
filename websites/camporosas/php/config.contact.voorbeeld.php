<?php
declare(strict_types=1);

/*
 * Contactformulier (php/contact.php) — kopieer naar <data-map>/contact/config.php,
 * NIET in de webroot en niet in git:
 *   ontwikkeling: WebDesign/data/camporosas/contact/config.php
 *   server:       <klant>/data/contact/config.php (naast public_html), of zet SITE_DATA_DIR
 * mail_van moet een adres op het eigen domein zijn (anders belandt de mail vaak in spam:
 * SPF/DKIM van de hostingpartij). Antwoorden gaat via Reply-To naar de bezoeker.
 */
return [
    'naam' => 'Campo Rosas',
    'mail_aan' => 'f.rozenveld.86@outlook.com',  // ontvangt de berichten
    'mail_van' => '[formulier@camporosas.nl]',   // afzender: een adres op het EIGEN domein (niet outlook.com: SPF/DMARC)
    // 'geheim' => '…',  // optioneel, ≥ 32 tekens; anders maakt contact.php zelf geheim.key aan
];
