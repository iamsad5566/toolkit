package ui

import (
	"strconv"

	"fyne.io/fyne/v2"
	"fyne.io/fyne/v2/container"
	"fyne.io/fyne/v2/dialog"
	"fyne.io/fyne/v2/widget"

	"github.com/iamsad5566/toolkit/password-manager/pkg/config"
	"github.com/iamsad5566/toolkit/password-manager/pkg/i18n"
)

// BuildSettingsTab constructs the Settings UI tab.
func BuildSettingsTab(window fyne.Window, appConfig *config.Config, configFilePath string) fyne.CanvasObject {
	tr := i18n.Current()

	// Language selector
	langLabel := widget.NewLabel(tr.SelectLanguage)
	langSelect := widget.NewSelect([]string{"繁體中文", "English", "日本語"}, func(selected string) {
		switch selected {
		case "繁體中文":
			i18n.SetLang(i18n.ZhTW)
		case "English":
			i18n.SetLang(i18n.EN)
		case "日本語":
			i18n.SetLang(i18n.JA)
		}
	})

	switch i18n.GetLang() {
	case i18n.ZhTW:
		langSelect.SetSelected("繁體中文")
	case i18n.EN:
		langSelect.SetSelected("English")
	case i18n.JA:
		langSelect.SetSelected("日本語")
	}

	langCard := widget.NewCard(tr.SelectLanguage, "", container.NewVBox(
		langLabel,
		langSelect,
	))

	// Storage Mode selector (Local vs Remote Database)
	storageLabel := widget.NewLabel(tr.StorageModeDesc)
	storageRadio := widget.NewRadioGroup([]string{tr.StorageLocal, tr.StorageDatabase}, nil)
	if appConfig.StorageType == "database" {
		storageRadio.SetSelected(tr.StorageDatabase)
	} else {
		storageRadio.SetSelected(tr.StorageLocal)
	}

	// Remote Database form inputs
	driverSelect := widget.NewSelect([]string{"sqlite", "postgres", "mysql"}, nil)
	driverSelect.SetSelected(appConfig.DB.Driver)

	hostEntry := widget.NewEntry()
	hostEntry.SetText(appConfig.DB.Host)

	portEntry := widget.NewEntry()
	portEntry.SetText(strconv.Itoa(appConfig.DB.Port))

	userEntry := widget.NewEntry()
	userEntry.SetText(appConfig.DB.User)

	passEntry := widget.NewPasswordEntry()
	passEntry.SetText(appConfig.DB.Password)

	dbnameEntry := widget.NewEntry()
	dbnameEntry.SetText(appConfig.DB.DBName)

	dbForm := widget.NewForm(
		widget.NewFormItem(tr.DBDriver, driverSelect),
		widget.NewFormItem(tr.DBHost, hostEntry),
		widget.NewFormItem(tr.DBPort, portEntry),
		widget.NewFormItem(tr.DBUser, userEntry),
		widget.NewFormItem(tr.DBPassword, passEntry),
		widget.NewFormItem(tr.DBName, dbnameEntry),
	)

	dbCard := widget.NewCard(tr.DBConfigTitle, "", dbForm)

	// Toggle DB form visibility based on selected storage mode
	updateDBVisibility := func() {
		if storageRadio.Selected == tr.StorageDatabase {
			dbCard.Show()
		} else {
			dbCard.Hide()
		}
	}
	storageRadio.OnChanged = func(s string) {
		updateDBVisibility()
	}
	updateDBVisibility()

	storageCard := widget.NewCard(tr.StorageModeTitle, "", container.NewVBox(
		storageLabel,
		storageRadio,
	))

	// Encryption Key Entry
	keyEntry := widget.NewPasswordEntry()
	keyEntry.SetText(appConfig.EncryptionKey)
	keyCard := widget.NewCard(tr.EncryptionKeyTitle, "", keyEntry)

	// Save Settings Button
	saveBtn := widget.NewButton(tr.SaveSettingsBtn, func() {
		curTr := i18n.Current()

		if storageRadio.Selected == tr.StorageDatabase {
			appConfig.StorageType = "database"
		} else {
			appConfig.StorageType = "local"
		}

		appConfig.EncryptionKey = keyEntry.Text
		appConfig.DB.Driver = driverSelect.Selected
		appConfig.DB.Host = hostEntry.Text
		if p, err := strconv.Atoi(portEntry.Text); err == nil {
			appConfig.DB.Port = p
		}
		appConfig.DB.User = userEntry.Text
		appConfig.DB.Password = passEntry.Text
		appConfig.DB.DBName = dbnameEntry.Text

		if err := appConfig.Save(configFilePath); err != nil {
			dialog.ShowError(err, window)
		} else {
			dialog.ShowInformation(curTr.CopySuccess, curTr.QuickSaveMsg, window)
		}
	})
	saveBtn.Importance = widget.HighImportance

	// Listen for language changes
	i18n.OnLanguageChange(func() {
		newTr := i18n.Current()
		langCard.SetTitle(newTr.SelectLanguage)
		langLabel.SetText(newTr.SelectLanguage)

		storageCard.SetTitle(newTr.StorageModeTitle)
		storageLabel.SetText(newTr.StorageModeDesc)
		storageRadio.Options = []string{newTr.StorageLocal, newTr.StorageDatabase}
		if appConfig.StorageType == "database" {
			storageRadio.SetSelected(newTr.StorageDatabase)
		} else {
			storageRadio.SetSelected(newTr.StorageLocal)
		}
		storageRadio.Refresh()

		dbCard.SetTitle(newTr.DBConfigTitle)
		keyCard.SetTitle(newTr.EncryptionKeyTitle)
		saveBtn.SetText(newTr.SaveSettingsBtn)
	})

	content := container.NewVBox(
		langCard,
		storageCard,
		dbCard,
		keyCard,
		saveBtn,
	)

	return container.NewPadded(container.NewScroll(content))
}
