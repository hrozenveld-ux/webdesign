<?php
/**
 * Simpele JSON-bestand database class.
 * Bewaart data in JSON-bestanden in de /data map.
 */
class Database
{
    private string $dataDir;

    public function __construct(string $dataDir)
    {
        $this->dataDir = $dataDir;
        if (!is_dir($dataDir)) {
            mkdir($dataDir, 0775, true);
        }
    }

    /**
     * Haal alle records op uit een tabel.
     */
    public function all(string $table): array
    {
        $path = $this->path($table);
        if (!file_exists($path)) {
            return [];
        }
        $data = json_decode(file_get_contents($path), true);
        return is_array($data) ? $data : [];
    }

    /**
     * Haal één record op op ID.
     */
    public function find(string $table, int $id): ?array
    {
        foreach ($this->all($table) as $record) {
            if (($record['id'] ?? 0) === $id) {
                return $record;
            }
        }
        return null;
    }

    /**
     * Haal records op die aan een voorwaarde voldoen.
     */
    public function where(string $table, string $field, $value): array
    {
        return array_values(array_filter($this->all($table), function ($record) use ($field, $value) {
            return ($record[$field] ?? null) === $value;
        }));
    }

    /**
     * Haal het eerste record dat aan een voorwaarde voldoet.
     */
    public function firstWhere(string $table, string $field, $value): ?array
    {
        $results = $this->where($table, $field, $value);
        return $results[0] ?? null;
    }

    /**
     * Maak een nieuw record aan.
     */
    public function insert(string $table, array $data): array
    {
        $records = $this->all($table);
        $data['id'] = $this->nextId($records);
        $data['created_at'] = date('Y-m-d H:i:s');
        $data['updated_at'] = date('Y-m-d H:i:s');
        $records[] = $data;
        $this->write($table, $records);
        return $data;
    }

    /**
     * Werk een record bij.
     */
    public function update(string $table, int $id, array $data): ?array
    {
        $records = $this->all($table);
        foreach ($records as &$record) {
            if (($record['id'] ?? 0) === $id) {
                $data['updated_at'] = date('Y-m-d H:i:s');
                $record = array_merge($record, $data);
                $this->write($table, $records);
                return $record;
            }
        }
        return null;
    }

    /**
     * Verwijder een record.
     */
    public function delete(string $table, int $id): bool
    {
        $records = $this->all($table);
        $filtered = array_values(array_filter($records, function ($record) use ($id) {
            return ($record['id'] ?? 0) !== $id;
        }));
        if (count($filtered) < count($records)) {
            $this->write($table, $filtered);
            return true;
        }
        return false;
    }

    /**
     * Tel het aantal records in een tabel.
     */
    public function count(string $table): int
    {
        return count($this->all($table));
    }

    /**
     * Initialiseer een tabel met standaarddata als deze leeg is.
     */
    public function seed(string $table, array $data): void
    {
        $path = $this->path($table);
        if (!file_exists($path) || count($this->all($table)) === 0) {
            $this->write($table, $data);
        }
    }

    private function path(string $table): string
    {
        return $this->dataDir . '/' . $table . '.json';
    }

    private function write(string $table, array $data): void
    {
        file_put_contents(
            $this->path($table),
            json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE),
            LOCK_EX
        );
    }

    private function nextId(array $records): int
    {
        $max = 0;
        foreach ($records as $record) {
            if (($record['id'] ?? 0) > $max) {
                $max = $record['id'];
            }
        }
        return $max + 1;
    }
}
