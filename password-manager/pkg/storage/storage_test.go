package storage

import (
	"os"
	"path/filepath"
	"testing"
)

func TestVaultEncryption(t *testing.T) {
	tmpDir := t.TempDir()
	vaultPath := filepath.Join(tmpDir, "test_vault.enc")
	masterPass := "SecretMasterKey123!"

	vault := NewVault()
	vault.AddEntry(Entry{
		Title:    "Test Service",
		Username: "user@test.com",
		Password: "Password123!",
		Category: "Test",
	})

	err := vault.SaveEncrypted(vaultPath, masterPass)
	if err != nil {
		t.Fatalf("Failed to save encrypted vault: %v", err)
	}

	// Verify file exists on disk
	if _, err := os.Stat(vaultPath); os.IsNotExist(err) {
		t.Fatalf("Vault file does not exist")
	}

	// Load with correct master key
	loadedVault := NewVault()
	err = loadedVault.LoadEncrypted(vaultPath, masterPass)
	if err != nil {
		t.Fatalf("Failed to load encrypted vault: %v", err)
	}

	entries := loadedVault.Filter("Test Service")
	if len(entries) != 1 {
		t.Fatalf("Expected 1 entry, got %d", len(entries))
	}
	if entries[0].Password != "Password123!" {
		t.Errorf("Expected Password123!, got %s", entries[0].Password)
	}

	// Load with wrong master key
	wrongVault := NewVault()
	err = wrongVault.LoadEncrypted(vaultPath, "WrongPasswordKey")
	if err == nil {
		t.Errorf("Expected error when using wrong secret key, got nil")
	}
}
