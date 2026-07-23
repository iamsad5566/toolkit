package i18n

import "sync"

// Lang represents supported language codes.
type Lang string

const (
	ZhTW Lang = "zh-TW" // Traditional Chinese
	EN   Lang = "en"    // English
	JA   Lang = "ja"    // Japanese
)

// Translation holds objective, user-facing text strings for internationalization.
type Translation struct {
	AppTitle     string
	TabGenerator string
	TabVault     string
	TabSettings  string
	TabAbout     string

	// Password Generator Tab
	GeneratorCardTitle string
	GeneratorOptions   string
	PasswordLength     string
	Uppercase          string
	Lowercase          string
	Digits             string
	Symbols            string
	GenerateBtn        string
	CopyBtn            string
	SaveToVaultBtn     string
	CopySuccess        string
	CopySuccessMsg     string
	CopyPrompt         string
	CopyPromptMsg      string
	StrengthLabel      string
	StrengthWeak       string
	StrengthFair       string
	StrengthStrong     string
	StrengthVeryStrong string

	// Direct Save Dialog
	QuickSaveTitle   string
	FieldAccountName string
	FieldAccountDesc string
	FieldUsername    string
	FieldCategory    string
	QuickSaveSuccess string
	QuickSaveMsg     string

	// Password Vault Tab
	SearchPlaceholder string
	StatusMemory      string
	StatusLocalFile   string
	StatusDatabase    string
	LocalPathLabel    string
	AddRecord         string
	SaveEncrypted     string
	SaveEncryptedDesc string
	LoadEncrypted     string
	LoadEncryptedDesc string
	NoRecords         string
	Username          string
	Category          string
	CopyUserSuccess   string
	CopyPassSuccess   string
	ConfirmDelete     string
	ConfirmDeleteMsg  string

	// Dialogs & Shared Form Labels
	DialogAddTitle   string
	FieldService     string
	FieldPassword    string
	FieldURL         string
	FieldNotes       string
	FieldRandomGen   string
	MasterPassPrompt string
	MasterPassHolder string
	ConfirmSave      string
	ConfirmLoad      string
	Cancel           string
	Save             string

	// Settings Tab (Storage & i18n)
	SettingsTitle      string
	SelectLanguage     string
	StorageModeTitle   string
	StorageModeDesc    string
	StorageLocal       string
	StorageDatabase    string
	DBConfigTitle      string
	DBDriver           string
	DBHost             string
	DBPort             string
	DBUser             string
	DBPassword         string
	DBName             string
	EncryptionKeyTitle string
	SaveSettingsBtn    string

	// About Tab
	AboutTitle    string
	AboutVersion  string
	AboutFeatures string
	Feature1      string
	Feature2      string
	Feature3      string
	Feature4      string
}

var translations = map[Lang]Translation{
	EN: {
		AppTitle:           "Password Generator & Manager",
		TabGenerator:       "Generator",
		TabVault:           "Vault",
		TabSettings:        "Settings",
		TabAbout:           "About",
		GeneratorCardTitle: "Generated Password",
		GeneratorOptions:   "Options",
		PasswordLength:     "Length",
		Uppercase:          "Uppercase (A-Z)",
		Lowercase:          "Lowercase (a-z)",
		Digits:             "Digits (0-9)",
		Symbols:            "Symbols (!@#$%^&*)",
		GenerateBtn:        "Generate",
		CopyBtn:            "Copy Password",
		SaveToVaultBtn:     "Save to Vault",
		CopySuccess:        "Notice",
		CopySuccessMsg:     "Password copied to clipboard.",
		CopyPrompt:         "Notice",
		CopyPromptMsg:      "Please generate a password first.",
		StrengthLabel:      "Strength Rating",
		StrengthWeak:       "Low",
		StrengthFair:       "Medium",
		StrengthStrong:     "High",
		StrengthVeryStrong: "Very High",

		QuickSaveTitle:   "Save Password",
		FieldAccountName: "Title / Label",
		FieldAccountDesc: "Identifier for this entry (e.g. GitHub)",
		FieldUsername:    "Username / Email",
		FieldCategory:    "Category",
		QuickSaveSuccess: "Notice",
		QuickSaveMsg:     "Entry saved to vault.",

		SearchPlaceholder: "🔍 Search title, username, category...",
		StatusMemory:      "Storage Mode: In-Memory",
		StatusLocalFile:   "Storage Mode: Local File Encrypted",
		StatusDatabase:    "Storage Mode: Remote Database",
		LocalPathLabel:    "File Path: %s",
		AddRecord:         "Add Entry",
		SaveEncrypted:     "Export Encrypted File",
		SaveEncryptedDesc: "Saves current vault entries into an AES-256 encrypted file for backup.",
		LoadEncrypted:     "Import Encrypted File",
		LoadEncryptedDesc: "Loads and decrypts entries from an existing backup file.",
		NoRecords:         "No entries found.",
		Username:          "Username",
		Category:          "Category",
		CopyUserSuccess:   "Copied username: ",
		CopyPassSuccess:   "Copied password to clipboard.",
		ConfirmDelete:     "Confirm Delete",
		ConfirmDeleteMsg:  "Delete entry '%s'?",

		DialogAddTitle:   "New Entry",
		FieldService:     "Title / Label",
		FieldPassword:    "Password",
		FieldURL:         "URL",
		FieldNotes:       "Notes",
		FieldRandomGen:   "Generate",
		MasterPassPrompt: "Encryption Key",
		MasterPassHolder: "Key",
		ConfirmSave:      "Save",
		ConfirmLoad:      "Load",
		Cancel:           "Cancel",
		Save:             "Save",

		SettingsTitle:      "Settings",
		SelectLanguage:     "Display Language",
		StorageModeTitle:   "Storage Target",
		StorageModeDesc:    "Select local file or remote database storage",
		StorageLocal:       "Local File",
		StorageDatabase:    "Remote Database",
		DBConfigTitle:      "Database Connection",
		DBDriver:           "Engine Driver",
		DBHost:             "Host",
		DBPort:             "Port",
		DBUser:             "User",
		DBPassword:         "Password",
		DBName:             "Database Name",
		EncryptionKeyTitle: "Secret Encryption Key",
		SaveSettingsBtn:    "Save Settings",

		AboutTitle:    "Password Generator & Manager",
		AboutVersion:  "Version 1.2.0",
		AboutFeatures: "Functional Scope:",
		Feature1:      "• Random password generation with strength calculation",
		Feature2:      "• Direct saving from generator tab to vault",
		Feature3:      "• Storage support for local AES-256 files or database backends",
		Feature4:      "• Multilingual interface (English, Traditional Chinese, Japanese)",
	},
	ZhTW: {
		AppTitle:           "密碼生成與管理器",
		TabGenerator:       "密碼生成器",
		TabVault:           "密碼庫管理",
		TabSettings:        "系統設定",
		TabAbout:           "關於專案",
		GeneratorCardTitle: "產出的密碼",
		GeneratorOptions:   "密碼條件設定",
		PasswordLength:     "長度",
		Uppercase:          "大寫字母 (A-Z)",
		Lowercase:          "小寫字母 (a-z)",
		Digits:             "數字 (0-9)",
		Symbols:            "特殊符號 (!@#$%^&*)",
		GenerateBtn:        "生成密碼",
		CopyBtn:            "複製密碼",
		SaveToVaultBtn:     "儲存至密碼庫",
		CopySuccess:        "訊息",
		CopySuccessMsg:     "密碼已複製到剪貼簿。",
		CopyPrompt:         "提示",
		CopyPromptMsg:      "請先生成密碼。",
		StrengthLabel:      "強度評估",
		StrengthWeak:       "低",
		StrengthFair:       "中",
		StrengthStrong:     "高",
		StrengthVeryStrong: "極高",

		QuickSaveTitle:   "儲存密碼紀錄",
		FieldAccountName: "名稱標籤 (例: GitHub)",
		FieldAccountDesc: "此筆紀錄的識別名稱",
		FieldUsername:    "帳號 / 電子郵件",
		FieldCategory:    "分類 (例: 工作, 個人)",
		QuickSaveSuccess: "訊息",
		QuickSaveMsg:     "已成功儲存至密碼庫。",

		SearchPlaceholder: "🔍 搜尋名稱、帳號或分類...",
		StatusMemory:      "儲存模式: 記憶體暫存",
		StatusLocalFile:   "儲存模式: 本地加密檔案",
		StatusDatabase:    "儲存模式: 遠端資料庫",
		LocalPathLabel:    "檔案路徑: %s",
		AddRecord:         "新增紀錄",
		SaveEncrypted:     "匯出加密備份",
		SaveEncryptedDesc: "將目前的密碼紀錄匯出為 AES-256 加密檔，供備份使用。",
		LoadEncrypted:     "匯入加密檔案",
		LoadEncryptedDesc: "載入既有的加密備份檔，還原密碼紀錄。",
		NoRecords:         "無資料。",
		Username:          "帳號",
		Category:          "分類",
		CopyUserSuccess:   "已複製帳號: ",
		CopyPassSuccess:   "已複製密碼到剪貼簿。",
		ConfirmDelete:     "確認刪除",
		ConfirmDeleteMsg:  "確定要刪除「%s」這筆紀錄嗎？",

		DialogAddTitle:   "新增紀錄",
		FieldService:     "名稱標籤",
		FieldPassword:    "密碼內容",
		FieldURL:         "相關網址",
		FieldNotes:       "備註說明",
		FieldRandomGen:   "自動生成",
		MasterPassPrompt: "加密金鑰",
		MasterPassHolder: "請輸入金鑰",
		ConfirmSave:      "儲存",
		ConfirmLoad:      "載入",
		Cancel:           "取消",
		Save:             "確定",

		SettingsTitle:      "系統設定",
		SelectLanguage:     "顯示語言",
		StorageModeTitle:   "資料儲存模式",
		StorageModeDesc:    "選擇單機檔案或遠端資料庫儲存",
		StorageLocal:       "單機本地檔案",
		StorageDatabase:    "遠端資料庫",
		DBConfigTitle:      "資料庫連線設定",
		DBDriver:           "資料庫類型",
		DBHost:             "主機位址 (Host)",
		DBPort:             "連接埠 (Port)",
		DBUser:             "連線帳號 (User)",
		DBPassword:         "連線密碼 (Password)",
		DBName:             "資料庫名稱 (DB Name)",
		EncryptionKeyTitle: "密碼加密金鑰",
		SaveSettingsBtn:    "儲存設定",

		AboutTitle:    "密碼生成與管理器",
		AboutVersion:  "Version 1.2.0",
		AboutFeatures: "功能範疇：",
		Feature1:      "• 隨機密碼生成與強度評估",
		Feature2:      "• 從生成頁面儲存紀錄至密碼庫",
		Feature3:      "• 本地 AES-256 加密檔與資料庫雙儲存模式",
		Feature4:      "• 介面多語言支援 (英文、繁體中文、日文)",
	},
	JA: {
		AppTitle:           "パスワード生成・管理",
		TabGenerator:       "生成器",
		TabVault:           "保管庫",
		TabSettings:        "設定",
		TabAbout:           "概要",
		GeneratorCardTitle: "生成結果",
		GeneratorOptions:   "設定項目",
		PasswordLength:     "長さ",
		Uppercase:          "英大文字 (A-Z)",
		Lowercase:          "英小文字 (a-z)",
		Digits:             "数字 (0-9)",
		Symbols:            "記号 (!@#$%^&*)",
		GenerateBtn:        "生成",
		CopyBtn:            "コピー",
		SaveToVaultBtn:     "保管庫に保存",
		CopySuccess:        "通知",
		CopySuccessMsg:     "クリップボードにコピーしました。",
		CopyPrompt:         "通知",
		CopyPromptMsg:      "最初にパスワードを生成してください。",
		StrengthLabel:      "強度判定",
		StrengthWeak:       "低",
		StrengthFair:       "中",
		StrengthStrong:     "高",
		StrengthVeryStrong: "極高",

		QuickSaveTitle:   "パスワードの保存",
		FieldAccountName: "タイトル / ラベル",
		FieldAccountDesc: "記録の識別名 (例: GitHub)",
		FieldUsername:    "ユーザー名 / メールアドレス",
		FieldCategory:    "カテゴリ",
		QuickSaveSuccess: "通知",
		QuickSaveMsg:     "保管庫に保存しました。",

		SearchPlaceholder: "🔍 検索...",
		StatusMemory:      "保存モード: メモリ一時保存",
		StatusLocalFile:   "保存モード: ローカル暗号化ファイル",
		StatusDatabase:    "保存モード: リモートデータベース",
		LocalPathLabel:    "ファイルパス: %s",
		AddRecord:         "新規追加",
		SaveEncrypted:     "暗号化ファイルの出力",
		SaveEncryptedDesc: "現在の保管庫の内容を AES-256 暗号化ファイルとして出力します。",
		LoadEncrypted:     "暗号化ファイルの読み込み",
		LoadEncryptedDesc: "既存のバックアップファイルを読み込んで復元します。",
		NoRecords:         "データがありません。",
		Username:          "ユーザー名",
		Category:          "カテゴリ",
		CopyUserSuccess:   "コピー完了: ",
		CopyPassSuccess:   "クリップボードにコピーしました。",
		ConfirmDelete:     "削除確認",
		ConfirmDeleteMsg:  "「%s」を削除しますか？",

		DialogAddTitle:   "新規記録",
		FieldService:     "タイトル",
		FieldPassword:    "パスワード",
		FieldURL:         "URL",
		FieldNotes:       "メモ",
		FieldRandomGen:   "自動生成",
		MasterPassPrompt: "暗号化キー",
		MasterPassHolder: "キーを入力",
		ConfirmSave:      "保存",
		ConfirmLoad:      "読み込み",
		Cancel:           "キャンセル",
		Save:             "確定",

		SettingsTitle:      "設定",
		SelectLanguage:     "表示言語",
		StorageModeTitle:   "保存先モード",
		StorageModeDesc:    "ローカルファイルまたはデータベースを選択",
		StorageLocal:       "ローカルファイル",
		StorageDatabase:    "リモートデータベース",
		DBConfigTitle:      "データベース接続設定",
		DBDriver:           "ドライバ",
		DBHost:             "ホスト",
		DBPort:             "ポート",
		DBUser:             "ユーザー",
		DBPassword:         "パスワード",
		DBName:             "データベース名",
		EncryptionKeyTitle: "暗号化キー",
		SaveSettingsBtn:    "設定を保存",

		AboutTitle:    "パスワード生成・管理",
		AboutVersion:  "Version 1.2.0",
		AboutFeatures: "機能概要：",
		Feature1:      "• パスワード生成と強度判定",
		Feature2:      "• 生成画面からの即時保存",
		Feature3:      "• ローカル AES-256 暗号化ファイルおよび DB 対応",
		Feature4:      "• 多言語インターフェース (英語、繁体字中国語、日本語)",
	},
}

var (
	currentLang = EN // Default language set to English
	listeners   []func()
	mu          sync.RWMutex
)

// Current returns the current translation struct for the active language.
func Current() Translation {
	mu.RLock()
	defer mu.RUnlock()
	return translations[currentLang]
}

// GetLang returns the current active language code.
func GetLang() Lang {
	mu.RLock()
	defer mu.RUnlock()
	return currentLang
}

// SetLang updates the active language and triggers registered UI refresh callbacks.
func SetLang(l Lang) {
	mu.Lock()
	if _, exists := translations[l]; exists {
		currentLang = l
	}
	callbacks := append([]func(){}, listeners...)
	mu.Unlock()

	for _, cb := range callbacks {
		cb()
	}
}

// OnLanguageChange registers a callback to be notified when the active language changes.
func OnLanguageChange(cb func()) {
	mu.Lock()
	defer mu.Unlock()
	listeners = append(listeners, cb)
}
