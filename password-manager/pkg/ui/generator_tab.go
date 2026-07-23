package ui

import (
	"fmt"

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

// BuildGeneratorTab constructs the Password Generator UI tab.
func BuildGeneratorTab(window fyne.Window, vault *storage.Vault, appConfig *config.Config, onSaved func()) fyne.CanvasObject {
	tr := i18n.Current()

	// Password output entry (monospace & bold)
	passwordEntry := widget.NewEntry()
	passwordEntry.PlaceHolder = "..."
	passwordEntry.TextStyle = fyne.TextStyle{Monospace: true, Bold: true}

	// Password strength indicators
	strengthLabel := widget.NewLabel(tr.StrengthLabel + ": -")
	strengthBar := widget.NewProgressBar()
	strengthBar.Min = 0.0
	strengthBar.Max = 1.0

	// Configuration controls
	lengthLabel := widget.NewLabel(fmt.Sprintf("%s: 16", tr.PasswordLength))

	lengthSlider := widget.NewSlider(6, 64)
	lengthSlider.Value = 16
	lengthSlider.Step = 1

	chkUppercase := widget.NewCheck(tr.Uppercase, nil)
	chkUppercase.Checked = true

	chkLowercase := widget.NewCheck(tr.Lowercase, nil)
	chkLowercase.Checked = true

	chkDigits := widget.NewCheck(tr.Digits, nil)
	chkDigits.Checked = true

	chkSymbols := widget.NewCheck(tr.Symbols, nil)
	chkSymbols.Checked = true

	lengthSlider.OnChanged = func(v float64) {
		curTr := i18n.Current()
		lengthLabel.SetText(fmt.Sprintf("%s: %d", curTr.PasswordLength, int(v)))
	}

	// Generate password logic
	doGenerate := func() {
		curTr := i18n.Current()
		cfg := generator.Config{
			Length:           int(lengthSlider.Value),
			IncludeUppercase: chkUppercase.Checked,
			IncludeLowercase: chkLowercase.Checked,
			IncludeDigits:    chkDigits.Checked,
			IncludeSymbols:   chkSymbols.Checked,
		}

		pwd, err := generator.Generate(cfg)
		if err != nil {
			dialog.ShowError(err, window)
			return
		}

		passwordEntry.SetText(pwd)

		levelText, score := generator.EvaluateStrength(pwd)
		strengthLabel.SetText(fmt.Sprintf("%s: %s", curTr.StrengthLabel, levelText))
		strengthBar.SetValue(score)
	}

	// Buttons
	generateBtn := widget.NewButtonWithIcon(tr.GenerateBtn, theme.ViewRefreshIcon(), doGenerate)
	generateBtn.Importance = widget.HighImportance

	copyBtn := widget.NewButtonWithIcon(tr.CopyBtn, theme.ContentCopyIcon(), func() {
		curTr := i18n.Current()
		if passwordEntry.Text != "" {
			window.Clipboard().SetContent(passwordEntry.Text)
			dialog.ShowInformation(curTr.CopySuccess, curTr.CopySuccessMsg, window)
		} else {
			dialog.ShowInformation(curTr.CopyPrompt, curTr.CopyPromptMsg, window)
		}
	})

	// Direct Save to Vault Button
	saveToVaultBtn := widget.NewButtonWithIcon(tr.SaveToVaultBtn, theme.DocumentSaveIcon(), func() {
		curTr := i18n.Current()
		if passwordEntry.Text == "" {
			dialog.ShowInformation(curTr.CopyPrompt, curTr.CopyPromptMsg, window)
			return
		}

		// Input fields for saving
		titleIn := widget.NewEntry()
		titleIn.PlaceHolder = "e.g. GitHub, Gmail"

		usernameIn := widget.NewEntry()
		usernameIn.PlaceHolder = "e.g. myaccount@gmail.com"

		categoryIn := widget.NewEntry()
		categoryIn.PlaceHolder = "e.g. Work, Personal"

		form := widget.NewForm(
			widget.NewFormItem(curTr.FieldAccountName, titleIn),
			widget.NewFormItem(curTr.FieldUsername, usernameIn),
			widget.NewFormItem(curTr.FieldCategory, categoryIn),
		)

		// Create a spacious dialog modal with minimum width constraint
		d := dialog.NewCustomConfirm(curTr.QuickSaveTitle, curTr.Save, curTr.Cancel, form, func(confirmed bool) {
			if confirmed {
				if titleIn.Text == "" {
					dialog.ShowError(fmt.Errorf("please enter a title/label for this entry"), window)
					return
				}

				vault.AddEntry(storage.Entry{
					Title:    titleIn.Text,
					Username: usernameIn.Text,
					Password: passwordEntry.Text,
					Category: categoryIn.Text,
				})

				// Auto-persist using app config key
				if appConfig != nil {
					_ = vault.SaveEncrypted(appConfig.LocalFilePath, appConfig.EncryptionKey)
				}

				if onSaved != nil {
					onSaved()
				}

				dialog.ShowInformation(curTr.QuickSaveSuccess, curTr.QuickSaveMsg, window)
			}
		}, window)

		d.Resize(fyne.NewSize(520, 260))
		d.Show()
	})

	optionsGroup := widget.NewCard(tr.GeneratorOptions, "", container.NewVBox(
		container.NewBorder(nil, nil, lengthLabel, nil, lengthSlider),
		widget.NewSeparator(),
		container.NewGridWithColumns(2,
			chkUppercase,
			chkLowercase,
			chkDigits,
			chkSymbols,
		),
	))

	outputGroup := widget.NewCard(tr.GeneratorCardTitle, "", container.NewVBox(
		passwordEntry,
		container.NewGridWithColumns(3, generateBtn, copyBtn, saveToVaultBtn),
		widget.NewSeparator(),
		container.NewVBox(strengthLabel, strengthBar),
	))

	// Initial generation
	doGenerate()

	// Handle language change listener
	i18n.OnLanguageChange(func() {
		newTr := i18n.Current()
		optionsGroup.SetTitle(newTr.GeneratorOptions)
		outputGroup.SetTitle(newTr.GeneratorCardTitle)

		lengthLabel.SetText(fmt.Sprintf("%s: %d", newTr.PasswordLength, int(lengthSlider.Value)))
		chkUppercase.Text = newTr.Uppercase
		chkUppercase.Refresh()
		chkLowercase.Text = newTr.Lowercase
		chkLowercase.Refresh()
		chkDigits.Text = newTr.Digits
		chkDigits.Refresh()
		chkSymbols.Text = newTr.Symbols
		chkSymbols.Refresh()

		generateBtn.SetText(newTr.GenerateBtn)
		copyBtn.SetText(newTr.CopyBtn)
		saveToVaultBtn.SetText(newTr.SaveToVaultBtn)

		levelText, score := generator.EvaluateStrength(passwordEntry.Text)
		strengthLabel.SetText(fmt.Sprintf("%s: %s", newTr.StrengthLabel, levelText))
		strengthBar.SetValue(score)
	})

	content := container.NewVBox(
		outputGroup,
		widget.NewSeparator(),
		optionsGroup,
	)

	return container.NewPadded(container.NewScroll(content))
}
