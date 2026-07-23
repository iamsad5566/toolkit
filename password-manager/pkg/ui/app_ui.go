package ui

import (
	"fyne.io/fyne/v2"
	"fyne.io/fyne/v2/container"
	"fyne.io/fyne/v2/theme"
	"fyne.io/fyne/v2/widget"

	"github.com/iamsad5566/toolkit/password-manager/pkg/config"
	"github.com/iamsad5566/toolkit/password-manager/pkg/i18n"
	"github.com/iamsad5566/toolkit/password-manager/pkg/storage"
)

// SetupAppUI initializes the main user interface with tabs and app configuration.
func SetupAppUI(app fyne.App, window fyne.Window, appConfig *config.Config, configFilePath string) {
	vault := storage.NewVault()
	tr := i18n.Current()

	// Load existing encrypted vault if file exists
	_ = vault.LoadEncrypted(appConfig.LocalFilePath, appConfig.EncryptionKey)

	// Populate initial sample entries if vault is empty
	if len(vault.Entries) == 0 {
		vault.AddEntry(storage.Entry{
			Title:    "GitHub",
			Username: "demo-user@github.com",
			Password: "SuperSecurePass123!",
			Category: "Dev / OpenSource",
			URL:      "https://github.com",
			Notes:    "Sample record 1",
		})
		vault.AddEntry(storage.Entry{
			Title:    "Google",
			Username: "user@gmail.com",
			Password: "GooglePass#456",
			Category: "Personal",
			URL:      "https://google.com",
			Notes:    "Sample record 2",
		})
		_ = vault.SaveEncrypted(appConfig.LocalFilePath, appConfig.EncryptionKey)
	}

	var refreshVaultUI func()

	// Generator Tab (Tab 1) - Passes refresh callback so direct Quick Save updates Vault UI
	genTabItem := container.NewTabItemWithIcon(tr.TabGenerator, theme.ViewRefreshIcon(), BuildGeneratorTab(window, vault, appConfig, func() {
		if refreshVaultUI != nil {
			refreshVaultUI()
		}
	}))

	// Vault Tab (Tab 2)
	vaultTabItem := container.NewTabItemWithIcon(tr.TabVault, theme.StorageIcon(), BuildVaultTab(window, vault, appConfig, &refreshVaultUI))

	// Settings Tab (Tab 3) - Language & Storage Config
	settingsTabItem := container.NewTabItemWithIcon(tr.TabSettings, theme.SettingsIcon(), BuildSettingsTab(window, appConfig, configFilePath))

	// About Tab (Tab 4)
	aboutTitle := widget.NewLabelWithStyle(tr.AboutTitle, fyne.TextAlignCenter, fyne.TextStyle{Bold: true})
	aboutVersion := widget.NewLabelWithStyle(tr.AboutVersion, fyne.TextAlignCenter, fyne.TextStyle{Italic: true})
	aboutHeading := widget.NewLabel(tr.AboutFeatures)
	feat1 := widget.NewLabel(tr.Feature1)
	feat2 := widget.NewLabel(tr.Feature2)
	feat3 := widget.NewLabel(tr.Feature3)
	feat4 := widget.NewLabel(tr.Feature4)

	aboutContent := container.NewVBox(
		aboutTitle,
		aboutVersion,
		widget.NewSeparator(),
		aboutHeading,
		feat1,
		feat2,
		feat3,
		feat4,
	)
	aboutCard := widget.NewCard("", "", aboutContent)
	aboutTabItem := container.NewTabItemWithIcon(tr.TabAbout, theme.InfoIcon(), container.NewPadded(container.NewCenter(aboutCard)))

	tabs := container.NewAppTabs(genTabItem, vaultTabItem, settingsTabItem, aboutTabItem)
	tabs.SetTabLocation(container.TabLocationTop)

	// Dynamic language change listener
	i18n.OnLanguageChange(func() {
		newTr := i18n.Current()
		window.SetTitle(newTr.AppTitle + " - Toolkit")
		genTabItem.Text = newTr.TabGenerator
		vaultTabItem.Text = newTr.TabVault
		settingsTabItem.Text = newTr.TabSettings
		aboutTabItem.Text = newTr.TabAbout

		aboutTitle.SetText(newTr.AboutTitle)
		aboutVersion.SetText(newTr.AboutVersion)
		aboutHeading.SetText(newTr.AboutFeatures)
		feat1.SetText(newTr.Feature1)
		feat2.SetText(newTr.Feature2)
		feat3.SetText(newTr.Feature3)
		feat4.SetText(newTr.Feature4)

		tabs.Refresh()
	})

	window.SetTitle(tr.AppTitle + " - Toolkit")
	window.SetContent(tabs)
	window.Resize(fyne.NewSize(760, 600))
}
