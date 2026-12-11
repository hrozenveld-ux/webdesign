<?php
require_once __DIR__ . '/bootstrap.php';
$auth->requireAdmin();

$pageTitle = 'Berichten';
$adminPage = 'messages';

// Markeer als gelezen
if (isset($_GET['read'])) {
    $db->update('messages', (int)$_GET['read'], ['is_read' => true]);
    redirect('/admin/messages.php');
}
// Verwijderen
if (isset($_GET['delete'])) {
    $db->delete('messages', (int)$_GET['delete']);
    setFlash('Bericht verwijderd.');
    redirect('/admin/messages.php');
}

$messages = $db->all('messages');
usort($messages, fn($a, $b) => strcmp($b['created_at'] ?? '', $a['created_at'] ?? ''));

include __DIR__ . '/header.php';
?>

<h1>Berichten</h1>
<?php if ($flash = flash()): ?><div class="alert alert-success"><?= e($flash) ?></div><?php endif; ?>

<?php if (empty($messages)): ?>
    <div class="admin-card"><p style="color:var(--brown-muted)">Nog geen berichten via het contactformulier.</p></div>
<?php else: ?>
    <div style="display:flex;flex-direction:column;gap:16px">
        <?php foreach ($messages as $msg): ?>
            <div class="admin-card" style="<?= empty($msg['is_read']) ? 'border-left:4px solid var(--mauve)' : '' ?>">
                <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:12px">
                    <div>
                        <strong><?= e($msg['name'] ?? '') ?></strong>
                        <span style="color:var(--brown-muted);font-size:.85rem"> — <?= e($msg['subject'] ?? 'Contactformulier') ?></span>
                        <?php if (empty($msg['is_read'])): ?><span class="badge badge-pending" style="margin-left:8px">Nieuw</span><?php endif; ?>
                    </div>
                    <div style="font-size:.82rem;color:var(--brown-muted)"><?= dutchDate($msg['created_at'] ?? '') ?></div>
                </div>
                <div style="font-size:.85rem;margin-top:8px">
                    <a href="mailto:<?= e($msg['email'] ?? '') ?>"><?= e($msg['email'] ?? '') ?></a>
                    <?php if (!empty($msg['phone'])): ?> | <?= e($msg['phone']) ?><?php endif; ?>
                </div>
                <p style="margin-top:12px;line-height:1.6"><?= nl2br(e($msg['message'] ?? '')) ?></p>
                <div class="mt-2" style="display:flex;gap:8px">
                    <?php if (empty($msg['is_read'])): ?>
                        <a href="<?= REL_BASE ?>admin/messages.php?read=<?= $msg['id'] ?>" class="btn btn-sm btn-outline">Markeer als gelezen</a>
                    <?php endif; ?>
                    <a href="<?= REL_BASE ?>admin/messages.php?delete=<?= $msg['id'] ?>" class="btn btn-sm btn-danger" onclick="return confirm('Verwijderen?')">Verwijder</a>
                </div>
            </div>
        <?php endforeach; ?>
    </div>
<?php endif; ?>

<?php include __DIR__ . '/footer.php'; ?>
