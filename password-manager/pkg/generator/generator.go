package generator

import (
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"unicode"

	"github.com/iamsad5566/toolkit/password-manager/pkg/i18n"
)

const (
	UppercaseChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
	LowercaseChars = "abcdefghijklmnopqrstuvwxyz"
	DigitChars     = "0123456789"
	SymbolChars    = "!@#$%^&*()_+-=[]{}|;:,.<>?"
)

// Config defines options for password generation.
type Config struct {
	Length           int
	IncludeUppercase bool
	IncludeLowercase bool
	IncludeDigits    bool
	IncludeSymbols   bool
}

// DefaultConfig returns default options for generating passwords.
func DefaultConfig() Config {
	return Config{
		Length:           16,
		IncludeUppercase: true,
		IncludeLowercase: true,
		IncludeDigits:    true,
		IncludeSymbols:   true,
	}
}

// Generate generates a cryptographically secure random password based on the provided configuration.
func Generate(cfg Config) (string, error) {
	if cfg.Length <= 0 {
		return "", fmt.Errorf("password length must be greater than 0")
	}

	var charset string
	var requiredSets []string

	if cfg.IncludeUppercase {
		charset += UppercaseChars
		requiredSets = append(requiredSets, UppercaseChars)
	}
	if cfg.IncludeLowercase {
		charset += LowercaseChars
		requiredSets = append(requiredSets, LowercaseChars)
	}
	if cfg.IncludeDigits {
		charset += DigitChars
		requiredSets = append(requiredSets, DigitChars)
	}
	if cfg.IncludeSymbols {
		charset += SymbolChars
		requiredSets = append(requiredSets, SymbolChars)
	}

	if len(charset) == 0 {
		return "", errors.New("at least one character type must be selected")
	}

	if cfg.Length < len(requiredSets) {
		return "", errors.New("password length is too short for selected character types")
	}

	passwordBytes := make([]byte, cfg.Length)

	// Ensure at least one character from each selected set is included
	for i, set := range requiredSets {
		idx, err := cryptoRandInt(len(set))
		if err != nil {
			return "", err
		}
		passwordBytes[i] = set[idx]
	}

	// Fill remaining password length
	for i := len(requiredSets); i < cfg.Length; i++ {
		idx, err := cryptoRandInt(len(charset))
		if err != nil {
			return "", err
		}
		passwordBytes[i] = charset[idx]
	}

	// Fisher-Yates shuffle for uniform random distribution
	for i := len(passwordBytes) - 1; i > 0; i-- {
		j, err := cryptoRandInt(i + 1)
		if err != nil {
			return "", err
		}
		passwordBytes[i], passwordBytes[j] = passwordBytes[j], passwordBytes[i]
	}

	return string(passwordBytes), nil
}

func cryptoRandInt(max int) (int, error) {
	if max <= 0 {
		return 0, errors.New("max must be positive")
	}
	nBig, err := rand.Int(rand.Reader, big.NewInt(int64(max)))
	if err != nil {
		return 0, err
	}
	return int(nBig.Int64()), nil
}

// EvaluateStrength evaluates the password strength, returning a localized label and a score in [0.0, 1.0].
func EvaluateStrength(password string) (string, float64) {
	tr := i18n.Current()
	if len(password) == 0 {
		return tr.StrengthWeak, 0.0
	}

	var hasUpper, hasLower, hasDigit, hasSymbol bool
	for _, ch := range password {
		switch {
		case unicode.IsUpper(ch):
			hasUpper = true
		case unicode.IsLower(ch):
			hasLower = true
		case unicode.IsDigit(ch):
			hasDigit = true
		case unicode.IsPunct(ch) || unicode.IsSymbol(ch):
			hasSymbol = true
		}
	}

	score := 0.0
	length := len(password)

	// Length scoring
	if length >= 8 {
		score += 0.25
	}
	if length >= 12 {
		score += 0.25
	}
	if length >= 16 {
		score += 0.15
	}

	// Diversity scoring
	diversityCount := 0
	if hasUpper {
		diversityCount++
	}
	if hasLower {
		diversityCount++
	}
	if hasDigit {
		diversityCount++
	}
	if hasSymbol {
		diversityCount++
	}

	score += float64(diversityCount) * 0.0875 // Up to +0.35

	if score > 1.0 {
		score = 1.0
	}

	switch {
	case score < 0.4:
		return tr.StrengthWeak, score
	case score < 0.65:
		return tr.StrengthFair, score
	case score < 0.85:
		return tr.StrengthStrong, score
	default:
		return tr.StrengthVeryStrong, score
	}
}
