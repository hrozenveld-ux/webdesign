<?php
/**
 * Initialiseer de database met standaarddata.
 * Voer dit één keer uit via de browser: /seed.php
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/lib/Database.php';

$db = new Database(DATA_DIR);

// --- Admin gebruikers ---
$db->seed('admin_users', [
    [
        'id' => 1,
        'name' => 'Beheerder',
        'username' => ADMIN_DEFAULT_USER,
        'password' => password_hash(ADMIN_DEFAULT_PASS, PASSWORD_DEFAULT),
        'created_at' => date('Y-m-d H:i:s'),
    ],
]);

// --- Instellingen ---
$db->seed('settings', [
    [
        'id' => 1,
        'company_name' => SITE_NAME,
        'tagline' => SITE_TAGLINE,
        'email' => 'info@example.com',
        'phone' => '+31 6 12345678',
        'address' => 'Voorbeeldstraat 1',
        'postal_code' => '1000 AA',
        'city' => 'Amsterdam',
        'instagram' => '@example',
        'tiktok' => '',
        'about_text' => 'Camporosas maakt en verhuurt zijden bloemstukken voor bedrijven die een verzorgde uitstraling willen — zonder dagelijks onderhoud.',
        'hero_title' => 'Niet zomaar bloemen. Een doorlopend statement.',
        'hero_subtitle' => 'Voor ruimtes die aandacht verdienen.',
        'bling_enabled' => true,
        'overlay_hero_opacity' => 0.22,
    ],
]);

// --- Categorieën (kleurwerelden) ---
$db->seed('categories', [
    [
        'id' => 1,
        'name' => 'Autumn',
        'slug' => 'autumn',
        'description' => 'Luxueus, warm en herfstig.',
        'color_hex' => '#A0522D',
        'sort_order' => 1,
    ],
    [
        'id' => 2,
        'name' => 'Midnight',
        'slug' => 'midnight',
        'description' => 'Diep, chic en krachtig.',
        'color_hex' => '#2C2C54',
        'sort_order' => 2,
    ],
    [
        'id' => 3,
        'name' => 'Nude',
        'slug' => 'nude',
        'description' => 'Rustig, warm en tijdloos.',
        'color_hex' => '#D4B5A0',
        'sort_order' => 3,
    ],
    [
        'id' => 4,
        'name' => 'Bont',
        'slug' => 'bont',
        'description' => 'Speels, kleurrijk en vol.',
        'color_hex' => '#E8A0BF',
        'sort_order' => 4,
    ],
    [
        'id' => 5,
        'name' => 'Sunset',
        'slug' => 'sunset',
        'description' => 'Warm, zonnig en levendig.',
        'color_hex' => '#E8A87C',
        'sort_order' => 5,
    ],
    [
        'id' => 6,
        'name' => 'Burgundy',
        'slug' => 'burgundy',
        'description' => 'Diep, romantisch en stijlvol.',
        'color_hex' => '#6B2D30',
        'sort_order' => 6,
    ],
]);

// --- Producten (boeketten) ---
$db->seed('products', [
    [
        'id' => 1,
        'name' => 'Zijden boeket Autumn – Royaal',
        'slug' => 'autumn-royaal',
        'category_id' => 1,
        'description' => 'Een weelderig boeket in warme herfsttinten. Handgebonden met oog voor detail en natuurlijke compositie.',
        'price' => 149.95,
        'rental_price' => 29.95,
        'size' => 'Royaal',
        'stems' => 18,
        'image' => '',
        'is_rentable' => true,
        'is_sellable' => true,
        'stock' => 10,
        'featured' => true,
        'sort_order' => 1,
    ],
    [
        'id' => 2,
        'name' => 'Zijden boeket Midnight – Luxueus',
        'slug' => 'midnight-luxueus',
        'category_id' => 2,
        'description' => 'Diep en chic. Donkere tinten voor een krachtige uitstraling in jouw interieur.',
        'price' => 299.95,
        'rental_price' => 39.95,
        'size' => 'Luxueus',
        'stems' => 24,
        'image' => '',
        'is_rentable' => true,
        'is_sellable' => true,
        'stock' => 5,
        'featured' => true,
        'sort_order' => 2,
    ],
    [
        'id' => 3,
        'name' => 'Zijden boeket Nude – Petit',
        'slug' => 'nude-petit',
        'category_id' => 3,
        'description' => 'Zacht en tijdloos. Crème- en zandtinten voor een rustige sfeer.',
        'price' => 119.95,
        'rental_price' => 24.95,
        'size' => 'Petit',
        'stems' => 12,
        'image' => '',
        'is_rentable' => true,
        'is_sellable' => true,
        'stock' => 15,
        'featured' => true,
        'sort_order' => 3,
    ],
    [
        'id' => 4,
        'name' => 'Zijden boeket Bont – Royaal',
        'slug' => 'bont-royaal',
        'category_id' => 4,
        'description' => 'Speels, kleurrijk en vol. Een vrolijk boeket dat direct sfeer brengt.',
        'price' => 139.95,
        'rental_price' => 27.95,
        'size' => 'Royaal',
        'stems' => 16,
        'image' => '',
        'is_rentable' => true,
        'is_sellable' => true,
        'stock' => 8,
        'featured' => true,
        'sort_order' => 4,
    ],
    [
        'id' => 5,
        'name' => 'Zijden boeket Sunset – Petit',
        'slug' => 'sunset-petit',
        'category_id' => 5,
        'description' => 'Warm, zonnig en levendig. Oranje en roze tinten voor een zonnige uitstraling.',
        'price' => 129.95,
        'rental_price' => 25.95,
        'size' => 'Petit',
        'stems' => 14,
        'image' => '',
        'is_rentable' => true,
        'is_sellable' => true,
        'stock' => 12,
        'featured' => true,
        'sort_order' => 5,
    ],
    [
        'id' => 6,
        'name' => 'Zijden boeket Burgundy – Luxueus',
        'slug' => 'burgundy-luxueus',
        'category_id' => 6,
        'description' => 'Diep, romantisch en stijlvol. Bordeaux- en rozetinten voor een luxe uitstraling.',
        'price' => 279.95,
        'rental_price' => 37.95,
        'size' => 'Luxueus',
        'stems' => 22,
        'image' => '',
        'is_rentable' => true,
        'is_sellable' => true,
        'stock' => 6,
        'featured' => false,
        'sort_order' => 6,
    ],
]);

// --- Abonnementsplannen (verhuur) ---
$db->seed('subscription_plans', [
    [
        'id' => 1,
        'name' => 'Maandelijks',
        'slug' => 'maandelijks',
        'description' => 'Elke maand een nieuw boeket. Het oude boeket nemen we gratis mee terug.',
        'price_per_month' => 29.95,
        'swap_interval_months' => 1,
        'is_popular' => true,
        'sort_order' => 1,
    ],
    [
        'id' => 2,
        'name' => 'Tweemaandelijks',
        'slug' => 'tweemaandelijks',
        'description' => 'Om de twee maanden een nieuw boeket. Ideaal voor wie graag wat vaker wisselt.',
        'price_per_month' => 24.95,
        'swap_interval_months' => 2,
        'is_popular' => false,
        'sort_order' => 2,
    ],
    [
        'id' => 3,
        'name' => 'Per kwartaal',
        'slug' => 'per-kwartaal',
        'description' => 'Elke drie maanden een nieuw boeket. Een voordelige optie met seizoenswisseling.',
        'price_per_month' => 19.95,
        'swap_interval_months' => 3,
        'is_popular' => false,
        'sort_order' => 3,
    ],
]);

// --- Lege tabellen ---
$db->seed('customers', []);
$db->seed('subscriptions', []);
$db->seed('orders', []);
$db->seed('order_items', []);

echo "<h1>Database geïnitialiseerd!</h1>";
echo "<p>Alle tabellen zijn aanguld met voorbeelddata.</p>";
echo "<p><strong>Admin login:</strong> " . ADMIN_DEFAULT_USER . " / " . ADMIN_DEFAULT_PASS . "</p>";
echo "<p><a href=\"" . BASE_PATH . "/\">Naar de website</a> | <a href=\"" . BASE_PATH . "/admin/\">Naar beheer</a></p>";
