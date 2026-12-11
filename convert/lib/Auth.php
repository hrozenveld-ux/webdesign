<?php
/**
 * Authenticatie class voor admin en klant logins.
 */
class Auth
{
    private Database $db;

    public function __construct(Database $db)
    {
        $this->db = $db;
        if (session_status() === PHP_SESSION_NONE) {
            session_name(SESSION_NAME);
            session_start();
        }
    }

    // --- Admin ---

    public function adminLogin(string $username, string $password): bool
    {
        $user = $this->db->firstWhere('admin_users', 'username', $username);
        if ($user && password_verify($password, $user['password'])) {
            $_SESSION['admin_id'] = $user['id'];
            $_SESSION['admin_name'] = $user['name'] ?? $user['username'];
            return true;
        }
        return false;
    }

    public function adminLogout(): void
    {
        unset($_SESSION['admin_id'], $_SESSION['admin_name']);
    }

    public function isAdmin(): bool
    {
        return isset($_SESSION['admin_id']);
    }

    public function adminName(): string
    {
        return $_SESSION['admin_name'] ?? '';
    }

    public function requireAdmin(): void
    {
        if (!$this->isAdmin()) {
            header('Location: ' . BASE_PATH . '/admin/login.php');
            exit;
        }
    }

    // --- Klant ---

    public function customerLogin(string $email, string $password): bool
    {
        $customer = $this->db->firstWhere('customers', 'email', $email);
        if ($customer && password_verify($password, $customer['password'])) {
            $_SESSION['customer_id'] = $customer['id'];
            $_SESSION['customer_name'] = $customer['name'];
            return true;
        }
        return false;
    }

    public function customerRegister(string $name, string $email, string $password, string $phone = '', string $company = ''): array
    {
        if ($this->db->firstWhere('customers', 'email', $email)) {
            return ['success' => false, 'error' => 'Dit e-mailadres is al geregistreerd.'];
        }
        $customer = $this->db->insert('customers', [
            'name' => $name,
            'email' => $email,
            'password' => password_hash($password, PASSWORD_DEFAULT),
            'phone' => $phone,
            'company' => $company,
            'address' => '',
            'city' => '',
            'postal_code' => '',
        ]);
        $_SESSION['customer_id'] = $customer['id'];
        $_SESSION['customer_name'] = $customer['name'];
        return ['success' => true, 'customer' => $customer];
    }

    public function customerLogout(): void
    {
        unset($_SESSION['customer_id'], $_SESSION['customer_name']);
    }

    public function isCustomer(): bool
    {
        return isset($_SESSION['customer_id']);
    }

    public function customerId(): ?int
    {
        return $_SESSION['customer_id'] ?? null;
    }

    public function customerName(): string
    {
        return $_SESSION['customer_name'] ?? '';
    }

    public function customer(): ?array
    {
        $id = $this->customerId();
        return $id ? $this->db->find('customers', $id) : null;
    }

    public function requireCustomer(): void
    {
        if (!$this->isCustomer()) {
            header('Location: ' . BASE_PATH . '/account.php?login=1');
            exit;
        }
    }
}
