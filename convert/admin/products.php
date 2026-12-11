<?php
require_once __DIR__ . '/bootstrap.php';
$auth->requireAdmin();

$pageTitle = 'Bloemstukken beheren';
$adminPage = 'products';

$action = $_GET['action'] ?? 'list';
$id = (int)($_GET['id'] ?? 0);

// Opslaan
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = [
        'name' => $_POST['name'] ?? '',
        'slug' => slugify($_POST['name'] ?? ''),
        'category_id' => (int)($_POST['category_id'] ?? 0),
        'description' => $_POST['description'] ?? '',
        'price' => (float)str_replace(',', '.', $_POST['price'] ?? 0),
        'rental_price' => (float)str_replace(',', '.', $_POST['rental_price'] ?? 0),
        'size' => $_POST['size'] ?? '',
        'stems' => (int)($_POST['stems'] ?? 0),
        'image' => $_POST['image'] ?? '',
        'is_rentable' => !empty($_POST['is_rentable']),
        'is_sellable' => !empty($_POST['is_sellable']),
        'stock' => (int)($_POST['stock'] ?? 0),
        'featured' => !empty($_POST['featured']),
        'sort_order' => (int)($_POST['sort_order'] ?? 0),
    ];
    if ($action === 'create' || $id === 0) {
        $db->insert('products', $data);
        setFlash('Product toegevoegd.');
    } else {
        $db->update('products', $id, $data);
        setFlash('Product bijgewerkt.');
    }
    redirect('/admin/products.php');
}

// Verwijderen
if (isset($_GET['delete'])) {
    $db->delete('products', (int)$_GET['delete']);
    setFlash('Product verwijderd.');
    redirect('/admin/products.php');
}

$editing = null;
if ($action === 'edit' && $id) {
    $editing = $db->find('products', $id);
}

$products = $db->all('products');
usort($products, fn($a, $b) => ($a['sort_order'] ?? 0) <=> ($b['sort_order'] ?? 0));

include __DIR__ . '/header.php';
?>

<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
    <h1>Bloemstukken</h1>
    <?php if ($action === 'list'): ?>
        <a href="<?= REL_BASE ?>admin/products.php?action=new" class="btn btn-primary btn-sm">+ Nieuw product</a>
    <?php else: ?>
        <a href="<?= REL_BASE ?>admin/products.php" class="btn btn-outline btn-sm">← Terug naar lijst</a>
    <?php endif; ?>
</div>

<?php if ($flash = flash()): ?><div class="alert alert-success"><?= e($flash) ?></div><?php endif; ?>

<?php if ($action === 'list'): ?>
    <table class="admin-table">
        <thead><tr><th>Naam</th><th>Categorie</th><th>Prijs</th><th>Huur/mnd</th><th>Voorraad</th><th>Opties</th><th>Acties</th></tr></thead>
        <tbody>
            <?php foreach ($products as $product):
                $cat = $db->find('categories', $product['category_id'] ?? 0); ?>
                <tr>
                    <td><strong><?= e($product['name'] ?? '') ?></strong></td>
                    <td><?= e($cat['name'] ?? '-') ?></td>
                    <td><?= money($product['price'] ?? 0) ?></td>
                    <td><?= !empty($product['rental_price']) ? money($product['rental_price']) : '-' ?></td>
                    <td><?= e($product['stock'] ?? 0) ?></td>
                    <td style="font-size:.8rem">
                        <?php if (!empty($product['is_sellable'])): ?><span class="badge badge-active">Verkoop</span> <?php endif; ?>
                        <?php if (!empty($product['is_rentable'])): ?><span class="badge badge-pending">Verhuur</span><?php endif; ?>
                        <?php if (!empty($product['featured'])): ?><span class="badge badge-draft">Favoriet</span><?php endif; ?>
                    </td>
                    <td>
                        <a href="<?= REL_BASE ?>admin/products.php?action=edit&id=<?= $product['id'] ?>" class="btn btn-sm btn-outline">Bewerk</a>
                        <a href="<?= REL_BASE ?>admin/products.php?delete=<?= $product['id'] ?>" class="btn btn-sm btn-danger" onclick="return confirm('Verwijderen?')">Verwijder</a>
                    </td>
                </tr>
            <?php endforeach; ?>
            <?php if (empty($products)): ?>
                <tr><td colspan="7" style="text-align:center;color:var(--brown-muted)">Nog geen producten. Klik op "Nieuw product".</td></tr>
            <?php endif; ?>
        </tbody>
    </table>

<?php else: // new or edit form ?>
    <div class="admin-card" style="max-width:700px">
        <h3><?= $editing ? 'Product bewerken' : 'Nieuw product' ?></h3>
        <form method="post" action="<?= REL_BASE ?>admin/products.php<?= $editing ? '?action=edit&id=' . $editing['id'] : '?action=create' ?>">
            <div class="form-group">
                <label>Naam *</label>
                <input type="text" name="name" value="<?= e($editing['name'] ?? '') ?>" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Categorie *</label>
                    <select name="category_id" required>
                        <?php foreach ($categories as $cat): ?>
                            <option value="<?= $cat['id'] ?>" <?= ($editing['category_id'] ?? 0) == $cat['id'] ? 'selected' : '' ?>><?= e($cat['name']) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div class="form-group">
                    <label>Formaat</label>
                    <input type="text" name="size" value="<?= e($editing['size'] ?? '') ?>" placeholder="Petit / Royaal / Luxueus">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Prijs (verkoop) *</label>
                    <input type="text" name="price" value="<?= e($editing['price'] ?? '') ?>" required placeholder="149.95">
                </div>
                <div class="form-group">
                    <label>Huurprijs per maand</label>
                    <input type="text" name="rental_price" value="<?= e($editing['rental_price'] ?? '') ?>" placeholder="29.95">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Aantal stelen</label>
                    <input type="number" name="stems" value="<?= e($editing['stems'] ?? 0) ?>">
                </div>
                <div class="form-group">
                    <label>Voorraad</label>
                    <input type="number" name="stock" value="<?= e($editing['stock'] ?? 0) ?>">
                </div>
            </div>
            <div class="form-group">
                <label>Beschrijving</label>
                <textarea name="description"><?= e($editing['description'] ?? '') ?></textarea>
            </div>
            <div class="form-group">
                <label>Afbeelding URL (optioneel)</label>
                <input type="text" name="image" value="<?= e($editing['image'] ?? '') ?>" placeholder="/public/images/uploads/...">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Sorteervolgorde</label>
                    <input type="number" name="sort_order" value="<?= e($editing['sort_order'] ?? 0) ?>">
                </div>
                <div class="form-group" style="display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:20px">
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                        <input type="checkbox" name="is_sellable" <?= !empty($editing['is_sellable']) ? 'checked' : '' ?>> Te koop
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                        <input type="checkbox" name="is_rentable" <?= !empty($editing['is_rentable']) ? 'checked' : '' ?>> Te huur
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                        <input type="checkbox" name="featured" <?= !empty($editing['featured']) ? 'checked' : '' ?>> Favoriet (op homepage)
                    </label>
                </div>
            </div>
            <button type="submit" class="btn btn-primary">Opslaan</button>
            <a href="<?= REL_BASE ?>admin/products.php" class="btn btn-outline">Annuleren</a>
        </form>
    </div>
<?php endif; ?>

<?php include __DIR__ . '/footer.php'; ?>
