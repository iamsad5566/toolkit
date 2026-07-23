package storage

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"io"
	"os"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/pbkdf2"
)

// Entry represents a saved password record in the vault.
type Entry struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`     // Title / Service label (e.g. "GitHub", "Gmail")
	Username  string    `json:"username"`  // Account name / Email
	Password  string    `json:"password"`  // Password string
	URL       string    `json:"url"`       // Website URL
	Category  string    `json:"category"`  // Category (e.g. "Work", "Personal")
	Notes     string    `json:"notes"`     // Additional notes
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Vault manages in-memory password entries and storage persistence.
type Vault struct {
	mu          sync.RWMutex
	Entries     []Entry `json:"entries"`
	StorageType string  `json:"storage_type"` // "local" or "database"
}

// NewVault creates and returns a new empty Vault.
func NewVault() *Vault {
	return &Vault{
		Entries:     make([]Entry, 0),
		StorageType: "local",
	}
}

// AddEntry appends a new password entry to the vault.
func (v *Vault) AddEntry(entry Entry) {
	v.mu.Lock()
	defer v.mu.Unlock()

	now := time.Now()
	if entry.ID == "" {
		entry.ID = generateUUID()
	}
	entry.CreatedAt = now
	entry.UpdatedAt = now

	v.Entries = append(v.Entries, entry)
}

// UpdateEntry updates an existing password entry by ID.
func (v *Vault) UpdateEntry(entry Entry) bool {
	v.mu.Lock()
	defer v.mu.Unlock()

	for i, e := range v.Entries {
		if e.ID == entry.ID {
			entry.UpdatedAt = time.Now()
			entry.CreatedAt = e.CreatedAt
			v.Entries[i] = entry
			return true
		}
	}
	return false
}

// DeleteEntry removes an entry from the vault by ID.
func (v *Vault) DeleteEntry(id string) bool {
	v.mu.Lock()
	defer v.mu.Unlock()

	for i, e := range v.Entries {
		if e.ID == id {
			v.Entries = append(v.Entries[:i], v.Entries[i+1:]...)
			return true
		}
	}
	return false
}

// Filter returns entries matching the search query.
func (v *Vault) Filter(query string) []Entry {
	v.mu.RLock()
	defer v.mu.RUnlock()

	if query == "" {
		result := make([]Entry, len(v.Entries))
		copy(result, v.Entries)
		return result
	}

	q := strings.ToLower(query)
	var filtered []Entry
	for _, e := range v.Entries {
		if strings.Contains(strings.ToLower(e.Title), q) ||
			strings.Contains(strings.ToLower(e.Username), q) ||
			strings.Contains(strings.ToLower(e.Category), q) ||
			strings.Contains(strings.ToLower(e.URL), q) {
			filtered = append(filtered, e)
		}
	}
	return filtered
}

// SaveEncrypted serializes entries and saves them encrypted with the master key.
func (v *Vault) SaveEncrypted(filepath string, key string) error {
	v.mu.RLock()
	defer v.mu.RUnlock()

	jsonData, err := json.Marshal(v.Entries)
	if err != nil {
		return err
	}

	encryptedData, err := encrypt(jsonData, key)
	if err != nil {
		return err
	}

	return os.WriteFile(filepath, encryptedData, 0600)
}

// LoadEncrypted loads and decrypts entries from an encrypted file.
func (v *Vault) LoadEncrypted(filepath string, key string) error {
	v.mu.Lock()
	defer v.mu.Unlock()

	encryptedData, err := os.ReadFile(filepath)
	if err != nil {
		return err
	}

	jsonData, err := decrypt(encryptedData, key)
	if err != nil {
		return errors.New("invalid key or corrupted vault file")
	}

	var entries []Entry
	if err := json.Unmarshal(jsonData, &entries); err != nil {
		return err
	}

	v.Entries = entries
	return nil
}

// Helper functions for AES-256-GCM encryption with PBKDF2 key derivation.
func deriveKey(password string, salt []byte) []byte {
	return pbkdf2.Key([]byte(password), salt, 100000, 32, sha256.New)
}

func encrypt(data []byte, secretKey string) ([]byte, error) {
	salt := make([]byte, 16)
	if _, err := io.ReadFull(rand.Reader, salt); err != nil {
		return nil, err
	}

	key := deriveKey(secretKey, salt)

	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}

	nonce := make([]byte, gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return nil, err
	}

	ciphertext := gcm.Seal(nil, nonce, data, nil)

	// Format: [16-byte salt] + [12-byte nonce] + [ciphertext]
	finalBuffer := make([]byte, 0, len(salt)+len(nonce)+len(ciphertext))
	finalBuffer = append(finalBuffer, salt...)
	finalBuffer = append(finalBuffer, nonce...)
	finalBuffer = append(finalBuffer, ciphertext...)

	return finalBuffer, nil
}

func decrypt(data []byte, secretKey string) ([]byte, error) {
	if len(data) < 16+12 {
		return nil, errors.New("data payload too short")
	}

	salt := data[:16]
	nonce := data[16:28]
	ciphertext := data[28:]

	key := deriveKey(secretKey, salt)

	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}

	return gcm.Open(nil, nonce, ciphertext, nil)
}

func generateUUID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return strings.ReplaceAll(time.Now().Format("20060102150405.000000"), ".", "")
}
