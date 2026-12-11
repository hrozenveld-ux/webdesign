<?php
/**
 * Mollie-haakjes voor Camporosas.
 *
 * Vul createPayment() / createSubscriptionPayment() in met de Mollie PHP SDK.
 * Tot die tijd blijven betalingen in "awaiting_payment" / fallback-modus.
 */
class Mollie
{
    /**
     * Of Mollie geconfigureerd is.
     */
    public static function isConfigured(): bool
    {
        return defined('MOLLIE_ENABLED') && MOLLIE_ENABLED && MOLLIE_API_KEY !== '';
    }

    /**
     * Start een eenmalige betaling voor een order.
     * Return: ['checkout_url' => string, 'payment_id' => string] of null.
     *
     * @param array $order Orderrecord uit de database
     * @return array|null
     */
    public static function createPayment(array $order): ?array
    {
        if (!self::isConfigured()) {
            return null;
        }

        // TODO: Mollie API — voorbeeldstructuur:
        // $mollie = new \Mollie\Api\MollieApiClient();
        // $mollie->setApiKey(MOLLIE_API_KEY);
        // $payment = $mollie->payments->create([
        //     'amount' => ['currency' => 'EUR', 'value' => number_format($order['total'], 2, '.', '')],
        //     'description' => 'Camporosas ' . ($order['order_code'] ?? ''),
        //     'redirectUrl' => MOLLIE_RETURN_URL . '?order=' . urlencode($order['order_code'] ?? ''),
        //     'webhookUrl' => MOLLIE_WEBHOOK_URL,
        //     'metadata' => ['order_id' => $order['id'] ?? null, 'type' => 'order'],
        // ]);
        // return ['checkout_url' => $payment->getCheckoutUrl(), 'payment_id' => $payment->id];

        return null;
    }

    /**
     * Start betaling / mandate voor een abonnement.
     *
     * @param array $subscription
     * @param array $plan
     * @param array $customer
     * @return array|null
     */
    public static function createSubscriptionPayment(array $subscription, array $plan, array $customer): ?array
    {
        if (!self::isConfigured()) {
            return null;
        }

        // TODO: Mollie customer + first payment / subscription
        return null;
    }

    /**
     * Haal betaalstatus op (voor return/webhook).
     */
    public static function getPaymentStatus(string $paymentId): ?string
    {
        if (!self::isConfigured() || $paymentId === '') {
            return null;
        }

        // TODO: $payment = $mollie->payments->get($paymentId);
        // return $payment->status; // open, paid, failed, canceled, expired, pending
        return null;
    }

    /**
     * Normaliseer Mollie-status naar interne status.
     */
    public static function mapStatus(?string $mollieStatus): string
    {
        return match ($mollieStatus) {
            'paid' => 'paid',
            'failed', 'canceled', 'expired' => 'failed',
            'pending', 'open', 'authorized' => 'open',
            default => 'open',
        };
    }
}
