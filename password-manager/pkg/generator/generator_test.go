package generator

import (
	"testing"
)

func TestGeneratePassword(t *testing.T) {
	cfg := Config{
		Length:           16,
		IncludeUppercase: true,
		IncludeLowercase: true,
		IncludeDigits:    true,
		IncludeSymbols:   true,
	}

	pwd, err := Generate(cfg)
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	if len(pwd) != 16 {
		t.Errorf("Expected length 16, got %d", len(pwd))
	}

	level, score := EvaluateStrength(pwd)
	if score < 0.5 {
		t.Errorf("Expected high strength score, got %f (level: %s)", score, level)
	}
}

func TestGeneratePasswordInvalid(t *testing.T) {
	cfg := Config{
		Length:           0,
		IncludeUppercase: true,
	}

	_, err := Generate(cfg)
	if err == nil {
		t.Errorf("Expected error for length 0, got nil")
	}
}
