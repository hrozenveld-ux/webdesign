<?php
/**
 * Mollie webhook — geen HTML, alleen status-updates.
 * Koppel hier $mollie->payments->get($_POST['id']) wanneer de SDK live is.
 */
require_once __DIR__ . '/bootstrap.php';

header('Content-Type: text/plain; charset=utf-8');

$paymentId = $_POST['id'] ?? '';
if ($paymentId === '') {
    http_response_code(400);
    echo 'missing id';
    exit;
}

$status = Mollie::getPaymentStatus($paymentId);
if ($status === null) {
    // API nog niet gekoppeld of onbekend — 200 zodat Mollie niet eindeloos retry't in test
    http_response_code(200);
    echo 'ignored';
    exit;
}

$mapped = Mollie::mapStatus($status);

// Zoek order
foreach ($db->all('orders') as $order) {
    if (($order['payment_id'] ?? '') === $paymentId) {
        $db->update('orders', $order['id'], [
            'payment_status' => $mapped,
            'status' => $mapped === 'paid' ? 'confirmed' : ($order['status'] ?? 'pending'),
        ]);
        echo 'order updated';
        exit;
    }
}

// Zoek abonnement
foreach ($db->all('subscriptions') as $sub) {
    if (($sub['payment_id'] ?? '') === $paymentId) {
        $update = ['payment_status' => $mapped];
        if ($mapped === 'paid') {
            $update['status'] = 'active';
        }
        $db->update('subscriptions', $sub['id'], $update);
        echo 'subscription updated';
        exit;
    }
}

echo 'not found';
