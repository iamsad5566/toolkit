package main

import (
	"log"

	"fyne.io/fyne/v2/app"

	"github.com/iamsad5566/toolkit/password-manager/pkg/config"
	"github.com/iamsad5566/toolkit/password-manager/pkg/ui"
)

func main() {
	const configFilePath = "config.json"

	// Load configuration on startup (creates default config.json if not present)
	appConfig, err := config.LoadOrCreate(configFilePath)
	if err != nil {
		log.Fatalf("Failed to load application configuration: %v", err)
	}

	myApp := app.NewWithID("com.toolkit.passmanager")
	myWindow := myApp.NewWindow("Password Manager - Toolkit")

	ui.SetupAppUI(myApp, myWindow, appConfig, configFilePath)

	myWindow.ShowAndRun()
}
