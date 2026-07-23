package ui

import (
	"fmt"
	"path/filepath"

	"fyne.io/fyne/v2"
	"fyne.io/fyne/v2/container"
	"fyne.io/fyne/v2/dialog"
	"fyne.io/fyne/v2/theme"
	"fyne.io/fyne/v2/widget"

	"github.com/iamsad5566/toolkit/password-manager/pkg/config"
	"github.com/iamsad5566/toolkit/password-manager/pkg/generator"
	"github.com/iamsad5566/toolkit/password-manager/pkg/i18n"
	"github.com/iamsad5566/toolkit/password-manager/pkg/storage"
)

// BuildVaultTab constructs the Password Vault management UI tab.
func BuildVaultTab(window fyne.Window, vault *storage.Vault, appConfig *config.Config, refreshTrigger *func()) fyne.CanvasObject {
	tr := i18n.Current()

	// UI elements
	searchEntry := widget.NewEntry()
	searchEntry.PlaceHolder = tr.SearchPlaceholder

	absLocalPath := "vault.enc"
	if appConfig != nil && appConfig.LocalFilePath != "" {
		if p, err := filepath.Abs(appConfig.LocalFilePath); err == nil {
			absLocalPath = p
		} else {
			absLocalPath = appConfig.LocalFilePath
		}
	}

	statusLabel := widget.NewLabel(tr.StatusLocalFile)
	pathLabel := widget.NewLabel(fmt.Sprintf(tr.LocalPathLabel, absLocalPath))
	pathLabel.TextStyle = fyne.TextStyle{Italic: true}

	if appConfig != nil && appConfig.StorageType == "database" {
		statusLabel.SetText(tr.StatusDatabase)
		pathLabel.SetText(fmt.Sprintf("DB Target: %s@%s:%d/%s", appConfig.DB.Driver, appConfig.DB.Host, appConfig.DB.Port, appConfig.DB.DBName))
	}

	listContainer := container.NewVBox()

	var refreshList func()

	refreshList = func() {
		curTr := i18n.Current()
		listContainer.Objects = nil
		entries := vault.Filter(searchEntry.Text)

		if len(entries) == 0 {
			emptyLabel := widget.NewLabelWithStyle(curTr.NoRecords, fyne.TextAlignCenter, fyne.TextStyle{Italic: true})
			listContainer.Add(container.NewPadded(emptyLabel))
			listContainer.Refresh()
			return
		}

		for _, item := range entries {
			entry := item

			titleLabel := widget.NewLabelWithStyle(entry.Title, fyne.TextAlignLeading, fyne.TextStyle{Bold: true})
			detailText := fmt.Sprintf("%s: %s | %s: %s", curTr.Username, entry.Username, curTr.Category, entry.Category)
			userLabel := widget.NewLabel(detailText)

			btnCopyUser := widget.NewButtonWithIcon("", theme.AccountIcon(), func() {
				cTr := i18n.Current()
				window.Clipboard().SetContent(entry.Username)
				dialog.ShowInformation(cTr.CopySuccess, cTr.CopyUserSuccess+entry.Username, window)
			})

			btnCopyPass := widget.NewButtonWithIcon("", theme.ContentCopyIcon(), func() {
				cTr := i18n.Current()
				window.Clipboard().SetContent(entry.Password)
				dialog.ShowInformation(cTr.CopySuccess, cTr.CopyPassSuccess, window)
			})

			btnDelete := widget.NewButtonWithIcon("", theme.DeleteIcon(), func() {
				cTr := i18n.Current()
				dialog.ShowConfirm(cTr.ConfirmDelete, fmt.Sprintf(cTr.ConfirmDeleteMsg, entry.Title), func(ok bool) {
					if ok {
						vault.DeleteEntry(entry.ID)
						if appConfig != nil {
							_ = vault.SaveEncrypted(appConfig.LocalFilePath, appConfig.EncryptionKey)
						}
						refreshList()
					}
				}, window)
			})

			btnRow := container.NewHBox(btnCopyUser, btnCopyPass, btnDelete)

			card := widget.NewCard("", "", container.NewBorder(
				nil, nil,
				container.NewVBox(titleLabel, userLabel),
				btnRow,
			))

			listContainer.Add(card)
		}

		listContainer.Refresh()
	}

	// Export trigger callback so external actions (e.g. Generator Quick Save) can trigger a UI refresh
	if refreshTrigger != nil {
		*refreshTrigger = refreshList
	}

	searchEntry.OnChanged = func(s string) {
		refreshList()
	}

	// Add entry dialog
	showAddDialog := func() {
		curTr := i18n.Current()

		titleIn := widget.NewEntry()
		titleIn.PlaceHolder = "e.g. GitHub"

		usernameIn := widget.NewEntry()
		usernameIn.PlaceHolder = "e.g. user@example.com"

		passwordIn := widget.NewEntry()

		genBtn := widget.NewButton(curTr.FieldRandomGen, func() {
			pwd, err := generator.Generate(generator.DefaultConfig())
			if err == nil {
				passwordIn.SetText(pwd)
			}
		})

		urlIn := widget.NewEntry()
		urlIn.PlaceHolder = "e.g. https://github.com"

		categoryIn := widget.NewEntry()
		categoryIn.PlaceHolder = "e.g. Work / Personal"

		notesIn := widget.NewMultiLineEntry()

		form := widget.NewForm(
			widget.NewFormItem(curTr.FieldService, titleIn),
			widget.NewFormItem(curTr.FieldUsername, usernameIn),
			widget.NewFormItem(curTr.FieldPassword, container.NewBorder(nil, nil, nil, genBtn, passwordIn)),
			widget.NewFormItem(curTr.FieldURL, urlIn),
			widget.NewFormItem(curTr.FieldCategory, categoryIn),
			widget.NewFormItem(curTr.FieldNotes, notesIn),
		)

		d := dialog.NewCustomConfirm(curTr.DialogAddTitle, curTr.Save, curTr.Cancel, form, func(save bool) {
			if save {
				if titleIn.Text == "" || passwordIn.Text == "" {
					dialog.ShowError(fmt.Errorf("please enter title and password"), window)
					return
				}
				vault.AddEntry(storage.Entry{
					Title:    titleIn.Text,
					Username: usernameIn.Text,
					Password: passwordIn.Text,
					URL:      urlIn.Text,
					Category: categoryIn.Text,
					Notes:    notesIn.Text,
				})
				if appConfig != nil {
					_ = vault.SaveEncrypted(appConfig.LocalFilePath, appConfig.EncryptionKey)
				}
				refreshList()
			}
		}, window)

		d.Resize(fyne.NewSize(540, 420))
		d.Show()
	}

	// Backup export/import dialogs with explanatory descriptions
	showSaveDialog := func() {
		curTr := i18n.Current()
		passIn := widget.NewPasswordEntry()
		if appConfig != nil {
			passIn.SetText(appConfig.EncryptionKey)
		}

		descLabel := widget.NewLabel(curTr.SaveEncryptedDesc)
		descLabel.Wrapping = fyne.TextWrapWord

		content := container.NewVBox(
			descLabel,
			widget.NewSeparator(),
			widget.NewForm(widget.NewFormItem(curTr.MasterPassPrompt, passIn)),
		)

		d := dialog.NewCustomConfirm(curTr.SaveEncrypted, curTr.ConfirmSave, curTr.Cancel, content, func(ok bool) {
			if ok && passIn.Text != "" {
				err := vault.SaveEncrypted(appConfig.LocalFilePath, passIn.Text)
				if err != nil {
					dialog.ShowError(err, window)
				} else {
					statusLabel.SetText(curTr.StatusLocalFile)
					dialog.ShowInformation(curTr.CopySuccess, curTr.StatusLocalFile, window)
				}
			}
		}, window)

		d.Resize(fyne.NewSize(500, 240))
		d.Show()
	}

	showLoadDialog := func() {
		curTr := i18n.Current()
		passIn := widget.NewPasswordEntry()
		if appConfig != nil {
			passIn.SetText(appConfig.EncryptionKey)
		}

		descLabel := widget.NewLabel(curTr.LoadEncryptedDesc)
		descLabel.Wrapping = fyne.TextWrapWord

		content := container.NewVBox(
			descLabel,
			widget.NewSeparator(),
			widget.NewForm(widget.NewFormItem(curTr.MasterPassPrompt, passIn)),
		)

		d := dialog.NewCustomConfirm(curTr.LoadEncrypted, curTr.ConfirmLoad, curTr.Cancel, content, func(ok bool) {
			if ok && passIn.Text != "" {
				err := vault.LoadEncrypted(appConfig.LocalFilePath, passIn.Text)
				if err != nil {
					dialog.ShowError(err, window)
				} else {
					statusLabel.SetText(curTr.StatusLocalFile)
					refreshList()
					dialog.ShowInformation(curTr.CopySuccess, curTr.StatusLocalFile, window)
				}
			}
		}, window)

		d.Resize(fyne.NewSize(500, 240))
		d.Show()
	}

	// Toolbar buttons
	btnAdd := widget.NewButtonWithIcon(tr.AddRecord, theme.ContentAddIcon(), showAddDialog)
	btnAdd.Importance = widget.HighImportance

	btnSave := widget.NewButtonWithIcon(tr.SaveEncrypted, theme.DocumentSaveIcon(), showSaveDialog)
	btnLoad := widget.NewButtonWithIcon(tr.LoadEncrypted, theme.FolderOpenIcon(), showLoadDialog)

	topBar := container.NewVBox(
		container.NewGridWithColumns(3, btnAdd, btnSave, btnLoad),
		searchEntry,
		container.NewVBox(statusLabel, pathLabel),
		widget.NewSeparator(),
	)

	// Language change listener
	i18n.OnLanguageChange(func() {
		newTr := i18n.Current()
		searchEntry.PlaceHolder = newTr.SearchPlaceholder
		searchEntry.Refresh()

		btnAdd.SetText(newTr.AddRecord)
		btnSave.SetText(newTr.SaveEncrypted)
		btnLoad.SetText(newTr.LoadEncrypted)

		if appConfig != nil && appConfig.StorageType == "database" {
			statusLabel.SetText(newTr.StatusDatabase)
			pathLabel.SetText(fmt.Sprintf("DB Target: %s@%s:%d/%s", appConfig.DB.Driver, appConfig.DB.Host, appConfig.DB.Port, appConfig.DB.DBName))
		} else {
			statusLabel.SetText(newTr.StatusLocalFile)
			pathLabel.SetText(fmt.Sprintf(newTr.LocalPathLabel, absLocalPath))
		}

		refreshList()
	})

	refreshList()

	scrollList := container.NewScroll(listContainer)
	return container.NewPadded(container.NewBorder(topBar, nil, nil, nil, scrollList))
}
