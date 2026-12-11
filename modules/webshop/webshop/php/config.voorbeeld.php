<?php
declare(strict_types=1);

/*
 * Kopieer naar <data-map>/webshop/config.php — NIET in de webroot en niet in git.
 *   ontwikkeling: WebDesign/data/<site>/webshop/config.php
 *   server:       <klant>/data/webshop/config.php (naast public_html)
 * Of zet MOLLIE_API_KEY in de omgeving. test_… = Mollie-testmodus.
 * 'sqlite' = alleen een bestandsnaam in <data-map>/webshop/ (leeg = eerste *.sqlite).
 */
return [
    'mollie_key' => 'test_vervangDit',
    'sqlite' => 'NL9665BV22.sqlite',

    // Webwinkelregels (1.3.0)
    'winkel_naam' => 'Bedrijfsnaam',
    'verzendkosten_cent' => 695,          // verzendkosten in centen, inclusief btw
    'gratis_vanaf_cent' => 5000,          // gratis verzending vanaf dit bedrag (weglaten = nooit gratis)
    'mail_van' => 'winkel@voorbeeld.nl',  // afzender van orderbevestiging en herroepingsbevestiging
    'mail_winkel' => 'eigenaar@voorbeeld.nl', // krijgt een kopie van elke herroeping
    'bewaar_dagen' => 2557,               // bestellingen/herroepingen bewaren (7 jaar fiscale plicht), daarna gewist
];
