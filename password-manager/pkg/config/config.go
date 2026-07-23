package config

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"os"
	"path/filepath"
)

// DBConfig holds configuration parameters for remote database connections.
type DBConfig struct {
	Driver   string `json:"driver"`   // "sqlite", "postgres", "mysql"
	Host     string `json:"host"`     // Database host (e.g., "127.0.0.1")
	Port     int    `json:"port"`     // Database port (e.g., 5432 or 3306)
	User     string `json:"user"`     // Database username
	Password string `json:"password"` // Database password
	DBName   string `json:"db_name"`  // Database name
}

// Config holds the application configuration loaded at startup.
type Config struct {
	StorageType   string   `json:"storage_type"`   // "local" or "database"
	EncryptionKey string   `json:"encryption_key"` // Secret encryption key
	LocalFilePath string   `json:"local_file_path"`// Path to local vault file
	DB            DBConfig `json:"db"`             // Remote database configuration
}

// DefaultConfig returns a new Config instance populated with default values.
func DefaultConfig() *Config {
	key := generateDefaultKey()
	return &Config{
		StorageType:   "local",
		EncryptionKey: key,
		LocalFilePath: "vault.enc",
		DB: DBConfig{
			Driver: "sqlite",
			Host:   "127.0.0.1",
			Port:   5432,
			User:   "postgres",
			DBName: "password_vault",
		},
	}
}

// LoadOrCreate loads configuration from the specified JSON file.
// If the file does not exist, a default configuration file is generated and saved.
func LoadOrCreate(path string) (*Config, error) {
	if _, err := os.Stat(path); os.IsNotExist(err) {
		cfg := DefaultConfig()
		if err := cfg.Save(path); err != nil {
			return nil, err
		}
		return cfg, nil
	}

	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}

	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		return nil, err
	}

	// Ensure encryption key is present
	if cfg.EncryptionKey == "" {
		cfg.EncryptionKey = generateDefaultKey()
		_ = cfg.Save(path)
	}

	return &cfg, nil
}

// Save writes the configuration to a JSON file.
func (c *Config) Save(path string) error {
	dir := filepath.Dir(path)
	if dir != "" && dir != "." {
		if err := os.MkdirAll(dir, 0755); err != nil {
			return err
		}
	}

	data, err := json.MarshalIndent(c, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(path, data, 0600)
}

func generateDefaultKey() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}
