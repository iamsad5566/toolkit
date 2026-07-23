package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestConfigLoadOrCreate(t *testing.T) {
	tmpDir := t.TempDir()
	cfgPath := filepath.Join(tmpDir, "config.json")

	// Load non-existing config -> should create default
	cfg, err := LoadOrCreate(cfgPath)
	if err != nil {
		t.Fatalf("Expected no error creating config, got %v", err)
	}

	if cfg.StorageType != "local" {
		t.Errorf("Expected default storage_type 'local', got %s", cfg.StorageType)
	}

	if cfg.EncryptionKey == "" {
		t.Errorf("Expected non-empty default encryption key")
	}

	// Verify file was written to disk
	if _, err := os.Stat(cfgPath); os.IsNotExist(err) {
		t.Fatalf("Config file was not created on disk")
	}

	// Modify config and save
	cfg.StorageType = "database"
	if err := cfg.Save(cfgPath); err != nil {
		t.Fatalf("Failed to save config: %v", err)
	}

	// Reload config
	reloaded, err := LoadOrCreate(cfgPath)
	if err != nil {
		t.Fatalf("Failed to reload config: %v", err)
	}

	if reloaded.StorageType != "database" {
		t.Errorf("Expected reloaded storage_type 'database', got %s", reloaded.StorageType)
	}
}
