package i18n

import (
	"testing"
)

func TestI18nLanguageSwitching(t *testing.T) {
	// Default language should be EN (English)
	if GetLang() != EN {
		t.Errorf("Expected default language EN, got %s", GetLang())
	}

	tr := Current()
	if tr.TabGenerator != "Generator" {
		t.Errorf("Expected EN TabGenerator 'Generator', got %s", tr.TabGenerator)
	}

	// Switch to ZhTW
	changed := false
	OnLanguageChange(func() {
		changed = true
	})

	SetLang(ZhTW)
	if GetLang() != ZhTW {
		t.Errorf("Expected language ZhTW, got %s", GetLang())
	}
	if !changed {
		t.Errorf("Expected language change listener to be called")
	}

	trZh := Current()
	if trZh.TabGenerator != "密碼生成器" {
		t.Errorf("Expected ZhTW TabGenerator '密碼生成器', got %s", trZh.TabGenerator)
	}

	// Switch to JA
	SetLang(JA)
	trJA := Current()
	if trJA.TabGenerator != "生成器" {
		t.Errorf("Expected JA TabGenerator '生成器', got %s", trJA.TabGenerator)
	}

	// Reset default to EN after tests
	SetLang(EN)
}
